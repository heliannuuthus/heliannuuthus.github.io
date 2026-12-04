import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  FileText,
  Link2,
  SquarePen
} from "lucide-react";
import HtmlContent from "@/components/mdx/html-content";
import ProseWrapper from "@/components/ProseWrapper";
import TableOfContents from "@/components/Toc";
import { buildCategoryMeta } from "@/lib/category-meta";
import { cn } from "@/lib/cn";
import { compileMarkdown, compileToHtml, type CompiledMarkdown } from "@/lib/compile-mdx";
import dayjs from "@/lib/dayjs";
import {
  getAllTermSlugs,
  getCategoryLabels,
  getDomainNeighbors,
  getRelatedTerms,
  getTermBacklinks,
  getTermBySlug,
  getTermCategories
} from "@/lib/terms";

interface Props {
  params: Promise<{ slug: string }>;
}

const GITHUB_EDIT_BASE =
  "https://github.com/heliannuuthus/heliannuuthus.github.io/edit/main/terminologies";

async function renderBlock(
  markdown: string,
  src: string
): Promise<string | undefined> {
  try {
    return await compileToHtml(markdown, { source: src, stripTruncate: false });
  } catch (e) {
    console.warn(
      `\x1b[33m⚠ [term]\x1b[0m Failed to compile content — ${src}`,
      e
    );
    return undefined;
  }
}

async function renderContent(
  markdown: string,
  src: string
): Promise<CompiledMarkdown | undefined> {
  try {
    return await compileMarkdown(markdown, { source: src, stripTruncate: false });
  } catch (e) {
    console.warn(
      `\x1b[33m⚠ [term]\x1b[0m Failed to compile content — ${src}`,
      e
    );
    return undefined;
  }
}

export async function generateStaticParams() {
  return getAllTermSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const term = getTermBySlug(decodeURIComponent(slug));
  if (!term) return {};
  return {
    title: term.title,
    description: term.plainDefinition || `${term.title} — 技术术语词条`
  };
}

export default async function TermDetailPage({ params }: Props) {
  const { slug } = await params;
  const term = getTermBySlug(decodeURIComponent(slug));
  if (!term) notFound();

  const categoryMeta = buildCategoryMeta(
    getTermCategories(),
    getCategoryLabels()
  );
  const meta = categoryMeta[term.category] ?? {
    label: term.category,
    color: [161, 161, 170] as [number, number, number],
    hex: "#a1a1aa"
  };

  const src = `terminologies/${term.sourceFile}#${term.slug}`;
  const [definitionHtml, compiledContent] = await Promise.all([
    term.definition ? renderBlock(term.definition, src) : undefined,
    term.content ? renderContent(term.content, src) : undefined
  ]);
  const contentHtml = compiledContent?.html;
  const toc = compiledContent?.toc ?? [];
  const backlinks = getTermBacklinks()[term.slug] ?? [];
  const { linked, siblings } = getRelatedTerms(term.slug);
  const { prev, next } = getDomainNeighbors(term.slug);
  const editUrl = `${GITHUB_EDIT_BASE}/${term.sourceFile}`;

  const hasSidebar =
    toc.length > 0 ||
    backlinks.length > 0 ||
    linked.length > 0 ||
    siblings.length > 0;

  return (
    <div
      className={cn(
        "mx-auto flex flex-col xl:flex-row gap-8 xl:gap-10 items-start",
        hasSidebar ? "max-w-[1140px]" : "max-w-3xl"
      )}
    >
      {/* Main Apple-Glass Reading Folio */}
      <article className="w-full min-w-0 flex-1 flex flex-col gap-7">
        {/* Top breadcrumb */}
        <div className="flex items-center justify-between gap-4">
          <Link
            href={`/terms?category=${encodeURIComponent(term.category)}`}
            className="inline-flex items-center gap-1.5 text-[13.5px] text-zinc-500 dark:text-zinc-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
          >
            <ArrowLeft className="size-3.5" />
            返回术语词典
          </Link>

          <Link
            href={`/terms?category=${encodeURIComponent(term.category)}`}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full surface text-[12px] font-medium text-zinc-600 dark:text-zinc-300 hover:surface-raised transition-all"
          >
            <span
              className="w-1.5 h-1.5 rounded-full shrink-0"
              style={{ backgroundColor: meta.hex }}
            />
            {meta.label}
          </Link>
        </div>

        {/* Sleek Glass Folio Header */}
        <header className="relative surface rounded-[24px] overflow-hidden">
          <div
            aria-hidden
            className="absolute inset-x-10 top-0 h-px"
            style={{
              background: `linear-gradient(to right, transparent, ${meta.hex}85, transparent)`
            }}
          />

          <div className="px-6 sm:px-9 py-7 sm:py-8 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2.5 flex-wrap">
                <span className="font-mono text-[11.5px] px-2 py-0.5 rounded-md bg-black/[0.045] dark:bg-white/[0.07] text-zinc-500 dark:text-zinc-400">
                  #{term.slug}
                </span>
                {term.hasContent ? (
                  <span className="inline-flex items-center gap-1 text-[11.5px] font-medium text-emerald-600 dark:text-emerald-400">
                    <BookOpen className="size-3" />
                    详解词条
                  </span>
                ) : (
                  <span className="text-[11.5px] text-zinc-400 dark:text-zinc-500">
                    速查词条
                  </span>
                )}
              </div>

              <a
                href={editUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[12px] text-zinc-400 dark:text-zinc-500 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
              >
                <SquarePen className="size-3.5" />
                编辑 {term.sourceFile}
              </a>
            </div>

            <div className="flex flex-col gap-1.5">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight leading-snug text-zinc-950 dark:text-white">
                {term.title}
              </h1>

              {term.aliases && term.aliases.length > 0 && (
                <p className="text-[13px] italic text-zinc-400 dark:text-zinc-500">
                  亦称：{term.aliases.join(" / ")}
                </p>
              )}
            </div>

            {definitionHtml && (
              <div className="mt-1 pl-4 border-l-2 border-emerald-500/45 dark:border-emerald-400/40 text-[15px] leading-[1.82] text-zinc-700 dark:text-zinc-200 [&_p]:my-0">
                <HtmlContent html={definitionHtml} />
              </div>
            )}
          </div>
        </header>

        {/* Full MDX body */}
        {contentHtml ? (
          <ProseWrapper>
            <HtmlContent html={contentHtml} />
          </ProseWrapper>
        ) : (
          <div className="surface rounded-2xl px-6 py-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-[13.5px] text-zinc-500 dark:text-zinc-400">
            <p>这是一个速查词条，暂未展开详细笔记。</p>
            <a
              href={editUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-[13px] font-medium text-emerald-600 dark:text-emerald-400 hover:underline shrink-0"
            >
              在 GitHub 补充详解
              <ArrowUpRight className="size-3.5" />
            </a>
          </div>
        )}

        {/* Prev / Next within same domain */}
        {(prev || next) && (
          <nav
            aria-label="同领域前后词条"
            className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-4 border-t border-black/[0.06] dark:border-white/[0.08]"
          >
            {prev ? (
              <Link
                href={`/terms/${encodeURIComponent(prev.slug)}`}
                className="group surface rounded-2xl px-5 py-3.5 flex flex-col gap-0.5 transition-all hover:surface-raised hover:-translate-y-0.5"
              >
                <span className="inline-flex items-center gap-1 text-[11.5px] text-zinc-400 dark:text-zinc-500">
                  <ArrowLeft className="size-3" />
                  上一词条
                </span>
                <span className="text-[14.5px] font-semibold text-zinc-800 dark:text-zinc-100 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors truncate">
                  {prev.title}
                </span>
              </Link>
            ) : (
              <div />
            )}

            {next && (
              <Link
                href={`/terms/${encodeURIComponent(next.slug)}`}
                className="group surface rounded-2xl px-5 py-3.5 flex flex-col items-end text-right gap-0.5 transition-all hover:surface-raised hover:-translate-y-0.5"
              >
                <span className="inline-flex items-center gap-1 text-[11.5px] text-zinc-400 dark:text-zinc-500">
                  下一词条
                  <ArrowRight className="size-3" />
                </span>
                <span className="text-[14.5px] font-semibold text-zinc-800 dark:text-zinc-100 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors truncate max-w-full">
                  {next.title}
                </span>
              </Link>
            )}
          </nav>
        )}
      </article>

      {/* Right Margin: TOC + Frosted Glass Margin Slips */}
      {hasSidebar && (
        <aside className="w-full xl:w-[272px] shrink-0 flex flex-col gap-5 xl:sticky xl:top-24">
          {toc.length > 0 && (
            <div className="hidden xl:block">
              <TableOfContents items={toc} />
            </div>
          )}

          {/* Glass Margin Slip: Backlinks */}
          {backlinks.length > 0 && (
            <section className="relative surface rounded-2xl p-4.5 overflow-hidden">
              <div
                aria-hidden
                className="absolute inset-y-4 left-0 w-[2.5px] rounded-r-full bg-emerald-500/75"
              />
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-400 dark:text-zinc-500">
                  <FileText className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                  引用文章
                </span>
                <span className="font-mono text-[11px] text-zinc-400 dark:text-zinc-500 tabular-nums">
                  {backlinks.length}
                </span>
              </div>

              <ul className="flex flex-col gap-2">
                {backlinks.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="group block rounded-xl px-2.5 py-2 -mx-2.5 hover:bg-black/[0.03] dark:hover:bg-white/[0.04] transition-colors"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-[13px] font-medium leading-snug text-zinc-800 dark:text-zinc-100 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                          {item.title}
                        </span>
                        <ArrowUpRight className="size-3.5 text-zinc-300 dark:text-zinc-600 group-hover:text-emerald-500 shrink-0 mt-0.5" />
                      </div>
                      <span className="font-mono text-[10.5px] text-zinc-400 dark:text-zinc-500 tabular-nums">
                        {item.kind.toUpperCase()} &middot;{" "}
                        {dayjs(item.date).format("YYYY-MM-DD")}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Glass Margin Slip: Cross-refs & Siblings */}
          {(linked.length > 0 || siblings.length > 0) && (
            <section className="relative surface rounded-2xl p-4.5 overflow-hidden">
              <div
                aria-hidden
                className="absolute inset-y-4 left-0 w-[2.5px] rounded-r-full"
                style={{ backgroundColor: `${meta.hex}cc` }}
              />

              {linked.length > 0 && (
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-400 dark:text-zinc-500">
                      <Link2 className="size-3.5" />
                      关联词条
                    </span>
                    <span className="font-mono text-[11px] text-zinc-400 dark:text-zinc-500 tabular-nums">
                      {linked.length}
                    </span>
                  </div>

                  <ul className="flex flex-col gap-1">
                    {linked.map((rt) => {
                      const rtMeta = categoryMeta[rt.category] ?? {
                        label: rt.category,
                        hex: "#a1a1aa"
                      };
                      return (
                        <li key={rt.slug}>
                          <Link
                            href={`/terms/${encodeURIComponent(rt.slug)}`}
                            className="group block rounded-xl px-2.5 py-1.5 -mx-2.5 hover:bg-black/[0.03] dark:hover:bg-white/[0.04] transition-colors"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1.5 min-w-0">
                                <span
                                  className="w-1.5 h-1.5 rounded-full shrink-0"
                                  style={{ backgroundColor: rtMeta.hex }}
                                />
                                <span className="text-[13px] font-medium text-zinc-800 dark:text-zinc-100 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 truncate transition-colors">
                                  {rt.title}
                                </span>
                              </span>
                              <ArrowUpRight className="size-3 text-zinc-300 dark:text-zinc-600 group-hover:text-emerald-500 shrink-0" />
                            </div>
                            {rt.plainDefinition && (
                              <p className="mt-0.5 text-[11.5px] leading-relaxed text-zinc-400 dark:text-zinc-500 line-clamp-1">
                                {rt.plainDefinition}
                              </p>
                            )}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}

              {siblings.length > 0 && (
                <div
                  className={
                    linked.length > 0
                      ? "mt-3.5 pt-3.5 border-t border-black/[0.05] dark:border-white/[0.06]"
                      : ""
                  }
                >
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-400 dark:text-zinc-500">
                      同领域 · {meta.label}
                    </span>
                    <Link
                      href={`/terms?category=${encodeURIComponent(term.category)}`}
                      className="text-[11px] text-zinc-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
                    >
                      全部 &rarr;
                    </Link>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {siblings.map((rt) => (
                      <Link
                        key={rt.slug}
                        href={`/terms/${encodeURIComponent(rt.slug)}`}
                        className="inline-flex items-center px-2.5 py-1 rounded-lg bg-black/[0.035] dark:bg-white/[0.05] text-[12px] font-medium text-zinc-600 dark:text-zinc-300 hover:bg-emerald-500/10 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
                      >
                        {rt.title}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}
        </aside>
      )}
    </div>
  );
}
