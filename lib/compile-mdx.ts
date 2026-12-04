import fs from "node:fs";
import path from "node:path";
import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import remarkDirective from "remark-directive";
import remarkRehype from "remark-rehype";
import rehypeSlug from "rehype-slug";
import rehypeKatex from "rehype-katex";
import rehypePrettyCode from "rehype-pretty-code";
import rehypeStringify from "rehype-stringify";
import {
  directiveHandlers,
  remarkDirectives,
  type ResolveFile,
  type TocItem,
} from "@heliannuuthus/unified";
import { remarkMdxImports } from "@heliannuuthus/unified/remark-mdx-imports";
import { remarkCodeImport } from "@heliannuuthus/unified/remark-code-import";
import { remarkMermaid } from "@heliannuuthus/unified/remark-mermaid";
import { rehypeProseClasses } from "@heliannuuthus/unified/rehype-prose-classes";
import { rehypeToc } from "@heliannuuthus/unified/rehype-toc";
import { stripMarkdown } from "./strip-markdown.mjs";
import { getTermBySlug } from "./terms";

export type { TocItem };

const ROOT = path.resolve(/* turbopackIgnore: true */ process.cwd());

const resolveLocalFile: ResolveFile = (specifier, fromSource) => {
  const clean = specifier.split(/[?#]/, 1)[0];
  if (!clean) return undefined;

  const baseDir = fromSource
    ? path.dirname(
        path.isAbsolute(fromSource)
          ? fromSource
          : path.resolve(/* turbopackIgnore: true */ ROOT, fromSource)
      )
    : ROOT;
  const fullPath = clean.startsWith("/")
    ? path.resolve(/* turbopackIgnore: true */ ROOT, clean.slice(1))
    : path.resolve(/* turbopackIgnore: true */ baseDir, clean);

  const relative = path.relative(ROOT, fullPath);
  if (relative.startsWith("..") || path.isAbsolute(relative)) {
    return undefined;
  }

  if (!fs.existsSync(fullPath) || !fs.statSync(fullPath).isFile()) {
    return undefined;
  }

  return {
    path: fullPath,
    content: fs.readFileSync(fullPath, "utf8"),
  };
};

export interface CompileOptions {
  source?: string;
  stripTruncate?: boolean;
}

export interface CompiledMarkdown {
  html: string;
  toc: TocItem[];
}

export async function compileMarkdown(
  content: string,
  options: CompileOptions = {}
): Promise<CompiledMarkdown> {
  const vfile = await unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkMath)
    .use(remarkDirective)
    .use(remarkMdxImports, {
      source: options.source,
      resolveFile: resolveLocalFile,
      stripTruncate: options.stripTruncate ?? true,
    })
    .use(remarkCodeImport, {
      source: options.source,
      resolveFile: resolveLocalFile,
    })
    .use(
      remarkDirectives({
        source: options.source,
        resolveTerm: (slug) => {
          const term = getTermBySlug(slug);
          if (!term) return undefined;
          return {
            title: term.title,
            definition: term.definition ? stripMarkdown(term.definition) : "",
          };
        },
        mermaid: remarkMermaid,
      })
    )
    .use(remarkRehype, {
      allowDangerousHtml: true,
      handlers: directiveHandlers,
    })
    .use(rehypeSlug)
    .use(rehypeToc)
    .use(rehypeKatex, { strict: "ignore" })
    .use(rehypePrettyCode, {
      theme: { dark: "github-dark-default", light: "github-light-default" },
      keepBackground: false,
    })
    .use(rehypeProseClasses)
    .use(rehypeStringify, { allowDangerousHtml: true })
    .process(content);

  const toc = Array.isArray(vfile.data.toc) ? (vfile.data.toc as TocItem[]) : [];
  return { html: String(vfile), toc };
}

export async function compileToHtml(
  content: string,
  options: CompileOptions = {}
): Promise<string> {
  const { html } = await compileMarkdown(content, options);
  return html;
}
