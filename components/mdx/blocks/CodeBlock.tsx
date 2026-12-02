"use client";

import { Button, Tooltip } from "@heliannuuthus/ui";
import { Check, Copy } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

import { DomSlot } from "@/components/mdx/dom-slot";
import { usePreferences } from "@/lib/preferences";

interface CodeBlockProps {
  preNode: HTMLPreElement;
  language?: string;
}

export default function CodeBlock({ preNode, language }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);
  const wrapped = usePreferences((s) => s.codeWrap);
  const codeFontSize = usePreferences((s) => s.codeFontSize);
  const lineNumbers = usePreferences((s) => s.lineNumbers);

  useLayoutEffect(() => {
    preNode.classList.add("p-4", "pt-9", "leading-6");
    preNode.classList.toggle("whitespace-pre-wrap", wrapped);
    preNode.classList.toggle("break-words", wrapped);
    preNode.classList.toggle("overflow-x-auto", !wrapped);
    preNode.classList.toggle("show-line-numbers", lineNumbers);
    preNode.style.fontSize = `${codeFontSize}px`;
  }, [preNode, wrapped, codeFontSize, lineNumbers]);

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

  return (
    <div className="group/code relative my-4 code-block rounded-2xl overflow-hidden">
      {language && (
        <span className="absolute top-2.5 left-4 text-[11px] font-mono text-default-400 dark:text-default-500 select-none pointer-events-none">
          {language}
        </span>
      )}

      <div className="absolute top-2 right-2 flex items-center gap-0.5 opacity-0 group-hover/code:opacity-100 focus-within:opacity-100 transition-opacity z-10">
        <Tooltip
          delay={0}
          content={copied ? "已复制" : "复制"}
          trigger={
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
          }
        />
      </div>

      <DomSlot node={preNode} />
    </div>
  );
}
