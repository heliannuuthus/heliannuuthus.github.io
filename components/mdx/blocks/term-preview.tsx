"use client";

import { Popover } from "@heliannuuthus/ui";
import { ArrowUpRight, BookOpen } from "lucide-react";
import Link from "next/link";

interface TermPreviewProps {
  slug: string;
  title?: string;
  definition?: string;
  children?: React.ReactNode;
}

export default function TermPreview({
  slug,
  title,
  definition,
  children
}: TermPreviewProps) {
  const preview = title || definition;
  const href = `/terms/${encodeURIComponent(slug)}`;

  const textClassName =
    "text-emerald-600 dark:text-emerald-400 border-b border-dotted border-emerald-400/50 hover:border-emerald-400 transition-colors cursor-pointer";

  if (!preview) {
    return (
      <Link href={href} className={`inline ${textClassName}`}>
        {children}
      </Link>
    );
  }

  const trigger = (
    <button
      type="button"
      className={`inline p-0 m-0 bg-transparent font-[inherit] text-[length:inherit] leading-[inherit] border-0 ${textClassName}`}
    >
      {children}
    </button>
  );

  return (
    <Popover
      side="bottom"
      offset={{ side: 8 }}
      trigger={trigger}
      classes={{
        content:
          "w-80 gap-0 rounded-2xl overflow-hidden p-0 bg-white/98 dark:bg-zinc-900/98 backdrop-blur-2xl shadow-xl ring-1 ring-black/5 dark:ring-white/10"
      }}
      content={
        <div className="outline-none w-80">
          <div className="px-5 pt-4 pb-4">
            <h4 className="text-[15px] font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
              {title || slug}
            </h4>
            <p className="font-mono text-[10.5px] font-medium tracking-wider text-zinc-400 dark:text-zinc-500 mt-0.5">
              #{slug}
            </p>
            {definition && (
              <p className="mt-3 text-[13px] leading-[1.65] text-zinc-600 dark:text-zinc-300">
                {definition}
              </p>
            )}
          </div>
          <div className="border-t border-zinc-200/70 dark:border-zinc-800">
            <Link
              href={href}
              className="flex items-center justify-between px-5 py-2.5 text-[12px] font-medium text-emerald-600 dark:text-emerald-400 hover:bg-zinc-100/80 dark:hover:bg-zinc-800/60 transition-colors"
            >
              <span className="inline-flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5" />
                在词典中查看详情
              </span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      }
    />
  );
}
