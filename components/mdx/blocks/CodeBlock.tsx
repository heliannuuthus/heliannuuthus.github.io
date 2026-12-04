"use client";

import { Button, Tooltip } from "@heliannuuthus/ui";
import { Check, Copy } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

import { DomSlot } from "@/components/mdx/dom-slot";
import { usePreferences } from "@/lib/preferences";

interface CodeBlockProps {
  preNode: HTMLPreElement;
  language?: string;
  title?: string;
}

export default function CodeBlock({
  preNode,
  language,
  title
}: CodeBlockProps) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);
  const wrapped = usePreferences((s) => s.codeWrap);
  const codeFontSize = usePreferences((s) => s.codeFontSize);
  const lineNumbers = usePreferences((s) => s.lineNumbers);

  useLayoutEffect(() => {
    preNode.classList.add("p-4", "leading-6");
    preNode.classList.toggle("pt-9", !title);
    preNode.classList.toggle("whitespace-pre-wrap", wrapped);
    preNode.classList.toggle("break-words", wrapped);
    preNode.classList.toggle("overflow-x-auto", !wrapped);
    preNode.classList.toggle("show-line-numbers", lineNumbers);
    preNode.style.fontSize = `${codeFontSize}px`;
  }, [preNode, title, wrapped, codeFontSize, lineNumbers]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const copy = useCallback(() => {
    const text = preNode.textContent ?? "";
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setCopied(false), 2000);
    });
  }, [preNode]);

  const copyButton = (
    <Tooltip delay={{ open: 0 }} content={copied ? "已复制" : "复制"}>
      <Button
        size="icon-xs"
        variant="ghost"
        className="size-7 min-w-7 rounded-lg backdrop-blur-md bg-white/60 dark:bg-white/10"
        onClick={copy}
        aria-label="复制代码"
      >
        {copied ? (
          <Check className="size-3.5 text-emerald-500" />
        ) : (
          <Copy className="size-3.5 text-default-500" />
        )}
      </Button>
    </Tooltip>
  );

  return (
    <div className="group/code relative my-4 code-block rounded-2xl overflow-hidden">
      {title ? (
        <div className="flex items-center justify-between gap-3 px-4 py-2 border-b border-black/[0.06] dark:border-white/[0.06] bg-black/[0.02] dark:bg-white/[0.025]">
          <div className="flex items-center gap-2 min-w-0">
            {language && (
              <span className="px-1.5 py-0.5 rounded bg-black/[0.05] dark:bg-white/[0.08] text-[10px] font-mono uppercase tracking-wider text-default-500 dark:text-default-400 shrink-0 select-none">
                {language}
              </span>
            )}
            <span
              className="text-[12px] font-mono text-default-600 dark:text-default-400 truncate"
              title={title}
            >
              {title}
            </span>
          </div>
          <div className="shrink-0 opacity-70 group-hover/code:opacity-100 focus-within:opacity-100 transition-opacity">
            {copyButton}
          </div>
        </div>
      ) : (
        <>
          {language && (
            <span className="absolute top-2.5 left-4 text-[11px] font-mono text-default-400 dark:text-default-500 select-none pointer-events-none">
              {language}
            </span>
          )}

          <div className="absolute top-2 right-2 flex items-center gap-0.5 opacity-0 group-hover/code:opacity-100 focus-within:opacity-100 transition-opacity z-10">
            {copyButton}
          </div>
        </>
      )}

      <DomSlot node={preNode} />
    </div>
  );
}
