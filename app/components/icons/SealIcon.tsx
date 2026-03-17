import React from 'react';
import Svg, { Path, Circle, Ellipse } from 'react-native-svg';

interface IconProps {
  size?: number;
  color?: string;
}

// Cute seal mascot icon
export const SealIcon: React.FC<IconProps> = ({ size = 24, color = '#4A5568' }) => {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {/* Body */}
      <Ellipse
        cx="12"
        cy="14"
        rx="8"
        ry="6"
        fill={color}
      />
      {/* Head */}
      <Circle
        cx="12"
        cy="8"
        r="5"
        fill={color}
      />
      {/* Left eye */}
      <Circle cx="10" cy="7" r="1.2" fill="#FFFFFF" />
      <Circle cx="10.3" cy="7" r="0.6" fill="#1A1A1A" />
      {/* Right eye */}
      <Circle cx="14" cy="7" r="1.2" fill="#FFFFFF" />
      <Circle cx="14.3" cy="7" r="0.6" fill="#1A1A1A" />
      {/* Nose */}
      <Ellipse cx="12" cy="9" rx="1.5" ry="1" fill="#1A1A1A" />
      {/* Whiskers left */}
      <Path
        d="M8 9L5 8M8 10L5 10M8 11L5 12"
        stroke="#FFFFFF"
        strokeWidth="0.5"
        strokeLinecap="round"
        opacity="0.6"
      />
      {/* Whiskers right */}
      <Path
        d="M16 9L19 8M16 10L19 10M16 11L19 12"
        stroke="#FFFFFF"
        strokeWidth="0.5"
        strokeLinecap="round"
        opacity="0.6"
      />
      {/* Flippers */}
      <Ellipse
        cx="5"
        cy="15"
        rx="2"
        ry="1"
        fill={color}
        transform="rotate(-30 5 15)"
      />
      <Ellipse
        cx="19"
        cy="15"
        rx="2"
        ry="1"
        fill={color}
        transform="rotate(30 19 15)"
      />
    </Svg>
  );
};
