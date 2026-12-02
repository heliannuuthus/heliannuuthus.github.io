"use client";

import { memo, useCallback, useMemo, useRef, useState } from "react";
import { Dialog } from "@heliannuuthus/ui";
import IslandHydrator from "./island-hydrator";

interface PreviewImage {
  src: string;
  alt: string;
}

const StaticArticleBody = memo(function StaticArticleBody({
  html,
  bodyRef,
  onClick,
}: {
  html: string;
  bodyRef: React.RefObject<HTMLDivElement | null>;
  onClick: (e: React.MouseEvent<HTMLDivElement>) => void;
}) {
  const markup = useMemo(() => ({ __html: html }), [html]);
  return (
    <div
      ref={bodyRef}
      onClick={onClick}
      className="[&_figure>img]:cursor-zoom-in [&_figure>img]:transition-transform [&_figure>img]:duration-300 [&_figure>img]:hover:scale-[1.01]"
      dangerouslySetInnerHTML={markup}
    />
  );
});

export default function HtmlContent({ html }: { html: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [preview, setPreview] = useState<PreviewImage | null>(null);

  const handleBodyClick = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement | null;
    if (!target || target.tagName !== "IMG") return;
    if (!target.closest("figure")) return;
    const img = target as HTMLImageElement;
    if (!img.src) return;
    setPreview({ src: img.src, alt: img.alt || "" });
  }, []);

  return (
    <>
      <StaticArticleBody html={html} bodyRef={ref} onClick={handleBodyClick} />
      <IslandHydrator targetRef={ref} />
      <Dialog
        open={preview !== null}
        onOpenChange={(open) => {
          if (!open) setPreview(null);
        }}
        title={preview?.alt || "图片预览"}
        classNames={{
          content: "p-4 sm:p-6"
        }}
        styles={{
          content: { width: "min(94vw, 1320px)", maxWidth: "min(94vw, 1320px)" }
        }}
      >
        {preview && (
          <div className="flex flex-col items-center gap-3 overflow-auto max-h-[82vh]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={preview.src}
              alt={preview.alt}
              className="max-w-full max-h-[76vh] w-auto h-auto rounded-xl object-contain bg-white"
            />
          </div>
        )}
      </Dialog>
    </>
  );
}
