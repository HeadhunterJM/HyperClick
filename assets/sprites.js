// Game sprites as SVG data URLs

const SPRITES = {
  // Brown block square
  block: `data:image/svg+xml,%3Csvg width="32" height="32" xmlns="http://www.w3.org/2000/svg"%3E%3Crect width="32" height="32" fill="%23996633"/%3E%3Crect width="32" height="32" fill="none" stroke="%23664422" stroke-width="2"/%3E%3C/svg%3E`,
  
  // Red spike triangle
  spike: `data:image/svg+xml,%3Csvg width="32" height="32" xmlns="http://www.w3.org/2000/svg"%3E%3Cpath d="M 16 0 L 32 32 L 0 32 Z" fill="%23ff5555"/%3E%3Cpath d="M 16 0 L 32 32 L 0 32 Z" fill="none" stroke="%23cc0000" stroke-width="1"/%3E%3C/svg%3E`,
  
  // Blue platform
  platform: `data:image/svg+xml,%3Csvg width="120" height="20" xmlns="http://www.w3.org/2000/svg"%3E%3Crect width="120" height="20" fill="%2344aaff"/%3E%3Crect width="120" height="20" fill="none" stroke="%232288dd" stroke-width="1"/%3E%3Crect y="2" width="120" height="2" fill="%236bb8ff" opacity="0.6"/%3E%3C/svg%3E`,
  
  // Cyan decoration
  decoration: `data:image/svg+xml,%3Csvg width="32" height="32" xmlns="http://www.w3.org/2000/svg"%3E%3Crect width="32" height="32" fill="%236fb3ff"/%3E%3Ccircle cx="16" cy="16" r="8" fill="%234499ff" opacity="0.5"/%3E%3Crect width="32" height="32" fill="none" stroke="%234499ff" stroke-width="1"/%3E%3C/svg%3E`,
  
  // Yellow bouncing ball
  ball: `data:image/svg+xml,%3Csvg width="32" height="32" xmlns="http://www.w3.org/2000/svg"%3E%3Ccircle cx="16" cy="16" r="14" fill="%23ffdd00"/%3E%3Ccircle cx="16" cy="16" r="14" fill="none" stroke="%23ffaa00" stroke-width="2"/%3E%3Ccircle cx="12" cy="12" r="3" fill="%23ffffff" opacity="0.6"/%3E%3C/svg%3E`,

  // Purple ending portal
  portal: `data:image/svg+xml,%3Csvg width="32" height="32" xmlns="http://www.w3.org/2000/svg"%3E%3Ccircle cx="16" cy="16" r="14" fill="%237c3aed"/%3E%3Ccircle cx="16" cy="16" r="10" fill="none" stroke="%23c4b5fd" stroke-width="2"/%3E%3Ccircle cx="16" cy="16" r="6" fill="none" stroke="%23e9d5ff" stroke-width="2"/%3E%3Ccircle cx="16" cy="16" r="3" fill="%23ffffff" opacity="0.6"/%3E%3C/svg%3E`
};

// Preload sprites
const spriteCache = {};

function loadSprites() {
  Object.keys(SPRITES).forEach(key => {
    const img = new Image();
    img.src = SPRITES[key];
    spriteCache[key] = img;
  });
}

// Load sprites when page loads
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', loadSprites);
} else {
  loadSprites();
}
