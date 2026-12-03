"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useTheme } from "next-themes";
import { Button, Kbd, Segmented } from "@heliannuuthus/ui";
import {
  ArrowUpRight,
  BookOpen,
  FileText,
  FolderOpen,
  Link2,
  Search,
  X
} from "lucide-react";
import SplitText from "@/components/SplitText";
import Folder, { type FolderItem } from "@/components/terms/Folder";
import FolderStream, {
  type FolderStreamItem
} from "@/components/terms/FolderStream";
import TermReaderPanel from "@/components/terms/TermReaderPanel";
import { cn } from "@/lib/cn";
import type { CategoryMeta } from "@/lib/category-meta";
import type { TermSummary } from "@/lib/terms";

type QuickFilter = "all" | "detailed" | "cited";
type SortMode = "default" | "alpha";

const FALLBACK_META: CategoryMeta = {
  label: "Other",
  color: [161, 161, 170],
  hex: "#a1a1aa"
};

function getMeta(
  cat: string,
  categoryMeta: Record<string, CategoryMeta>
): CategoryMeta {
  return categoryMeta[cat] ?? { ...FALLBACK_META, label: cat };
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

interface TermsContentProps {
  terms: TermSummary[];
  categoryMeta: Record<string, CategoryMeta>;
}

export default function TermsContent({
  terms,
  categoryMeta
}: TermsContentProps) {
  const searchParams = useSearchParams();
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const isDark = mounted && resolvedTheme === "dark";

  const searchInputRef = useRef<HTMLInputElement>(null);

  const initialCategory = searchParams.get("category") || null;
  const initialQuery = searchParams.get("q") || "";

  const [openCategory, setOpenCategory] = useState<string | null>(
    initialCategory && categoryMeta[initialCategory] ? initialCategory : null
  );
  const [query, setQuery] = useState(initialQuery);
  const [quickFilter, setQuickFilter] = useState<QuickFilter>("all");
  const [sortMode, setSortMode] = useState<SortMode>("default");
  const [activeTermSlug, setActiveTermSlug] = useState<string | null>(null);

  const termBySlug = useMemo(() => {
    const map = new Map<string, TermSummary>();
    for (const t of terms) {
      map.set(t.slug, t);
    }
    return map;
  }, [terms]);

  const categories = useMemo(() => {
    const grouped = new Map<string, TermSummary[]>();
    for (const t of terms) {
      const list = grouped.get(t.category) ?? [];
      list.push(t);
      grouped.set(t.category, list);
    }
    return Array.from(grouped.entries())
      .map(([key, items]) => {
        const meta = getMeta(key, categoryMeta);
        const detailedCount = items.filter((t) => t.hasContent).length;
        const citedCount = items.filter((t) => t.backlinkCount > 0).length;
        const previewTerms = [...items]
          .sort(
            (a, b) =>
              b.backlinkCount - a.backlinkCount ||
              Number(b.hasContent) - Number(a.hasContent) ||
              b.crossRefCount - a.crossRefCount ||
              a.slug.localeCompare(b.slug)
          )
          .slice(0, 5);
        return {
          key,
          meta,
          items,
          previewTerms,
          detailedCount,
          citedCount
        };
      })
      .sort(
        (a, b) => b.items.length - a.items.length || a.key.localeCompare(b.key)
      );
  }, [terms, categoryMeta]);

  // Support /terms#slug: open its folder AND open the in-place reader
  useEffect(() => {
    const syncFromHash = () => {
      const rawHash = window.location.hash.slice(1);
      if (!rawHash) return;
      const decoded = decodeURIComponent(rawHash);
      const lower = decoded.toLowerCase();
      const target = terms.find(
        (t) =>
          t.slug === decoded ||
          t.slug.toLowerCase() === lower ||
          t.aliases?.some((a) => a.toLowerCase() === lower)
      );
      if (target) {
        setOpenCategory(target.category);
        setActiveTermSlug(target.slug);
      }
    };

    syncFromHash();
    window.addEventListener("hashchange", syncFromHash);
    return () => window.removeEventListener("hashchange", syncFromHash);
  }, [terms]);

  useEffect(() => {
    const params = new URLSearchParams();
    if (openCategory) params.set("category", openCategory);
    if (query.trim()) params.set("q", query.trim());
    const qs = params.toString();
    const hash = activeTermSlug ? `#${encodeURIComponent(activeTermSlug)}` : "";
    const nextUrl = `${qs ? `/terms?${qs}` : "/terms"}${hash}`;
    const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    if (nextUrl !== currentUrl) {
      window.history.replaceState(null, "", nextUrl);
    }
  }, [openCategory, query, activeTermSlug]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const active = document.activeElement;
      const inInput =
        active instanceof HTMLInputElement ||
        active instanceof HTMLTextAreaElement ||
        (active instanceof HTMLElement && active.isContentEditable);

      if (e.key === "Escape" && !inInput) {
        if (activeTermSlug) {
          e.preventDefault();
          setActiveTermSlug(null);
        } else if (openCategory) {
          e.preventDefault();
          setOpenCategory(null);
        }
        return;
      }

      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey || inInput) {
        return;
      }
      e.preventDefault();
      searchInputRef.current?.focus();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeTermSlug, openCategory]);

  const normalizedQuery = query.trim().toLowerCase();

  const queryMatchedTerms = useMemo(() => {
    if (!normalizedQuery) return terms;
    return terms.filter((t) => {
      const meta = getMeta(t.category, categoryMeta);
      return (
        t.title.toLowerCase().includes(normalizedQuery) ||
        t.slug.toLowerCase().includes(normalizedQuery) ||
        t.plainDefinition.toLowerCase().includes(normalizedQuery) ||
        meta.label.toLowerCase().includes(normalizedQuery) ||
        t.category.toLowerCase().includes(normalizedQuery) ||
        Boolean(t.aliases?.some((a) => a.toLowerCase().includes(normalizedQuery)))
      );
    });
  }, [terms, normalizedQuery, categoryMeta]);

  const matchCountByCategory = useMemo(() => {
    const map = new Map<string, number>();
    for (const t of queryMatchedTerms) {
      map.set(t.category, (map.get(t.category) ?? 0) + 1);
    }
    return map;
  }, [queryMatchedTerms]);

  const drawerBaseTerms = useMemo(() => {
    if (openCategory) {
      return queryMatchedTerms.filter((t) => t.category === openCategory);
    }
    if (normalizedQuery) {
      return queryMatchedTerms;
    }
    return [];
  }, [openCategory, normalizedQuery, queryMatchedTerms]);

  const drawerFilterCounts = useMemo(
    () => ({
      all: drawerBaseTerms.length,
      detailed: drawerBaseTerms.filter((t) => t.hasContent).length,
      cited: drawerBaseTerms.filter((t) => t.backlinkCount > 0).length
    }),
    [drawerBaseTerms]
  );

  const drawerTerms = useMemo(() => {
    let list = drawerBaseTerms;
    if (quickFilter === "detailed") list = list.filter((t) => t.hasContent);
    else if (quickFilter === "cited")
      list = list.filter((t) => t.backlinkCount > 0);

    const sorted = [...list];
    if (sortMode === "alpha") {
      sorted.sort(
        (a, b) =>
          a.letter.localeCompare(b.letter) || a.slug.localeCompare(b.slug)
      );
    } else {
      sorted.sort(
        (a, b) =>
          b.backlinkCount - a.backlinkCount ||
          Number(b.hasContent) - Number(a.hasContent) ||
          a.slug.localeCompare(b.slug)
      );
    }
    return sorted;
  }, [drawerBaseTerms, quickFilter, sortMode]);


  const stats = useMemo(
    () => ({
      total: terms.length,
      folders: categories.length,
      detailed: terms.filter((t) => t.hasContent).length
    }),
    [terms, categories.length]
  );

  const handleToggleFolder = useCallback(
    (catKey: string, nextOpen: boolean) => {
      if (nextOpen) {
        setOpenCategory(catKey);
        setActiveTermSlug(null);
        setQuickFilter("all");
      } else {
        setOpenCategory((prev) => (prev === catKey ? null : prev));
        setActiveTermSlug(null);
      }
    },
    []
  );

  const handleOpenTerm = useCallback((term: TermSummary) => {
    setActiveTermSlug(term.slug);
    setOpenCategory(term.category);
  }, []);

  const handleNavigateSlug = useCallback(
    (slug: string) => {
      const target = termBySlug.get(slug);
      if (!target) return;
      setActiveTermSlug(target.slug);
      setOpenCategory(target.category);
    },
    [termBySlug]
  );

  const streamItems: FolderStreamItem[] = useMemo(
    () =>
      categories.map((cat, idx) => {
        const matchCount = matchCountByCategory.get(cat.key) ?? 0;
        const dimmed = Boolean(normalizedQuery) && matchCount === 0;
        const folderItems: FolderItem[] = cat.previewTerms.map((term) => (
          <MiniTermPaper
            key={term.slug}
            term={term}
            accent={cat.meta.hex}
          />
        ));

        return {
          key: cat.key,
          label: cat.meta.label,
          accent: cat.meta.hex,
          dimmed,
          render: ({ isOpen, enableWebgl }) => (
            <Folder
              mode="flap"
              variant="glass"
              color={cat.meta.hex}
              paperColor={isDark ? "#2a2a2e" : "#ffffff"}
              theme={isDark ? "dark" : "light"}
              label={cat.key}
              tabPosition="left"
              layout="spread"
              size={1.04}
              frost={0.32}
              tilt={0.55}
              bounce={0.35}
              peek
              intro={false}
              draggable={false}
              zoomOnClick={false}
              closeOnOutsideClick={false}
              enableWebgl={enableWebgl}
              open={isOpen}
              onOpenChange={(next) => handleToggleFolder(cat.key, next)}
              onItemClick={(_item, itemIdx) => {
                const clickedTerm = cat.previewTerms[itemIdx];
                if (clickedTerm) handleOpenTerm(clickedTerm);
              }}
              items={folderItems}
              frontCover={
                <FolderFrontInfo
                  index={idx + 1}
                  label={cat.meta.label}
                  totalCount={cat.items.length}
                  detailedCount={cat.detailedCount}
                  citedCount={cat.citedCount}
                  matchCount={normalizedQuery ? matchCount : null}
                  isOpen={isOpen}
                />
              }
            />
          )
        };
      }),
    [
      categories,
      matchCountByCategory,
      normalizedQuery,
      isDark,
      handleToggleFolder,
      handleOpenTerm
    ]
  );

  const activeCategoryObj = openCategory
    ? categories.find((c) => c.key === openCategory) ?? null
    : null;
  const activeTerm = activeTermSlug
    ? termBySlug.get(activeTermSlug) ?? null
    : null;
  const showDrawer = Boolean(openCategory) || Boolean(normalizedQuery);


  return (
    <div className="w-screen ml-[calc(50%-50vw)] flex flex-col gap-3">
      <header className="px-6 sm:px-10 lg:px-14 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-baseline gap-3 flex-wrap">
          <h1 className="text-3xl font-bold tracking-tight">
            <SplitText text="Terminology" delayStep={28} />
          </h1>
          <span className="font-mono text-[12px] text-zinc-400 dark:text-zinc-500 tabular-nums">
            {stats.folders} 文件夹 &middot; {stats.total} 词条 &middot;{" "}
            {stats.detailed} 详解
          </span>
        </div>

        <div className="surface rounded-full px-4 py-2 flex items-center gap-2.5 w-full md:w-[320px] lg:w-[360px] focus-within:surface-raised transition-all">
          <Search className="size-4 text-zinc-400 shrink-0" />
          <input
            ref={searchInputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                if (query) setQuery("");
                else searchInputRef.current?.blur();
              }
            }}
            placeholder="搜索全部词条、别名或定义…"
            aria-label="搜索全部词条"
            className="w-full min-w-0 bg-transparent text-[13.5px] text-zinc-800 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none"
          />
          {query ? (
            <Button
              size="icon-xs"
              variant="ghost"
              onClick={() => {
                setQuery("");
                searchInputRef.current?.focus();
              }}
              aria-label="清空搜索"
              className="size-5 min-w-5 rounded-full text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 shrink-0"
            >
              <X className="size-3.5" />
            </Button>
          ) : (
            <Kbd className="hidden sm:inline-flex text-[10.5px] opacity-65 shrink-0">
              /
            </Kbd>
          )}
        </div>
      </header>

      <section aria-label="领域文件夹溪流舞台" className="relative w-full">
        <FolderStream
          items={streamItems}
          openKey={openCategory}
          isPreviewActive={showDrawer}
          onSelectKey={(key) => {
            setOpenCategory(key);
            setActiveTermSlug(null);
            setQuickFilter("all");
          }}
          onCloseOpen={() => {
            if (activeTermSlug) {
              setActiveTermSlug(null);
              return;
            }
            setOpenCategory(null);
            if (query) setQuery("");
          }}
          centerPreview={
            activeTerm ? (
              <TermReaderPanel
                term={activeTerm}
                categoryMeta={categoryMeta}
                onBackToList={() => setActiveTermSlug(null)}
                onCloseAll={() => {
                  setActiveTermSlug(null);
                  setOpenCategory(null);
                  if (query) setQuery("");
                }}
                onNavigateSlug={handleNavigateSlug}
              />
            ) : (
            <div className="relative surface-overlay rounded-[24px] h-full flex flex-col overflow-hidden">
              <div
                aria-hidden
                className="absolute inset-x-10 top-0 h-px pointer-events-none"
                style={{
                  background: `linear-gradient(to right, transparent, ${activeCategoryObj ? activeCategoryObj.meta.hex : "#10b981"}88, transparent)`
                }}
              />

              {/* Panel Header */}
              <div className="px-4 sm:px-5 py-3.5 border-b border-black/[0.05] dark:border-white/[0.06] flex flex-wrap items-center justify-between gap-2.5 shrink-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className="flex items-center justify-center size-7 rounded-lg shrink-0"
                    style={{
                      backgroundColor: `${activeCategoryObj ? activeCategoryObj.meta.hex : "#10b981"}18`,
                      color: activeCategoryObj
                        ? activeCategoryObj.meta.hex
                        : "#10b981"
                    }}
                  >
                    <FolderOpen className="size-3.5" />
                  </div>

                  <div className="flex items-baseline gap-2 min-w-0">
                    <h2 className="text-[15px] font-bold tracking-tight text-zinc-900 dark:text-zinc-100 truncate">
                      {activeCategoryObj
                        ? activeCategoryObj.meta.label
                        : `搜索「${query.trim()}」`}
                    </h2>
                    <span className="font-mono text-[11px] text-zinc-400 dark:text-zinc-500 tabular-nums shrink-0">
                      {activeCategoryObj ? `/${activeCategoryObj.key} · ` : ""}
                      {drawerTerms.length} 条
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 flex-wrap">
                  <Segmented
                    size="sm"
                    aria-label="词条筛选"
                    value={quickFilter}
                    onChange={(nextFilter) => setQuickFilter(nextFilter)}
                    className="p-0.5 rounded-lg bg-black/[0.04] dark:bg-white/[0.06] border-transparent shadow-none"
                    classes={{
                      item: "h-6 px-2 rounded-[7px] text-[11.5px] gap-1",
                      indicator:
                        "rounded-[7px] bg-white dark:bg-zinc-800 ring-0 shadow-2xs"
                    }}
                    options={[
                      {
                        value: "all" as const,
                        label: (
                          <>
                            <span>全部</span>
                            <span className="font-mono text-[10px] opacity-65 tabular-nums">
                              {drawerFilterCounts.all}
                            </span>
                          </>
                        )
                      },
                      {
                        value: "detailed" as const,
                        label: (
                          <>
                            <span>详解</span>
                            <span className="font-mono text-[10px] opacity-65 tabular-nums">
                              {drawerFilterCounts.detailed}
                            </span>
                          </>
                        )
                      },
                      {
                        value: "cited" as const,
                        label: (
                          <>
                            <span>引用</span>
                            <span className="font-mono text-[10px] opacity-65 tabular-nums">
                              {drawerFilterCounts.cited}
                            </span>
                          </>
                        )
                      }
                    ]}
                  />

                  <Button
                    size="xs"
                    variant="ghost"
                    onClick={() =>
                      setSortMode((s) =>
                        s === "default" ? "alpha" : "default"
                      )
                    }
                    className="h-7 px-2 rounded-lg bg-black/[0.04] dark:bg-white/[0.06] text-[11.5px] font-medium text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100"
                  >
                    {sortMode === "alpha" ? "A–Z" : "推荐"}
                  </Button>

                  <Button
                    size="icon-xs"
                    variant="ghost"
                    onClick={() => {
                      setOpenCategory(null);
                      if (!openCategory && query) setQuery("");
                    }}
                    aria-label="收起预览"
                    className="size-7 min-w-7 rounded-lg text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                  >
                    <X className="size-3.5" />
                  </Button>
                </div>
              </div>

              {/* Scrollable In-Stage Term List */}
              <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
                {drawerTerms.length === 0 ? (
                  <div className="h-full min-h-[220px] flex flex-col items-center justify-center gap-3 px-6 text-center">
                    <p className="text-[13.5px] text-zinc-500 dark:text-zinc-400">
                      当前筛选条件下没有匹配的词条。
                    </p>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setQuery("");
                        setQuickFilter("all");
                      }}
                    >
                      清空筛选
                    </Button>
                  </div>
                ) : (
                  <div
                    className={cn(
                      "grid grid-cols-1 divide-y sm:divide-y-0 divide-black/[0.045] dark:divide-white/[0.06]",
                      openCategory
                        ? "sm:grid-cols-2 xl:grid-cols-3 min-[2000px]:grid-cols-4"
                        : "sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
                    )}
                  >
                    {drawerTerms.map((term) => {
                      const meta = getMeta(term.category, categoryMeta);
                      return (
                        <button
                          key={term.slug}
                          type="button"
                          onClick={() => handleOpenTerm(term)}
                          className="group text-left flex flex-col justify-between gap-1.5 p-3.5 border-b border-r border-black/[0.045] dark:border-white/[0.06] hover:bg-black/[0.025] dark:hover:bg-white/[0.035] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-500/40"
                        >
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0 flex flex-col gap-0.5">
                                <h3 className="text-[14px] font-semibold tracking-tight text-zinc-900 dark:text-zinc-100 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                                  {term.title}
                                </h3>
                                <span className="font-mono text-[10.5px] text-zinc-400 dark:text-zinc-500">
                                  #{term.slug}
                                </span>
                              </div>
                              <ArrowUpRight className="size-3.5 text-zinc-300 dark:text-zinc-600 group-hover:text-emerald-500 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0 mt-0.5" />
                            </div>

                            {term.plainDefinition && (
                              <p className="mt-1.5 text-[12px] leading-[1.6] text-zinc-500 dark:text-zinc-400 line-clamp-2">
                                {term.plainDefinition}
                              </p>
                            )}
                          </div>

                          <div className="flex items-center justify-between gap-2 text-[10.5px] text-zinc-400 dark:text-zinc-500 pt-0.5">
                            <div className="min-w-0">
                              {!openCategory && (
                                <span className="inline-flex items-center gap-1.5 truncate">
                                  <span
                                    className="w-1.5 h-1.5 rounded-full shrink-0"
                                    style={{ backgroundColor: meta.hex }}
                                  />
                                  <span className="truncate">{meta.label}</span>
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-2 shrink-0 font-mono tabular-nums">
                              {term.hasContent && (
                                <span className="inline-flex items-center gap-0.5 font-sans font-medium text-emerald-600/85 dark:text-emerald-400/85">
                                  <BookOpen className="size-3" />
                                  详解
                                </span>
                              )}
                              {term.backlinkCount > 0 && (
                                <span
                                  title={`被 ${term.backlinkCount} 篇文章引用`}
                                  className="inline-flex items-center gap-0.5"
                                >
                                  <FileText className="size-3" />
                                  {term.backlinkCount}
                                </span>
                              )}
                              {term.crossRefCount > 0 && (
                                <span
                                  title={`关联 ${term.crossRefCount} 个词条`}
                                  className="inline-flex items-center gap-0.5"
                                >
                                  <Link2 className="size-3" />
                                  {term.crossRefCount}
                                </span>
                              )}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
            )
          }
        />
      </section>
    </div>
  );
}

function FolderFrontInfo({
  index,
  label,
  totalCount,
  detailedCount,
  citedCount,
  matchCount,
  isOpen
}: {
  index: number;
  label: string;
  totalCount: number;
  detailedCount: number;
  citedCount: number;
  matchCount: number | null;
  isOpen: boolean;
}) {
  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <span
          className={cn(
            "font-mono text-[10.5px] font-semibold tracking-[0.14em] tabular-nums transition-colors duration-300",
            isOpen
              ? "text-white/90 [text-shadow:0_1px_2px_rgba(0,0,0,0.4)]"
              : "text-zinc-700/80 dark:text-white/80 [text-shadow:0_1px_6px_rgba(255,255,255,0.8)] dark:[text-shadow:0_1px_2px_rgba(0,0,0,0.45)]"
          )}
        >
          {pad2(index)}
        </span>

        {matchCount !== null && matchCount > 0 ? (
          <span className="px-1.5 py-0.5 rounded-full bg-emerald-500/95 text-white font-mono text-[9.5px] font-semibold shadow-xs tabular-nums">
            命中 {matchCount}
          </span>
        ) : isOpen ? (
          <span className="px-1.5 py-0.5 rounded-full bg-white/25 backdrop-blur-sm text-white font-mono text-[9px] uppercase tracking-wider">
            Open
          </span>
        ) : null}
      </div>

      <div className="flex flex-col gap-0.5">
        <span
          className={cn(
            "text-[16px] font-bold tracking-tight leading-tight truncate transition-colors duration-300",
            isOpen
              ? "text-white [text-shadow:0_1px_4px_rgba(0,0,0,0.42)]"
              : "text-zinc-900/92 dark:text-white/95 [text-shadow:0_1px_10px_rgba(255,255,255,0.85)] dark:[text-shadow:0_1px_4px_rgba(0,0,0,0.5)]"
          )}
        >
          {label}
        </span>
        <div
          className={cn(
            "flex items-center gap-1.5 font-mono text-[10px] tabular-nums transition-colors duration-300",
            isOpen
              ? "text-white/90 [text-shadow:0_1px_2px_rgba(0,0,0,0.35)]"
              : "text-zinc-700/85 dark:text-white/80 [text-shadow:0_1px_8px_rgba(255,255,255,0.85)] dark:[text-shadow:0_1px_2px_rgba(0,0,0,0.45)]"
          )}
        >
          <span>{totalCount} 词条</span>
          {detailedCount > 0 && (
            <>
              <span aria-hidden>&middot;</span>
              <span>{detailedCount} 详解</span>
            </>
          )}
          {citedCount > 0 && (
            <>
              <span aria-hidden>&middot;</span>
              <span>{citedCount} 引用</span>
            </>
          )}
        </div>
      </div>
    </>
  );
}

function MiniTermPaper({
  term,
  accent
}: {
  term: TermSummary;
  accent: string;
}) {
  return (
    <div className="h-full w-full flex flex-col justify-between p-2.5 box-border text-left text-zinc-900 dark:text-zinc-100">
      <div className="flex flex-col gap-1 min-h-0">
        <div
          className="h-[2px] w-6 rounded-full mb-0.5"
          style={{ backgroundColor: accent }}
        />
        <span className="text-[10.5px] font-bold leading-tight line-clamp-2 tracking-tight">
          {term.title}
        </span>
        <span className="font-mono text-[8.5px] truncate text-zinc-400">
          #{term.slug}
        </span>
        {term.plainDefinition && (
          <p className="mt-0.5 text-[8.5px] leading-[1.4] line-clamp-4 text-zinc-500 dark:text-zinc-400">
            {term.plainDefinition}
          </p>
        )}
      </div>

      <div className="flex items-center justify-between pt-1 border-t border-black/[0.06] dark:border-white/[0.08] font-mono text-[8px] text-zinc-400">
        <span>{term.hasContent ? "详解" : "速查"}</span>
        {term.backlinkCount > 0 && <span>引 {term.backlinkCount}</span>}
      </div>
    </div>
  );
}
