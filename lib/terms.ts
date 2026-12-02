import fs from "fs";
import yaml from "js-yaml";
import path from "path";
import { readGlossary, type Term } from "@heliannuuthus/unified/glossary";

const ROOT = path.join(/* turbopackIgnore: true */ process.cwd());

let cached: Term[] | null = null;

export const getAllTerms = (): Term[] => {
  if (cached) return cached;

  const rawTerms = readGlossary(path.join(ROOT, "terminologies"));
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
      definition: existing.definition || term.definition,
      content: existing.content || term.content,
      aliases: aliases.length > 0 ? aliases : undefined
    });
  }

  cached = Array.from(merged.values());
  return cached;
};

let slugIndex: Map<string, Term> | null = null;

export const getTermBySlug = (slug: string): Term | undefined => {
  if (!slugIndex) {
    slugIndex = new Map();
    for (const term of getAllTerms()) {
      slugIndex.set(term.slug, term);
      term.aliases?.forEach((alias) => slugIndex!.set(alias.toLowerCase(), term));
    }
  }
  return slugIndex.get(slug) || slugIndex.get(slug.toLowerCase());
};

export const getTermCategories = (): string[] =>
  [...new Set(getAllTerms().map((t) => t.category))];

let labelCache: Record<string, string> | null = null;

export const getCategoryLabels = (): Record<string, string> => {
  if (labelCache) return labelCache;
  const file = path.join(ROOT, "terminologies", "_categories.yml");
  if (!fs.existsSync(file)) return {};
  const raw = fs.readFileSync(file, "utf-8");
  labelCache = (yaml.load(raw) as Record<string, string>) || {};
  return labelCache;
};
