"use client";

import { Collapsible } from "@heliannuuthus/ui";

interface CollapseProps {
  title?: React.ReactNode;
  defaultOpen?: boolean;
  children?: React.ReactNode;
}

export default function Collapse({
  title,
  defaultOpen = false,
  children
}: CollapseProps) {
  return (
    <div className="my-6">
      <Collapsible
        defaultOpen={defaultOpen}
        header={title}
        className="glass rounded-2xl overflow-hidden"
        classNames={{
          header:
            "px-5 py-3 font-medium text-sm text-default-700 dark:text-default-300 hover:bg-transparent",
          content: "px-5 pb-4 pt-0.5"
        }}
        content={<div data-collapse-content="">{children}</div>}
      />
    </div>
  );
}
