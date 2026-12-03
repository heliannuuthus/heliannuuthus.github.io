import { NextResponse } from "next/server";

import { getBlogPosts, getEssayEntries } from "@/lib/content";
import dayjs from "@/lib/dayjs";
import type { SearchIndexData } from "@/lib/search";
import { stripMarkdown } from "@/lib/strip-markdown.mjs";
import { getAllTerms, getCategoryLabels } from "@/lib/terms";

export const dynamic = "force-static";

function cleanEssayExcerpt(content: string): string {
  const plain = (stripMarkdown(
    content.replace(/```[\s\S]*?```/g, " ").replace(/\\/g, " ")
  ) as string)
    .replace(/\s+/g, " ")
    .trim();

  if (!plain) return "";
  return plain.length > 96 ? `${plain.slice(0, 96)}...` : plain;
}

export function GET() {
  const categoryLabels = getCategoryLabels();

  const posts = getBlogPosts().map((post) => ({
    slug: post.slug,
    title: post.title,
    date: post.date,
    description: post.description ?? "",
    tags: post.tags,
    ...(post.draft ? { draft: true } : {})
  }));

  const essays = getEssayEntries().map((entry) => ({
    slug: entry.slug,
    date: entry.date,
    dateLabel: dayjs(entry.date).format("YYYY年M月D日"),
    excerpt: cleanEssayExcerpt(entry.content)
  }));

  const terms = getAllTerms().map((term) => ({
    slug: term.slug,
    title: term.title,
    category: term.category,
    categoryLabel: categoryLabels[term.category] || term.category,
    aliases: term.aliases ?? [],
    definition: term.definition
      ? (stripMarkdown(term.definition) as string)
      : ""
  }));

  const payload: SearchIndexData = {
    posts,
    essays,
    terms
  };

  return NextResponse.json(payload);
}
