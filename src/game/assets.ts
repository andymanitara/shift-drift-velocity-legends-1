// Centralized asset registry
// Using mixkit previews as placeholders for the prototype
export const ASSETS = {
  // Visuals
  CAR_PLAYER: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMDAgMjAwIj48cGF0aCBkPSJNNTAgMTAgQzMwIDEwIDIwIDQwIDIwIDYwIEwyMCAxNjAgQzIwIDE4MCAzMCAxOTAgNTAgMTkwIEM3MCAxOTAgODAgMTgwIDgwIDE2MCBMODAgNjAgQzgwIDQwIDcwIDEwIDUwIDEwIFoiIGZpbGw9IiMwMEYwRkYiIHN0cm9rZT0iIzAwRjBGRiIgc3Ryb2tlLXdpZHRoPSIyIiBmaWxsLW9wYWNpdHk9IjAuMiIvPjxwYXRoIGQ9Ik01MCAyMCBDNDAgMjAgMzAgNDAgMzAgNjAgTDMwIDE1MCBDMzAgMTcwIDQwIDE4MCA1MCAxODAgQzYwIDE4MCA3MCAxNzAgNzAgMTUwIEw3MCA2MCBDNzAgNDAgNjAgMjAgNTAgMjAgWiIgZmlsbD0iIzAwMDAwMCIvPjwvc3ZnPg==',
  // Audio
  SFX_START: 'https://assets.mixkit.co/active_storage/sfx/2568/2568-preview.mp3', // Countdown beep
  SFX_GO: 'https://assets.mixkit.co/active_storage/sfx/2570/2570-preview.mp3', // Go signal
  SFX_SHIFT_UP: 'https://assets.mixkit.co/active_storage/sfx/2571/2571-preview.mp3', // Mechanical clunk
  SFX_ENGINE_IDLE: 'https://assets.mixkit.co/active_storage/sfx/2572/2572-preview.mp3', // Rumble loop
  SFX_ENGINE_REV: 'https://assets.mixkit.co/active_storage/sfx/2573/2573-preview.mp3', // High pitch loop
  SFX_FINISH: 'https://assets.mixkit.co/active_storage/sfx/2000/2000-preview.mp3', // Cheer/Whoosh
};
export interface CarStyle {
  name: string;
  color: string;
  accent: string;
  description: string;
}
export const CAR_STYLES: Record<string, CarStyle> = {
  default: { 
    name: 'Street Spec', 
    color: '#111111', 
    accent: '#FF003C',
    description: 'Standard issue street racer.'
  }, 
  neon_runner: { 
    name: 'Neon Runner', 
    color: '#E0E0E0', 
    accent: '#00F0FF',
    description: 'High visibility for night runs.'
  }, 
  cyber_beast: { 
    name: 'Cyber Beast', 
    color: '#2D0036', 
    accent: '#FFD700',
    description: 'Royal purple with gold trim.'
  },
};