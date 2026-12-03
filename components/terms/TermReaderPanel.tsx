"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Spinner } from "@heliannuuthus/ui";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  ExternalLink,
  FileText,
  Link2,
  SquarePen,
  X
} from "lucide-react";
import HtmlContent from "@/components/mdx/html-content";
import ProseWrapper from "@/components/ProseWrapper";
import dayjs from "@/lib/dayjs";
import type { CategoryMeta } from "@/lib/category-meta";
import type { TermBacklink, TermSummary } from "@/lib/terms";

export interface TermDetailPayload {
  slug: string;
  title: string;
  category: string;
  aliases?: string[];
  sourceFile: string;
  hasContent: boolean;
  definitionHtml?: string;
  contentHtml?: string;
  backlinks: TermBacklink[];
  linked: {
    slug: string;
    title: string;
    category: string;
    plainDefinition: string;
  }[];
  siblings: {
    slug: string;
    title: string;
    category: string;
  }[];
  prev: { slug: string; title: string } | null;
  next: { slug: string; title: string } | null;
}

const GITHUB_EDIT_BASE =
  "https://github.com/heliannuuthus/heliannuuthus.github.io/edit/main/terminologies";

const payloadCache = new Map<string, TermDetailPayload>();

interface TermReaderPanelProps {
  term: TermSummary;
  categoryMeta: Record<string, CategoryMeta>;
  onBackToList: () => void;
  onCloseAll: () => void;
  onNavigateSlug: (slug: string) => void;
}

export default function TermReaderPanel({
  term,
  categoryMeta,
  onBackToList,
  onCloseAll,
  onNavigateSlug
}: TermReaderPanelProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [payload, setPayload] = useState<TermDetailPayload | null>(
    () => payloadCache.get(term.slug) ?? null
  );
  const [loading, setLoading] = useState(() => !payloadCache.has(term.slug));

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0, behavior: "auto" });

    const cached = payloadCache.get(term.slug);
    if (cached) {
      setPayload(cached);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setPayload(null);

    fetch(`/terms-data/${encodeURIComponent(term.slug)}.json`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<TermDetailPayload>;
      })
      .then((data) => {
        payloadCache.set(term.slug, data);
        if (!cancelled) {
          setPayload(data);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [term.slug]);

  const meta = categoryMeta[term.category] ?? {
    label: term.category,
    color: [161, 161, 170] as [number, number, number],
    hex: "#a1a1aa"
  };

  const activeData = payload && payload.slug === term.slug ? payload : null;
  const editUrl = `${GITHUB_EDIT_BASE}/${term.sourceFile}`;

  return (
    <div
      key={term.slug}
      className="relative surface-overlay rounded-[24px] h-full flex flex-col overflow-hidden"
    >
      <div
        aria-hidden
        className="absolute inset-x-10 top-0 h-px pointer-events-none"
        style={{
          background: `linear-gradient(to right, transparent, ${meta.hex}90, transparent)`
        }}
      />

      {/* Sticky Top Action Bar */}
      <div className="px-4 sm:px-6 py-3.5 border-b border-black/[0.05] dark:border-white/[0.06] flex flex-wrap items-center justify-between gap-2.5 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onBackToList}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-black/[0.04] dark:bg-white/[0.06] hover:bg-black/[0.07] dark:hover:bg-white/[0.1] text-[12px] font-medium text-zinc-700 dark:text-zinc-200 transition-colors cursor-pointer shrink-0"
          >
            <ArrowLeft className="size-3.5" />
            返回列表
          </button>

          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{ backgroundColor: meta.hex }}
            />
            <span className="font-semibold text-zinc-700 dark:text-zinc-200">
              {meta.label}
            </span>
            <span aria-hidden>&middot;</span>
            <span className="truncate">#{term.slug}</span>
          </span>

          {term.hasContent && (
            <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400 shrink-0">
              <BookOpen className="size-3" />
              详解
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0 text-[11.5px]">
          <Link
            href={`/terms/${term.slug}`}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-zinc-500 dark:text-zinc-400 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-colors"
          >
            <ExternalLink className="size-3" />
            独立页
          </Link>
          <a
            href={editUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded-lg text-zinc-500 dark:text-zinc-400 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-colors"
          >
            <SquarePen className="size-3" />
            编辑 {term.sourceFile}
          </a>
          <button
            type="button"
            onClick={onCloseAll}
            aria-label="收起侧栏"
            className="inline-flex items-center justify-center size-7 rounded-lg text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-black/[0.05] dark:hover:bg-white/[0.08] transition-colors cursor-pointer"
          >
            <X className="size-3.5" />
          </button>
        </div>
      </div>

      {/* Scrollable Term Content */}
      <div
        ref={scrollRef}
        className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 sm:px-8 py-5 sm:py-7"
      >
        <div className="max-w-4xl mx-auto w-full flex flex-col gap-5">
        <header className="flex flex-col gap-2.5 pb-4 border-b border-black/[0.05] dark:border-white/[0.06]">
          <div>
            <h2 className="text-2xl sm:text-[26px] font-bold tracking-tight leading-snug text-zinc-950 dark:text-white">
              {term.title}
            </h2>
            {term.aliases && term.aliases.length > 0 && (
              <p className="mt-1 text-[12.5px] italic text-zinc-400 dark:text-zinc-500">
                亦称：{term.aliases.join(" / ")}
              </p>
            )}
          </div>

          {activeData?.definitionHtml ? (
            <div className="mt-0.5 pl-4 border-l-2 border-emerald-500/45 dark:border-emerald-400/40 text-[14.5px] leading-[1.8] text-zinc-700 dark:text-zinc-200 [&_p]:my-0">
              <HtmlContent
                key={`${term.slug}-def`}
                html={activeData.definitionHtml}
              />
            </div>
          ) : term.plainDefinition ? (
            <p className="mt-0.5 pl-4 border-l-2 border-emerald-500/45 dark:border-emerald-400/40 text-[14.5px] leading-[1.8] text-zinc-700 dark:text-zinc-200">
              {term.plainDefinition}
            </p>
          ) : null}
        </header>

        {loading ? (
          <div className="py-12 flex items-center justify-center gap-2.5 text-[13px] text-zinc-400">
            <Spinner size="sm" />
            <span>加载词条正文…</span>
          </div>
        ) : activeData?.contentHtml ? (
          <ProseWrapper>
            <HtmlContent
              key={`${term.slug}-body`}
              html={activeData.contentHtml}
            />
          </ProseWrapper>
        ) : (
          <div className="rounded-2xl px-5 py-4 bg-black/[0.025] dark:bg-white/[0.03] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[13px] text-zinc-500 dark:text-zinc-400">
            <span>这是一个速查词条，暂未展开详细笔记。</span>
            <a
              href={editUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-emerald-600 dark:text-emerald-400 hover:underline shrink-0"
            >
              去 GitHub 补充
              <ArrowUpRight className="size-3.5" />
            </a>
          </div>
        )}

        {activeData && activeData.backlinks.length > 0 && (
          <section className="flex flex-col gap-2.5 pt-4 border-t border-black/[0.05] dark:border-white/[0.06]">
            <div className="flex items-center gap-2 text-[11.5px] font-mono font-semibold uppercase tracking-[0.14em] text-zinc-400 dark:text-zinc-500">
              <FileText className="size-3.5 text-emerald-600 dark:text-emerald-400" />
              引用此词条的文章 ({activeData.backlinks.length})
            </div>
            <div className="flex flex-col gap-1.5">
              {activeData.backlinks.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="group flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 bg-black/[0.025] dark:bg-white/[0.035] hover:bg-black/[0.05] dark:hover:bg-white/[0.06] transition-colors"
                >
                  <div className="min-w-0 flex items-center gap-2">
                    <span className="font-mono text-[10px] uppercase px-1.5 py-0.5 rounded bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 shrink-0">
                      {item.kind}
                    </span>
                    <span className="text-[13.5px] font-medium text-zinc-800 dark:text-zinc-100 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 truncate transition-colors">
                      {item.title}
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1.5 shrink-0 font-mono text-[11px] text-zinc-400 tabular-nums">
                    {dayjs(item.date).format("YYYY-MM-DD")}
                    <ArrowUpRight className="size-3.5 opacity-60 group-hover:opacity-100 group-hover:text-emerald-500" />
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}

        {activeData &&
          (activeData.linked.length > 0 || activeData.siblings.length > 0) && (
            <section className="flex flex-col gap-3.5 pt-4 border-t border-black/[0.05] dark:border-white/[0.06]">
              {activeData.linked.length > 0 && (
                <div className="flex flex-col gap-2">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[11.5px] font-semibold uppercase tracking-[0.14em] text-zinc-400 dark:text-zinc-500">
                    <Link2 className="size-3.5" />
                    直接关联词条
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {activeData.linked.map((rt) => {
                      const rtMeta = categoryMeta[rt.category] ?? {
                        label: rt.category,
                        hex: "#a1a1aa"
                      };
                      return (
                        <button
                          key={rt.slug}
                          type="button"
                          onClick={() => onNavigateSlug(rt.slug)}
                          className="group text-left rounded-xl px-3.5 py-2.5 bg-black/[0.025] dark:bg-white/[0.035] hover:bg-black/[0.05] dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 min-w-0">
                              <span
                                className="w-1.5 h-1.5 rounded-full shrink-0"
                                style={{ backgroundColor: rtMeta.hex }}
                              />
                              <span className="text-[13px] font-semibold text-zinc-800 dark:text-zinc-100 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 truncate transition-colors">
                                {rt.title}
                              </span>
                            </span>
                            <ArrowUpRight className="size-3 text-zinc-400 group-hover:text-emerald-500 shrink-0" />
                          </div>
                          {rt.plainDefinition && (
                            <p className="mt-1 text-[11.5px] text-zinc-500 dark:text-zinc-400 line-clamp-1">
                              {rt.plainDefinition}
                            </p>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {activeData.siblings.length > 0 && (
                <div className="flex flex-col gap-2">
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-400 dark:text-zinc-500">
                    同文件夹 &middot; {meta.label}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {activeData.siblings.map((rt) => (
                      <button
                        key={rt.slug}
                        type="button"
                        onClick={() => onNavigateSlug(rt.slug)}
                        className="px-2.5 py-1 rounded-lg bg-black/[0.035] dark:bg-white/[0.05] text-[12px] font-medium text-zinc-600 dark:text-zinc-300 hover:bg-emerald-500/12 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors cursor-pointer"
                      >
                        {rt.title}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}
        </div>
      </div>

      {/* Sticky Prev / Next Footer */}
      {activeData && (activeData.prev || activeData.next) && (
        <div className="px-4 sm:px-6 py-2.5 border-t border-black/[0.05] dark:border-white/[0.06] grid grid-cols-2 gap-3 shrink-0 bg-black/[0.015] dark:bg-white/[0.015]">
          {activeData.prev ? (
            <button
              type="button"
              onClick={() => onNavigateSlug(activeData.prev!.slug)}
              className="group text-left rounded-xl px-3 py-1.5 hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-colors cursor-pointer min-w-0"
            >
              <span className="inline-flex items-center gap-1 text-[10.5px] text-zinc-400">
                <ArrowLeft className="size-3" />
                上一词条
              </span>
              <div className="text-[13px] font-semibold text-zinc-800 dark:text-zinc-100 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 truncate">
                {activeData.prev.title}
              </div>
            </button>
          ) : (
            <div />
          )}

          {activeData.next && (
            <button
              type="button"
              onClick={() => onNavigateSlug(activeData.next!.slug)}
              className="group text-right rounded-xl px-3 py-1.5 hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-colors cursor-pointer min-w-0"
            >
              <span className="inline-flex items-center justify-end gap-1 text-[10.5px] text-zinc-400 w-full">
                下一词条
                <ArrowRight className="size-3" />
              </span>
              <div className="text-[13px] font-semibold text-zinc-800 dark:text-zinc-100 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 truncate">
                {activeData.next.title}
              </div>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
