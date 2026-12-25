import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { errorText } from '../lib/errors';
import { formatDate, formatDateTime } from '../lib/format';
import { clinicStatus } from '../lib/clinicStatus';
import { PLANS } from '../lib/subscription';

const ACTIONS = { olusturma: 'Hesap açıldı', guncelleme: 'Hesap değiştirildi', silme: 'Hesap silindi', sifre: 'Giriş şifresi yenilendi' };
const FIELDS = {
  name: ['Ad'],
  slug: ['Randevu adresi'],
  email: ['Giriş e-postası'],
  status: ['Durum', (v) => clinicStatus(v).label],
  plan: ['Paket', (v) => PLANS[v]?.label || v],
  trial_ends_at: ['Deneme bitişi', (v) => formatDate(v)]
};

/** { status: ['deneme', 'aktif'] } → "Durum: Deneme → Aktif" */
export function describeChange(entry) {
  if (entry.action !== 'guncelleme') return '';
  return Object.entries(entry.detail || {}).filter(([key]) => FIELDS[key]).map(([key, [before, after]]) => {
    const [label, show = (v) => v] = FIELDS[key];
    return `${label}: ${before ? show(before) : 'yok'} → ${after ? show(after) : 'yok'}`;
  }).join(', ');
}

const PAGE = 50;

/** limit verilirse kısa liste (Özet), verilmezse sayfa sayfa tam liste. */
export function AuditEntries({ limit, refreshKey }) {
  const [state, setState] = useState({ rows: [], error: '', loading: true, more: false });
  const [size, setSize] = useState(limit || PAGE);

  useEffect(() => {
    let current = true;
    supabase.from('admin_audit_log').select('*').order('id', { ascending: false }).limit(size + 1).then(({ data, error }) => {
      if (!current) return;
      if (error) setState({ rows: [], error: errorText(error, 'İşlem geçmişi yüklenemedi.'), loading: false, more: false });
      else setState({ rows: data.slice(0, size), error: '', loading: false, more: data.length > size });
    });
    return () => { current = false; };
  }, [size, refreshKey]);

  if (state.loading || state.error || state.rows.length === 0) {
    return <p className="px-5 py-10 text-center text-sm text-gray-500">{state.loading ? 'Yükleniyor…' : state.error || 'Henüz kayıtlı işlem yok.'}</p>;
  }
  return (
    <>
      <ul className="divide-y divide-gray-100">
        {state.rows.map((entry) => {
          const change = describeChange(entry);
          return (
            <li key={entry.id} className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-baseline gap-x-6 gap-y-1 text-sm">
              <div className="min-w-0 flex-1">
                <p className="text-gray-900"><span className="font-medium">{entry.clinic_name}</span> <span className="text-gray-500">· {ACTIONS[entry.action] || entry.action}</span></p>
                {change && <p className="mt-0.5 text-[13px] text-gray-600 break-words">{change}</p>}
              </div>
              <p className="text-[13px] text-gray-500 shrink-0">
                {!limit && <>{entry.actor === 'sunucu' ? 'Siteden kayıt / sistem' : entry.actor} · </>}
                <time dateTime={entry.created_at}>{formatDateTime(entry.created_at)}</time>
              </p>
            </li>
          );
        })}
      </ul>
      {!limit && state.more && (
        <button type="button" onClick={() => setSize((s) => s + PAGE)} className="w-full h-11 border-t border-gray-100 text-sm font-medium text-gray-600 hover:bg-gray-50 cursor-pointer">Daha eskileri göster</button>
      )}
    </>
  );
}

export default function AuditLog({ refreshKey }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
      <AuditEntries refreshKey={refreshKey} />
    </div>
  );
}
