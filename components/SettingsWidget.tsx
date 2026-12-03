"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useTheme } from "next-themes";
import { Button, Segmented, Separator, Switch } from "@heliannuuthus/ui";
import { Minus, Monitor, Moon, Plus, Sun, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { usePreferences } from "@/lib/preferences";

function IceSunflower({ className }: { className?: string }) {
  const petals = Array.from({ length: 10 }, (_, i) => {
    const angle = (i * 360) / 10;
    return (
      <ellipse
        key={i}
        cx="24"
        cy="24"
        rx="4.5"
        ry="10"
        transform={`rotate(${angle} 24 24) translate(0 -9)`}
        fill="url(#iceGrad)"
        opacity="0.7"
        stroke="url(#edgeGrad)"
        strokeWidth="0.4"
      />
    );
  });

  return (
    <svg
      viewBox="0 0 48 48"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id="iceGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="rgba(186, 230, 253, 0.85)" />
          <stop offset="50%" stopColor="rgba(147, 197, 253, 0.7)" />
          <stop offset="100%" stopColor="rgba(196, 181, 253, 0.6)" />
        </linearGradient>
        <linearGradient id="edgeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="rgba(255,255,255,0.9)" />
          <stop offset="100%" stopColor="rgba(186,230,253,0.4)" />
        </linearGradient>
        <radialGradient id="centerGrad" cx="45%" cy="40%">
          <stop offset="0%" stopColor="rgba(253, 230, 138, 0.9)" />
          <stop offset="60%" stopColor="rgba(251, 191, 36, 0.8)" />
          <stop offset="100%" stopColor="rgba(217, 119, 6, 0.7)" />
        </radialGradient>
        <radialGradient id="shineGrad" cx="35%" cy="30%">
          <stop offset="0%" stopColor="rgba(255,255,255,0.6)" />
          <stop offset="100%" stopColor="rgba(255,255,255,0)" />
        </radialGradient>
        <filter id="iceGlow">
          <feGaussianBlur stdDeviation="1.2" result="blur" />
          <feSpecularLighting
            in="blur"
            surfaceScale="3"
            specularConstant="0.8"
            specularExponent="20"
            result="specular"
          >
            <fePointLight x="20" y="14" z="30" />
          </feSpecularLighting>
          <feComposite
            in="specular"
            in2="SourceAlpha"
            operator="in"
            result="specOut"
          />
          <feComposite in="SourceGraphic" in2="specOut" operator="over" />
        </filter>
      </defs>
      <g filter="url(#iceGlow)">
        {petals}
        <circle
          cx="24"
          cy="24"
          r="7"
          fill="url(#centerGrad)"
          stroke="rgba(217, 119, 6, 0.3)"
          strokeWidth="0.5"
        />
        <circle cx="24" cy="24" r="7" fill="url(#shineGrad)" />
      </g>
    </svg>
  );
}

function ToggleRow({
  label,
  checked,
  onChange
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex items-center justify-between cursor-pointer select-none">
      <span className="text-xs text-zinc-600 dark:text-zinc-300">{label}</span>
      <Switch
        checked={checked}
        onChange={onChange}
        className="data-[unchecked]:bg-zinc-200 dark:data-[unchecked]:bg-zinc-700"
      />
    </label>
  );
}

function FontSizeStepper({
  label,
  value,
  onChange,
  min,
  max
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
}) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-xs text-zinc-600 dark:text-zinc-300">{label}</span>
      <div className="flex items-center gap-1.5">
        <Button
          size="icon-xs"
          variant="ghost"
          className="size-6 min-w-6 rounded-lg text-zinc-600 dark:text-zinc-300"
          disabled={value <= min}
          onClick={() => onChange(value - 1)}
          aria-label={`减小${label}`}
        >
          <Minus className="size-3" />
        </Button>
        <span className="text-xs font-mono w-6 text-center tabular-nums text-zinc-700 dark:text-zinc-200">
          {value}
        </span>
        <Button
          size="icon-xs"
          variant="ghost"
          className="size-6 min-w-6 rounded-lg text-zinc-600 dark:text-zinc-300"
          disabled={value >= max}
          onClick={() => onChange(value + 1)}
          aria-label={`增大${label}`}
        >
          <Plus className="size-3" />
        </Button>
      </div>
    </div>
  );
}

export default function SettingsWidget() {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const fabRef = useRef<HTMLButtonElement>(null);

  const { theme, setTheme } = useTheme();

  const codeWrap = usePreferences((s) => s.codeWrap);
  const setCodeWrap = usePreferences((s) => s.setCodeWrap);
  const codeFontSize = usePreferences((s) => s.codeFontSize);
  const setCodeFontSize = usePreferences((s) => s.setCodeFontSize);
  const articleFontSize = usePreferences((s) => s.articleFontSize);
  const setArticleFontSize = usePreferences((s) => s.setArticleFontSize);
  const lineNumbers = usePreferences((s) => s.lineNumbers);
  const setLineNumbers = usePreferences((s) => s.setLineNumbers);
  const tocVisible = usePreferences((s) => s.tocVisible);
  const setTocVisible = usePreferences((s) => s.setTocVisible);

  useEffect(() => setMounted(true), []);

  const handleClickOutside = useCallback(
    (e: MouseEvent) => {
      if (
        open &&
        panelRef.current &&
        fabRef.current &&
        !panelRef.current.contains(e.target as Node) &&
        !fabRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    },
    [open],
  );

  useEffect(() => {
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [handleClickOutside]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    if (open) {
      document.addEventListener("keydown", onKey);
      return () => document.removeEventListener("keydown", onKey);
    }
  }, [open]);

  if (!mounted) return null;

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-3">
      {open && (
        <div
          ref={panelRef}
          className="settings-panel surface-overlay rounded-2xl w-72 p-4 flex flex-col gap-4
            animate-[settings-panel-enter_0.25s_cubic-bezier(0.22,1,0.36,1)_both]"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-zinc-800 dark:text-zinc-100">
              阅读偏好
            </span>
            <Button
              size="icon-xs"
              variant="ghost"
              onClick={() => setOpen(false)}
              className="size-6 rounded-full text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200"
              aria-label="关闭设置"
            >
              <X className="size-3.5" />
            </Button>
          </div>

          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="text-xs text-zinc-600 dark:text-zinc-300">主题</span>
              <Segmented
                size="sm"
                aria-label="主题模式"
                value={theme ?? "system"}
                onChange={(nextTheme) => setTheme(nextTheme)}
                className="p-0.5 bg-zinc-100 dark:bg-zinc-800 border-transparent shadow-none"
                classes={{
                  item: "size-7 px-0",
                  indicator: "bg-white dark:bg-zinc-700 ring-0 shadow-sm"
                }}
                options={[
                  {
                    value: "system",
                    "aria-label": "跟随系统",
                    title: "跟随系统",
                    label: (
                      <Monitor
                        className={cn(
                          "size-3.5 transition-colors",
                          (theme ?? "system") === "system" &&
                            "text-indigo-500 dark:text-indigo-400"
                        )}
                      />
                    )
                  },
                  {
                    value: "light",
                    "aria-label": "浅色主题",
                    title: "浅色主题",
                    label: (
                      <Sun
                        className={cn(
                          "size-3.5 transition-colors",
                          theme === "light" && "text-amber-500"
                        )}
                      />
                    )
                  },
                  {
                    value: "dark",
                    "aria-label": "深色主题",
                    title: "深色主题",
                    label: (
                      <Moon
                        className={cn(
                          "size-3.5 transition-colors",
                          theme === "dark" && "text-sky-400"
                        )}
                      />
                    )
                  }
                ]}
              />
            </div>

            <ToggleRow
              label="目录面板"
              checked={tocVisible}
              onChange={setTocVisible}
            />
          </div>

          <Separator className="bg-zinc-200/70 dark:bg-zinc-700/60" />

          <div className="flex flex-col gap-3">
            <FontSizeStepper
              label="正文字号"
              value={articleFontSize}
              onChange={setArticleFontSize}
              min={14}
              max={22}
            />
            <FontSizeStepper
              label="代码字号"
              value={codeFontSize}
              onChange={setCodeFontSize}
              min={12}
              max={20}
            />

            <ToggleRow
              label="代码换行"
              checked={codeWrap}
              onChange={setCodeWrap}
            />

            <ToggleRow
              label="代码行号"
              checked={lineNumbers}
              onChange={setLineNumbers}
            />
          </div>
        </div>
      )}

      <button
        ref={fabRef}
        onClick={() => setOpen((v) => !v)}
        className="settings-fab group relative w-12 h-12 rounded-full surface-overlay
          flex items-center justify-center cursor-pointer
          transition-transform duration-300 hover:scale-110 active:scale-95"
        aria-label="阅读设置"
        aria-expanded={open}
      >
        <IceSunflower className="w-8 h-8 drop-shadow-sm transition-transform duration-500 group-hover:rotate-45" />
      </button>
    </div>
  );
}
