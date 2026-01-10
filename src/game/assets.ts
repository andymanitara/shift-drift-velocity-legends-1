// Centralized asset registry
// Realistic SVG assets for top-down/rear-view perspective
const svgToDataUri = (svg: string) => `data:image/svg+xml;base64,${btoa(svg)}`;
// 1. Muscle Car (Boxy, wide rear)
const SVG_MUSCLE = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 200">
  <defs>
    <linearGradient id="bodyGrad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" style="stop-color:currentColor;stop-opacity:0.8" />
      <stop offset="50%" style="stop-color:currentColor;stop-opacity:1" />
      <stop offset="100%" style="stop-color:currentColor;stop-opacity:0.8" />
    </linearGradient>
  </defs>
  <!-- Shadow -->
  <ellipse cx="50" cy="100" rx="45" ry="90" fill="rgba(0,0,0,0.4)" />
  <!-- Tires -->
  <rect x="5" y="30" width="15" height="30" rx="4" fill="#111" />
  <rect x="80" y="30" width="15" height="30" rx="4" fill="#111" />
  <rect x="2" y="140" width="20" height="40" rx="4" fill="#111" />
  <rect x="78" y="140" width="20" height="40" rx="4" fill="#111" />
  <!-- Body -->
  <path d="M20 20 L80 20 L85 60 L85 180 L15 180 L15 60 Z" fill="url(#bodyGrad)" stroke="#111" stroke-width="1" />
  <!-- Roof/Cabin -->
  <path d="M25 60 L75 60 L70 140 L30 140 Z" fill="#1a1a1a" stroke="#333" stroke-width="1" />
  <!-- Rear Window -->
  <path d="M32 110 L68 110 L70 135 L30 135 Z" fill="#000" opacity="0.8" />
  <!-- Hood Vents -->
  <rect x="40" y="30" width="20" height="25" fill="#000" opacity="0.3" />
  <!-- Tail Lights -->
  <rect x="18" y="180" width="20" height="6" fill="#cc0000" />
  <rect x="62" y="180" width="20" height="6" fill="#cc0000" />
</svg>
`;
// 2. Sport Car (Sleek, curvy)
const SVG_SPORT = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 200">
  <!-- Shadow -->
  <ellipse cx="50" cy="100" rx="40" ry="90" fill="rgba(0,0,0,0.4)" />
  <!-- Tires -->
  <rect x="8" y="35" width="12" height="25" rx="3" fill="#111" />
  <rect x="80" y="35" width="12" height="25" rx="3" fill="#111" />
  <rect x="5" y="145" width="16" height="35" rx="3" fill="#111" />
  <rect x="79" y="145" width="16" height="35" rx="3" fill="#111" />
  <!-- Body -->
  <path d="M25 15 Q50 5 75 15 L85 50 L88 185 L12 185 L15 50 Z" fill="currentColor" stroke="#111" stroke-width="1" />
  <!-- Cabin -->
  <path d="M30 60 L70 60 L72 130 L28 130 Z" fill="#111" />
  <!-- Windshield -->
  <path d="M30 60 L70 60 L68 80 L32 80 Z" fill="#222" />
  <!-- Rear Window -->
  <path d="M30 110 L70 110 L72 130 L28 130 Z" fill="#000" opacity="0.9" />
  <!-- Spoiler -->
  <rect x="15" y="175" width="70" height="8" fill="#111" />
  <!-- Tail Lights -->
  <rect x="20" y="185" width="60" height="4" fill="#cc0000" />
</svg>
`;
// 3. Super Car (Aggressive, wide)
const SVG_SUPER = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 200">
  <!-- Shadow -->
  <ellipse cx="50" cy="100" rx="48" ry="95" fill="rgba(0,0,0,0.4)" />
  <!-- Tires -->
  <rect x="2" y="30" width="18" height="30" rx="2" fill="#111" />
  <rect x="80" y="30" width="18" height="30" rx="2" fill="#111" />
  <rect x="0" y="140" width="22" height="40" rx="2" fill="#111" />
  <rect x="78" y="140" width="22" height="40" rx="2" fill="#111" />
  <!-- Body -->
  <path d="M20 10 L80 10 L95 50 L95 190 L5 190 L5 50 Z" fill="currentColor" stroke="#111" stroke-width="1" />
  <!-- Cabin -->
  <path d="M35 50 L65 50 L70 120 L30 120 Z" fill="#111" />
  <!-- Engine Cover -->
  <rect x="35" y="130" width="30" height="40" fill="#222" />
  <line x1="35" y1="140" x2="65" y2="140" stroke="#444" stroke-width="2" />
  <line x1="35" y1="150" x2="65" y2="150" stroke="#444" stroke-width="2" />
  <line x1="35" y1="160" x2="65" y2="160" stroke="#444" stroke-width="2" />
  <!-- Wing -->
  <path d="M5 180 L95 180 L95 195 L5 195 Z" fill="#111" />
  <!-- Tail Lights -->
  <circle cx="25" cy="190" r="4" fill="#ff0000" />
  <circle cx="35" cy="190" r="4" fill="#ff0000" />
  <circle cx="65" cy="190" r="4" fill="#ff0000" />
  <circle cx="75" cy="190" r="4" fill="#ff0000" />
</svg>
`;
export const ASSETS = {
  // Visuals
  CAR_PLAYER: svgToDataUri(SVG_MUSCLE), // Fallback
  // Audio
  SFX_START: 'https://assets.mixkit.co/active_storage/sfx/2568/2568-preview.mp3',
  SFX_GO: 'https://assets.mixkit.co/active_storage/sfx/2570/2570-preview.mp3',
  SFX_SHIFT_UP: 'https://assets.mixkit.co/active_storage/sfx/2571/2571-preview.mp3',
  SFX_ENGINE_IDLE: 'https://assets.mixkit.co/active_storage/sfx/2572/2572-preview.mp3',
  SFX_ENGINE_REV: 'https://assets.mixkit.co/active_storage/sfx/2573/2573-preview.mp3',
  SFX_FINISH: 'https://assets.mixkit.co/active_storage/sfx/2000/2000-preview.mp3',
};
export interface CarStyle {
  name: string;
  color: string;
  accent: string;
  description: string;
  svg: string;
}
export const CAR_STYLES: Record<string, CarStyle> = {
  default: {
    name: 'Classic Muscle',
    color: '#3b82f6', // Blue
    accent: '#1d4ed8',
    description: 'American steel. High torque.',
    svg: svgToDataUri(SVG_MUSCLE.replace(/currentColor/g, '#3b82f6'))
  },
  neon_runner: {
    name: 'Track Sport',
    color: '#ef4444', // Red
    accent: '#b91c1c',
    description: 'Precision engineering.',
    svg: svgToDataUri(SVG_SPORT.replace(/currentColor/g, '#ef4444'))
  },
  cyber_beast: {
    name: 'Super GT',
    color: '#eab308', // Yellow
    accent: '#a16207',
    description: 'Mid-engine exotic.',
    svg: svgToDataUri(SVG_SUPER.replace(/currentColor/g, '#eab308'))
  },
};