import React from 'react';
import Svg, { Path, Circle, Rect, Line } from 'react-native-svg';

interface IconProps {
  size?: number;
  color?: string;
}

// Health/Fitness Icon (Dumbbell) - Red/Pink tones
export const HealthIcon: React.FC<IconProps> = ({ size = 24, color = '#FF6B6B' }) => {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Rect x="3" y="9" width="3" height="6" rx="1" fill={color} opacity="0.8" />
      <Rect x="18" y="9" width="3" height="6" rx="1" fill={color} opacity="0.8" />
      <Line x1="6" y1="12" x2="18" y2="12" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
      <Rect x="9" y="10" width="2" height="4" rx="1" fill={color} />
      <Rect x="13" y="10" width="2" height="4" rx="1" fill={color} />
    </Svg>
  );
};

// Home Icon - Blue tones
export const HomeIcon: React.FC<IconProps> = ({ size = 24, color = '#5B95D8' }) => {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M5 10V20C5 20.55 5.45 21 6 21H9V16C9 15.45 9.45 15 10 15H14C14.55 15 15 15.45 15 16V21H18C18.55 21 19 20.55 19 20V10"
        fill={color}
        opacity="0.2"
      />
      <Path
        d="M3 12L12 3L21 12"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M5 10V20C5 20.55 5.45 21 6 21H9V16C9 15.45 9.45 15 10 15H14C14.55 15 15 15.45 15 16V21H18C18.55 21 19 20.55 19 20V10"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
};

// Study/Book Icon - Purple tones
export const StudyIcon: React.FC<IconProps> = ({ size = 24, color = '#9B59B6' }) => {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M6.5 2H20V22H6.5C5.12 22 4 20.88 4 19.5V4.5C4 3.12 5.12 2 6.5 2Z"
        fill={color}
        opacity="0.15"
      />
      <Path
        d="M4 19.5C4 18.12 5.12 17 6.5 17H20"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
      />
      <Path
        d="M6.5 2H20V22H6.5C5.12 22 4 20.88 4 19.5V4.5C4 3.12 5.12 2 6.5 2Z"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
      />
      <Path d="M9 7H15" stroke={color} strokeWidth="1.5" strokeLinecap="round" />
      <Path d="M9 10H13" stroke={color} strokeWidth="1.5" strokeLinecap="round" opacity="0.6" />
    </Svg>
  );
};

// Social/People Icon - Teal tones
export const SocialIcon: React.FC<IconProps> = ({ size = 24, color = '#26A69A' }) => {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx="9" cy="7" r="4" fill={color} opacity="0.2" stroke={color} strokeWidth="2" />
      <Path
        d="M3 21C3 17.13 5.69 14 9 14C12.31 14 15 17.13 15 21"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
      />
      <Circle cx="16" cy="8" r="3" fill="#FF9800" opacity="0.2" stroke="#FF9800" strokeWidth="1.5" />
      <Path
        d="M19 14C21.21 14 23 15.79 23 18V21"
        stroke="#FF9800"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </Svg>
  );
};

// Check/Task Complete Icon - Green with circle
export const CheckIcon: React.FC<IconProps> = ({ size = 24, color = '#10B981' }) => {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx="12" cy="12" r="10" fill={color} opacity="0.15" />
      <Path
        d="M7.5 12L10.5 15.5L17 8.5"
        stroke={color}
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
};

// Timer/Pomodoro Icon - Blue/indigo tones
export const TimerIcon: React.FC<IconProps> = ({ size = 24, color = '#5C6BC0' }) => {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx="12" cy="13" r="8" fill={color} opacity="0.12" stroke={color} strokeWidth="2" />
      <Path d="M12 9V13L15 15" stroke={color} strokeWidth="2" strokeLinecap="round" />
      <Path d="M9 3H15" stroke={color} strokeWidth="2" strokeLinecap="round" />
      <Circle cx="12" cy="13" r="1.5" fill={color} />
    </Svg>
  );
};

// Streak/Flame Icon - Orange/Red/Yellow multi-tone (always colorful)
export const FlameIcon: React.FC<IconProps> = ({ size = 24 }) => {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {/* Outer flame - deep orange/red */}
      <Path
        d="M12 2C12 2 5.5 7.5 5.5 13.5C5.5 17.09 8.41 20 12 20C15.59 20 18.5 17.09 18.5 13.5C18.5 7.5 12 2 12 2Z"
        fill="#FF6B35"
      />
      {/* Middle flame - orange */}
      <Path
        d="M12 6C12 6 8 10 8 14C8 16.21 9.79 18 12 18C14.21 18 16 16.21 16 14C16 10 12 6 12 6Z"
        fill="#FF9800"
      />
      {/* Inner flame - yellow */}
      <Path
        d="M12 10.5C12 10.5 9.8 13 9.8 15C9.8 16.22 10.78 17.2 12 17.2C13.22 17.2 14.2 16.22 14.2 15C14.2 13 12 10.5 12 10.5Z"
        fill="#FFC107"
      />
    </Svg>
  );
};

/**
 * Streak flame tiers based on streak length:
 * Tier 1 (3-6): Default orange flame
 * Tier 2 (7-13): Bronze flame
 * Tier 3 (14-29): Silver flame
 * Tier 4 (30-99): Gold flame
 * Tier 5 (100-364): Diamond/blue flame
 * Tier 6 (365+): Eternal/purple flame
 */
export function getStreakTier(streak: number): { tier: number; name: string; outer: string; middle: string; inner: string } {
  if (streak >= 365) return { tier: 6, name: 'eternal', outer: '#9C27B0', middle: '#CE93D8', inner: '#F3E5F5' };
  if (streak >= 100) return { tier: 5, name: 'diamond', outer: '#1565C0', middle: '#42A5F5', inner: '#BBDEFB' };
  if (streak >= 30)  return { tier: 4, name: 'gold', outer: '#E65100', middle: '#FF9800', inner: '#FFD54F' };
  if (streak >= 14)  return { tier: 3, name: 'silver', outer: '#546E7A', middle: '#90A4AE', inner: '#ECEFF1' };
  if (streak >= 7)   return { tier: 2, name: 'bronze', outer: '#BF360C', middle: '#E64A19', inner: '#FFAB91' };
  return { tier: 1, name: 'default', outer: '#FF6B35', middle: '#FF9800', inner: '#FFC107' };
}

export const TieredFlameIcon: React.FC<{ size?: number; streak?: number }> = ({ size = 24, streak = 0 }) => {
  const { outer, middle, inner } = getStreakTier(streak);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 2C12 2 5.5 7.5 5.5 13.5C5.5 17.09 8.41 20 12 20C15.59 20 18.5 17.09 18.5 13.5C18.5 7.5 12 2 12 2Z"
        fill={outer}
      />
      <Path
        d="M12 6C12 6 8 10 8 14C8 16.21 9.79 18 12 18C14.21 18 16 16.21 16 14C16 10 12 6 12 6Z"
        fill={middle}
      />
      <Path
        d="M12 10.5C12 10.5 9.8 13 9.8 15C9.8 16.22 10.78 17.2 12 17.2C13.22 17.2 14.2 16.22 14.2 15C14.2 13 12 10.5 12 10.5Z"
        fill={inner}
      />
    </Svg>
  );
};

// Star/XP Icon - Gold with highlight (always colorful)
export const StarIcon: React.FC<IconProps> = ({ size = 24 }) => {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {/* Shadow/dark layer */}
      <Path
        d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z"
        fill="#E5A800"
      />
      {/* Main star */}
      <Path
        d="M12 3L14.8 8.7L21 9.6L16.5 14L17.6 20.2L12 17.2L6.4 20.2L7.5 14L3 9.6L9.2 8.7L12 3Z"
        fill="#FFC800"
      />
      {/* Highlight */}
      <Path
        d="M12 3L9.2 8.7L3 9.6L7.5 14L6.4 20.2L12 17.2"
        fill="#FFE066"
        opacity="0.5"
      />
    </Svg>
  );
};

// Coin Icon - Gold with dollar sign (always colorful)
export const CoinIcon: React.FC<IconProps> = ({ size = 24 }) => {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {/* Outer ring shadow */}
      <Circle cx="12" cy="12.5" r="9.5" fill="#CC8C00" />
      {/* Main coin body */}
      <Circle cx="12" cy="12" r="9.5" fill="#FFB100" />
      {/* Inner ring highlight */}
      <Circle cx="12" cy="12" r="7.5" fill="none" stroke="#FFD54F" strokeWidth="1" />
      {/* Dollar sign */}
      <Path
        d="M12 7V17M9.5 10H13.5C14.33 10 15 10.67 15 11.5C15 12.33 14.33 13 13.5 13H10.5C9.67 13 9 13.67 9 14.5C9 15.33 9.67 16 10.5 16H14.5"
        stroke="#FFFFFF"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
};

// Warning/Alert Icon - Red/Orange
export const AlertIcon: React.FC<IconProps> = ({ size = 24, color = '#FF4B4B' }) => {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx="12" cy="12" r="10" fill={color} opacity="0.12" stroke={color} strokeWidth="2" />
      <Path d="M12 8V13" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
      <Circle cx="12" cy="16.5" r="1.2" fill={color} />
    </Svg>
  );
};

// Sun Icon (for light mode) - Warm yellow/orange
export const SunIcon: React.FC<IconProps> = ({ size = 24, color = '#FFC800' }) => {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx="12" cy="12" r="5" fill={color} />
      <Circle cx="12" cy="12" r="3.5" fill="#FFE066" opacity="0.6" />
      <Path
        d="M12 2V4M12 20V22M2 12H4M20 12H22M4.93 4.93L6.34 6.34M17.66 17.66L19.07 19.07M4.93 19.07L6.34 17.66M17.66 6.34L19.07 4.93"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
      />
    </Svg>
  );
};

// Moon Icon (for dark mode) - Cool blue/purple
export const MoonIcon: React.FC<IconProps> = ({ size = 24, color = '#7C8CFF' }) => {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"
        fill={color}
      />
      <Path
        d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"
        fill="#A5B4FC"
        opacity="0.3"
      />
      <Circle cx="10" cy="9" r="1" fill="#C7D2FE" opacity="0.6" />
      <Circle cx="8" cy="14" r="0.7" fill="#C7D2FE" opacity="0.4" />
    </Svg>
  );
};

// Close/X Icon
export const CloseIcon: React.FC<IconProps> = ({ size = 24, color = '#777' }) => {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx="12" cy="12" r="10" fill={color} opacity="0.08" />
      <Path
        d="M15.5 8.5L8.5 15.5M8.5 8.5L15.5 15.5"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
      />
    </Svg>
  );
};

// Controller/Gamepad Icon - Purple/Blue tones
export const ControllerIcon: React.FC<IconProps> = ({ size = 24, color = '#7C4DFF' }) => {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Rect x="2" y="6" width="20" height="12" rx="3" fill={color} opacity="0.15" stroke={color} strokeWidth="2" />
      {/* D-pad */}
      <Rect x="6" y="11" width="4" height="2" rx="0.5" fill={color} />
      <Rect x="7" y="10" width="2" height="4" rx="0.5" fill={color} />
      {/* Buttons - colorful */}
      <Circle cx="16" cy="10" r="1.2" fill="#FF5252" />
      <Circle cx="16" cy="14" r="1.2" fill="#4CAF50" />
      <Circle cx="14" cy="12" r="1.2" fill="#FFC107" />
      <Circle cx="18" cy="12" r="1.2" fill="#2196F3" />
    </Svg>
  );
};
