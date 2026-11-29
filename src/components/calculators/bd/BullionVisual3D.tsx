import React, { useEffect, useRef, useState } from 'react';
import { MetalType } from '../../../lib/calculators/bd/goldCalculator';

interface BullionVisual3DProps {
  metal: MetalType;
  className?: string;
}

/**
 * Lightweight 3D Isometric Gold / Silver Bullion Bar SVG with floating & gleam animation.
 * Zero heavy 3D dependencies; hardware-accelerated CSS + SVG SMIL.
 */
export const BullionVisual3D: React.FC<BullionVisual3DProps> = ({
  metal,
  className = 'w-11 h-11',
}) => {
  const isGold = metal === 'gold';

  return (
    <div className={`perspective-stage flex-shrink-0 ${className}`}>
      <svg
        viewBox="0 0 64 64"
        className="w-full h-full animate-float-3d drop-shadow-md"
        aria-hidden="true"
      >
        <defs>
          {/* Gold Faces */}
          <linearGradient id="goldTop" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fde68a" />
            <stop offset="50%" stopColor="#fbbf24" />
            <stop offset="100%" stopColor="#d97706" />
          </linearGradient>
          <linearGradient id="goldFront" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#f59e0b" />
            <stop offset="100%" stopColor="#b45309" />
          </linearGradient>
          <linearGradient id="goldSide" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#d97706" />
            <stop offset="100%" stopColor="#78350f" />
          </linearGradient>

          {/* Silver Faces */}
          <linearGradient id="silverTop" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#f8fafc" />
            <stop offset="50%" stopColor="#cbd5e1" />
            <stop offset="100%" stopColor="#64748b" />
          </linearGradient>
          <linearGradient id="silverFront" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#94a3b8" />
            <stop offset="100%" stopColor="#475569" />
          </linearGradient>
          <linearGradient id="silverSide" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#64748b" />
            <stop offset="100%" stopColor="#334155" />
          </linearGradient>

          <linearGradient id="barGlint" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
            <stop offset="50%" stopColor="#ffffff" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>

          <clipPath id="topFaceClip">
            <polygon points="18,16 48,16 54,28 12,28" />
          </clipPath>
        </defs>

        {/* Soft Drop Shadow */}
        <ellipse cx="32" cy="54" rx="22" ry="4" fill="#000000" opacity="0.16" />

        {/* Back/Bottom Stacked Mini Bar for 3D Depth */}
        <polygon
          points="8,44 56,44 52,50 12,50"
          fill={isGold ? 'url(#goldSide)' : 'url(#silverSide)'}
          opacity="0.7"
        />

        {/* Main 3D Trapezoid Bullion Bar */}
        {/* Top Bevel Face */}
        <polygon
          points="18,16 48,16 54,28 12,28"
          fill={isGold ? 'url(#goldTop)' : 'url(#silverTop)'}
          stroke={isGold ? '#fef3c7' : '#f1f5f9'}
          strokeWidth="0.8"
        />

        {/* Animated Gleam Sweep on Top Face */}
        <g clipPath="url(#topFaceClip)">
          <rect x="-20" y="12" width="16" height="24" fill="url(#barGlint)">
            <animateTransform
              attributeName="transform"
              type="translate"
              values="-10 0; 75 0; 75 0"
              dur="3.2s"
              repeatCount="indefinite"
            />
          </rect>
        </g>

        {/* Front Face */}
        <polygon
          points="12,28 54,28 58,44 8,44"
          fill={isGold ? 'url(#goldFront)' : 'url(#silverFront)'}
          stroke={isGold ? '#fde68a' : '#e2e8f0'}
          strokeWidth="0.5"
        />

        {/* Engraved Purity Stamp */}
        <text
          x="33"
          y="24"
          textAnchor="middle"
          fontFamily="Inter, sans-serif"
          fontSize="6.5"
          fontWeight="800"
          fill={isGold ? '#78350f' : '#1e293b'}
          opacity="0.78"
        >
          {isGold ? '999.9' : '999.0'}
        </text>
        <text
          x="33"
          y="38.5"
          textAnchor="middle"
          fontFamily="Inter, sans-serif"
          fontSize="6"
          fontWeight="800"
          fill={isGold ? '#fffbeb' : '#f8fafc'}
          opacity="0.92"
        >
          {isGold ? 'GOLD' : 'SILVER'}
        </text>
      </svg>
    </div>
  );
};

/**
 * Smoothly interpolates numeric transitions via requestAnimationFrame.
 */
export const useAnimatedNumber = (targetValue: number, duration = 380): number => {
  const [displayValue, setDisplayValue] = useState<number>(targetValue);
  const currentRef = useRef<number>(targetValue);

  useEffect(() => {
    const startValue = currentRef.current;
    if (startValue === targetValue) return;

    const startTime = performance.now();
    let frameId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // Ease out cubic for snappy live ticker feel
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = Math.round(startValue + (targetValue - startValue) * eased);

      currentRef.current = next;
      setDisplayValue(next);

      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      } else {
        currentRef.current = targetValue;
        setDisplayValue(targetValue);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [targetValue, duration]);

  return displayValue;
};

interface AnimatedTakaProps {
  value: number;
  className?: string;
}

export const AnimatedTaka: React.FC<AnimatedTakaProps> = ({ value, className = '' }) => {
  const animated = useAnimatedNumber(value);
  return <span className={`tabular-nums ${className}`}>৳{animated.toLocaleString()}</span>;
};
