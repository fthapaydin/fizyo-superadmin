import { createClient } from '@supabase/supabase-js';

// Anahtarlar yalnızca ortam değişkenlerinden okunur (.env.local veya hosting paneli).
// Koda gömülü yedek anahtar BİLEREK yok: bundle'a sızmasın, rotasyon tek yerden yapılsın.
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  throw new Error('VITE_SUPABASE_URL ve VITE_SUPABASE_ANON_KEY tanımlı değil. .env.example dosyasını .env.local olarak kopyalayıp doldurun.');
}

// Süper admin oturumu: backend /superadmin/login'in verdiği JWT (app_role=superadmin).
// RLS politikaları bu claim ile tüm kiracı verisine erişim verir.
const TOKEN_KEY = 'fizyo_superadmin_token';
const EXPIRES_KEY = 'fizyo_superadmin_expires_at';

export function getAdminToken() {
  try {
    const token = localStorage.getItem(TOKEN_KEY);
    const exp = Number(localStorage.getItem(EXPIRES_KEY) || 0);
    if (!token || (exp && exp <= Date.now())) return null;
    return token;
  } catch {
    return null;
  }
}

export function setAdminToken(token, expiresAt) {
  localStorage.setItem(TOKEN_KEY, token);
  if (expiresAt) localStorage.setItem(EXPIRES_KEY, String(expiresAt));
}

export function clearAdminToken() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(EXPIRES_KEY);
}

export const supabase = createClient(supabaseUrl, supabaseKey, {
  accessToken: async () => getAdminToken()
});

/** Backend çağrıları için Authorization başlığı. */
export function adminAuthHeaders() {
  const token = getAdminToken();
  return token ? { headers: { Authorization: `Bearer ${token}` } } : {};
}
