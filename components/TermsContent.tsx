"use client";

import { Button, Dialog } from "@heliannuuthus/ui";
import type { Term } from "@heliannuuthus/unified/glossary";
import { SquarePen } from "lucide-react";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useState } from "react";

import HtmlContent from "@/components/mdx/html-content";
import type { CategoryMeta } from "@/lib/category-meta";

const TermsGalaxy = dynamic(() => import("./TermsGalaxy"), { ssr: false });

export interface RenderedTermMap {
  [slug: string]: { definition?: string; content?: string };
}

/* ── Category visuals (for overlay header accent) ── */

const FALLBACK_COLOR: [number, number, number] = [161, 161, 170];

function rgba([r, g, b]: [number, number, number], a = 1) {
  return `rgba(${r},${g},${b},${a})`;
}

function brighten(
  [r, g, b]: [number, number, number],
  k = 0.3
): [number, number, number] {
  return [
    Math.min(255, Math.round(r + (255 - r) * k)),
    Math.min(255, Math.round(g + (255 - g) * k)),
    Math.min(255, Math.round(b + (255 - b) * k))
  ];
}

function cm(cat: string, meta: Record<string, CategoryMeta>) {
  const m = meta[cat];
  if (!m) return { label: cat, color: FALLBACK_COLOR };
  return m;
}

/* ── Focus dialog ── */

function FocusDialog({
  term,
  renderedContent,
  relatedTerms,
  onClose,
  onNavigate,
  categoryMeta
}: {
  term: Term | null;
  renderedContent?: { definition?: string; content?: string };
  relatedTerms: Term[];
  onClose: () => void;
  onNavigate: (t: Term) => void;
  categoryMeta: Record<string, CategoryMeta>;
}) {
  const c = term ? cm(term.category, categoryMeta) : null;

  return (
    <Dialog
      open={term !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      classNames={{
        content:
          "p-0 gap-0 overflow-hidden rounded-2xl surface-overlay max-h-[85vh] flex flex-col"
      }}
      styles={{
        content: {
          width: "min(92vw, 672px)",
          maxWidth: "min(92vw, 672px)"
        }
      }}
    >
      {term && c && (
        <div key={term.slug} id={term.slug} className="flex flex-col min-h-0 max-h-[85vh]">
          <div
            className="h-1 shrink-0"
            style={{
              background: `linear-gradient(to right, ${rgba(c.color)}, ${rgba(brighten(c.color))})`
            }}
          />
          <div className="overflow-y-auto px-7 pt-5 pb-7">
            <div className="flex items-center gap-2 pr-10 mb-3">
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: rgba(c.color) }}
              />
              <span className="text-[11px] font-semibold uppercase tracking-widest text-zinc-400 dark:text-zinc-500">
                {c.label}
              </span>
            </div>

            <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50 leading-snug tracking-tight">
              {term.title}
            </h2>
            {term.aliases && term.aliases.length > 0 && (
              <p className="text-[12px] italic text-zinc-400 dark:text-zinc-500 mt-1">
                {term.aliases.join(", ")}
              </p>
            )}

            {renderedContent?.definition && (
              <div className="mt-5 pl-3 border-l-2 border-emerald-500/30 dark:border-emerald-400/20 text-[13.5px] leading-[1.8] text-zinc-600 dark:text-zinc-300 [&_p]:my-0">
                <HtmlContent
                  key={`${term.slug}-def`}
                  html={renderedContent.definition}
                />
              </div>
            )}

            {renderedContent?.content && (
              <div className="mt-4 text-[13.5px] leading-[1.8] text-zinc-700 dark:text-zinc-300">
                <HtmlContent
                  key={`${term.slug}-body`}
                  html={renderedContent.content}
                />
              </div>
            )}

            {relatedTerms.length > 0 && (
              <div className="mt-6 pt-4 border-t border-zinc-200/60 dark:border-zinc-700/40">
                <p className="text-[11px] font-semibold uppercase tracking-widest text-zinc-400 dark:text-zinc-500 mb-3">
                  相关术语
                </p>
                <div className="flex flex-wrap gap-2">
                  {relatedTerms.map((rt) => (
                    <Button
                      key={rt.slug}
                      size="sm"
                      variant="secondary"
                      onClick={() => onNavigate(rt)}
                      className="h-7 px-3 rounded-lg text-[12px] font-medium"
                    >
                      {rt.title}
                    </Button>
                  ))}
                </div>
              </div>
            )}

            <div className="flex items-center gap-3 mt-6 pt-4 border-t border-zinc-200/60 dark:border-zinc-700/40">
              <a
                href="https://github.com/heliannuuthus/heliannuuthus.github.io/edit/main/terminologies"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[12px] font-medium text-zinc-400 dark:text-zinc-500 hover:text-zinc-600 dark:hover:text-zinc-300 transition-colors"
              >
                <SquarePen className="w-3.5 h-3.5" />
                编辑词条
              </a>
            </div>
          </div>
        </div>
      )}
    </Dialog>
  );
}

/* ── Main ── */

export default function TermsContent({
  terms,
  rendered,
  categoryMeta
}: {
  terms: Term[];
  rendered: RenderedTermMap;
  categoryMeta: Record<string, CategoryMeta>;
}) {
  const [focusedTerm, setFocusedTerm] = useState<Term | null>(null);

  const relatedTerms = useMemo(() => {
    if (!focusedTerm) return [];
    return terms
      .filter(
        (t) =>
          t.category === focusedTerm.category && t.slug !== focusedTerm.slug
      )
      .slice(0, 8);
  }, [focusedTerm, terms]);

  useEffect(() => {
    const main = document.querySelector("main");
    if (main) main.classList.add("galaxy-main");
    return () => {
      if (main) main.classList.remove("galaxy-main");
    };
  }, []);

  const syncFromHash = useCallback(() => {
    const rawHash = window.location.hash.slice(1);
    if (!rawHash) return;
    const slug = decodeURIComponent(rawHash);
    const target = terms.find((t) => t.slug === slug);
    if (target) setFocusedTerm(target);
  }, [terms]);

  useEffect(() => {
    syncFromHash();
    window.addEventListener("hashchange", syncFromHash);
    return () => window.removeEventListener("hashchange", syncFromHash);
  }, [syncFromHash]);

  return (
    <>
      <TermsGalaxy
        terms={terms}
        categoryMeta={categoryMeta}
        matchingSlugs={null}
        selectedCategory={null}
        onSelectTerm={setFocusedTerm}
        onSelectCategory={() => {}}
      />

      <FocusDialog
        term={focusedTerm}
        renderedContent={focusedTerm ? rendered[focusedTerm.slug] : undefined}
        relatedTerms={relatedTerms}
        categoryMeta={categoryMeta}
        onClose={() => setFocusedTerm(null)}
        onNavigate={setFocusedTerm}
      />
    </>
  );
}
