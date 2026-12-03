"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode
} from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/cn";

export interface FolderStreamItem {
  key: string;
  label: string;
  accent: string;
  dimmed?: boolean;
  render: (state: {
    isOpen: boolean;
    isCenter: boolean;
    enableWebgl: boolean;
  }) => ReactNode;
}

interface FolderStreamProps {
  items: FolderStreamItem[];
  openKey: string | null;
  isPreviewActive?: boolean;
  centerPreview?: ReactNode;
  onSelectKey: (key: string) => void;
  onCloseOpen: () => void;
  onActiveChange?: (key: string) => void;
}

const useIsomorphicLayoutEffect =
  typeof window === "undefined" ? useEffect : useLayoutEffect;

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

const smoothstep = (edge0: number, edge1: number, x: number) => {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
};

const wrapOffset = (value: number, size: number) =>
  ((((value + size / 2) % size) + size) % size) - size / 2;

// Steep S-curve creek wave: lower-left -> steep flow through center -> upper-right
const evalCreekY = (reachX: number, amp: number) =>
  -(Math.tanh(reachX * 1.48) * 1.12 + Math.sin(reachX * Math.PI * 0.62) * 0.16) *
  amp;

// Analytical derivative d(creekY)/d(reachX) for natural tangent tilt
const evalCreekSlope = (reachX: number, amp: number) => {
  const sech = 1 / Math.cosh(reachX * 1.48);
  return (
    -(
      1.48 * sech * sech * 1.12 +
      Math.PI * 0.62 * Math.cos(reachX * Math.PI * 0.62) * 0.16
    ) * amp
  );
};

function buildCreekSvgPath(
  viewW: number,
  viewH: number,
  centerYRatio: number,
  amp: number
): string {
  const steps = 48;
  const halfW = viewW * 0.5;
  const centerY = viewH * centerYRatio;
  const pts: string[] = [];
  for (let i = 0; i <= steps; i++) {
    const x = -40 + ((viewW + 80) * i) / steps;
    const reachX = (x - halfW) / halfW;
    const y = centerY + evalCreekY(reachX, amp);
    pts.push(`${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`);
  }
  return pts.join(" ");
}

const MAX_WEBGL_SLOTS = 10;

export default function FolderStream({
  items,
  openKey,
  isPreviewActive = false,
  centerPreview,
  onSelectKey,
  onCloseOpen,
  onActiveChange
}: FolderStreamProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const slotElsRef = useRef<Map<string, HTMLDivElement>>(new Map());
  const streamSvgRef = useRef<SVGSVGElement>(null);
  const streamPathRef = useRef<SVGPathElement>(null);

  const [activeIndex, setActiveIndex] = useState(() => {
    if (!openKey) return 0;
    const idx = items.findIndex((item) => item.key === openKey);
    return idx >= 0 ? idx : 0;
  });
  const [visibleKeys, setVisibleKeys] = useState<Set<string>>(() => {
    const init = new Set<string>();
    items.slice(0, MAX_WEBGL_SLOTS).forEach((item) => init.add(item.key));
    return init;
  });

  const dragMovedRef = useRef(false);

  const propsRef = useRef({
    items,
    openKey,
    isPreviewActive,
    onSelectKey,
    onCloseOpen,
    onActiveChange
  });
  useIsomorphicLayoutEffect(() => {
    propsRef.current = {
      items,
      openKey,
      isPreviewActive,
      onSelectKey,
      onCloseOpen,
      onActiveChange
    };
  });

  const engineRef = useRef<{
    goToIndex: (index: number) => void;
    step: (dir: -1 | 1) => void;
    wake: () => void;
  } | null>(null);

  const count = items.length;
  const keysSignature = useMemo(
    () => items.map((item) => item.key).join("|"),
    [items]
  );

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || count === 0) return;

    const reduceMotion =
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

    const getStageMetrics = () => {
      const stageW = Math.max(320, stage.clientWidth);
      const stageH = Math.max(480, stage.clientHeight);
      const isCompact = stageW < 640;
      const isDesktopSplit = stageW >= 820;

      // Scale folders & spacing smoothly on wide/2K/4K screens so full-bleed stage feels rich
      const displayScale = isCompact
        ? 0.94
        : clamp(0.98 + ((stageW - 1200) / 1400) * 0.22, 0.98, 1.24);
      const stride = isCompact
        ? 236
        : Math.round(clamp(278 * displayScale, 272, 344));
      const waveAmp = isCompact
        ? clamp(stageH * 0.13, 56, 86)
        : clamp(stageH * 0.23, 124, 260);

      return { stageW, stageH, isCompact, isDesktopSplit, displayScale, stride, waveAmp };
    };

    const shouldLoop = () => propsRef.current.items.length >= 5;

    const getInitialIndex = () => {
      const ok = propsRef.current.openKey;
      if (ok) {
        const idx = propsRef.current.items.findIndex((item) => item.key === ok);
        if (idx >= 0) return idx;
      }
      return 0;
    };

    const initialIndex = getInitialIndex();
    const initialMetrics = getStageMetrics();

    const state = {
      raf: 0,
      lastTime: 0,
      pos: initialIndex * initialMetrics.stride,
      goal: initialIndex * initialMetrics.stride,
      vel: 0,
      mode: "idle" as "idle" | "drag" | "glide" | "wheel" | "spring",
      wheelAt: 0,
      focusProgress: propsRef.current.isPreviewActive ? 1 : 0,
      introProgress: reduceMotion ? 1 : 0,
      introStart: performance.now(),
      lastActiveIdx: initialIndex,
      lastVisibleSig: "",
      lastSvgSig: "",
      lastStride: initialMetrics.stride,
      pointer: {
        down: false,
        id: -1,
        startX: 0,
        startY: 0,
        startPos: 0,
        lastX: 0,
        lastTime: 0,
        dragging: false
      }
    };

    const nearestPosForIndex = (index: number, fromPos: number) => {
      const { stride } = getStageMetrics();
      const raw = index * stride;
      if (!shouldLoop()) return raw;
      const track = propsRef.current.items.length * stride;
      const diff = wrapOffset(raw - fromPos, track);
      return fromPos + diff;
    };

    const clampGoalIfNeeded = (val: number) => {
      if (shouldLoop()) return val;
      const { stride } = getStageMetrics();
      const maxPos = Math.max(
        0,
        (propsRef.current.items.length - 1) * stride
      );
      return clamp(val, 0, maxPos);
    };

    const snapGoal = (fromPos: number) => {
      const { stride } = getStageMetrics();
      const snapped = Math.round(fromPos / stride) * stride;
      return clampGoalIfNeeded(snapped);
    };

    const syncSvgPath = (stageW: number, stageH: number, waveAmp: number) => {
      const svg = streamSvgRef.current;
      const path = streamPathRef.current;
      if (!svg || !path) return;
      const sig = `${Math.round(stageW)}x${Math.round(stageH)}x${Math.round(waveAmp)}`;
      if (sig === state.lastSvgSig) return;
      state.lastSvgSig = sig;
      svg.setAttribute("viewBox", `0 0 ${stageW} ${stageH}`);
      path.setAttribute("d", buildCreekSvgPath(stageW, stageH, 0.52, waveAmp));
    };

    const updateLayout = (now: number) => {
      const currentItems = propsRef.current.items;
      const n = currentItems.length;
      if (n === 0) return false;

      const dt = state.lastTime
        ? Math.min(0.05, Math.max(0.001, (now - state.lastTime) / 1000))
        : 1 / 60;
      state.lastTime = now;

      const {
        stageW,
        stageH,
        isDesktopSplit,
        displayScale,
        stride,
        waveAmp
      } = getStageMetrics();

      if (stride !== state.lastStride) {
        const ratio = stride / state.lastStride;
        state.pos *= ratio;
        state.goal *= ratio;
        state.lastStride = stride;
      }

      syncSvgPath(stageW, stageH, waveAmp);

      const track = n * stride;
      const loop = n >= 5;

      // Intro rise easing
      if (state.introProgress < 1) {
        const elapsed = (now - state.introStart) / 1000;
        const t = clamp(elapsed / 0.85, 0, 1);
        state.introProgress = 1 - Math.pow(1 - t, 3);
      }

      // Focus blend: 1 when side preview/reader is open, 0 when freely streaming
      const targetFocus = propsRef.current.isPreviewActive ? 1 : 0;
      const focusDelta = targetFocus - state.focusProgress;
      state.focusProgress += focusDelta * (1 - Math.exp(-9.5 * dt));
      if (Math.abs(targetFocus - state.focusProgress) < 0.002) {
        state.focusProgress = targetFocus;
      }

      // Position physics
      if (state.mode === "wheel") {
        const prev = state.pos;
        state.pos += (state.goal - state.pos) * (1 - Math.exp(-11 * dt));
        state.vel = (state.pos - prev) / dt;
        if (now - state.wheelAt > 140) {
          state.goal = snapGoal(state.pos + state.vel * 0.12);
          state.mode = "spring";
        }
      } else if (state.mode === "glide") {
        state.pos += state.vel * dt;
        state.vel *= Math.exp(-5.4 * dt);
        if (!loop) {
          const maxPos = Math.max(0, (n - 1) * stride);
          if (state.pos < 0 || state.pos > maxPos) {
            state.goal = clamp(state.pos, 0, maxPos);
            state.mode = "spring";
          }
        }
        if (Math.abs(state.vel) < 55) {
          state.goal = snapGoal(state.pos + state.vel * 0.14);
          state.mode = "spring";
        }
      } else if (state.mode === "spring") {
        const force = (state.goal - state.pos) * 145;
        const damping = -state.vel * 20;
        state.vel += (force + damping) * dt;
        state.pos += state.vel * dt;
        if (
          Math.abs(state.goal - state.pos) < 0.35 &&
          Math.abs(state.vel) < 2
        ) {
          state.pos = state.goal;
          state.vel = 0;
          state.mode = "idle";
        }
      } else if (state.mode === "idle") {
        state.vel *= Math.exp(-14 * dt);
        if (Math.abs(state.vel) < 0.5) state.vel = 0;
      }

      const rawIdx = Math.round(state.pos / stride);
      const normalizedIdx = loop
        ? ((rawIdx % n) + n) % n
        : clamp(rawIdx, 0, n - 1);

      if (normalizedIdx !== state.lastActiveIdx) {
        state.lastActiveIdx = normalizedIdx;
        setActiveIndex(normalizedIdx);
        const activeItem = currentItems[normalizedIdx];
        if (activeItem) propsRef.current.onActiveChange?.(activeItem.key);
      }

      const focusPart = state.focusProgress;
      const bendStrength = reduceMotion ? 0 : 1 - focusPart;
      const speedNorm = clamp(Math.abs(state.vel) / 1400, 0, 1);
      const velocityLean = clamp(state.vel / 1800, -1, 1) * 6.5 * bendStrength;
      const squeezeScale = 1 - speedNorm * 0.05 * bendStrength;

      const halfStage = Math.max(240, stageW * 0.5);
      const openKeyNow = propsRef.current.openKey;

      // Left-column center when split open: matches md:left-[41%] / lg:left-[38%] / xl:left-[35%]
      const leftColumnRatio = stageW >= 1280 ? 0.35 : stageW >= 1024 ? 0.38 : 0.41;
      const dockedFolderX = isDesktopSplit
        ? -(halfStage - stageW * leftColumnRatio * 0.5)
        : 0;
      const dockedOpenScale = isDesktopSplit
        ? clamp((stageW * leftColumnRatio) / 530, 0.78, 1.15)
        : 0.92;

      const visibleCandidates: Array<{ key: string; dist: number }> = [];

      currentItems.forEach((item, idx) => {
        const el = slotElsRef.current.get(item.key);
        if (!el) return;

        const baseOffset = idx * stride - state.pos;
        const relX = loop ? wrapOffset(baseOffset, track) : baseOffset;
        const absX = Math.abs(relX);
        const isThisOpen = openKeyNow === item.key;

        const cullDistance = halfStage + stride * 1.25;
        if (absX > cullDistance && !isThisOpen) {
          el.style.opacity = "0";
          el.style.pointerEvents = "none";
          el.style.transform = `translate3d(${relX.toFixed(1)}px, 0px, 0) scale(0.85)`;
          return;
        }

        visibleCandidates.push({
          key: item.key,
          dist: isThisOpen ? -1 : absX
        });

        const reachX = relX / halfStage;
        const absR = Math.abs(reachX);

        // Steep full-bleed S-curve creek flow
        const creekY = evalCreekY(reachX, waveAmp) * bendStrength;

        // Tangent angle along the creek curve
        const dyPerPx = evalCreekSlope(reachX, waveAmp) / halfStage;
        const tangentDeg = (Math.atan(dyPerPx) * 180) / Math.PI;
        const rotateDeg =
          clamp(tangentDeg * 0.62, -13, 13) * bendStrength + velocityLean;

        let targetX = relX;
        let targetY = creekY;

        if (focusPart > 0.001) {
          if (isThisOpen && isDesktopSplit) {
            targetX = relX * (1 - focusPart) + dockedFolderX * focusPart;
            targetY = creekY * (1 - focusPart) + 46 * focusPart;
          } else {
            const sideDir = relX === 0 ? 1 : Math.sign(relX);
            const pushOut = isDesktopSplit ? Math.min(360, stageW * 0.2) : 120;
            targetX = relX + sideDir * pushOut * focusPart;
          }
        }

        // Scale & depth
        const centerProximity = 1 - smoothstep(0.0, 1.05, absR);
        const streamScale =
          displayScale *
          (0.9 + 0.1 * centerProximity) *
          (1 - 0.1 * focusPart) *
          squeezeScale;
        const baseScale = isThisOpen
          ? streamScale * (1 - focusPart) + dockedOpenScale * focusPart
          : streamScale;

        // Intro lift from below
        const introY = (1 - state.introProgress) * (46 + absR * 28);

        // Subtle outer dissolve + dimmed state
        const edgeFade = 1 - smoothstep(0.92, 1.24, absR);
        let opacity = isThisOpen
          ? state.introProgress * (isDesktopSplit ? 1 : 1 - 0.82 * focusPart)
          : edgeFade * state.introProgress;
        if (item.dimmed && !isThisOpen) opacity *= 0.3;
        if (focusPart > 0.001 && !isThisOpen) {
          opacity *= 1 - 0.86 * focusPart;
        }

        const zIndex = isThisOpen
          ? 40
          : Math.round(20 - Math.min(18, absR * 12));

        el.style.transform = `translate3d(${targetX.toFixed(2)}px, ${(targetY + introY).toFixed(2)}px, 0) rotate(${rotateDeg.toFixed(2)}deg) scale(${baseScale.toFixed(4)})`;
        el.style.opacity = clamp(opacity, 0, 1).toFixed(3);
        el.style.zIndex = String(zIndex);
        el.style.pointerEvents =
          opacity > 0.25 && (!propsRef.current.isPreviewActive || isThisOpen)
            ? "auto"
            : "none";
      });

      if (streamPathRef.current) {
        const pathAlpha = (1 - focusPart) * state.introProgress;
        streamPathRef.current.style.opacity = (pathAlpha * 0.95).toFixed(3);
      }

      visibleCandidates.sort((a, b) => a.dist - b.dist);
      const nextKeys = visibleCandidates
        .slice(0, MAX_WEBGL_SLOTS)
        .map((c) => c.key);
      if (openKeyNow && !nextKeys.includes(openKeyNow)) {
        nextKeys.pop();
        nextKeys.unshift(openKeyNow);
      }
      const sig = [...nextKeys].sort().join("|");
      if (sig !== state.lastVisibleSig) {
        state.lastVisibleSig = sig;
        setVisibleKeys(new Set(nextKeys));
      }

      return (
        state.mode !== "idle" ||
        state.introProgress < 1 ||
        Math.abs(targetFocus - state.focusProgress) > 0.002 ||
        Math.abs(state.vel) > 0.5
      );
    };

    const tick = (now: number) => {
      state.raf = 0;
      if (updateLayout(now)) {
        state.raf = requestAnimationFrame(tick);
      } else {
        state.lastTime = 0;
      }
    };

    const wake = () => {
      if (!state.raf) {
        state.lastTime = performance.now();
        state.raf = requestAnimationFrame(tick);
      }
    };

    const goToIndex = (index: number) => {
      if (index < 0 || index >= propsRef.current.items.length) return;
      state.goal = nearestPosForIndex(index, state.pos);
      state.mode = "spring";
      wake();
    };

    const step = (dir: -1 | 1) => {
      const n = propsRef.current.items.length;
      if (n === 0) return;
      const { stride } = getStageMetrics();
      const base =
        state.mode === "spring" || state.mode === "wheel"
          ? state.goal
          : state.pos;
      const nextGoal = Math.round(base / stride + dir) * stride;
      state.goal = clampGoalIfNeeded(nextGoal);
      state.mode = "spring";
      if (propsRef.current.openKey) propsRef.current.onCloseOpen();
      wake();
    };

    engineRef.current = { goToIndex, step, wake };

    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest("[data-center-preview]")) return;

      let dx = e.deltaX;
      let dy = e.deltaY;
      if (e.shiftKey && Math.abs(dx) < Math.abs(dy)) {
        dx = dy;
        dy = 0;
      }
      const horizontal = Math.abs(dx) > Math.abs(dy);

      e.preventDefault();
      const unit =
        e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? stage.clientHeight : 1;
      const rawDelta = (horizontal ? dx : dy) * unit;
      const delta = clamp(rawDelta, -150, 150);

      if (propsRef.current.openKey && Math.abs(delta) > 8) {
        propsRef.current.onCloseOpen();
      }

      if (state.mode !== "wheel") {
        state.goal = state.pos;
      }
      state.goal = clampGoalIfNeeded(state.goal + delta * 1.45);
      state.mode = "wheel";
      state.wheelAt = performance.now();
      wake();
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      const target = e.target as HTMLElement | null;
      if (
        target?.closest("[data-stream-control]") ||
        target?.closest("[data-center-preview]")
      ) {
        return;
      }

      state.pointer.down = true;
      state.pointer.id = e.pointerId;
      state.pointer.startX = e.clientX;
      state.pointer.startY = e.clientY;
      state.pointer.startPos = state.pos;
      state.pointer.lastX = e.clientX;
      state.pointer.lastTime = performance.now();
      state.pointer.dragging = false;
      dragMovedRef.current = false;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!state.pointer.down || e.pointerId !== state.pointer.id) return;
      const dx = e.clientX - state.pointer.startX;
      const dy = e.clientY - state.pointer.startY;

      if (!state.pointer.dragging) {
        if (Math.hypot(dx, dy) < 7) return;
        if (e.pointerType === "touch" && Math.abs(dy) > Math.abs(dx) * 1.15) {
          state.pointer.down = false;
          return;
        }
        state.pointer.dragging = true;
        dragMovedRef.current = true;
        state.mode = "drag";
        stage.setAttribute("data-dragging", "true");
        if (propsRef.current.openKey) {
          propsRef.current.onCloseOpen();
        }
        try {
          stage.setPointerCapture(e.pointerId);
        } catch {
          // ignore
        }
      }

      const now = performance.now();
      const dtMs = Math.max(8, now - state.pointer.lastTime);
      const stepX = e.clientX - state.pointer.lastX;
      state.vel = (-stepX / dtMs) * 1000;
      state.pos = clampGoalIfNeeded(state.pointer.startPos - dx);
      state.goal = state.pos;
      state.pointer.lastX = e.clientX;
      state.pointer.lastTime = now;
      wake();
    };

    const finishDrag = (e?: PointerEvent) => {
      if (!state.pointer.down) return;
      const wasDragging = state.pointer.dragging;
      state.pointer.down = false;
      state.pointer.dragging = false;
      stage.removeAttribute("data-dragging");
      if (e) {
        try {
          if (stage.hasPointerCapture(e.pointerId)) {
            stage.releasePointerCapture(e.pointerId);
          }
        } catch {
          // ignore
        }
      }

      if (wasDragging) {
        if (Math.abs(state.vel) > 120) {
          state.vel = clamp(state.vel, -2600, 2600);
          state.mode = "glide";
        } else {
          state.goal = snapGoal(state.pos);
          state.mode = "spring";
        }
        wake();
        requestAnimationFrame(() => {
          dragMovedRef.current = false;
        });
      }
    };

    const onResize = () => {
      state.goal = snapGoal(state.pos);
      wake();
    };

    stage.addEventListener("wheel", onWheel, { passive: false });
    stage.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", finishDrag);
    window.addEventListener("pointercancel", finishDrag);
    window.addEventListener("resize", onResize);

    wake();

    return () => {
      if (state.raf) cancelAnimationFrame(state.raf);
      stage.removeEventListener("wheel", onWheel);
      stage.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", finishDrag);
      window.removeEventListener("pointercancel", finishDrag);
      window.removeEventListener("resize", onResize);
      engineRef.current = null;
    };
  }, [count, keysSignature]);

  useEffect(() => {
    if (!engineRef.current) return;
    if (openKey) {
      const idx = items.findIndex((item) => item.key === openKey);
      if (idx >= 0) {
        engineRef.current.goToIndex(idx);
      }
    }
    engineRef.current.wake();
  }, [openKey, isPreviewActive, items]);

  const handleStageKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (e.key === "ArrowRight") {
        e.preventDefault();
        engineRef.current?.step(1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        engineRef.current?.step(-1);
      } else if (e.key === "Escape" && openKey) {
        e.preventDefault();
        onCloseOpen();
      }
    },
    [openKey, onCloseOpen]
  );

  const activeItem = items[activeIndex] ?? items[0];

  return (
    <div className="relative flex flex-col gap-2 w-full">
      <div
        ref={stageRef}
        tabIndex={0}
        role="region"
        aria-label="领域文件夹溪流舞台"
        onKeyDown={handleStageKeyDown}
        className={cn(
          "folder-stream-stage relative w-full h-[calc(100dvh-200px)] min-h-[540px] overflow-hidden select-none focus:outline-none",
          !isPreviewActive && "cursor-grab data-[dragging=true]:cursor-grabbing"
        )}
      >
        {/* Edge navigation chevrons */}
        {!isPreviewActive && (
          <>
            <button
              type="button"
              data-stream-control
              onClick={() => engineRef.current?.step(-1)}
              aria-label="上一个领域文件夹"
              className="hidden sm:inline-flex items-center justify-center size-10 rounded-full surface-overlay text-zinc-600 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white hover:scale-105 transition-all absolute left-5 lg:left-8 top-1/2 -translate-y-1/2 z-40 cursor-pointer"
            >
              <ChevronLeft className="size-5" />
            </button>

            <button
              type="button"
              data-stream-control
              onClick={() => engineRef.current?.step(1)}
              aria-label="下一个领域文件夹"
              className="hidden sm:inline-flex items-center justify-center size-10 rounded-full surface-overlay text-zinc-600 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white hover:scale-105 transition-all absolute right-5 lg:right-8 top-1/2 -translate-y-1/2 z-40 cursor-pointer"
            >
              <ChevronRight className="size-5" />
            </button>
          </>
        )}

        {/* Full-bleed creek viewport */}
        <div
          className="relative h-full w-full"
          style={
            isPreviewActive
              ? undefined
              : {
                  maskImage:
                    "linear-gradient(to right, transparent 0%, black 4%, black 96%, transparent 100%)",
                  WebkitMaskImage:
                    "linear-gradient(to right, transparent 0%, black 4%, black 96%, transparent 100%)"
                }
          }
        >
          {/* Dynamic S-curve creek guideline synced to real viewport dimensions */}
          <svg
            ref={streamSvgRef}
            aria-hidden
            viewBox="0 0 1440 720"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 h-full w-full"
          >
            <path
              ref={streamPathRef}
              d={buildCreekSvgPath(1440, 720, 0.52, 165)}
              fill="none"
              stroke="currentColor"
              strokeWidth="1.25"
              strokeDasharray="4 8"
              className="text-zinc-400/35 dark:text-zinc-500/25 transition-opacity duration-500"
            />
          </svg>

          {/* Flowing folder slots */}
          {items.map((item, idx) => {
            const isOpen = openKey === item.key;
            const isCenter = idx === activeIndex;
            const enableWebgl = visibleKeys.has(item.key);

            return (
              <div
                key={item.key}
                ref={(node) => {
                  if (node) slotElsRef.current.set(item.key, node);
                  else slotElsRef.current.delete(item.key);
                }}
                onClickCapture={(e) => {
                  if (dragMovedRef.current) {
                    e.stopPropagation();
                    e.preventDefault();
                  }
                }}
                className="absolute left-1/2 top-[52%] -ml-[124px] -mt-[100px] w-[248px] flex flex-col items-center gap-3 will-change-transform"
              >
                {item.render({ isOpen, isCenter, enableWebgl })}

                <span
                  aria-hidden
                  className={cn(
                    "h-1 rounded-full transition-all duration-300",
                    isOpen
                      ? "w-9 opacity-100"
                      : isCenter
                        ? "w-4 opacity-55"
                        : "w-1.5 opacity-0"
                  )}
                  style={{ backgroundColor: item.accent }}
                />
              </div>
            );
          })}
        </div>

        {/* Full-bleed responsive side preview/reader panel */}
        {isPreviewActive && centerPreview && (
          <div
            data-center-preview
            className={cn(
              "absolute inset-y-2 sm:inset-y-4 z-50 flex flex-col transition-all duration-300 select-text",
              openKey
                ? "inset-x-3 md:left-[41%] md:right-6 lg:left-[38%] lg:right-10 xl:left-[35%] xl:right-14"
                : "inset-x-3 sm:inset-x-10 lg:inset-x-16 xl:inset-x-28"
            )}
          >
            {centerPreview}
          </div>
        )}
      </div>

      {/* Minimal full-width creek indicator & quick folder switcher */}
      {activeItem && (
        <div className="flex items-center justify-between gap-3 px-6 sm:px-10 lg:px-14 text-[12px] text-zinc-400 dark:text-zinc-500">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="w-2 h-2 rounded-full shrink-0 transition-colors duration-300"
              style={{ backgroundColor: activeItem.accent }}
            />
            <span className="font-medium text-zinc-700 dark:text-zinc-200 truncate">
              {activeItem.label}
            </span>
            <span className="font-mono text-[11px] text-zinc-400 dark:text-zinc-500 tabular-nums">
              {String(activeIndex + 1).padStart(2, "0")} /{" "}
              {String(items.length).padStart(2, "0")}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {items.map((item, idx) => {
              const active = idx === activeIndex;
              const opened = openKey === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => {
                    engineRef.current?.goToIndex(idx);
                    onSelectKey(item.key);
                  }}
                  title={item.label}
                  aria-label={`切换到 ${item.label}`}
                  className={cn(
                    "h-1.5 rounded-full transition-all duration-300 cursor-pointer",
                    opened
                      ? "w-5 opacity-100"
                      : active
                        ? "w-3.5 opacity-80"
                        : "w-1.5 opacity-30 hover:opacity-65"
                  )}
                  style={{
                    backgroundColor:
                      opened || active ? item.accent : "currentColor"
                  }}
                />
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
