const P = {
  photo: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.6"/><path d="m4 18 5.5-5 4 3.5L17 13l4 4"/>',
  camera: '<path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle cx="12" cy="13" r="3.5"/>',
  phone: '<path d="M5 3h4l2 5-2.5 1.8a12 12 0 0 0 5.700 5.700L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2z"/>',
  video: '<rect x="2" y="6" width="13" height="12" rx="2"/><path d="m15 11 7-4v10l-7-4z"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  dots: '<circle cx="12" cy="5" r="1.4" fill="currentColor"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/><circle cx="12" cy="19" r="1.4" fill="currentColor"/>',
  back: '<path d="M20 12H4m7-7-7 7 7 7"/>',
  wave: '<path d="M4 10v4M8 6v12M12 3v18M16 7v10M20 10v4"/>',
  star: '<path d="m12 3 2.700 6 6.300.600-4.800 4.300 1.500 6.300L12 16.900 6.300 20.200l1.500-6.300L3 9.600 9.300 9z"/>',
  ring: '<circle cx="12" cy="12" r="4"/><path d="M12 3a9 9 0 0 1 8 5M21 13a9 9 0 0 1-7 7.800M9.500 20.700A9 9 0 0 1 5 6.300"/>',
  poll: '<path d="M4 6h15M4 12h9M4 18h12"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
};
export const ICONS = Object.keys(P);
export const icon = (n) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n] || P.star}</svg>`;
