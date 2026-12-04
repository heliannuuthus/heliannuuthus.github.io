import type { CommandFilter } from "@heliannuuthus/ui";

export interface SearchPostItem {
  slug: string;
  title: string;
  date: string;
  description: string;
  tags: string[];
  draft?: boolean;
}

export interface SearchEssayItem {
  slug: string;
  date: string;
  dateLabel: string;
  excerpt: string;
}

export interface SearchTermItem {
  slug: string;
  title: string;
  category: string;
  categoryLabel: string;
  aliases: string[];
  definition: string;
}

export interface SearchIndexData {
  posts: SearchPostItem[];
  essays: SearchEssayItem[];
  terms: SearchTermItem[];
}

export const searchCommandFilter: CommandFilter = (value, search, keywords) => {
  const query = search.trim().toLowerCase();
  if (!query) return 1;

  const tokens = query.split(/\s+/).filter(Boolean);
  const fields = [value, ...(keywords ?? [])].map((item) => item.toLowerCase());

  for (const token of tokens) {
    if (!fields.some((field) => field.includes(token))) {
      return 0;
    }
  }

  const primary = fields[1] ?? fields[0] ?? "";
  if (primary === query) return 1;
  if (primary.startsWith(query)) return 0.95;
  if (primary.includes(query)) return 0.85;
  if (fields.slice(2, -1).some((field) => field.includes(query))) return 0.72;
  return 0.55;
};
