import React from 'react';
import Svg, { Path, Rect, Circle } from 'react-native-svg';

interface IconProps {
  size?: number;
  color?: string;
}

// Locked achievement icon - padlock with depth and color
export const LockedIcon: React.FC<IconProps> = ({ size = 24, color = '#78909C' }) => {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {/* Lock body - filled with subtle tone */}
      <Rect
        x="5"
        y="11"
        width="14"
        height="10"
        rx="2"
        fill={color}
        opacity={0.15}
      />
      <Rect
        x="5"
        y="11"
        width="14"
        height="10"
        rx="2"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Shackle - darker shade */}
      <Path
        d="M7 11V7C7 5.67392 7.52678 4.40215 8.46447 3.46447C9.40215 2.52678 10.6739 2 12 2C13.3261 2 14.5979 2.52678 15.5355 3.46447C16.4732 4.40215 17 5.67392 17 7V11"
        stroke="#546E7A"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Keyhole circle - amber accent */}
      <Circle cx="12" cy="15.5" r="2" fill="#FFB300" opacity={0.9} />
      {/* Keyhole slot */}
      <Path
        d="M12 17V19"
        stroke="#FF8F00"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      {/* Keyhole inner dot */}
      <Circle cx="12" cy="15.5" r="0.8" fill="#FFFFFF" opacity={0.6} />
    </Svg>
  );
};
