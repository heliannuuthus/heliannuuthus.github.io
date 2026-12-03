import { NextResponse } from "next/server";
import { compileToHtml } from "@/lib/compile-mdx";
import {
  getAllTermSlugs,
  getDomainNeighbors,
  getRelatedTerms,
  getTermBacklinks,
  getTermBySlug
} from "@/lib/terms";
import { extractToc } from "@/lib/toc";

export const dynamic = "force-static";

export async function generateStaticParams() {
  return getAllTermSlugs().map((slug) => ({ file: `${slug}.json` }));
}

async function renderBlock(
  markdown: string,
  src: string
): Promise<string | undefined> {
  try {
    return await compileToHtml(markdown, { source: src });
  } catch (e) {
    console.warn(
      `\x1b[33m⚠ [term-json]\x1b[0m Failed to compile content — ${src}`,
      e
    );
    return undefined;
  }
}

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ file: string }> }
) {
  const { file } = await params;
  const slug = decodeURIComponent(file.replace(/\.json$/, ""));
  const term = getTermBySlug(slug);
  if (!term) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const src = `terminologies/${term.sourceFile}#${term.slug}`;
  const [definitionHtml, contentHtml] = await Promise.all([
    term.definition ? renderBlock(term.definition, src) : undefined,
    term.content ? renderBlock(term.content, src) : undefined
  ]);

  const toc = term.content ? extractToc(term.content) : [];
  const backlinks = getTermBacklinks()[term.slug] ?? [];
  const { linked, siblings } = getRelatedTerms(term.slug);
  const { prev, next } = getDomainNeighbors(term.slug);

  return NextResponse.json({
    slug: term.slug,
    title: term.title,
    category: term.category,
    aliases: term.aliases,
    sourceFile: term.sourceFile,
    hasContent: term.hasContent,
    definitionHtml,
    contentHtml,
    toc,
    backlinks,
    linked: linked.map((t) => ({
      slug: t.slug,
      title: t.title,
      category: t.category,
      plainDefinition: t.plainDefinition
    })),
    siblings: siblings.map((t) => ({
      slug: t.slug,
      title: t.title,
      category: t.category
    })),
    prev: prev ? { slug: prev.slug, title: prev.title } : null,
    next: next ? { slug: next.slug, title: next.title } : null
  });
}
