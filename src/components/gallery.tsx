"use client";

import Image from "next/image";
import { useState } from "react";

export function Gallery({ images, name }: { images: string[]; name: string }) {
  const [index, setIndex] = useState(0);
  const image = images[index] ?? images[0];
  return (
    <div>
      <div className="relative aspect-3/4 bg-noche-2">
        {image && (
          <Image src={image} alt={name} fill preload sizes="(width >= 48rem) 40rem, 100vw" className="object-cover object-top" />
        )}
      </div>
      {images.length > 1 && (
        <div className="mt-3 flex flex-wrap gap-3">
          {images.map((src, i) => (
            <button
              key={src}
              onClick={() => setIndex(i)}
              aria-label={`Ver foto ${i + 1}`}
              aria-pressed={i === index}
              className="relative h-24 w-18 border-2 border-transparent aria-pressed:border-oro"
            >
              <Image src={src} alt="" fill sizes="72px" className="object-cover object-top" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
