import React from 'react';
import Svg, { Path, Circle, Rect, Polygon } from 'react-native-svg';

interface IconProps {
  size?: number;
  color?: string;
}

// Beautiful celebration icon with confetti bursts
export const CelebrationIcon: React.FC<IconProps> = ({ size = 48, color = '#FFC800' }) => {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" fill="none">
      {/* Confetti pieces - colorful and dynamic */}

      {/* Top left confetti - pink */}
      <Rect
        x="8"
        y="8"
        width="4"
        height="8"
        rx="1"
        fill="#FF6B9D"
        transform="rotate(-20 8 8)"
      />

      {/* Top right confetti - blue */}
      <Circle cx="52" cy="10" r="3" fill="#4FC3F7" />

      {/* Left confetti - purple */}
      <Polygon
        points="10,28 12,32 14,28 16,30"
        fill="#9C27B0"
        transform="rotate(-30 12 30)"
      />

      {/* Right confetti - orange */}
      <Rect
        x="48"
        y="24"
        width="6"
        height="3"
        rx="1"
        fill="#FF9800"
        transform="rotate(25 48 24)"
      />

      {/* Bottom left confetti - green */}
      <Circle cx="14" cy="48" r="2.5" fill="#4CAF50" />

      {/* Bottom right confetti - red */}
      <Polygon
        points="50,44 52,48 54,44"
        fill="#F44336"
        transform="rotate(15 52 46)"
      />

      {/* Center confetti - yellow */}
      <Rect
        x="28"
        y="8"
        width="3"
        height="6"
        rx="1"
        fill="#FFC107"
        transform="rotate(45 28 8)"
      />

      {/* Additional scattered confetti pieces */}
      <Circle cx="38" cy="12" r="2" fill="#FF6B9D" />
      <Rect
        x="18"
        y="18"
        width="4"
        height="4"
        rx="1"
        fill="#4FC3F7"
        transform="rotate(-45 18 18)"
      />
      <Circle cx="44" cy="48" r="2.5" fill="#9C27B0" />
      <Polygon
        points="24,50 26,54 28,50"
        fill="#FF9800"
      />

      {/* Central star burst - main focal point */}
      <Path
        d="M32 16L34.5 26.5L45 29L34.5 31.5L32 42L29.5 31.5L19 29L29.5 26.5L32 16Z"
        fill={color}
        stroke="#FFD700"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />

      {/* Inner star detail */}
      <Path
        d="M32 22L33.2 27.8L39 29L33.2 30.2L32 36L30.8 30.2L25 29L30.8 27.8L32 22Z"
        fill="#FFF"
        opacity="0.8"
      />

      {/* Sparkle effects around the star */}
      <Circle cx="42" cy="20" r="1.5" fill="#FFF" opacity="0.9" />
      <Circle cx="22" cy="22" r="1" fill="#FFF" opacity="0.8" />
      <Circle cx="40" cy="38" r="1.5" fill="#FFF" opacity="0.9" />
      <Circle cx="24" cy="36" r="1" fill="#FFF" opacity="0.8" />
    </Svg>
  );
};
