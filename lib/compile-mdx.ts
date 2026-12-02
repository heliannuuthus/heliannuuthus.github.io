import { createMarkdownProcessor } from "@heliannuuthus/unified";
import { rehypeProseClasses } from "@heliannuuthus/unified/rehype-prose-classes";
import { remarkMermaid } from "@heliannuuthus/unified/remark-mermaid";
import rehypeKatex from "rehype-katex";
import rehypePrettyCode from "rehype-pretty-code";
import rehypeStringify from "rehype-stringify";
import { stripMarkdown } from "./strip-markdown.mjs";
import { getTermBySlug } from "./terms";

export interface CompileOptions {
  source?: string;
}

export async function compileToHtml(
  content: string,
  options: CompileOptions = {}
): Promise<string> {
  const result = await createMarkdownProcessor({
    source: options.source,
    resolveTerm: (slug) => {
      const term = getTermBySlug(slug);
      if (!term) return undefined;
      return {
        title: term.title,
        definition: term.definition ? stripMarkdown(term.definition) : ""
      };
    },
    mermaid: remarkMermaid
  })
    .use(rehypeKatex, { strict: "ignore" })
    .use(rehypePrettyCode, {
      theme: { dark: "github-dark-default", light: "github-light-default" },
      keepBackground: false,
    })
    .use(rehypeProseClasses)
    .use(rehypeStringify, { allowDangerousHtml: true })
    .process(content);

  return String(result);
}
