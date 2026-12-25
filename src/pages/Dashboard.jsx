import { ArrowRight, ExternalLink, Plus } from 'lucide-react';
import { bookingUrlFor } from '../lib/api';
import { clinicStatus } from '../lib/clinicStatus';
import { getClinicSectorConfig, SECTOR_LIST } from '../lib/sectorUtils';

export default function Dashboard({ clinics, stats, onNavigateClinics, onAddClinicClick }) {
  const count = (status) => clinics.filter((c) => c.status === status).length;

  const sectorCounts = SECTOR_LIST
    .map((s) => ({ id: s.id, label: s.shortLabel, count: clinics.filter((c) => getClinicSectorConfig(c).sectorKey === s.id).length }))
    .filter((s) => s.count > 0)
    .sort((a, b) => b.count - a.count);
  const biggest = sectorCounts[0]?.count || 1;

  const figures = [
    { label: 'İşletme', value: clinics.length, note: `${count('deneme')} tanesi deneme süresinde` },
    { label: 'Aktif', value: count('aktif'), note: `${count('pasif')} pasif hesap` },
    { label: 'Müşteri kaydı', value: stats.patientCount, note: 'Bütün işletmelerde' },
    { label: 'Randevu', value: stats.sessionCount, note: 'Bugüne kadar' }
  ];

  return (
    <div className="space-y-6">
      <dl className="grid grid-cols-2 lg:grid-cols-4 bg-white rounded-2xl border border-gray-200 divide-x divide-y lg:divide-y-0 divide-gray-100 overflow-hidden">
        {figures.map((f) => (
          <div key={f.label} className="p-5">
            <dt className="text-[13px] text-gray-500">{f.label}</dt>
            <dd className="mt-1 text-2xl font-semibold text-gray-900 tabular-nums">{Number(f.value).toLocaleString('tr-TR')}</dd>
            <dd className="mt-1 text-xs text-gray-500">{f.note}</dd>
          </div>
        ))}
      </dl>

      <div className="grid lg:grid-cols-[1fr_20rem] gap-6 items-start">
        <section className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
          <div className="px-5 py-4 flex items-center justify-between gap-3 border-b border-gray-100">
            <h2 className="font-semibold text-gray-900">Son eklenen işletmeler</h2>
            <div className="flex items-center gap-1">
              <button type="button" onClick={onAddClinicClick} className="h-8 px-3 rounded-lg text-[13px] font-medium text-emerald-700 hover:bg-emerald-50 inline-flex items-center gap-1.5 cursor-pointer">
                <Plus size={15} /> Yeni işletme
              </button>
              <button type="button" onClick={onNavigateClinics} className="h-8 px-3 rounded-lg text-[13px] font-medium text-gray-600 hover:bg-gray-100 inline-flex items-center gap-1.5 cursor-pointer">
                Hepsi <ArrowRight size={14} />
              </button>
            </div>
          </div>
          {clinics.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-gray-500">Henüz işletme yok.</p>
          ) : (
            <ul className="divide-y divide-gray-100">
              {clinics.slice(0, 6).map((c) => {
                const status = clinicStatus(c.status);
                return (
                  <li key={c.id} className="px-5 py-3.5 flex items-center gap-4">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-gray-900 truncate">{c.name}</p>
                      <p className="text-[13px] text-gray-500 truncate">
                        {[getClinicSectorConfig(c).shortLabel, c.owner_name, c.city].filter(Boolean).join(' · ')}
                      </p>
                    </div>
                    <span className={`px-2 py-0.5 rounded-md border text-xs font-medium ${status.className}`}>{status.label}</span>
                    <a href={bookingUrlFor(c.slug)} target="_blank" rel="noreferrer" title="Randevu sayfasını aç" aria-label={`${c.name} randevu sayfasını aç`} className="p-1.5 rounded-md text-gray-400 hover:bg-gray-100 hover:text-gray-700">
                      <ExternalLink size={15} />
                    </a>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="bg-white rounded-2xl border border-gray-200 p-5">
          <h2 className="font-semibold text-gray-900">İş türleri</h2>
          {sectorCounts.length === 0 && <p className="mt-3 text-sm text-gray-500">Veri yok.</p>}
          <ul className="mt-4 space-y-3">
            {sectorCounts.map((s) => (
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
