const Colors = {
  red:       0xf25346,
  orange:    0xffa500,
  white:     0xd8d0d1,
  brown:     0x59332e,
  brownDark: 0x23190f,
  pink:      0xF5986E,
  yellow:    0xf4ce93,
  blue:      0x68c3c0,
};

// Per-level visual themes — sea, fog, sky gradient, hemisphere sky tint
// L1 tropical noon → L2 warm lagoon → L3 golden hour → L4 late afternoon → L5 dusk → L6 twilight
export const LEVEL_THEMES = [
  { sea: 0x4ecdc4, fog: 0xc8eaf5, skyTop: '#87ceeb', skyBot: '#d6eaf8', hemi: 0xaaddff }, // L1 tropical noon
  { sea: 0x45b7aa, fog: 0xc0dff0, skyTop: '#7ec8e3', skyBot: '#cce8f4', hemi: 0x99ccee }, // L2 warm lagoon
  { sea: 0x3d9ebc, fog: 0xd4c8a8, skyTop: '#e8c97a', skyBot: '#f5dfa0', hemi: 0xeebb88 }, // L3 golden hour
  { sea: 0x4a7fa5, fog: 0xb0b8d8, skyTop: '#6a7fbf', skyBot: '#b0bce8', hemi: 0x8899cc }, // L4 late afternoon
  { sea: 0x5c6bc0, fog: 0x8890c0, skyTop: '#3d4f9f', skyBot: '#7a88cc', hemi: 0x6677bb }, // L5 dusk indigo
  { sea: 0x3d5a8a, fog: 0x505880, skyTop: '#1a2a5e', skyBot: '#3a4a7a', hemi: 0x334477 }, // L6 twilight navy
];

export const COLOR_SEA                = LEVEL_THEMES.map(t => t.sea);
export const COLOR_COINS              = 0xFFD700;
export const COLOR_COLLECTIBLE_BUBBLE = 0xFFD700;

export default Colors;
