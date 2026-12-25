import { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useToast } from '../components/ui/Toast';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import Modal, { Field, ModalActions } from '../components/ui/Modal';
import { addRequest, removeRequest, requestStatus, REQUEST_STATUS as STATUS, subscriptionClinicId, updateRequest } from '../lib/requests';
import { errorText, mustAffect } from '../lib/errors';
import { formatDate } from '../lib/format';
import { PLANS as SUBSCRIPTIONS } from '../lib/subscription';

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

const subscriptionPlan = (item) => (item.plan === 'yillik-kampanya' ? 'premium' : 'standart');

export default function DemoRequests({ requests, clinics, refresh, onOpenAccount }) {
  const { toast } = useToast();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [note, setNote] = useState(null); // { id, text }
  const [newForm, setNewForm] = useState(null);
  const [adding, setAdding] = useState(false);
  const [pending, setPending] = useState(null); // { kind: 'delete' | 'subscribe', item, clinic }

  const run = async (action, failMessage) => {
    try {
      await action();
      await refresh();
      return true;
    } catch (err) {
      toast.error(errorText(err, failMessage));
      return false;
    }
  };

  const changeStatus = (item, status) => run(() => updateRequest(item.id, { status }), 'Durum değiştirilemedi.');

  const startSubscription = async ({ item, clinic }) => {
    await mustAffect(supabase.from('clinics').update({ status: 'aktif', plan: subscriptionPlan(item) }).eq('id', clinic.id));
    toast.success(`${clinic.name} aboneliği başladı.`);
    await run(() => updateRequest(item.id, { status: 'demo_acildi' }), 'Abonelik başladı ama talep kapatılamadı.');
  };

  const saveNote = async (item) => {
    if (await run(() => updateRequest(item.id, { admin_notes: note.text.trim() || null }), 'Not kaydedilemedi.')) setNote(null);
  };

  const add = async (e) => {
    e.preventDefault();
    setAdding(true);
    if (await run(() => addRequest(newForm), 'Talep kaydedilemedi.')) setNewForm(null);
    setAdding(false);
  };

  const filtered = useMemo(() => {
    const q = lower(search.trim());
    return requests.filter((r) => (
      (!statusFilter || requestStatus(r) === statusFilter)
      && (!q || [r.full_name, r.clinic_name, r.phone, r.city, r.email].some((v) => lower(v).includes(q)))
    ));
  }, [requests, search, statusFilter]);

  const countOf = (status) => requests.filter((r) => requestStatus(r) === status).length;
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
        {filtered.length === 0 && (
          <p className="px-5 py-12 text-center text-sm text-gray-500">
            {requests.length === 0 ? 'Henüz talep yok.' : 'Aramaya uyan talep yok.'}
          </p>
        )}
        {filtered.map((item) => {
          const status = requestStatus(item);
          const clinicId = subscriptionClinicId(item);
          const clinic = clinicId && clinics.find((c) => c.id === clinicId);
          const done = status === 'demo_acildi';
          return (
            <article key={item.id} className="p-5 flex flex-col lg:flex-row gap-4 lg:gap-8">
              <div className="min-w-0 flex-1 text-sm">
                <h3 className="font-medium text-gray-900">{clinicId ? clinic?.name || item.clinic_name.replace(/^\[PAKET SATIN ALMA\]\s*/, '') : item.clinic_name}</h3>
                {clinicId && <p className="mt-0.5 text-[13px] text-emerald-800">{clinic ? 'Kayıtlı işletme, abonelik başlatmak istiyor' : 'Abonelik talebi, işletme kaydı artık yok'}</p>}
                <p className="mt-0.5 text-gray-600">{[item.full_name, item.city].filter(Boolean).join(' · ')}</p>
                <p className="mt-0.5 text-[13px] text-gray-500">
                  <a href={`tel:${item.phone}`} className="hover:text-gray-900 hover:underline">{item.phone}</a>
                  {item.email && <> · <a href={`mailto:${item.email}`} className="hover:text-gray-900 hover:underline">{item.email}</a></>}
                </p>
                {item.notes && !clinicId && <p className="mt-3 text-gray-700 whitespace-pre-line">{item.notes}</p>}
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
                  <time dateTime={item.created_at}>{formatDate(item.created_at, { day: 'numeric', month: 'short' })}</time>
                  <select aria-label={`${item.clinic_name} durumu`} value={status} onChange={(e) => changeStatus(item, e.target.value)} className={`h-8 px-2 rounded-lg border text-[13px] font-medium cursor-pointer ${STATUS[status].className}`}>
                    {Object.entries(STATUS).map(([key, s]) => <option key={key} value={key}>{s.label}</option>)}
                  </select>
                </div>
                <div className="flex items-center gap-2">
                  <a href={whatsappUrl(item)} target="_blank" rel="noopener noreferrer" className="h-9 px-3.5 rounded-lg border border-gray-200 hover:border-gray-300 text-[13px] font-medium text-gray-800 inline-flex items-center">WhatsApp</a>
                  {!done && clinic && (
                    <button type="button" onClick={() => setPending({ kind: 'subscribe', item, clinic })} className="h-9 px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[13px] font-medium cursor-pointer">Aboneliği başlat</button>
                  )}
                  {!done && !clinicId && (
                    <button type="button" onClick={() => onOpenAccount(item)} className="h-9 px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[13px] font-medium cursor-pointer">Hesap aç</button>
                  )}
                  <button type="button" onClick={() => setPending({ kind: 'delete', item })} title="Sil" aria-label="Talebi sil" className="h-9 w-9 rounded-lg inline-flex items-center justify-center text-gray-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"><Trash2 size={16} /></button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {pending?.kind === 'subscribe' && (
        <ConfirmDialog title={`${pending.clinic.name} aboneliği başlasın mı?`} confirmLabel="Aboneliği başlat" onClose={() => setPending(null)} onConfirm={() => startSubscription(pending)}>
          <p>Hesap aktif olur, paketi <strong className="font-medium">{SUBSCRIPTIONS[subscriptionPlan(pending.item)].label} ({SUBSCRIPTIONS[subscriptionPlan(pending.item)].price})</strong> yazılır ve deneme uyarısı kalkar.</p>
          <p>Ödemenin alındığını önce kendiniz doğrulayın; sistem tahsilat yapmaz. İşletme: {[pending.clinic.owner_name, pending.clinic.phone, pending.clinic.email].filter(Boolean).join(', ')}</p>
        </ConfirmDialog>
      )}
      {pending?.kind === 'delete' && (
        <ConfirmDialog title="Talep silinsin mi?" confirmLabel="Sil" danger onClose={() => setPending(null)} onConfirm={async () => { await removeRequest(pending.item.id); await refresh(); }}>
          <p>{pending.item.full_name} ({pending.item.clinic_name}) talebi ve notları silinir.</p>
        </ConfirmDialog>
      )}

      {newForm && (
        <Modal keepOpen title="Talep ekle" onClose={() => setNewForm(null)}>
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
