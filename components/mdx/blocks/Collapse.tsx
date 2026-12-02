"use client";

import { Collapsible } from "@heliannuuthus/ui";

interface CollapseProps {
  title?: string;
  children?: React.ReactNode;
}

export default function Collapse({
  title = "Details",
  children,
}: CollapseProps) {
  return (
    <div className="my-6">
      <Collapsible header={title} content={children} />
    </div>
  );
}
