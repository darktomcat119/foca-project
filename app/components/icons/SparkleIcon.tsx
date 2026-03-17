import React from 'react';
import Svg, { Path } from 'react-native-svg';

interface IconProps {
  size?: number;
  color?: string;
}

// Sparkle/shine icon - multi-toned gold
export const SparkleIcon: React.FC<IconProps> = ({ size = 24, color = '#FFD700' }) => {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {/* Main 4-point star - deep gold shadow */}
      <Path
        d="M12 2L13.5 8.5L20 10L13.5 11.5L12 18L10.5 11.5L4 10L10.5 8.5L12 2Z"
        fill="#E5A800"
        stroke="#CC8C00"
        strokeWidth="0.5"
        strokeLinejoin="round"
      />
      {/* Main 4-point star - bright gold */}
      <Path
        d="M12 3L13.2 8.8L19 10L13.2 11.2L12 17L10.8 11.2L5 10L10.8 8.8L12 3Z"
        fill={color}
        strokeLinejoin="round"
      />
      {/* Highlight on main star */}
      <Path
        d="M12 3L10.8 8.8L5 10L10.8 8.8L12 5Z"
        fill="#FFE566"
        opacity={0.6}
      />
      {/* Small sparkle top right - pink */}
      <Path
        d="M19 4L19.5 5.5L21 6L19.5 6.5L19 8L18.5 6.5L17 6L18.5 5.5L19 4Z"
        fill="#FF6B9D"
      />
      {/* Small sparkle bottom left - cyan */}
      <Path
        d="M5 16L5.5 17.5L7 18L5.5 18.5L5 20L4.5 18.5L3 18L4.5 17.5L5 16Z"
        fill="#4FC3F7"
      />
    </Svg>
  );
};
