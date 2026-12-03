"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

import CodeBlock from "@/components/mdx/blocks/CodeBlock";
import Collapse from "@/components/mdx/blocks/Collapse";
import ExternalLink from "@/components/mdx/blocks/ExternalLink";
import Hint from "@/components/mdx/blocks/hint";
import Markmap from "@/components/mdx/blocks/Markmap";
import Mermaid from "@/components/mdx/blocks/Mermaid";
import Steps from "@/components/mdx/blocks/Steps";
import { Tabs } from "@/components/mdx/blocks/Tabs";
import TermPreview from "@/components/mdx/blocks/term-preview";
import { DomSlot } from "@/components/mdx/dom-slot";

interface PortalDescriptor {
  key: string;
  host: HTMLElement;
  element: React.ReactNode;
}

function moveChildrenTo(source: HTMLElement, tag: "div" | "span", className?: string): HTMLElement {
  const target = document.createElement(tag);
  if (className) target.className = className;
  while (source.firstChild) {
    target.appendChild(source.firstChild);
  }
  return target;
}

function collectIslandPortals(container: HTMLElement): PortalDescriptor[] {
  const portals: PortalDescriptor[] = [];
  let seq = 0;
  const nextKey = (prefix: string) => `${prefix}-${seq++}`;

  // 1. Inline & leaf islands first so nested islands inside Tabs/Collapse/Steps stay intact.
  container
    .querySelectorAll<HTMLElement>('[data-island="TermPreview"]')
    .forEach((el) => {
      const slug = el.dataset.slug || "";
      const title = el.dataset.termTitle || "";
      const definition = el.dataset.definition || "";
      const childrenSlot = moveChildrenTo(el, "span", "inline");
      const host = document.createElement("span");
      host.className = "inline";
      el.replaceWith(host);

      portals.push({
        key: nextKey("term"),
        host,
        element: (
          <TermPreview
            slug={slug}
            title={title || undefined}
            definition={definition || undefined}
          >
            <DomSlot as="span" className="inline" node={childrenSlot} />
          </TermPreview>
        )
      });
    });

  container.querySelectorAll<HTMLElement>('[data-island="Hint"]').forEach((el) => {
    const tip = el.dataset.tip || "";
    const childrenSlot = moveChildrenTo(el, "span", "inline");
    const host = document.createElement("span");
    host.className = "inline";
    el.replaceWith(host);

    portals.push({
      key: nextKey("hint"),
      host,
      element: (
        <Hint title={tip || undefined}>
          <DomSlot as="span" className="inline" node={childrenSlot} />
        </Hint>
      )
    });
  });

  container
    .querySelectorAll<HTMLAnchorElement>('[data-island="ExternalLink"]')
    .forEach((el) => {
      const href = el.dataset.href || "";
      if (!href) return;
      const disablePreview = el.querySelector("img, figure, div, pre") !== null;
      const childrenSlot = moveChildrenTo(el, "span", "inline");
      const host = document.createElement("span");
      host.className = "inline";
      el.replaceWith(host);

      portals.push({
        key: nextKey("ext"),
        host,
        element: (
          <ExternalLink href={href} disablePreview={disablePreview}>
            <DomSlot as="span" className="inline" node={childrenSlot} />
          </ExternalLink>
        )
      });
    });

  container
    .querySelectorAll<HTMLElement>('[data-island="Mermaid"]')
    .forEach((el) => {
      const value = el.dataset.value || "";
      if (!value) return;
      const host = document.createElement("div");
      el.replaceWith(host);

      portals.push({
        key: nextKey("mermaid"),
        host,
        element: <Mermaid value={value} />
      });
    });

  container
    .querySelectorAll<HTMLElement>('[data-island="Markmap"]')
    .forEach((el) => {
      const value = el.dataset.value || "";
      if (!value) return;
      const host = document.createElement("div");
      el.replaceWith(host);

      portals.push({
        key: nextKey("markmap"),
        host,
        element: <Markmap markdown={value} />
      });
    });

  container.querySelectorAll<HTMLPreElement>("pre").forEach((pre) => {
    if (pre.dataset.codeHydrated === "true") return;
    pre.dataset.codeHydrated = "true";
    const language = pre.dataset.language || undefined;
    const figure = pre.closest<HTMLElement>("[data-rehype-pretty-code-figure]");
    const titleEl = figure?.querySelector<HTMLElement>(
      ":scope > [data-rehype-pretty-code-title]"
    );
    const title = titleEl?.textContent?.trim() || undefined;
    titleEl?.remove();
    const host = document.createElement("div");
    pre.replaceWith(host);

    portals.push({
      key: nextKey("code"),
      host,
      element: <CodeBlock preNode={pre} language={language} title={title} />
    });
  });

  // 2. Container islands in reverse DOM order (bottom-up) to support arbitrary nesting.
  [...container.querySelectorAll<HTMLDetailsElement>("details")]
    .reverse()
    .forEach((details) => {
      const summary = details.querySelector<HTMLElement>(":scope > summary");
      const defaultOpen = details.hasAttribute("open");
      const titleSlot = document.createElement("span");
      titleSlot.className = "inline";
      if (summary) {
        while (summary.firstChild) {
          titleSlot.appendChild(summary.firstChild);
        }
        summary.remove();
      } else {
        titleSlot.textContent = "Details";
      }

      const bodySlot = moveChildrenTo(
        details,
        "div",
        "[&>p:first-child]:mt-0 [&>p:last-child]:mb-0"
      );
      const host = document.createElement("div");
      details.replaceWith(host);

      portals.push({
        key: nextKey("collapse"),
        host,
        element: (
          <Collapse
            defaultOpen={defaultOpen}
            title={<DomSlot as="span" className="inline" node={titleSlot} />}
          >
            <DomSlot node={bodySlot} />
          </Collapse>
        )
      });
    });

  [...container.querySelectorAll<HTMLElement>('[data-island="Steps"]')]
    .reverse()
    .forEach((el) => {
      const stepEls = [
        ...el.querySelectorAll<HTMLElement>(":scope > [data-step]")
      ];
      if (stepEls.length === 0) return;

      const items = stepEls.map((stepEl, idx) => {
        const stepBody = moveChildrenTo(
          stepEl,
          "div",
          "[&>p:first-child]:mt-0 [&>p:last-child]:mb-0"
        );
        return {
          title: stepEl.dataset.step || `Step ${idx + 1}`,
          content: <DomSlot node={stepBody} />
        };
      });

      const host = document.createElement("div");
      el.replaceWith(host);

      portals.push({
        key: nextKey("steps"),
        host,
        element: <Steps items={items} />
      });
    });

  [...container.querySelectorAll<HTMLElement>('[data-island="Tabs"]')]
    .reverse()
    .forEach((el) => {
      const panelEls = [
        ...el.querySelectorAll<HTMLElement>(":scope > [data-tab]")
      ];
      if (panelEls.length === 0) return;

      const items = panelEls.map((panelEl, idx) => {
        const panelBody = moveChildrenTo(
          panelEl,
          "div",
          "[&>p:first-child]:mt-0 [&>p:last-child]:mb-0"
        );
        return {
          value: String(idx),
          label: panelEl.dataset.tab || `Tab ${idx + 1}`,
          content: <DomSlot node={panelBody} />
        };
      });

      const host = document.createElement("div");
      el.replaceWith(host);

      portals.push({
        key: nextKey("tabs"),
        host,
        element: <Tabs items={items} />
      });
    });

  return portals;
}

export default function IslandHydrator({
  targetRef,
  resetKey
}: {
  targetRef: React.RefObject<HTMLElement | null>;
  resetKey?: string;
}) {
  const [portals, setPortals] = useState<PortalDescriptor[]>([]);

  useEffect(() => {
    const container = targetRef.current;
    if (!container || container.dataset.islandsHydrated === "true") return;
    container.dataset.islandsHydrated = "true";
    setPortals(collectIslandPortals(container));
  }, [targetRef, resetKey]);

  return (
    <>
      {portals.map((portal) =>
        createPortal(portal.element, portal.host, portal.key)
      )}
    </>
  );
}
