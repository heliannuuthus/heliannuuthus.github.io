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
      mode="hover"
      delay={{ open: 120, close: 150 }}
      side="bottom"
      offset={{ side: 8 }}
      classes={{
        content:
          "w-72 gap-0 p-0 rounded-2xl overflow-hidden bg-white/98 dark:bg-zinc-900/98 backdrop-blur-2xl shadow-xl ring-1 ring-black/5 dark:ring-white/10"
      }}
      trigger={trigger}
      content={
        <a
          href={goHref}
          target="_blank"
          rel="nofollow noopener noreferrer"
          className="group block w-72 overflow-hidden hover:bg-zinc-100/60 dark:hover:bg-zinc-800/50 transition-colors outline-none"
        >
          {!thumbError && (
            <div className="relative aspect-video w-full bg-zinc-100 dark:bg-zinc-800/80 overflow-hidden border-b border-black/[0.05] dark:border-white/[0.06]">
              {!thumbLoaded && (
                <div className="absolute inset-0 animate-pulse bg-gradient-to-r from-zinc-200/80 via-zinc-100 to-zinc-200/80 dark:from-zinc-800 dark:via-zinc-700/70 dark:to-zinc-800" />
              )}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={thumbnailUrl(href)}
                alt=""
                referrerPolicy="no-referrer"
                className={`w-full h-full object-cover object-top transition-opacity duration-300 ${thumbLoaded ? "opacity-100" : "opacity-0"}`}
                onLoad={(e) => {
                  if (e.currentTarget.naturalWidth < 32) {
                    setThumbError(true);
                    return;
                  }
                  setThumbLoaded(true);
                }}
                onError={() => setThumbError(true)}
              />
            </div>
          )}

          <div className="flex items-center gap-3 px-3.5 py-2.5">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-zinc-100 dark:bg-zinc-800/90 ring-1 ring-black/[0.04] dark:ring-white/[0.06]">
              {faviconError ? (
                <Globe className="size-4 text-zinc-400" />
              ) : (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={faviconUrl(domain)}
                  alt=""
                  width={16}
                  height={16}
                  className="size-4 rounded-xs object-contain"
                  onError={() => setFaviconError(true)}
                />
              )}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[13px] font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                  {domain}
                </span>
                <ArrowUpRight className="size-3.5 shrink-0 text-zinc-400 group-hover:text-sky-500 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
              </div>

              <p
                className="font-mono text-[11px] leading-snug text-zinc-400 dark:text-zinc-500 truncate mt-0.5"
                title={href}
              >
                {displayUrl}
              </p>
            </div>
          </div>
        </a>
      }
    />
  );
}
