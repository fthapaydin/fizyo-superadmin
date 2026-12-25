// Backend API adresi (.env.local / hosting: VITE_API_URL)
export const API_URL = import.meta.env.VITE_API_URL || 'https://rezervasyon-app-m2gk.onrender.com/api';

// Müşterilerin gördüğü randevu sitesi
const BOOKING_URL = (import.meta.env.VITE_BOOKING_URL || 'https://randevu.fizyotim.com').replace(/\/$/, '');
export const bookingUrlFor = (slug) => (slug ? `${BOOKING_URL}/?clinic=${encodeURIComponent(slug)}` : BOOKING_URL);

// İşletmelerin giriş yaptığı panel
export const PANEL_URL = (import.meta.env.VITE_PANEL_URL || 'https://fizyotim.com').replace(/\/$/, '');
