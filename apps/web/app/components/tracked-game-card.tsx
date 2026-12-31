"use client";

import { useState } from "react";
import Image from "next/image";

import { TrackedLink } from "./tracked-link";

interface TrackedGameCardProps {
  title: string;
  provider: string;
  image: string;
  rank?: string;
  gameId: string;
  shelfId: string;
  position: number;
}

function getPlaceholderTone(value: string) {
  const hash = Array.from(value).reduce((sum, char) => sum + char.charCodeAt(0), 0);
  return ["gold", "violet", "green", "blue"][hash % 4];
}

export function TrackedGameCard({
  title,
  provider,
  image,
  rank,
  gameId,
  shelfId,
  position
}: TrackedGameCardProps) {
  const href = `/game/${gameId}`;
  const [imageLoaded, setImageLoaded] = useState(false);
  const tone = getPlaceholderTone(`${title}:${provider}`);

  return (
    <TrackedLink
      href={href}
      className="slotcity-game-card slotcity-game-card-button"
      event="game_card_opened"
      payload={{
        gameId,
        shelfId,
        position,
        providerId: provider,
        properties: {
          title,
          provider
        }
      }}
    >
      <div className={`slotcity-game-media slotcity-game-media-tone-${tone}`}>
        {!imageLoaded ? (
          <div className="slotcity-game-placeholder" aria-hidden="true">
            {Array.from({ length: 20 }, (_, index) => <span key={index} />)}
          </div>
        ) : null}
        <Image
          src={image}
          alt={title}
          fill
          sizes="(max-width: 768px) 40vw, 180px"
          quality={55}
          loading="lazy"
          className={imageLoaded ? "slotcity-game-art is-loaded" : "slotcity-game-art"}
          onLoad={() => setImageLoaded(true)}
        />
        {rank ? <div className="slotcity-rank-badge">{rank}</div> : null}
      </div>
      <div className="slotcity-game-copy">
        <strong>{title}</strong>
        <span>{provider}</span>
      </div>
    </TrackedLink>
  );
}
