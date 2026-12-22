"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

/** Foto redonda da pessoa; sem foto (ou se ela não carregar), mostra as iniciais. */
export function PersonAvatar({
  photoUrl,
  initials,
  className,
}: {
  photoUrl?: string | null;
  initials: string;
  className?: string;
}) {
  const [brokenUrl, setBrokenUrl] = useState<string | null>(null);
  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-cream-200 font-bold text-wine-900",
        className
      )}
    >
      {photoUrl && photoUrl !== brokenUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={photoUrl}
          alt=""
          onError={() => setBrokenUrl(photoUrl)}
          className="h-full w-full object-cover"
        />
      ) : (
        initials
      )}
    </span>
  );
}
