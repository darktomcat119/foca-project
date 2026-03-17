import React from 'react';
import Svg, { Path, Circle, Rect, Polygon } from 'react-native-svg';

interface IconProps {
  size?: number;
  color?: string;
}

// Party popper/celebration icon
export const PartyIcon: React.FC<IconProps> = ({ size = 24, color = '#FFC800' }) => {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {/* Party hat/cone */}
      <Path
        d="M4 20L8 8L16 16L4 20Z"
        fill={color}
        stroke={color}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />

      {/* Stripes on cone */}
      <Path
        d="M6.5 14L10 10.5"
        stroke="#FF6B35"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <Path
        d="M8.5 16L12 12.5"
        stroke="#CE82FF"
        strokeWidth="1.5"
        strokeLinecap="round"
      />

      {/* Confetti pieces */}
      {/* Pink confetti */}
      <Rect
        x="14"
        y="4"
        width="2"
        height="4"
        rx="1"
        fill="#FF6B9D"
        transform="rotate(-20 14 4)"
      />

      {/* Blue confetti */}
      <Circle cx="18" cy="6" r="1.5" fill="#1CB0F6" />

      {/* Purple confetti */}
      <Polygon
        points="20,10 21,12 22,10"
        fill="#CE82FF"
      />

      {/* Green confetti */}
      <Circle cx="16" cy="10" r="1" fill="#58CC02" />

      {/* Orange confetti */}
      <Rect
        x="18"
        y="14"
        width="2"
        height="1"
        rx="0.5"
        fill="#FF9600"
        transform="rotate(30 18 14)"
      />

      {/* Sparkles */}
      <Path
        d="M11 5L11.5 6L12 5L11.5 4L11 5Z"
        fill="#FFFFFF"
      />
      <Path
        d="M19 18L19.5 19L20 18L19.5 17L19 18Z"
        fill="#FFFFFF"
      />

      {/* Red confetti */}
      <Circle cx="13" cy="3" r="1" fill="#FF4B4B" />
    </Svg>
  );
};
