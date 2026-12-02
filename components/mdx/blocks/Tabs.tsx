"use client";

import React, { Children, isValidElement } from "react";
import { Tabs as UiTabs } from "@heliannuuthus/ui";

interface TabsProps {
  children?: React.ReactNode;
}

interface TabProps {
  label?: string;
  value?: string;
  children?: React.ReactNode;
}

export function Tabs({ children }: TabsProps) {
  const tabs = Children.toArray(children).filter(
    (child) => isValidElement(child) && (child as any).type === Tab
  ) as React.ReactElement<TabProps>[];

  if (tabs.length === 0) return <>{children}</>;

  return (
    <UiTabs
      variant="line"
      defaultValue="0"
      className="glass rounded-2xl my-4 overflow-hidden gap-0"
      classNames={{
        list: "border-b border-default-200/50 px-2",
        panel: "p-4 text-sm leading-relaxed [&>p:first-child]:mt-0 [&>p:last-child]:mb-0"
      }}
      items={tabs.map((tab, i) => ({
        value: String(i),
        label: tab.props.label || tab.props.value || `Tab ${i + 1}`,
        content: tab.props.children
      }))}
    />
  );
}

export function Tab({ children }: TabProps) {
  return <>{children}</>;
}
