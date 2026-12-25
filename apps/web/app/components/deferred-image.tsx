"use client";

import Image, { type ImageProps } from "next/image";
import { useEffect, useRef, useState } from "react";

type DeferredImageProps = {
  src: ImageProps["src"];
  alt: string;
  fill: true;
  sizes: string;
  quality?: number;
  className?: string;
};

const callbacks = new Map<Element, () => void>();
let sharedObserver: IntersectionObserver | null = null;

function getSharedObserver() {
  if (!sharedObserver) {
    sharedObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const callback = callbacks.get(entry.target);
          callbacks.delete(entry.target);
          sharedObserver?.unobserve(entry.target);
          callback?.();
        }
      },
      { rootMargin: "300px 0px" }
    );
  }

  return sharedObserver;
}

export function DeferredImage(props: DeferredImageProps) {
  const hostRef = useRef<HTMLSpanElement>(null);
  const [shouldLoad, setShouldLoad] = useState(false);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;

    if (!("IntersectionObserver" in window)) {
      setShouldLoad(true);
      return undefined;
    }

    const observer = getSharedObserver();
    callbacks.set(host, () => setShouldLoad(true));
    observer.observe(host);

    return () => {
      callbacks.delete(host);
      observer.unobserve(host);
    };
  }, []);

  return (
    <span
      ref={hostRef}
      aria-hidden="true"
      style={{ position: "absolute", inset: 0, display: "block" }}
    >
      {shouldLoad ? <Image {...props} loading="eager" /> : null}
    </span>
  );
}
