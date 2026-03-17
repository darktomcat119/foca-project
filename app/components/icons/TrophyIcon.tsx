import React from 'react';
import Svg, { Path, Circle, Rect } from 'react-native-svg';

interface IconProps {
  size?: number;
  color?: string;
}

export const TrophyIcon: React.FC<IconProps> = ({ size = 24, color = '#FFC800' }) => {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {/* Trophy cup body - gold fill */}
      <Path
        d="M18 9V13C18 15.2091 16.2091 17 14 17H10C7.79086 17 6 15.2091 6 13V9"
        fill="#FFD54F"
      />
      <Path
        d="M6 9C6 9 6 4 12 4C18 4 18 9 18 9"
        fill="#FFC800"
      />
      {/* Trophy cup outline - darker gold */}
      <Path
        d="M18 9V13C18 15.2091 16.2091 17 14 17H10C7.79086 17 6 15.2091 6 13V9"
        stroke="#E5A800"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M6 9C6 9 6 4 12 4C18 4 18 9 18 9"
        stroke="#E5A800"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Highlight on cup */}
      <Path
        d="M8 6C8 6 9 5 12 5C12 5 9 6 9 10"
        stroke="#FFE082"
        strokeWidth="1.5"
        strokeLinecap="round"
        opacity={0.7}
      />
      {/* Left handle - orange accent */}
      <Path
        d="M6 9H4.5C3.83696 9 3.20107 9.26339 2.73223 9.73223C2.26339 10.2011 2 10.837 2 11.5C2 12.163 2.26339 12.7989 2.73223 13.2678C3.20107 13.7366 3.83696 14 4.5 14H6"
        stroke="#FF9800"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Right handle - orange accent */}
      <Path
        d="M18 9H19.5C20.163 9 20.7989 9.26339 21.2678 9.73223C21.7366 10.2011 22 10.837 22 11.5C22 12.163 21.7366 12.7989 21.2678 13.2678C20.7989 13.7366 20.163 14 19.5 14H18"
        stroke="#FF9800"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Base stem */}
      <Path
        d="M12 17V20"
        stroke="#E5A800"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Base plate */}
      <Rect x="8" y="19.5" width="8" height="2" rx="1" fill="#E5A800" />
      {/* Star on trophy */}
      <Path
        d="M12 8L12.8 10H14.5L13.2 11.2L13.7 13L12 11.8L10.3 13L10.8 11.2L9.5 10H11.2L12 8Z"
        fill="#FFFFFF"
        opacity={0.9}
      />
    </Svg>
  );
};
