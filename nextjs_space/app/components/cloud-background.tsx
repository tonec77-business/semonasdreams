"use client";

export function CloudBackground({ variant = 'dark' }: { variant?: 'dark' | 'light' }) {
  const isDark = variant === 'dark';

  return (
    <div className="cloud-bg-container" aria-hidden="true">
      {/* Ambient glow */}
      <div className={isDark ? 'cloud-glow-gold' : 'cloud-glow-gold-light'} />
      <div className={isDark ? 'cloud-glow-platinum' : 'cloud-glow-platinum-light'} />

      {/* Cloud layers - pure CSS animated */}
      <div className="cloud cloud-1" />
      <div className="cloud cloud-2" />
      <div className="cloud cloud-3" />
      <div className="cloud cloud-4" />
      <div className="cloud cloud-5" />
      <div className="cloud cloud-6" />
      <div className="cloud cloud-7" />
      <div className="cloud cloud-8" />
    </div>
  );
}
