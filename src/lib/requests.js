import { supabase } from './supabase';
import { mustAffect } from './errors';

export const REQUEST_STATUS = {
  bekliyor: { label: 'Bekliyor', className: 'bg-amber-50 text-amber-800 border-amber-200' },
  iletisime_gecildi: { label: 'Görüşüldü', className: 'bg-gray-100 text-gray-700 border-gray-200' },
  demo_acildi: { label: 'Tamamlandı', className: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  iptal: { label: 'Vazgeçti', className: 'bg-white text-gray-500 border-gray-200' }
};

/** Eski kayıtlarda "onaylandi" yazıyor; hesabın açıldığı anlamına gelir. */
export const requestStatus = (r) => (r.status === 'onaylandi' ? 'demo_acildi' : REQUEST_STATUS[r.status] ? r.status : 'bekliyor');

/** Paneldeki "Aboneliği başlat" talebi yeni müşteri değildir; notunda işletmenin kayıt numarası bulunur. */
export function subscriptionClinicId(r) {
  return /^\[PAKET SATIN ALMA\]/.test(r.clinic_name || '')
    ? /İşletme kaydı: ([0-9a-f-]{36})/i.exec(r.notes || '')?.[1] || null
    : null;
}

export async function fetchRequests() {
  const { data, error } = await supabase.from('demo_requests').select('*').order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function addRequest(form) {
  const { error } = await supabase.from('demo_requests').insert([{ ...form, status: 'bekliyor' }]);
  if (error) throw error;
}

export const updateRequest = (id, changes) => mustAffect(supabase.from('demo_requests').update(changes).eq('id', id));
export const removeRequest = (id) => mustAffect(supabase.from('demo_requests').delete().eq('id', id));
