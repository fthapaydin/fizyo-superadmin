import { ArrowRight, Plus } from 'lucide-react';
import { requestStatus, subscriptionClinicId } from '../lib/requests';
import { getClinicSectorConfig, SECTOR_LIST } from '../lib/sectorUtils';
import { idleClinics, monthlyIncome, trialDaysLeft } from '../lib/subscription';
import { daysAgo, formatNumber } from '../lib/format';
import { AuditEntries } from './AuditLog';

function todoItems({ clinics, requests, overview, onNavigate, onEditClinic }) {
  const waiting = requests.filter((r) => requestStatus(r) === 'bekliyor');
  const buyers = waiting.filter((r) => subscriptionClinicId(r));
  const leads = waiting.filter((r) => !subscriptionClinicId(r));
  const oldest = (rows) => daysAgo(rows.map((r) => r.created_at).sort()[0]);
  const items = [];
  if (buyers.length) {
    items.push({ key: 'buyers', title: `${buyers.length} işletme abonelik başlatmak istiyor`, note: buyers.map((r) => r.clinic_name.replace(/^\[PAKET SATIN ALMA\]\s*/, '')).slice(0, 3).join(', '), action: 'Taleplere git', run: () => onNavigate('demo-requests') });
  }
  if (leads.length) {
    items.push({ key: 'leads', title: `${leads.length} başvuru yanıt bekliyor`, note: `En eskisi ${oldest(leads)} geldi`, action: 'Taleplere git', run: () => onNavigate('demo-requests') });
  }
  clinics
    .map((c) => ({ c, days: trialDaysLeft(c) }))
    .filter(({ days }) => days !== null && days <= 3)
    .sort((a, b) => a.days - b.days)
    .slice(0, 6)
    .forEach(({ c, days }) => items.push({
      key: c.id,
      title: c.name,
      note: days <= 0 ? `Deneme süresi ${daysAgo(c.trial_ends_at)} bitti` : `Deneme süresinin bitmesine ${days} gün var`,
      action: 'Hesabı aç',
      run: () => onEditClinic(c)
    }));
  const idle = idleClinics(clinics, overview);
  if (idle.length) {
    items.push({ key: 'idle', title: `${idle.length} aktif işletme bir aydır kullanmıyor`, note: idle.map((c) => c.name).slice(0, 3).join(', '), action: 'İşletmelere git', run: () => onNavigate('clinics', 'kullanmayan') });
  }
  return items;
}

export default function Dashboard({ clinics, requests, overview, refreshKey, onNavigate, onAddClinic, onEditClinic }) {
  const count = (status) => clinics.filter((c) => c.status === status).length;
  const income = monthlyIncome(clinics);
  const todos = todoItems({ clinics, requests, overview, onNavigate, onEditClinic });
  const sectors = SECTOR_LIST
    .map((s) => ({ id: s.id, label: s.shortLabel, count: clinics.filter((c) => getClinicSectorConfig(c).sectorKey === s.id).length }))
    .filter((s) => s.count > 0)
    .sort((a, b) => b.count - a.count);
  const biggest = sectors[0]?.count || 1;
  const sessions30 = Object.values(overview?.clinics || {}).reduce((sum, c) => sum + c.sessions_30d, 0);

  const figures = [
    { label: 'Aylık gelir', value: `${formatNumber(income.amount)} ₺`, note: income.custom ? `${income.custom} özel teklif hariç` : 'Aktif aboneliklerden, tahmini' },
    { label: 'Aktif işletme', value: formatNumber(count('aktif')), note: `${count('pasif')} pasif hesap` },
    { label: 'Denemede', value: formatNumber(count('deneme')), note: `Toplam ${clinics.length} hesap` },
    { label: 'Son 30 gün randevu', value: overview ? formatNumber(sessions30) : '—', note: overview ? `${formatNumber(overview.patient_count)} müşteri kaydı` : 'Sayılar alınamadı' }
  ];

  return (
    <div className="space-y-6">
      <dl className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-gray-100 rounded-2xl border border-gray-200 overflow-hidden">
        {figures.map((f) => (
          <div key={f.label} className="p-5 bg-white">
            <dt className="text-[13px] text-gray-500">{f.label}</dt>
            <dd className="mt-1 text-2xl font-semibold text-gray-900 tabular-nums">{f.value}</dd>
            <dd className="mt-1 text-xs text-gray-500">{f.note}</dd>
          </div>
        ))}
      </dl>

      <div className="grid xl:grid-cols-[1fr_20rem] gap-6 items-start">
        <div className="space-y-6 min-w-0">
          <section className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
            <div className="px-5 py-3 flex items-center justify-between gap-3 border-b border-gray-100">
              <h2 className="font-semibold text-gray-900">Bakılacaklar</h2>
              <button type="button" onClick={onAddClinic} className="h-8 px-3 rounded-lg text-[13px] font-medium text-emerald-700 hover:bg-emerald-50 inline-flex items-center gap-1.5 cursor-pointer">
                <Plus size={15} /> Yeni işletme
              </button>
            </div>
            {todos.length === 0 ? (
              <p className="px-5 py-10 text-center text-sm text-gray-500">Şu an bekleyen bir iş yok.</p>
            ) : (
              <ul className="divide-y divide-gray-100">
                {todos.map((t) => (
                  <li key={t.key} className="px-5 py-3.5 flex items-center gap-4">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-gray-900">{t.title}</p>
                      <p className="text-[13px] text-gray-500 truncate">{t.note}</p>
                    </div>
                    <button type="button" onClick={t.run} className="shrink-0 h-8 px-3 rounded-lg border border-gray-200 hover:border-gray-300 text-[13px] font-medium text-gray-800 cursor-pointer">{t.action}</button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
            <div className="px-5 py-3 flex items-center justify-between gap-3 border-b border-gray-100">
              <h2 className="font-semibold text-gray-900">Son işlemler</h2>
              <button type="button" onClick={() => onNavigate('history')} className="h-8 px-3 rounded-lg text-[13px] font-medium text-gray-600 hover:bg-gray-100 inline-flex items-center gap-1.5 cursor-pointer">
                Hepsi <ArrowRight size={14} />
              </button>
            </div>
            <AuditEntries limit={5} refreshKey={refreshKey} />
          </section>
        </div>

        <section className="bg-white rounded-2xl border border-gray-200 p-5">
          <h2 className="font-semibold text-gray-900">İş türleri</h2>
          {sectors.length === 0 && <p className="mt-3 text-sm text-gray-500">Henüz işletme yok.</p>}
          <ul className="mt-4 space-y-3">
            {sectors.map((s) => (
              <li key={s.id}>
                <div className="flex justify-between text-[13px]">
                  <span className="text-gray-700">{s.label}</span>
                  <span className="text-gray-500 tabular-nums">{s.count}</span>
                </div>
                <div className="mt-1.5 h-1.5 rounded-full bg-gray-100">
                  <div className="h-full rounded-full bg-emerald-500" style={{ width: `${(s.count / biggest) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
