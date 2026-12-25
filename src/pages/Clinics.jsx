import { useMemo, useState } from 'react';
import { Check, Copy, Pencil, Plus, QrCode, Search, Trash2 } from 'lucide-react';
import ClinicForm from '../components/ClinicForm';
import QRCodeModal from '../components/QRCodeModal';
import { useToast } from '../components/ui/Toast';
import { supabase } from '../lib/supabase';
import { bookingUrlFor } from '../lib/api';
import { CLINIC_STATUS, clinicStatus } from '../lib/clinicStatus';
import { getClinicModules, getClinicSectorConfig, MODULES, SECTOR_LIST } from '../lib/sectorUtils';

const lower = (v) => String(v || '').toLocaleLowerCase('tr-TR');

function closedModules(clinic) {
  const modules = getClinicModules(clinic);
  return MODULES.filter((m) => !modules[m.key]).map((m) => m.label);
}

export default function Clinics({ clinics, refresh, initialAddOpen = false, initialData = null }) {
  const { toast } = useToast();
  const [search, setSearch] = useState('');
  const [sector, setSector] = useState('');
  const [status, setStatus] = useState('');
  const [form, setForm] = useState(() => (initialAddOpen || initialData ? { clinic: null, request: initialData } : null));
  const [copiedId, setCopiedId] = useState(null);
  const [qrClinic, setQrClinic] = useState(null);

  const filtered = useMemo(() => {
    const q = lower(search.trim());
    return clinics.filter((c) => (
      (!sector || getClinicSectorConfig(c).sectorKey === sector)
      && (!status || c.status === status)
      && (!q || [c.name, c.owner_name, c.email, c.phone, c.slug, c.city, c.district].some((v) => lower(v).includes(q)))
    ));
  }, [clinics, search, sector, status]);

  const changeStatus = async (clinic, next) => {
    const { error } = await supabase.from('clinics').update({ status: next }).eq('id', clinic.id);
    if (error) toast.error(error.message || 'Durum değiştirilemedi.');
    else refresh();
  };

  const remove = async (clinic) => {
    if (!window.confirm(`${clinic.name} silinsin mi?\n\nMüşterileri, randevuları ve ödemeleri de silinir. Geri alınamaz.`)) return;
    const { error } = await supabase.from('clinics').delete().eq('id', clinic.id);
    if (error) toast.error(error.message || 'Silinemedi.');
    else refresh();
  };

  const copyLink = async (clinic) => {
    try {
      await navigator.clipboard.writeText(bookingUrlFor(clinic.slug));
      setCopiedId(clinic.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      toast.error('Bağlantı kopyalanamadı.');
    }
  };

  const iconButton = 'h-8 w-8 rounded-lg inline-flex items-center justify-center text-gray-400 hover:bg-gray-100 hover:text-gray-800 cursor-pointer';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-56">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input type="search" aria-label="İşletme ara" placeholder="Ad, yetkili, telefon ya da şehir" value={search} onChange={(e) => setSearch(e.target.value)} className="input-field !pl-9" />
        </div>
        <select aria-label="İş türü" value={sector} onChange={(e) => setSector(e.target.value)} className="input-field !w-auto">
          <option value="">Bütün iş türleri</option>
          {SECTOR_LIST.map((s) => <option key={s.id} value={s.id}>{s.shortLabel}</option>)}
        </select>
        <select aria-label="Durum" value={status} onChange={(e) => setStatus(e.target.value)} className="input-field !w-auto">
          <option value="">Bütün durumlar</option>
          {Object.entries(CLINIC_STATUS).map(([key, s]) => <option key={key} value={key}>{s.label}</option>)}
        </select>
        <button type="button" onClick={() => setForm({ clinic: null, request: null })} className="h-10 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer">
          <Plus size={16} /> Yeni işletme
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 overflow-x-auto">
        <table className="w-full min-w-[860px] text-sm">
          <thead>
            <tr className="text-left text-[13px] text-gray-500 border-b border-gray-100">
              <th className="px-5 py-3 font-medium">İşletme</th>
              <th className="px-5 py-3 font-medium">Yetkili</th>
              <th className="px-5 py-3 font-medium">Bölümler</th>
              <th className="px-5 py-3 font-medium">Durum</th>
              <th className="px-5 py-3"><span className="sr-only">İşlemler</span></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filtered.length === 0 && (
              <tr>
                <td colSpan={5} className="px-5 py-12 text-center text-gray-500">
                  {clinics.length === 0 ? 'Henüz işletme yok.' : 'Aramaya uyan işletme yok.'}
                </td>
              </tr>
            )}
            {filtered.map((c) => {
              const closed = closedModules(c);
              return (
                <tr key={c.id} className="align-top">
                  <td className="px-5 py-4">
                    <p className="font-medium text-gray-900">{c.name}</p>
                    <p className="mt-0.5 text-[13px] text-gray-500">{[getClinicSectorConfig(c).shortLabel, c.district, c.city].filter(Boolean).join(' · ')}</p>
                  </td>
                  <td className="px-5 py-4">
                    <p className="text-gray-800">{c.owner_name}</p>
                    <p className="mt-0.5 text-[13px] text-gray-500">{[c.phone, c.email].filter(Boolean).join(' · ')}</p>
                  </td>
                  <td className="px-5 py-4 text-[13px] text-gray-500 max-w-56">
                    {closed.length === 0 ? 'Hepsi açık' : <>Kapalı: {closed.join(', ')}</>}
                  </td>
                  <td className="px-5 py-4">
                    <select
                      aria-label={`${c.name} durumu`}
                      value={CLINIC_STATUS[c.status] ? c.status : 'pasif'}
                      onChange={(e) => changeStatus(c, e.target.value)}
                      className={`h-8 px-2 rounded-lg border text-[13px] font-medium cursor-pointer ${clinicStatus(c.status).className}`}
                    >
                      {Object.entries(CLINIC_STATUS).map(([key, s]) => <option key={key} value={key}>{s.label}</option>)}
                    </select>
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex justify-end gap-0.5">
                      <button type="button" className={iconButton} onClick={() => copyLink(c)} title="Randevu bağlantısını kopyala" aria-label="Randevu bağlantısını kopyala">
                        {copiedId === c.id ? <Check size={16} className="text-emerald-600" /> : <Copy size={16} />}
                      </button>
                      <button type="button" className={iconButton} onClick={() => setQrClinic(c)} title="Karekod" aria-label="Karekod"><QrCode size={16} /></button>
                      <button type="button" className={iconButton} onClick={() => setForm({ clinic: c, request: null })} title="Düzenle" aria-label="Düzenle"><Pencil size={16} /></button>
                      <button type="button" className={`${iconButton} hover:!bg-red-50 hover:!text-red-600`} onClick={() => remove(c)} title="Sil" aria-label="Sil"><Trash2 size={16} /></button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {form && (
        <ClinicForm
          clinic={form.clinic}
          request={form.request}
          onClose={() => setForm(null)}
          onSaved={() => { setForm(null); refresh(); }}
        />
      )}
      {qrClinic && <QRCodeModal clinic={qrClinic} onClose={() => setQrClinic(null)} />}
    </div>
  );
}
