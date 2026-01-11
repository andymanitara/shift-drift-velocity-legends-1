// Centralized asset registry
// Realistic SVG assets for PURE 2D TOP-DOWN perspective
const svgToDataUri = (svg: string) => `data:image/svg+xml;base64,${btoa(svg)}`;
// 1. Muscle Car (Boxy, long hood, top-down)
const SVG_MUSCLE = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 200">
  <defs>
    <linearGradient id="bodyGrad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" style="stop-color:currentColor;stop-opacity:1" />
      <stop offset="50%" style="stop-color:currentColor;stop-opacity:0.9" />
      <stop offset="100%" style="stop-color:currentColor;stop-opacity:1" />
    </linearGradient>
  </defs>
  <!-- Shadow -->
  <rect x="5" y="5" width="90" height="190" rx="10" fill="rgba(0,0,0,0.3)" filter="blur(4px)" />
  <!-- Tires -->
  <rect x="0" y="35" width="12" height="30" rx="4" fill="#111" />
  <rect x="88" y="35" width="12" height="30" rx="4" fill="#111" />
  <rect x="0" y="145" width="14" height="35" rx="4" fill="#111" />
  <rect x="86" y="145" width="14" height="35" rx="4" fill="#111" />
  <!-- Body -->
  <rect x="10" y="10" width="80" height="180" rx="8" fill="url(#bodyGrad)" stroke="#111" stroke-width="1" />
  <!-- Hood Vents -->
  <rect x="35" y="25" width="30" height="25" rx="2" fill="rgba(0,0,0,0.4)" />
  <!-- Roof/Cabin -->
  <rect x="12" y="65" width="76" height="60" rx="5" fill="#1a1a1a" />
  <!-- Windshield -->
  <path d="M15 65 L85 65 L82 50 L18 50 Z" fill="#333" />
  <!-- Rear Window -->
  <path d="M15 125 L85 125 L82 135 L18 135 Z" fill="#111" />
  <!-- Trunk Spoiler -->
  <rect x="10" y="182" width="80" height="6" fill="rgba(0,0,0,0.5)" />
  <!-- Headlights -->
  <rect x="12" y="10" width="15" height="4" fill="#fff" />
  <rect x="73" y="10" width="15" height="4" fill="#fff" />
  <!-- Tail Lights -->
  <rect x="12" y="186" width="20" height="4" fill="#cc0000" />
  <rect x="68" y="186" width="20" height="4" fill="#cc0000" />
</svg>
`;
// 2. Sport Car (Curvy, sleek, top-down)
const SVG_SPORT = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 200">
  <!-- Shadow -->
  <ellipse cx="50" cy="100" rx="45" ry="95" fill="rgba(0,0,0,0.3)" filter="blur(4px)" />
  <!-- Tires -->
  <rect x="2" y="40" width="12" height="28" rx="3" fill="#111" />
  <rect x="86" y="40" width="12" height="28" rx="3" fill="#111" />
  <rect x="2" y="140" width="14" height="32" rx="3" fill="#111" />
  <rect x="84" y="140" width="14" height="32" rx="3" fill="#111" />
  <!-- Body -->
  <path d="M20 10 Q50 0 80 10 L90 50 L92 150 L85 190 L15 190 L8 150 L10 50 Z" fill="currentColor" stroke="#111" stroke-width="1" />
  <!-- Cabin -->
  <path d="M20 60 L80 60 L85 120 L15 120 Z" fill="#111" />
  <!-- Windshield -->
  <path d="M22 60 L78 60 L75 45 L25 45 Z" fill="#222" />
  <!-- Rear Window -->
  <path d="M20 120 L80 120 L75 135 L25 135 Z" fill="#111" opacity="0.8" />
  <!-- Headlights -->
  <path d="M15 20 L25 15 L25 25 Z" fill="#fff" />
  <path d="M85 20 L75 15 L75 25 Z" fill="#fff" />
  <!-- Tail Lights -->
  <rect x="20" y="185" width="60" height="3" fill="#cc0000" />
</svg>
`;
// 3. Super Car (Wide, angular, top-down)
const SVG_SUPER = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 200">
  <!-- Shadow -->
  <rect x="5" y="10" width="90" height="180" rx="20" fill="rgba(0,0,0,0.3)" filter="blur(4px)" />
  <!-- Tires -->
  <rect x="0" y="35" width="15" height="35" rx="2" fill="#111" />
  <rect x="85" y="35" width="15" height="35" rx="2" fill="#111" />
  <rect x="0" y="135" width="18" height="40" rx="2" fill="#111" />
  <rect x="82" y="135" width="18" height="40" rx="2" fill="#111" />
  <!-- Body -->
  <path d="M25 5 L75 5 L95 40 L95 160 L85 195 L15 195 L5 160 L5 40 Z" fill="currentColor" stroke="#111" stroke-width="1" />
  <!-- Cabin (Teardrop) -->
  <path d="M30 50 L70 50 L75 110 L25 110 Z" fill="#111" />
  <!-- Windshield -->
  <path d="M32 50 L68 50 L65 35 L35 35 Z" fill="#222" />
  <!-- Engine Cover -->
  <rect x="30" y="120" width="40" height="50" fill="rgba(0,0,0,0.5)" />
  <line x1="30" y1="130" x2="70" y2="130" stroke="#333" stroke-width="2" />
  <line x1="30" y1="145" x2="70" y2="145" stroke="#333" stroke-width="2" />
  <!-- Wing -->
  <rect x="5" y="180" width="90" height="8" fill="#111" />
  <!-- Tail Lights -->
  <circle cx="25" cy="192" r="3" fill="#ff0000" />
  <circle cx="35" cy="192" r="3" fill="#ff0000" />
  <circle cx="65" cy="192" r="3" fill="#ff0000" />
  <circle cx="75" cy="192" r="3" fill="#ff0000" />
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
  SFX_TIRE_SQUEAL: 'https://assets.mixkit.co/active_storage/sfx/2569/2569-preview.mp3', // Burnout/Skid
  SFX_TURBO: 'https://assets.mixkit.co/active_storage/sfx/2575/2575-preview.mp3', // Turbo flutter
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