"use client";

import React from "react";

export function VideoPreview({
  url,
  className = "",
  controls = true,
}: {
  url: string;
  className?: string;
  controls?: boolean;
}) {
  return (
    <video
      src={url}
      controls={controls}
      playsInline
      preload="metadata"
      className={`w-full rounded-xl bg-black object-contain ${className}`}
    >
      Your browser does not support embedded video playback.
    </video>
  );
}
