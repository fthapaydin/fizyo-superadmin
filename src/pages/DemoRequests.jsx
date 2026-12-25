import { useEffect, useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useToast } from '../components/ui/Toast';
import Modal, { Field, ModalActions } from '../components/ui/Modal';
import { fetchAllDemoRequests, removeDemoReq, saveNewDemoRequest, updateDemoReqStatus } from '../lib/demoRequestsUtils';

const STATUS = {
  bekliyor: { label: 'Bekliyor', className: 'bg-amber-50 text-amber-800 border-amber-200' },
  iletisime_gecildi: { label: 'Görüşüldü', className: 'bg-gray-100 text-gray-700 border-gray-200' },
  demo_acildi: { label: 'Hesap açıldı', className: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  iptal: { label: 'Vazgeçti', className: 'bg-white text-gray-500 border-gray-200' }
};

const PLANS = {
  '14-gun-deneme': '14 gün deneme',
  'aylik-standart': 'Aylık',
  'yillik-kampanya': 'Yıllık',
  'ozel-teklif': 'Özel teklif'
};

const EMPTY = { full_name: '', clinic_name: '', phone: '', email: '', city: '', plan: '14-gun-deneme', notes: '' };
const lower = (v) => String(v || '').toLocaleLowerCase('tr-TR');

function whatsappUrl(item) {
  const digits = String(item.phone || '').replace(/\D/g, '');
  const phone = digits.startsWith('90') ? digits : `90${digits.replace(/^0/, '')}`;
  const text = `Merhaba ${item.full_name}, Fizyotim için bıraktığınız mesajla ilgili yazıyorum. Müsait olduğunuzda konuşabiliriz.`;
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}

export default function DemoRequests({ onConvertToClinic }) {
  const { toast } = useToast();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [note, setNote] = useState(null); // { id, text }
  const [newForm, setNewForm] = useState(null);
  const [adding, setAdding] = useState(false);

  const load = async () => {
    try {
      setRequests(await fetchAllDemoRequests(supabase) || []);
    } catch (err) {
      console.error(err);
      toast.error('Talepler yüklenemedi.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const run = async (action, failMessage) => {
    try {
      await action();
      await load();
      return true;
    } catch (err) {
      console.error(err);
      toast.error(failMessage);
      return false;
    }
  };

  const changeStatus = (item, status) => run(() => updateDemoReqStatus(supabase, item.id, status), 'Durum değiştirilemedi.');

  const saveNote = async (item) => {
    if (await run(() => updateDemoReqStatus(supabase, item.id, item.status, note.text), 'Not kaydedilemedi.')) setNote(null);
  };

  const remove = (item) => {
    if (window.confirm(`${item.full_name} (${item.clinic_name}) talebi silinsin mi?`)) {
      run(() => removeDemoReq(supabase, item.id), 'Silinemedi.');
    }
  };

  const add = async (e) => {
    e.preventDefault();
    setAdding(true);
    if (await run(() => saveNewDemoRequest(supabase, newForm), 'Talep kaydedilemedi.')) setNewForm(null);
    setAdding(false);
  };

  const filtered = useMemo(() => {
    const q = lower(search.trim());
    return requests.filter((r) => (
      (!statusFilter || r.status === statusFilter)
      && (!q || [r.full_name, r.clinic_name, r.phone, r.city, r.email].some((v) => lower(v).includes(q)))
    ));
  }, [requests, search, statusFilter]);

  const countOf = (status) => requests.filter((r) => (r.status || 'bekliyor') === status).length;
  const setNew = (key) => (e) => setNewForm((prev) => ({ ...prev, [key]: e.target.value }));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-56">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input type="search" aria-label="Talep ara" placeholder="Ad, işletme, telefon ya da şehir" value={search} onChange={(e) => setSearch(e.target.value)} className="input-field !pl-9" />
        </div>
        <select aria-label="Durum" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="input-field !w-auto">
          <option value="">Hepsi ({requests.length})</option>
          {Object.entries(STATUS).map(([key, s]) => <option key={key} value={key}>{s.label} ({countOf(key)})</option>)}
        </select>
        <button type="button" onClick={() => setNewForm(EMPTY)} className="h-10 px-4 rounded-lg border border-gray-200 bg-white hover:border-gray-300 text-sm font-medium text-gray-800 inline-flex items-center gap-1.5 cursor-pointer">
          <Plus size={16} /> Elle ekle
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 divide-y divide-gray-100">
        {(loading || filtered.length === 0) && (
          <p className="px-5 py-12 text-center text-sm text-gray-500">
            {loading ? 'Yükleniyor…' : requests.length === 0 ? 'Henüz talep yok.' : 'Aramaya uyan talep yok.'}
          </p>
        )}
        {!loading && filtered.map((item) => {
          const status = STATUS[item.status] ? item.status : 'bekliyor';
          return (
            <article key={item.id} className="p-5 flex flex-col lg:flex-row gap-4 lg:gap-8">
              <div className="min-w-0 flex-1 text-sm">
                <h3 className="font-medium text-gray-900">{item.clinic_name}</h3>
                <p className="mt-0.5 text-gray-600">{[item.full_name, item.city].filter(Boolean).join(' · ')}</p>
                <p className="mt-0.5 text-[13px] text-gray-500">
                  <a href={`tel:${item.phone}`} className="hover:text-gray-900 hover:underline">{item.phone}</a>
                  {item.email && <> · <a href={`mailto:${item.email}`} className="hover:text-gray-900 hover:underline">{item.email}</a></>}
                </p>
                {item.notes && <p className="mt-3 text-gray-700 whitespace-pre-line">{item.notes}</p>}
                {note?.id === item.id ? (
                  <form onSubmit={(e) => { e.preventDefault(); saveNote(item); }} className="mt-3 flex gap-2">
                    <input autoFocus aria-label="Görüşme notu" className="input-field" value={note.text} onChange={(e) => setNote({ id: item.id, text: e.target.value })} />
                    <button type="submit" className="h-10 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium cursor-pointer">Kaydet</button>
                    <button type="button" onClick={() => setNote(null)} className="h-10 px-3 rounded-lg text-sm text-gray-600 hover:bg-gray-100 cursor-pointer">Vazgeç</button>
                  </form>
                ) : (
                  <button type="button" onClick={() => setNote({ id: item.id, text: item.admin_notes || '' })} className="mt-3 inline-flex items-center gap-1.5 text-[13px] text-gray-500 hover:text-gray-900 text-left cursor-pointer">
                    <Pencil size={13} className="shrink-0" /> {item.admin_notes || 'Görüşme notu ekle'}
                  </button>
                )}
              </div>

              <div className="shrink-0 flex flex-col lg:items-end gap-3">
                <div className="flex items-center gap-3 text-[13px] text-gray-500">
                  <span>{PLANS[item.plan] || item.plan}</span>
                  {item.created_at && <time dateTime={item.created_at}>{new Date(item.created_at).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })}</time>}
                  <select aria-label={`${item.clinic_name} durumu`} value={status} onChange={(e) => changeStatus(item, e.target.value)} className={`h-8 px-2 rounded-lg border text-[13px] font-medium cursor-pointer ${STATUS[status].className}`}>
                    {Object.entries(STATUS).map(([key, s]) => <option key={key} value={key}>{s.label}</option>)}
                  </select>
                </div>
                <div className="flex items-center gap-2">
                  <a href={whatsappUrl(item)} target="_blank" rel="noopener noreferrer" className="h-9 px-3.5 rounded-lg border border-gray-200 hover:border-gray-300 text-[13px] font-medium text-gray-800 inline-flex items-center">WhatsApp</a>
                  {onConvertToClinic && status !== 'demo_acildi' && (
                    <button type="button" onClick={() => onConvertToClinic(item)} className="h-9 px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[13px] font-medium cursor-pointer">Hesap aç</button>
                  )}
                  <button type="button" onClick={() => remove(item)} title="Sil" aria-label="Talebi sil" className="h-9 w-9 rounded-lg inline-flex items-center justify-center text-gray-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"><Trash2 size={16} /></button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {newForm && (
        <Modal title="Talep ekle" onClose={() => setNewForm(null)}>
          <form onSubmit={add} className="grid sm:grid-cols-2 gap-4">
            <Field label="Ad soyad"><input required className="input-field" value={newForm.full_name} onChange={setNew('full_name')} /></Field>
            <Field label="İşletme adı"><input required className="input-field" value={newForm.clinic_name} onChange={setNew('clinic_name')} /></Field>
            <Field label="Telefon"><input required type="tel" className="input-field" value={newForm.phone} onChange={setNew('phone')} /></Field>
            <Field label="E-posta"><input type="email" className="input-field" value={newForm.email} onChange={setNew('email')} /></Field>
            <Field label="Şehir"><input className="input-field" value={newForm.city} onChange={setNew('city')} /></Field>
            <Field label="Plan">
              <select className="input-field" value={newForm.plan} onChange={setNew('plan')}>
                {Object.entries(PLANS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
              </select>
            </Field>
            <Field label="Not" className="sm:col-span-2"><textarea rows={3} className="input-field !h-auto py-2" value={newForm.notes} onChange={setNew('notes')} /></Field>
            <div className="sm:col-span-2"><ModalActions onCancel={() => setNewForm(null)} disabled={adding} submitLabel={adding ? 'Kaydediliyor…' : 'Kaydet'} /></div>
          </form>
        </Modal>
      )}
    </div>
  );
}
