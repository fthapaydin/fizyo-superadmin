// Fiyatlar tanıtım sayfasındakiyle aynı: aylık 250 ₺, yıllık 2.000 ₺. Özel tekliflerin tutarı sistemde tutulmaz.
export const PLANS = {
  standart: { label: 'Aylık', price: '250 ₺ / ay', monthly: 250 },
  premium: { label: 'Yıllık', price: '2.000 ₺ / yıl', monthly: 2000 / 12 },
  kurumsal: { label: 'Özel', price: 'Özel teklif', monthly: 0 }
};
export const planOf = (clinic) => PLANS[clinic.plan] || PLANS.standart;

/** Aktif aboneliklerin aylığa bölünmüş toplamı; özel teklifler ayrıca sayılır. */
export function monthlyIncome(clinics) {
  const active = clinics.filter((c) => c.status === 'aktif');
  return {
    amount: Math.round(active.reduce((sum, c) => sum + planOf(c).monthly, 0)),
    custom: active.filter((c) => c.plan === 'kurumsal').length
  };
}

/** Denemenin kalan günü. Deneme değilse ya da tarih yoksa null; bittiyse 0 veya eksi. */
export function trialDaysLeft(clinic, now = Date.now()) {
  if (clinic.status !== 'deneme' || !clinic.trial_ends_at) return null;
  return Math.ceil((new Date(clinic.trial_ends_at).getTime() - now) / 86400000);
}

export function trialText(clinic) {
  const days = trialDaysLeft(clinic);
  if (days === null) return '';
  return days <= 0 ? 'Süresi bitti, salt okunur' : `${days} gün kaldı`;
}

/** Açılalı 30 günü geçmiş, son 30 günde ne randevu yazılmış ne giriş yapılmış aktif hesaplar */
export function idleClinics(clinics, overview) {
  if (!overview) return [];
  const since = Date.now() - 30 * 86400000;
  return clinics.filter((c) => {
    const use = overview.clinics?.[c.id];
    return c.status === 'aktif' && use && !use.sessions_30d
      && new Date(c.created_at).getTime() < since
      && (!use.last_login_at || new Date(use.last_login_at).getTime() < since);
  });
}
