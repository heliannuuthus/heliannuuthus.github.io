"use client";

import {
  Button,
  Command,
  type CommandGroup,
  Kbd,
  Spinner,
  Tag,
  Tooltip
} from "@heliannuuthus/ui";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Compass,
  Feather,
  FileText,
  Home,
  Search,
  SearchX
} from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";

import { type SearchIndexData, searchCommandFilter } from "@/lib/search";

let cachedIndex: SearchIndexData | null = null;
let inflightRequest: Promise<SearchIndexData> | null = null;

function loadSearchIndex(): Promise<SearchIndexData> {
  if (cachedIndex) return Promise.resolve(cachedIndex);
  if (!inflightRequest) {
    inflightRequest = fetch("/search-index.json")
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<SearchIndexData>;
      })
      .then((data) => {
        cachedIndex = data;
        return data;
      })
      .finally(() => {
        inflightRequest = null;
      });
  }
  return inflightRequest;
}

export default function SearchDialog() {
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState<SearchIndexData | null>(cachedIndex);
  const [loading, setLoading] = useState(false);
  const [isMac, setIsMac] = useState(true);

  useEffect(() => {
    setIsMac(/Mac|iPhone|iPad|iPod/i.test(navigator.platform));
  }, []);

  const ensureIndex = useCallback(() => {
    if (cachedIndex) {
      setIndex((prev) => prev ?? cachedIndex);
      return;
    }
    setLoading(true);
    loadSearchIndex()
      .then((data) => setIndex(data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (open) ensureIndex();
  }, [open, ensureIndex]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((prev) => !prev);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const navigateTo = useCallback(
    (href: string) => {
      setOpen(false);
      router.push(href);
    },
    [router]
  );

  const navigateToTerm = useCallback(
    (slug: string) => {
      setOpen(false);
      const encoded = encodeURIComponent(slug);
      if (pathname === "/terms") {
        window.location.hash = encoded;
      } else {
        router.push(`/terms/${encoded}`);
      }
    },
    [pathname, router]
  );

  const openExternal = useCallback((url: string) => {
    setOpen(false);
    window.open(url, "_blank", "noopener,noreferrer");
  }, []);

  const groups = useMemo<CommandGroup[]>(() => {
    const result: CommandGroup[] = [];

    if (index && index.posts.length > 0) {
      result.push({
        heading: "博客文章",
        options: index.posts.map((post) => ({
          value: `post:${post.slug}`,
          keywords: [
            post.title,
            post.slug,
            ...post.tags,
            post.date,
            post.description
          ],
          icon: (
            <FileText className="size-4 text-emerald-600 dark:text-emerald-400" />
          ),
          label: (
            <span className="flex min-w-0 flex-1 flex-col gap-0.5 text-left">
              <span className="flex items-center gap-2 min-w-0">
                <span className="truncate font-medium text-zinc-900 dark:text-zinc-100">
                  {post.title}
                </span>
                {post.draft && (
                  <Tag type="warning" className="h-4 px-1.5 text-[10px]">
                    Draft
                  </Tag>
                )}
              </span>
              {post.description && (
                <span className="truncate text-xs font-normal text-zinc-500 dark:text-zinc-400">
                  {post.description}
                </span>
              )}
            </span>
          ),
          shortcut: (
            <span className="font-mono text-[11px] tracking-normal tabular-nums text-zinc-400 dark:text-zinc-500">
              {post.date.slice(0, 7)}
            </span>
          ),
          onSelect: () => navigateTo(`/blog/${post.slug}`)
        }))
      });
    }

    if (index && index.essays.length > 0) {
      result.push({
        heading: "随笔手记",
        options: index.essays.map((essay) => ({
          value: `essay:${essay.slug}`,
          keywords: [essay.dateLabel, essay.slug, essay.date, essay.excerpt],
          icon: (
            <Feather className="size-4 text-amber-500 dark:text-amber-400" />
          ),
          label: (
            <span className="flex min-w-0 flex-1 flex-col gap-0.5 text-left">
              <span className="truncate font-medium text-zinc-900 dark:text-zinc-100">
                {essay.dateLabel}
              </span>
              {essay.excerpt && (
                <span className="truncate text-xs font-normal text-zinc-500 dark:text-zinc-400">
                  {essay.excerpt}
                </span>
              )}
            </span>
          ),
          shortcut: <ArrowRight className="size-3.5" />,
          onSelect: () => navigateTo(`/essay/${essay.slug}`)
        }))
      });
    }

    if (index && index.terms.length > 0) {
      result.push({
        heading: "术语词典",
        options: index.terms.map((term) => ({
          value: `term:${term.slug}`,
          keywords: [
            term.title,
            term.slug,
            term.categoryLabel,
            ...term.aliases,
            term.definition
          ],
          icon: <BookOpen className="size-4 text-sky-600 dark:text-sky-400" />,
          label: (
            <span className="flex min-w-0 flex-1 flex-col gap-0.5 text-left">
              <span className="flex items-center gap-2 min-w-0">
                <span className="truncate font-medium text-zinc-900 dark:text-zinc-100">
                  {term.title}
                </span>
                <span className="shrink-0 rounded-md bg-zinc-100 dark:bg-zinc-800 px-1.5 py-0.5 text-[10px] font-medium text-zinc-500 dark:text-zinc-400">
                  {term.categoryLabel}
                </span>
              </span>
              {term.definition && (
                <span className="truncate text-xs font-normal text-zinc-500 dark:text-zinc-400">
                  {term.definition}
                </span>
              )}
            </span>
          ),
          shortcut: <ArrowRight className="size-3.5" />,
          onSelect: () => navigateToTerm(term.slug)
        }))
      });
    }

    result.push({
      heading: "页面导航",
      options: [
        {
          value: "nav:home",
          keywords: ["首页", "home", "index", "about"],
          icon: <Home className="size-4 text-zinc-500" />,
          label: "首页",
          shortcut: <ArrowRight className="size-3.5" />,
          onSelect: () => navigateTo("/")
        },
        {
          value: "nav:blog",
          keywords: ["博客", "文章列表", "blog", "posts"],
          icon: <Compass className="size-4 text-zinc-500" />,
          label: "博客文章列表",
          shortcut: <ArrowRight className="size-3.5" />,
          onSelect: () => navigateTo("/blog")
        },
        {
          value: "nav:essay",
          keywords: ["随笔", "手记", "essay", "journal"],
          icon: <Feather className="size-4 text-zinc-500" />,
          label: "随笔手记",
          shortcut: <ArrowRight className="size-3.5" />,
          onSelect: () => navigateTo("/essay")
        },
        {
          value: "nav:terms",
          keywords: ["词典", "术语", "terms", "glossary", "terminology"],
          icon: <BookOpen className="size-4 text-zinc-500" />,
          label: "术语词典",
          shortcut: <ArrowRight className="size-3.5" />,
          onSelect: () => navigateTo("/terms")
        },
        {
          value: "nav:github",
          keywords: ["github", "源码", "heliannuuthus"],
          icon: <ArrowUpRight className="size-4 text-zinc-500" />,
          label: "GitHub · @heliannuuthus",
          shortcut: <ArrowUpRight className="size-3.5" />,
          onSelect: () => openExternal("https://github.com/heliannuuthus")
        }
      ]
    });

    return result;
  }, [index, navigateTo, navigateToTerm, openExternal]);

  return (
    <>
      <Tooltip
        delay={{ open: 150 }}
        placement="bottom"
        content={
          <span className="inline-flex items-center gap-1.5">
            <span>站内搜索</span>
            <Kbd>{isMac ? "⌘K" : "Ctrl K"}</Kbd>
          </span>
        }
      >
        <Button
          variant="ghost"
          size="icon-sm"
          className="rounded-full size-8 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200"
          aria-label="站内搜索"
          onMouseEnter={ensureIndex}
          onFocus={ensureIndex}
          onClick={() => setOpen(true)}
        >
          <Search className="size-[18px]" />
        </Button>
      </Tooltip>

      <Command
        filter={searchCommandFilter}
        className="bg-transparent rounded-2xl [&_[data-slot=command-list]]:max-h-[min(60vh,24rem)] [&_[data-slot=command-item]]:py-2.5"
        dialog={{
          open,
          onOpenChange: setOpen,
          closable: false,
          title: "站内搜索",
          description: "搜索博客文章、随笔手记与术语词典",
          classes: {
            content:
              "p-2 gap-0 surface-overlay rounded-3xl [&_[data-slot=dialog-header]]:sr-only"
          },
          styles: {
            content: {
              width: "min(92vw, 620px)",
              maxWidth: "min(92vw, 620px)"
            }
          },
          footer: (
            <div className="flex w-full items-center justify-between border-t border-zinc-200/60 dark:border-zinc-800 px-3 pt-2.5 pb-1 text-[11px] text-zinc-400 dark:text-zinc-500">
              <span className="inline-flex items-center gap-3">
                <span className="inline-flex items-center gap-1">
                  <Kbd className="h-4 min-w-4 px-1 text-[10px]">↑↓</Kbd>
                  选择
                </span>
                <span className="inline-flex items-center gap-1">
                  <Kbd className="h-4 min-w-4 px-1 text-[10px]">↵</Kbd>
                  打开
                </span>
                <span className="inline-flex items-center gap-1">
                  <Kbd className="h-4 min-w-4 px-1 text-[10px]">Esc</Kbd>
                  关闭
                </span>
              </span>
              {index && (
                <span className="font-mono text-[10px] tabular-nums">
                  {index.posts.length} 篇文章 · {index.terms.length} 个词条
                </span>
              )}
            </div>
          )
        }}
        empty={
          loading && !index ? (
            <span className="inline-flex items-center gap-2 text-zinc-400">
              <Spinner size="sm" />
              正在加载搜索索引…
            </span>
          ) : (
            <span className="inline-flex items-center gap-2 text-zinc-400">
              <SearchX className="size-4" />
              未找到匹配的文章、随笔或词条
            </span>
          )
        }
        groups={groups}
        input={{
          placeholder: "搜索文章标题、标签、随笔或术语词条…",
          autoFocus: true
        }}
      />
    </>
  );
}
