// Centralized asset registry
// Using stylized SVG data URIs for cars
// Helper to create data URI
const svgToDataUri = (svg: string) => `data:image/svg+xml;base64,${btoa(svg)}`;
// 1. Street Spec (Muscle Car Shape)
const SVG_STREET = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 200">
  <defs>
    <linearGradient id="grad1" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" style="stop-color:#1a1a1a;stop-opacity:1" />
      <stop offset="50%" style="stop-color:#333;stop-opacity:1" />
      <stop offset="100%" style="stop-color:#1a1a1a;stop-opacity:1" />
    </linearGradient>
  </defs>
  <!-- Shadow -->
  <ellipse cx="50" cy="170" rx="40" ry="10" fill="rgba(0,0,0,0.5)" />
  <!-- Body -->
  <path d="M20 40 L20 160 Q20 180 50 180 Q80 180 80 160 L80 40 Q80 20 50 20 Q20 20 20 40 Z" fill="url(#grad1)" stroke="#444" stroke-width="2" />
  <!-- Hood Stripes -->
  <rect x="40" y="25" width="20" height="60" fill="currentColor" opacity="0.8" />
  <!-- Windshield -->
  <path d="M25 50 L75 50 L70 80 L30 80 Z" fill="#111" />
  <!-- Roof -->
  <rect x="28" y="85" width="44" height="40" fill="#222" />
  <!-- Rear Window -->
  <path d="M30 130 L70 130 L75 150 L25 150 Z" fill="#111" />
  <!-- Headlights -->
  <rect x="22" y="175" width="10" height="4" fill="#fff" />
  <rect x="68" y="175" width="10" height="4" fill="#fff" />
  <!-- Tail Lights -->
  <rect x="22" y="25" width="15" height="4" fill="#f00" />
  <rect x="63" y="25" width="15" height="4" fill="#f00" />
</svg>
`;
// 2. Neon Runner (Futuristic/Tron)
const SVG_NEON = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 200">
  <!-- Shadow -->
  <ellipse cx="50" cy="170" rx="35" ry="8" fill="rgba(0,240,255,0.2)" />
  <!-- Body -->
  <path d="M30 20 L70 20 L85 60 L85 160 L70 190 L30 190 L15 160 L15 60 Z" fill="#0a0a0a" stroke="currentColor" stroke-width="2" />
  <!-- Glow Lines -->
  <path d="M30 20 L30 190 M70 20 L70 190" stroke="currentColor" stroke-width="1" opacity="0.5" />
  <path d="M15 60 L85 60 M15 160 L85 160" stroke="currentColor" stroke-width="1" opacity="0.5" />
  <!-- Cockpit -->
  <path d="M40 80 L60 80 L65 120 L35 120 Z" fill="currentColor" opacity="0.3" />
  <!-- Engine Glow -->
  <circle cx="50" cy="150" r="10" fill="currentColor" opacity="0.8" filter="blur(2px)" />
</svg>
`;
// 3. Cyber Beast (Aggressive/Angular)
const SVG_CYBER = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 200">
  <!-- Shadow -->
  <ellipse cx="50" cy="170" rx="45" ry="10" fill="rgba(0,0,0,0.6)" />
  <!-- Rear Spoiler -->
  <rect x="10" y="10" width="80" height="15" fill="#222" stroke="currentColor" stroke-width="2" />
  <!-- Body Main -->
  <path d="M20 30 L80 30 L90 60 L90 170 L80 190 L20 190 L10 170 L10 60 Z" fill="#1a1a2e" />
  <!-- Armor Plating -->
  <path d="M20 30 L50 100 L80 30" fill="none" stroke="currentColor" stroke-width="2" />
  <path d="M10 170 L50 120 L90 170" fill="none" stroke="currentColor" stroke-width="2" />
  <!-- Windshield -->
  <path d="M30 70 L70 70 L65 100 L35 100 Z" fill="#000" />
  <!-- Accents -->
  <rect x="45" y="180" width="10" height="10" fill="currentColor" />
</svg>
`;
export const ASSETS = {
  // Visuals
  CAR_PLAYER: svgToDataUri(SVG_STREET), // Fallback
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
    name: 'Street Spec',
    color: '#333333',
    accent: '#FF003C',
    description: 'Standard issue street racer.',
    svg: svgToDataUri(SVG_STREET.replace('currentColor', '#FF003C'))
  },
  neon_runner: {
    name: 'Neon Runner',
    color: '#0a0a0a',
    accent: '#00F0FF',
    description: 'High visibility for night runs.',
    svg: svgToDataUri(SVG_NEON.replace(/currentColor/g, '#00F0FF'))
  },
  cyber_beast: {
    name: 'Cyber Beast',
    color: '#2D0036',
    accent: '#FFD700',
    description: 'Royal purple with gold trim.',
    svg: svgToDataUri(SVG_CYBER.replace(/currentColor/g, '#FFD700'))
  },
};