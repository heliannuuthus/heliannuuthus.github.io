"use client";

import { Popover } from "@heliannuuthus/ui";
import { ArrowUpRight, Globe } from "lucide-react";
import { useState } from "react";

import { faviconUrl, parseUrl, thumbnailUrl } from "@/lib/external-link";

interface ExternalLinkProps {
  href: string;
  disablePreview?: boolean;
  children?: React.ReactNode;
}

export default function ExternalLink({
  href,
  disablePreview = false,
  children
}: ExternalLinkProps) {
  const [faviconError, setFaviconError] = useState(false);
  const [thumbError, setThumbError] = useState(false);
  const [thumbLoaded, setThumbLoaded] = useState(false);

  const parsed = parseUrl(href);
  const domain = parsed?.domain ?? "";
  const displayUrl = parsed?.displayUrl ?? href;
  const goHref = `/go?target=${encodeURIComponent(href)}`;

  const trigger = (
    <a
      href={goHref}
      target="_blank"
      rel="nofollow noopener noreferrer"
      className="inline-flex items-baseline gap-0.5 text-sky-600 dark:text-sky-400 hover:text-sky-700 dark:hover:text-sky-300 hover:underline underline-offset-4 text-[1em]"
    >
      {children}
      <ArrowUpRight className="inline w-3.5 h-3.5 self-center shrink-0 opacity-70" />
    </a>
  );

  if (!parsed || disablePreview) return trigger;

  return (
    <Popover
      triggerMode="hover"
      delay={120}
      closeDelay={150}
      side="bottom"
      sideOffset={8}
      classNames={{
        content:
          "w-72 gap-0 p-0 rounded-2xl overflow-hidden bg-white/98 dark:bg-zinc-900/98 backdrop-blur-2xl shadow-xl ring-1 ring-black/5 dark:ring-white/10"
      }}
      trigger={trigger}
      content={
        <div className="w-72 overflow-hidden">
          <div className="relative h-36 bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
            {!thumbError ? (
              <>
                {!thumbLoaded && (
                  <div className="absolute inset-0 animate-pulse bg-gradient-to-r from-zinc-200 via-zinc-100 to-zinc-200 dark:from-zinc-800 dark:via-zinc-700 dark:to-zinc-800" />
                )}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={thumbnailUrl(href)}
                  alt=""
                  className={`w-full h-full object-cover object-top transition-opacity duration-300 ${thumbLoaded ? "opacity-100" : "opacity-0"}`}
                  onLoad={() => setThumbLoaded(true)}
                  onError={() => setThumbError(true)}
                  loading="lazy"
                />
              </>
            ) : (
              <div className="flex items-center justify-center h-full text-zinc-300 dark:text-zinc-600">
                <Globe className="w-10 h-10" />
              </div>
            )}
          </div>

          <div className="px-4 py-3 flex flex-col gap-2">
            <div className="flex items-center gap-2">
              {faviconError ? (
                <Globe className="w-4 h-4 text-zinc-400 shrink-0" />
              ) : (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={faviconUrl(domain)}
                  alt=""
                  width={16}
                  height={16}
                  className="rounded-sm shrink-0"
                  onError={() => setFaviconError(true)}
                />
              )}
              <span className="text-[13px] font-semibold text-zinc-800 dark:text-zinc-100 truncate">
                {domain}
              </span>
            </div>

            <p
              className="text-[11px] leading-relaxed text-zinc-400 dark:text-zinc-500 break-all"
              title={href}
            >
              {displayUrl}
            </p>
          </div>
        </div>
      }
    />
  );
}
