"use client";

import { Check } from "lucide-react";
import { useState } from "react";

import { cn } from "@/lib/cn";

export interface HydratedStepItem {
  title: string;
  content: React.ReactNode;
}

export default function Steps({ items }: { items: HydratedStepItem[] }) {
  const [current, setCurrent] = useState(0);

  if (items.length === 0) return null;

  return (
    <div className="my-4 flex flex-col">
      {items.map((step, index) => {
        const isActive = index === current;
        const isDone = index < current;

        return (
          <div
            key={index}
            className="flex gap-3 cursor-pointer group"
            onClick={() => setCurrent(index)}
          >
            <div className="flex flex-col items-center pt-0.5">
              <div
                className={cn(
                  "w-6 h-6 rounded-full flex items-center justify-center text-xs font-semibold shrink-0 transition-colors",
                  isActive
                    ? "bg-emerald-500 text-white"
                    : isDone
                      ? "bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 dark:text-emerald-400"
                      : "bg-default-200 dark:bg-default-100/10 text-default-400"
                )}
              >
                {isDone ? <Check className="w-3 h-3 stroke-[3]" /> : index + 1}
              </div>
              {index < items.length - 1 && (
                <div
                  className={cn(
                    "w-px flex-1 min-h-[24px] my-1",
                    isDone
                      ? "bg-emerald-300 dark:bg-emerald-700"
                      : "bg-default-200 dark:bg-default-100/10"
                  )}
                />
              )}
            </div>

            <div className="pb-4 min-w-0 flex-1">
              <div
                className={cn(
                  "text-[14px] font-medium leading-snug transition-colors",
                  isActive
                    ? "text-zinc-900 dark:text-zinc-50"
                    : "text-zinc-500 dark:text-zinc-400 group-hover:text-zinc-700 dark:group-hover:text-zinc-200"
                )}
              >
                {step.title || `Step ${index + 1}`}
              </div>
              {isActive && (
                <div className="mt-2 text-[13px] leading-relaxed text-default-600 dark:text-default-400">
                  {step.content}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
