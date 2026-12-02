"use client";

import { Tabs as UiTabs } from "@heliannuuthus/ui";

export interface HydratedTabItem {
  value: string;
  label: React.ReactNode;
  content: React.ReactNode;
}

export function Tabs({ items }: { items: HydratedTabItem[] }) {
  if (items.length === 0) return null;

  return (
    <UiTabs
      variant="line"
      defaultValue={items[0].value}
      className="glass rounded-2xl my-4 overflow-hidden gap-0"
      classNames={{
        list: "border-b border-default-200/50 px-2",
        panel:
          "p-4 text-sm leading-relaxed [&>p:first-child]:mt-0 [&>p:last-child]:mb-0"
      }}
      items={items}
    />
  );
}
