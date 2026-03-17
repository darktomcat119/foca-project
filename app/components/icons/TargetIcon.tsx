import React from 'react';
import Svg, { Circle, Path } from 'react-native-svg';

interface IconProps {
  size?: number;
  color?: string;
}

// Target/bullseye icon - multi-colored rings
export const TargetIcon: React.FC<IconProps> = ({ size = 24, color = '#1CB0F6' }) => {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {/* Outer circle - light blue */}
      <Circle
        cx="12"
        cy="12"
        r="10"
        fill={color}
        opacity={0.1}
      />
      <Circle
        cx="12"
        cy="12"
        r="10"
        stroke={color}
        strokeWidth="2"
        fill="none"
      />
      {/* Middle circle - orange/amber */}
      <Circle
        cx="12"
        cy="12"
        r="6"
        fill="#FF9800"
        opacity={0.15}
      />
      <Circle
        cx="12"
        cy="12"
        r="6"
        stroke="#FF9800"
        strokeWidth="2"
        fill="none"
      />
      {/* Inner bullseye - red */}
      <Circle
        cx="12"
        cy="12"
        r="2.5"
        fill="#FF4B4B"
      />
      {/* Highlight on bullseye */}
      <Circle
        cx="11.3"
        cy="11.3"
        r="0.8"
        fill="#FFFFFF"
        opacity={0.7}
      />
      {/* Arrow hitting target */}
      <Path
        d="M20 4L14 10"
        stroke="#4CAF50"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <Path
        d="M17 4H20V7"
        stroke="#4CAF50"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
};
