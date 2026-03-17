import React from 'react';
import Svg, { Path, Circle } from 'react-native-svg';

interface IconProps {
  size?: number;
  color?: string;
}

export const EyeIcon: React.FC<IconProps> = ({ size = 24, color = '#777' }) => {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M2 12C2 12 5 5 12 5C19 5 22 12 22 12C22 12 19 19 12 19C5 19 2 12 2 12Z"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Circle cx="12" cy="12" r="3" stroke={color} strokeWidth="2" />
    </Svg>
  );
};

export const EyeOffIcon: React.FC<IconProps> = ({ size = 24, color = '#777' }) => {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M3 3L21 21"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
      />
      <Path
        d="M10.584 10.587C10.2087 10.9623 9.99996 11.4696 9.99996 12C9.99996 13.1046 10.8954 14 12 14C12.5304 14 13.0377 13.7913 13.413 13.416"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
      />
      <Path
        d="M17.357 17.349C15.726 18.449 13.942 19 12 19C5 19 2 12 2 12C2.889 10.25 4.233 8.645 5.876 7.43"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
      />
      <Path
        d="M9.88 5.88C10.564 5.639 11.277 5.5 12 5.5C19 5.5 22 12.5 22 12.5C21.537 13.346 20.952 14.113 20.298 14.794"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
      />
    </Svg>
  );
};
