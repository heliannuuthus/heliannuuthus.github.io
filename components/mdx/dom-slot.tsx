"use client";

import { useLayoutEffect, useRef } from "react";

interface DomSlotProps {
  node: HTMLElement;
  as?: "div" | "span";
  className?: string;
}

export function DomSlot({ node, as = "div", className }: DomSlotProps) {
  const divRef = useRef<HTMLDivElement>(null);
  const spanRef = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const host = as === "span" ? spanRef.current : divRef.current;
    if (!host) return;
    if (node.parentNode !== host) {
      host.replaceChildren(node);
    }
  }, [as, node]);

  if (as === "span") {
    return <span ref={spanRef} className={className} />;
  }

  return <div ref={divRef} className={className} />;
}
