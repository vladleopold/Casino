"use client";

import { useState } from "react";
import Image from "next/image";

type TopIconCarouselItem = {
  id: string;
  title: string;
  image: string;
  rank?: string;
};

interface TopIconCarouselProps {
  items: TopIconCarouselItem[];
  className?: string;
}

function getTone(value: string) {
  const hash = Array.from(value).reduce((sum, char) => sum + char.charCodeAt(0), 0);
  return ["gold", "violet", "green", "blue"][hash % 4];
}

function CarouselTrack({
  items,
  hidden = false
}: {
  items: TopIconCarouselItem[];
  hidden?: boolean;
}) {
  return (
    <div className="slotcity-top10-track" aria-hidden={hidden}>
      {items.map((item, index) => (
        <CarouselChip key={`${hidden ? "clone" : "primary"}-${item.id}-${index}`} item={item} index={index} />
      ))}
    </div>
  );
}

function CarouselChip({ item, index }: { item: TopIconCarouselItem; index: number }) {
  const [loaded, setLoaded] = useState(false);
  const tone = getTone(item.title);
  return (
    <div className="slotcity-top10-chip" title={`${item.rank ?? String(index + 1)}. ${item.title}`}>
      <div className={`slotcity-top10-chip-media slotcity-game-media-tone-${tone}`}>
        {!loaded ? <div className="slotcity-game-placeholder" aria-hidden="true">
          {Array.from({ length: 20 }, (_, tile) => <span key={tile} />)}
        </div> : null}
        <Image
          src={item.image}
          alt={item.title}
          fill
          sizes="164px"
          loading="lazy"
          className={loaded ? "slotcity-game-art is-loaded" : "slotcity-game-art"}
          onLoad={() => setLoaded(true)}
        />
        <span className="slotcity-top10-chip-rank">{item.rank ?? String(index + 1)}</span>
      </div>
      <span className="slotcity-sr-only">{item.title}</span>
    </div>
  );
}

export function TopIconCarousel({ items, className }: TopIconCarouselProps) {
  if (!items.length) return null;
  return (
    <div className={["slotcity-top10-carousel", className].filter(Boolean).join(" ")}>
      <div className="slotcity-top10-viewport" aria-label="ТОП 10">
        <div className="slotcity-top10-marquee">
          <CarouselTrack items={items} />
          <CarouselTrack items={items} hidden />
        </div>
      </div>
    </div>
  );
}
