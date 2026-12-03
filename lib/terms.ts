import fs from "fs";
import yaml from "js-yaml";
import path from "path";
import { readGlossary, type Term } from "@heliannuuthus/unified/glossary";
import { getBlogPosts, getEssayEntries, getPostBySlug } from "./content";
import { stripMarkdown } from "./strip-markdown.mjs";

const ROOT = path.join(/* turbopackIgnore: true */ process.cwd());
const TERMS_DIR = path.join(ROOT, "terminologies");

export interface TermRecord extends Term {
  sourceFile: string;
  plainDefinition: string;
  hasContent: boolean;
  letter: string;
}

export interface TermBacklink {
  slug: string;
  title: string;
  date: string;
  href: string;
  kind: "blog" | "essay";
}

export interface TermCrossRefs {
  outgoing: string[];
  incoming: string[];
}

export interface TermSummary {
  slug: string;
  title: string;
  category: string;
  aliases?: string[];
  plainDefinition: string;
  hasContent: boolean;
  letter: string;
  backlinkCount: number;
  crossRefCount: number;
  sourceFile: string;
}

const TERM_DIRECTIVE_RE = /:term\[[^\]]*\]\{[^}]*#([a-zA-Z0-9_-]+)\}/g;
const TERM_LINK_RE = /\]\(\/terms(?:#|\/)([a-zA-Z0-9_-]+)\)/g;
const HASH_LINK_RE = /\]\(#([a-zA-Z0-9_-]+)\)/g;

function computeLetter(title: string, slug: string): string {
  const trimmedTitle = title.trim();
  const titleMatch = trimmedTitle.match(/^[A-Za-z]/);
  if (titleMatch) return titleMatch[0].toUpperCase();

  const slugMatch = slug.trim().match(/[A-Za-z]/);
  if (slugMatch) return slugMatch[0].toUpperCase();

  return "#";
}

function buildSourceFileIndex(): Map<string, string> {
  const index = new Map<string, string>();
  if (!fs.existsSync(TERMS_DIR)) return index;

  const files = fs
    .readdirSync(TERMS_DIR)
    .filter((f) => !f.startsWith("_") && /\.(mdx?|ya?ml)$/.test(f))
    .sort((a, b) => {
      // Prefer .mdx over .yml so rich entries resolve to the MDX file
      const aMdx = /\.mdx?$/.test(a) ? 0 : 1;
      const bMdx = /\.mdx?$/.test(b) ? 0 : 1;
      if (aMdx !== bMdx) return aMdx - bMdx;
      return a.localeCompare(b);
    });

  for (const file of files) {
    const raw = fs.readFileSync(path.join(TERMS_DIR, file), "utf-8");
    for (const match of raw.matchAll(/^(?:-\s+)?slug:\s*["']?([a-zA-Z0-9_-]+)["']?/gm)) {
      const slug = match[1];
      if (!index.has(slug)) {
        index.set(slug, file);
      }
    }
  }

  return index;
}

function extractTermSlugs(text: string, includeLocalHash = false): string[] {
  const found = new Set<string>();
  for (const match of text.matchAll(TERM_DIRECTIVE_RE)) {
    found.add(match[1]);
  }
  for (const match of text.matchAll(TERM_LINK_RE)) {
    found.add(match[1]);
  }
  if (includeLocalHash) {
    for (const match of text.matchAll(HASH_LINK_RE)) {
      found.add(match[1]);
    }
  }
  return Array.from(found);
}

let cached: TermRecord[] | null = null;

export const getAllTerms = (): TermRecord[] => {
  if (cached) return cached;

  const rawTerms = readGlossary(TERMS_DIR);
  const sourceIndex = buildSourceFileIndex();
  const merged = new Map<string, Term>();

  for (const term of rawTerms) {
    const existing = merged.get(term.slug);
    if (!existing) {
      merged.set(term.slug, term);
      continue;
    }

    const aliases = Array.from(
      new Set([...(existing.aliases ?? []), ...(term.aliases ?? [])])
    );

    merged.set(term.slug, {
      ...existing,
      ...term,
      title: existing.content ? existing.title : term.title || existing.title,
      definition: existing.definition || term.definition,
      content: existing.content || term.content,
      aliases: aliases.length > 0 ? aliases : undefined
    });
  }

  cached = Array.from(merged.values())
    .map((term) => {
      const plainDefinition = term.definition
        ? (stripMarkdown(term.definition) as string)
        : "";
      const hasContent = Boolean(term.content && term.content.trim().length > 0);
      const sourceFile =
        sourceIndex.get(term.slug) ||
        `${term.category}.${hasContent ? "mdx" : "yml"}`;

      return {
        ...term,
        sourceFile,
        plainDefinition,
        hasContent,
        letter: computeLetter(term.title, term.slug)
      };
    })
    .sort((a, b) => a.slug.localeCompare(b.slug));

  return cached;
};

let slugIndex: Map<string, TermRecord> | null = null;

export const getTermBySlug = (slug: string): TermRecord | undefined => {
  if (!slugIndex) {
    slugIndex = new Map();
    for (const term of getAllTerms()) {
      slugIndex.set(term.slug, term);
      term.aliases?.forEach((alias) =>
        slugIndex!.set(alias.toLowerCase(), term)
      );
    }
  }
  return slugIndex.get(slug) || slugIndex.get(slug.toLowerCase());
};

export const getAllTermSlugs = (): string[] =>
  getAllTerms().map((t) => t.slug);

export const getTermCategories = (): string[] => [
  ...new Set(getAllTerms().map((t) => t.category))
];

let labelCache: Record<string, string> | null = null;

export const getCategoryLabels = (): Record<string, string> => {
  if (labelCache) return labelCache;
  const file = path.join(TERMS_DIR, "_categories.yml");
  if (!fs.existsSync(file)) return {};
  const raw = fs.readFileSync(file, "utf-8");
  labelCache = (yaml.load(raw) as Record<string, string>) || {};
  return labelCache;
};

let backlinksCache: Record<string, TermBacklink[]> | null = null;

export const getTermBacklinks = (): Record<string, TermBacklink[]> => {
  if (backlinksCache) return backlinksCache;

  const map = new Map<string, Map<string, TermBacklink>>();

  const recordHit = (rawSlug: string, backlink: TermBacklink) => {
    const resolved = getTermBySlug(rawSlug);
    if (!resolved) return;
    let bucket = map.get(resolved.slug);
    if (!bucket) {
      bucket = new Map();
      map.set(resolved.slug, bucket);
    }
    if (!bucket.has(backlink.href)) {
      bucket.set(backlink.href, backlink);
    }
  };

  for (const meta of getBlogPosts()) {
    const post = getPostBySlug("blog", meta.slug);
    if (!post) continue;
    const refs = extractTermSlugs(post.content, false);
    const backlink: TermBacklink = {
      slug: meta.slug,
      title: meta.title,
      date: meta.date,
      href: `/blog/${meta.slug}`,
      kind: "blog"
    };
    for (const slug of refs) {
      recordHit(slug, backlink);
    }
  }

  for (const entry of getEssayEntries()) {
    const refs = extractTermSlugs(entry.content, false);
    if (refs.length === 0) continue;
    const backlink: TermBacklink = {
      slug: entry.slug,
      title: `${entry.date} 随笔`,
      date: entry.date,
      href: `/essay/${entry.slug}`,
      kind: "essay"
    };
    for (const slug of refs) {
      recordHit(slug, backlink);
    }
  }

  const result: Record<string, TermBacklink[]> = {};
  for (const [slug, bucket] of map.entries()) {
    result[slug] = Array.from(bucket.values()).sort((a, b) =>
      b.date.localeCompare(a.date)
    );
  }

  backlinksCache = result;
  return result;
};

let crossRefsCache: Record<string, TermCrossRefs> | null = null;

export const getTermCrossRefs = (): Record<string, TermCrossRefs> => {
  if (crossRefsCache) return crossRefsCache;

  const terms = getAllTerms();
  const outgoingMap = new Map<string, Set<string>>();
  const incomingMap = new Map<string, Set<string>>();

  for (const term of terms) {
    outgoingMap.set(term.slug, new Set());
    incomingMap.set(term.slug, new Set());
  }

  for (const term of terms) {
    const sourceText = `${term.definition || ""}\n${term.content || ""}`;
    const refs = extractTermSlugs(sourceText, true);
    for (const rawSlug of refs) {
      const target = getTermBySlug(rawSlug);
      if (!target || target.slug === term.slug) continue;
      outgoingMap.get(term.slug)!.add(target.slug);
      incomingMap.get(target.slug)!.add(term.slug);
    }
  }

  const result: Record<string, TermCrossRefs> = {};
  for (const term of terms) {
    result[term.slug] = {
      outgoing: Array.from(outgoingMap.get(term.slug)!).sort(),
      incoming: Array.from(incomingMap.get(term.slug)!).sort()
    };
  }

  crossRefsCache = result;
  return result;
};

export const getTermSummaries = (): TermSummary[] => {
  const terms = getAllTerms();
  const backlinks = getTermBacklinks();
  const crossRefs = getTermCrossRefs();

  return terms.map((term) => {
    const refs = crossRefs[term.slug];
    const uniqueCross = new Set([
      ...(refs?.outgoing ?? []),
      ...(refs?.incoming ?? [])
    ]);

    return {
      slug: term.slug,
      title: term.title,
      category: term.category,
      aliases: term.aliases,
      plainDefinition: term.plainDefinition,
      hasContent: term.hasContent,
      letter: term.letter,
      backlinkCount: backlinks[term.slug]?.length ?? 0,
      crossRefCount: uniqueCross.size,
      sourceFile: term.sourceFile
    };
  });
};

export const getRelatedTerms = (
  slug: string,
  siblingLimit = 8
): { linked: TermRecord[]; siblings: TermRecord[] } => {
  const current = getTermBySlug(slug);
  if (!current) return { linked: [], siblings: [] };

  const crossRefs = getTermCrossRefs()[current.slug];
  const linkedSlugs = Array.from(
    new Set([...(crossRefs?.outgoing ?? []), ...(crossRefs?.incoming ?? [])])
  );
  const linkedSet = new Set(linkedSlugs);

  const linked = linkedSlugs
    .map((s) => getTermBySlug(s))
    .filter((t): t is TermRecord => Boolean(t));

  const siblings = getAllTerms()
    .filter(
      (t) =>
        t.category === current.category &&
        t.slug !== current.slug &&
        !linkedSet.has(t.slug)
    )
    .slice(0, siblingLimit);

  return { linked, siblings };
};

export const getDomainNeighbors = (
  slug: string
): { prev: TermRecord | null; next: TermRecord | null } => {
  const current = getTermBySlug(slug);
  if (!current) return { prev: null, next: null };

  const peers = getAllTerms().filter((t) => t.category === current.category);
  const idx = peers.findIndex((t) => t.slug === current.slug);
  if (idx < 0) return { prev: null, next: null };

  return {
    prev: idx > 0 ? peers[idx - 1] : null,
    next: idx < peers.length - 1 ? peers[idx + 1] : null
  };
};
