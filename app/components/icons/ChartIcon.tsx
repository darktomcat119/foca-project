import React from 'react';
import Svg, { Path, Polyline, Circle } from 'react-native-svg';

interface IconProps {
  size?: number;
  color?: string;
}

// Trending up chart icon - multi-colored data points
export const ChartIcon: React.FC<IconProps> = ({ size = 24, color = '#58CC02' }) => {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {/* Background area under the line */}
      <Path
        d="M3 17L9 11L13 15L21 7V17H3Z"
        fill={color}
        opacity={0.1}
      />
      {/* Chart line going up */}
      <Polyline
        points="3,17 9,11 13,15 21,7"
        stroke={color}
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      {/* Arrow head */}
      <Polyline
        points="16,7 21,7 21,12"
        stroke={color}
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      {/* Data points - each a different color */}
      <Circle cx="3" cy="17" r="2" fill="#FF6B6B" />
      <Circle cx="9" cy="11" r="2" fill="#FF9800" />
      <Circle cx="13" cy="15" r="2" fill="#FFC107" />
      <Circle cx="21" cy="7" r="2" fill={color} />
      {/* Inner dots on data points */}
      <Circle cx="3" cy="17" r="0.8" fill="#FFFFFF" />
      <Circle cx="9" cy="11" r="0.8" fill="#FFFFFF" />
      <Circle cx="13" cy="15" r="0.8" fill="#FFFFFF" />
      <Circle cx="21" cy="7" r="0.8" fill="#FFFFFF" />
    </Svg>
  );
};
