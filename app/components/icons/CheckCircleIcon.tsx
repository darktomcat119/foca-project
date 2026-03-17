import React from 'react';
import Svg, { Path, Circle } from 'react-native-svg';

interface IconProps {
  size?: number;
  color?: string;
}

// Checkmark in circle icon - with depth and shine
export const CheckCircleIcon: React.FC<IconProps> = ({ size = 24, color = '#58CC02' }) => {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {/* Shadow circle */}
      <Circle
        cx="12"
        cy="12.5"
        r="10"
        fill="#3D9900"
      />
      {/* Main circle background */}
      <Circle
        cx="12"
        cy="12"
        r="10"
        fill={color}
      />
      {/* Highlight arc */}
      <Path
        d="M6 7C8 4.5 10 3.5 14 4C10 4 7 6 6 10Z"
        fill="#7CE842"
        opacity={0.5}
      />
      {/* Checkmark */}
      <Path
        d="M7.5 12L10.5 15L16.5 9"
        stroke="#FFFFFF"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
};
