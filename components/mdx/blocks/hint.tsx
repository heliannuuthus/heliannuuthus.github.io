"use client";

import { Tooltip } from "@heliannuuthus/ui";

interface HintProps {
  title?: string;
  children?: React.ReactNode;
}

export default function Hint({ title, children }: HintProps) {
  const trigger = (
    <span
      tabIndex={title ? 0 : undefined}
      className="border-b border-dashed border-default-400 cursor-help text-default-700 dark:text-default-300"
    >
      {children}
    </span>
  );

  if (!title) return trigger;

  return (
    <Tooltip
      delay={0}
      side="top"
      sideOffset={6}
      trigger={trigger}
      content={title}
      classNames={{ content: "max-w-64 text-xs leading-relaxed" }}
    />
  );
}
