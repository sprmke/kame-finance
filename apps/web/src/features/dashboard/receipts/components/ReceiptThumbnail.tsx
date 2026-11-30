"use client";

import { useEffect, useState } from "react";
import { FileText } from "lucide-react";

import { ThumbnailSkeleton } from "@/components/shared/skeletons";

import { cn } from "@/lib/utils/cn";

import { isPdfReceipt } from "../lib/receipt-display";
import { receiptFileUrl } from "../lib/receipt-utils";

type ReceiptThumbnailProps = {
  receiptId: string;
  fileName: string | null;
  alt: string;
  onClick?: () => void;
  className?: string;
  layout?: "sidebar" | "cover";
};

export function ReceiptThumbnail({
  receiptId,
  fileName,
  alt,
  onClick,
  className,
  layout = "sidebar",
}: ReceiptThumbnailProps) {
  const [src, setSrc] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const isPdf = isPdfReceipt(fileName);

  useEffect(() => {
    if (isPdf) {
      setLoading(false);
      return;
    }

    let revoked: string | null = null;
    const controller = new AbortController();

    async function load() {
      setLoading(true);
      setFailed(false);
      setSrc(null);

      try {
        const res = await fetch(receiptFileUrl(receiptId), {
          signal: controller.signal,
          credentials: "same-origin",
        });
        if (!res.ok) throw new Error("Failed to load");
        const blob = await res.blob();
        revoked = URL.createObjectURL(blob);
        setSrc(revoked);
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void load();

    return () => {
      controller.abort();
      if (revoked) URL.revokeObjectURL(revoked);
    };
  }, [receiptId, isPdf]);

  const shellClass = cn(
    "flex shrink-0 items-center justify-center overflow-hidden bg-muted",
    layout === "cover"
      ? "relative aspect-[4/3] w-full border-b"
      : "absolute inset-y-3 left-3 right-0 rounded-sm border",
    className,
  );

  const body = (
    <>
      {loading ? (
        <ThumbnailSkeleton layout={layout} />
      ) : isPdf ? (
        <div className="flex flex-col items-center gap-1 p-2 text-muted-foreground">
          <FileText className="size-6 text-quiet" />
          <span className="text-[10px] font-medium">PDF</span>
        </div>
      ) : failed || !src ? (
        <span className="px-2 text-center text-[10px] text-muted-foreground">
          No preview
        </span>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={alt}
          className={cn(
            layout === "cover"
              ? "h-full w-full object-contain object-center p-2"
              : "h-full w-full object-cover object-top",
          )}
        />
      )}
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={cn(
          shellClass,
          "group transition hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[hsl(var(--focus-ring))]",
        )}
        aria-label={`View ${alt}`}
      >
        {body}
        <span className="pointer-events-none absolute inset-0 bg-black/0 transition group-hover:bg-black/5" />
      </button>
    );
  }

  return <div className={shellClass}>{body}</div>;
}
