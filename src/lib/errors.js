// Veritabanı / sunucu hatasını okunur cümleye çevirir (rezervasyon_app/backend sendError ile aynı kodlar)
export function errorText(err, fallback = 'İşlem tamamlanamadı. Lütfen tekrar deneyin.') {
  if (err?.response?.data?.error) return err.response.data.error;
  const text = `${err?.message || ''} ${err?.details || ''}`;
  if (err?.code === '23505') {
    if (/slug/.test(text)) return 'Bu randevu adresi başka bir işletmede kullanılıyor.';
    if (/email/.test(text)) return 'Bu e-posta başka bir hesapta giriş için kullanılıyor.';
    return 'Bu kayıt zaten var.';
  }
  if (err?.code === '42501' || err?.code === 'PGRST116') return 'Kayıt bulunamadı ya da yetkiniz yok.';
  if (/failed to fetch|network ?error|load failed/i.test(text)) return 'Bağlantı kurulamadı. İnternetinizi kontrol edip tekrar deneyin.';
  return err?.code || !err?.message ? fallback : err.message;
}

/** Oturum süresi dolmuş ya da token reddedilmiş mi? */
export const isSessionError = (err) => err?.response?.status === 401 || /^PGRST30[1-3]$/.test(err?.code || '');

/** Değişiklik hiçbir satıra dokunmadıysa başarı gibi görünmesin. */
export async function mustAffect(query) {
  const { data, error } = await query.select('id');
  if (error) throw error;
  if (!data?.length) throw Object.assign(new Error('no rows'), { code: 'PGRST116' });
}
