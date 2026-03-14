"use client";

import Image from 'next/image';

/**
 * A subtle, repeating hummingbird watermark background.
 * Use as a layer behind page content for brand presence.
 * variant: 'dark' for dark pages, 'light' for white/light sections.
 */
export function HummingbirdBackground({ variant = 'dark' }: { variant?: 'dark' | 'light' }) {
  const opacity = variant === 'dark' ? 'opacity-[0.03]' : 'opacity-[0.04]';

  return (
    <div className={`absolute inset-0 pointer-events-none overflow-hidden ${opacity}`} aria-hidden="true">
      {/* Scattered hummingbird logos at different positions and sizes */}
      {[
        { top: '5%', left: '8%', size: 120, rotate: -15 },
        { top: '15%', right: '12%', size: 90, rotate: 20 },
        { top: '35%', left: '70%', size: 140, rotate: -30 },
        { top: '50%', left: '15%', size: 100, rotate: 10 },
        { top: '65%', right: '20%', size: 110, rotate: -20 },
        { top: '80%', left: '40%', size: 80, rotate: 25 },
        { top: '20%', left: '45%', size: 70, rotate: -5 },
        { top: '72%', left: '5%', size: 95, rotate: 15 },
        { top: '90%', right: '8%', size: 85, rotate: -25 },
      ].map((pos, i) => (
        <div
          key={i}
          className="absolute"
          style={{
            top: pos.top,
            left: 'left' in pos ? pos.left : undefined,
            right: 'right' in pos ? pos.right : undefined,
            width: pos.size,
            height: pos.size,
            transform: `rotate(${pos.rotate}deg)`,
          }}
        >
          <Image
            src="/hummingbird-logo.png"
            alt=""
            width={pos.size}
            height={pos.size}
            className="object-contain"
            sizes={`${pos.size}px`}
          />
        </div>
      ))}
    </div>
  );
}
