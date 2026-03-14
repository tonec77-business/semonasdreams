"use client";
import { useEffect, useState } from 'react';

interface Cloud {
  id: number;
  width: number;
  height: number;
  top: number;
  opacity: number;
  duration: number;
  delay: number;
  blur: number;
  direction: 'left' | 'right';
}

export function CloudBackground({ variant = 'dark' }: { variant?: 'dark' | 'light' }) {
  const [clouds, setClouds] = useState<Cloud[]>([]);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const generated: Cloud[] = Array.from({ length: 12 }, (_, i) => ({
      id: i,
      width: 200 + (i * 73 % 400),
      height: 60 + (i * 37 % 120),
      top: (i * 23 % 90),
      opacity: 0.03 + (i * 17 % 8) / 100,
      duration: 40 + (i * 41 % 60),
      delay: -(i * 13 % 50),
      blur: 40 + (i * 29 % 60),
      direction: i % 2 === 0 ? 'left' : 'right' as const,
    }));
    setClouds(generated);
  }, []);

  if (!mounted) return null;

  const isDark = variant === 'dark';
  const cloudColor = isDark ? 'rgba(212, 175, 55,' : 'rgba(180, 160, 100,';

  return (
    <div className="cloud-bg-container" aria-hidden="true">
      {/* Ambient glow layers */}
      <div
        className="cloud-ambient-glow"
        style={{
          background: isDark
            ? 'radial-gradient(ellipse 80% 50% at 20% 50%, rgba(212,175,55,0.04) 0%, transparent 70%)'
            : 'radial-gradient(ellipse 80% 50% at 20% 50%, rgba(180,160,100,0.06) 0%, transparent 70%)',
        }}
      />
      <div
        className="cloud-ambient-glow"
        style={{
          background: isDark
            ? 'radial-gradient(ellipse 60% 40% at 80% 30%, rgba(229,228,226,0.03) 0%, transparent 70%)'
            : 'radial-gradient(ellipse 60% 40% at 80% 30%, rgba(200,195,185,0.05) 0%, transparent 70%)',
        }}
      />

      {/* Clouds */}
      {clouds.map((cloud) => (
        <div
          key={cloud.id}
          className={cloud.direction === 'left' ? 'cloud-drift-left' : 'cloud-drift-right'}
          style={{
            position: 'absolute',
            top: `${cloud.top}%`,
            width: `${cloud.width}px`,
            height: `${cloud.height}px`,
            borderRadius: '50%',
            background: `radial-gradient(ellipse at center, ${cloudColor}${cloud.opacity}) 0%, transparent 70%)`,
            filter: `blur(${cloud.blur}px)`,
            animationDuration: `${cloud.duration}s`,
            animationDelay: `${cloud.delay}s`,
            willChange: 'transform',
            pointerEvents: 'none',
          }}
        />
      ))}

      {/* Extra wispy layers for depth */}
      <div className="cloud-wisp cloud-drift-left" style={{
        top: '15%', width: '600px', height: '200px',
        background: `radial-gradient(ellipse at center, ${cloudColor}0.035) 0%, transparent 70%)`,
        filter: 'blur(80px)',
        animationDuration: '70s',
        animationDelay: '-20s',
      }} />
      <div className="cloud-wisp cloud-drift-right" style={{
        top: '60%', width: '500px', height: '150px',
        background: `radial-gradient(ellipse at center, ${cloudColor}0.025) 0%, transparent 70%)`,
        filter: 'blur(70px)',
        animationDuration: '80s',
        animationDelay: '-35s',
      }} />
      <div className="cloud-wisp cloud-drift-left" style={{
        top: '80%', width: '700px', height: '180px',
        background: isDark
          ? 'radial-gradient(ellipse at center, rgba(229,228,226,0.02) 0%, transparent 70%)'
          : 'radial-gradient(ellipse at center, rgba(200,195,185,0.03) 0%, transparent 70%)',
        filter: 'blur(90px)',
        animationDuration: '90s',
        animationDelay: '-10s',
      }} />
    </div>
  );
}
