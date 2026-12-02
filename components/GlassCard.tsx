"use client";
import { Card } from "@heliannuuthus/ui";
import { cn } from "@/lib/cn";

interface GlassCardProps {
  children: React.ReactNode;
  className?: string;
  title?: React.ReactNode;
  description?: React.ReactNode;
  footer?: React.ReactNode;
  hoverable?: boolean;
}

export default function GlassCard({
  children,
  className,
  title,
  description,
  footer,
  hoverable = true
}: GlassCardProps) {
  return (
    <Card
      variant="ghost"
      header={
        title || description
          ? { title: title ?? null, description }
          : undefined
      }
      footer={footer}
      className={cn(
        "surface rounded-[20px] gap-0 py-0 text-base",
        hoverable &&
          "hover:surface-raised hover:-translate-y-0.5 transition-all duration-500 ease-[cubic-bezier(.23,1,.32,1)]",
        className
      )}
      classNames={{
        header: "px-7 pt-6 pb-0 border-b-0",
        content: "px-7 py-6",
        footer: "px-7 pb-6 pt-0 border-t-0"
      }}
    >
      {children}
    </Card>
  );
}
