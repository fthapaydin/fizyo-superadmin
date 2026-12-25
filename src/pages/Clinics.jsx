import { useMemo, useState } from 'react';
import { Check, Copy, Pencil, Plus, QrCode, Search, Trash2 } from 'lucide-react';
import QRCodeModal from '../components/QRCodeModal';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import { useToast } from '../components/ui/Toast';
import { supabase } from '../lib/supabase';
import { bookingUrlFor } from '../lib/api';
import { errorText, mustAffect } from '../lib/errors';
import { daysAgo, formatNumber } from '../lib/format';
import { idleClinics, planOf, trialDaysLeft, trialText } from '../lib/subscription';
import { CLINIC_STATUS, clinicStatus } from '../lib/clinicStatus';
import { getClinicModules, getClinicSectorConfig, MODULES, SECTOR_LIST } from '../lib/sectorUtils';

const lower = (v) => String(v || '').toLocaleLowerCase('tr-TR');

function closedModules(clinic) {
  const modules = getClinicModules(clinic);
  return MODULES.filter((m) => !modules[m.key]).map((m) => m.label);
}

const FILTERS = {
  ...Object.fromEntries(Object.entries(CLINIC_STATUS).map(([key, s]) => [key, s.label])),
  'deneme-bitti': 'Denemesi bitenler',
  kullanmayan: 'Bir aydır kullanmayanlar'
};

export default function Clinics({ clinics, overview, refresh, initialFilter = '', onAdd, onEdit }) {
  const { toast } = useToast();
  const [search, setSearch] = useState('');
  const [sector, setSector] = useState('');
  const [filter, setFilter] = useState(initialFilter);
  const [copiedId, setCopiedId] = useState(null);
  const [qrClinic, setQrClinic] = useState(null);
  const [pending, setPending] = useState(null); // { kind: 'status' | 'delete', clinic, status }

  const filtered = useMemo(() => {
    const q = lower(search.trim());
    const idle = new Set(filter === 'kullanmayan' ? idleClinics(clinics, overview).map((c) => c.id) : []);
    const matches = (c) => {
      if (!filter) return true;
      if (filter === 'kullanmayan') return idle.has(c.id);
      if (filter === 'deneme-bitti') return trialDaysLeft(c) !== null && trialDaysLeft(c) <= 0;
      return c.status === filter;
    };
    return clinics.filter((c) => (
      matches(c)
      && (!sector || getClinicSectorConfig(c).sectorKey === sector)
      && (!q || [c.name, c.owner_name, c.email, c.phone, c.slug, c.city, c.district].some((v) => lower(v).includes(q)))
    ));
  }, [clinics, overview, search, sector, filter]);

  const changeStatus = async (clinic, status) => {
    await mustAffect(supabase.from('clinics').update({ status }).eq('id', clinic.id));
    toast.success(`${clinic.name}: ${clinicStatus(status).label}`);
    refresh();
  };

  const requestStatusChange = (clinic, status) => {
    if (status === 'pasif') setPending({ kind: 'status', clinic, status });
    else changeStatus(clinic, status).catch((err) => toast.error(errorText(err, 'Durum değiştirilemedi.')));
  };

  const remove = async (clinic) => {
    await mustAffect(supabase.from('clinics').delete().eq('id', clinic.id));
    toast.success(`${clinic.name} silindi.`);
    refresh();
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
        <select aria-label="Durum" value={filter} onChange={(e) => setFilter(e.target.value)} className="input-field !w-auto">
          <option value="">Bütün durumlar</option>
          {Object.entries(FILTERS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select>
        <button type="button" onClick={onAdd} className="h-10 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer">
          <Plus size={16} /> Yeni işletme
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 overflow-x-auto">
        <table className="w-full min-w-[720px] text-sm">
          <thead>
            <tr className="text-left text-[13px] text-gray-500 border-b border-gray-100">
              <th className="px-4 py-3 font-medium">İşletme</th>
              <th className="px-4 py-3 font-medium">Yetkili</th>
              <th className="px-4 py-3 font-medium">Son 30 gün</th>
              <th className="px-4 py-3 font-medium">Durum</th>
              <th className="px-4 py-3"><span className="sr-only">İşlemler</span></th>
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
              const use = overview?.clinics?.[c.id];
              const trial = trialText(c);
              return (
                <tr key={c.id} className="align-top">
                  <td className="px-4 py-4">
                    <p className="font-medium text-gray-900">{c.name}</p>
                    <p className="mt-0.5 text-[13px] text-gray-500">{[getClinicSectorConfig(c).shortLabel, c.district, c.city].filter(Boolean).join(' · ')}</p>
                    {closed.length > 0 && <p className="mt-0.5 text-[13px] text-gray-500">Kapalı: {closed.join(', ')}</p>}
                  </td>
                  <td className="px-4 py-4">
                    <p className="text-gray-800">{c.owner_name}</p>
                    <p className="mt-0.5 text-[13px] text-gray-500">{c.phone}</p>
                    <p className="text-[13px] text-gray-500">{c.email}</p>
                  </td>
                  <td className="px-4 py-4 text-[13px]">
                    {use ? (
                      <>
                        <p className="text-gray-800">{formatNumber(use.sessions_30d)} randevu</p>
                        <p className="mt-0.5 text-gray-500">{use.last_login_at ? `Son giriş ${daysAgo(use.last_login_at)}` : 'Giriş kaydı yok'}</p>
                      </>
                    ) : <span className="text-gray-400">—</span>}
                  </td>
                  <td className="px-4 py-4">
                    <select
                      aria-label={`${c.name} durumu`}
                      value={CLINIC_STATUS[c.status] ? c.status : 'pasif'}
                      onChange={(e) => requestStatusChange(c, e.target.value)}
                      className={`h-8 px-2 rounded-lg border text-[13px] font-medium cursor-pointer ${clinicStatus(c.status).className}`}
                    >
                      {Object.entries(CLINIC_STATUS).map(([key, s]) => <option key={key} value={key}>{s.label}</option>)}
                    </select>
                    <p className={`mt-1.5 text-[13px] ${trial && trialDaysLeft(c) <= 3 ? 'text-amber-800' : 'text-gray-500'}`}>{c.status === 'deneme' ? trial || 'Bitiş tarihi yok' : `${planOf(c).label} paket`}</p>
                  </td>
                  <td className="px-4 py-4">
                    <div className="grid grid-cols-2 xl:flex justify-end gap-0.5 w-max ml-auto">
                      <button type="button" className={iconButton} onClick={() => copyLink(c)} title="Randevu bağlantısını kopyala" aria-label="Randevu bağlantısını kopyala">
                        {copiedId === c.id ? <Check size={16} className="text-emerald-600" /> : <Copy size={16} />}
                      </button>
                      <button type="button" className={iconButton} onClick={() => setQrClinic(c)} title="Karekod" aria-label="Karekod"><QrCode size={16} /></button>
                      <button type="button" className={iconButton} onClick={() => onEdit(c)} title="Düzenle" aria-label="Düzenle"><Pencil size={16} /></button>
                      <button type="button" className={`${iconButton} hover:!bg-red-50 hover:!text-red-600`} onClick={() => setPending({ kind: 'delete', clinic: c })} title="Sil" aria-label="Sil"><Trash2 size={16} /></button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {pending?.kind === 'status' && (
        <ConfirmDialog title={`${pending.clinic.name} pasife alınsın mı?`} confirmLabel="Pasife al" danger onClose={() => setPending(null)} onConfirm={() => changeStatus(pending.clinic, pending.status)}>
          <p>Paneli açık olan herkes çıkış yapmış olur, yeniden giriş yapılamaz ve randevu sayfası kapanır.</p>
          <p>Kayıtlar silinmez. Yeniden aktif yaptığınızda her şey yerinde durur.</p>
        </ConfirmDialog>
      )}
      {pending?.kind === 'delete' && (
        <ConfirmDialog title={`${pending.clinic.name} silinsin mi?`} confirmLabel="Kalıcı olarak sil" danger typeToConfirm={pending.clinic.name} onClose={() => setPending(null)} onConfirm={() => remove(pending.clinic)}>
          <p>
            {overview?.clinics?.[pending.clinic.id] ? `${formatNumber(overview.clinics[pending.clinic.id].patients)} müşteri kaydı, bütün` : 'Bütün müşteri kayıtları,'} randevular ve ödemeler de silinir. Geri alınamaz.
          </p>
          <p>Hesabı yalnızca kapatmak istiyorsanız silmek yerine durumunu Pasif yapın.</p>
        </ConfirmDialog>
      )}
      {qrClinic && <QRCodeModal clinic={qrClinic} onClose={() => setQrClinic(null)} />}
    </div>
  );
}
