import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useToast } from '../components/ui/Toast';
import Modal, { Field, ModalActions } from '../components/ui/Modal';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import { errorText, mustAffect } from '../lib/errors';
import { Pencil, Plus, Trash2 } from 'lucide-react';

const EMOJI_REGEX = /[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{1F600}-\u{1F64F}\u{1F680}-\u{1F6FF}]/gu;
function cleanText(text) {
  if (!text) return '';
  return String(text).replace(EMOJI_REGEX, '').replace(/^\s*[-•]\s*/gm, '• ').trim();
}

const TYPES = [
  { value: 'info', label: 'Bilgi' },
  { value: 'campaign', label: 'Kampanya' },
  { value: 'warning', label: 'Uyarı' },
  { value: 'success', label: 'İyi haber' },
];

const EMPTY = { title: '', message: '', type: 'info', is_active: true };

export default function Announcements({ refreshKey }) {
  const { toast } = useToast();
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [toDelete, setToDelete] = useState(null);
  const [form, setForm] = useState(null); // id varsa düzenleme

  const fetchAnnouncements = async () => {
    try {
      const { data, error } = await supabase
        .from('announcements')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setAnnouncements(data || []);
    } catch (err) {
      console.error('Duyurular yüklenemedi:', err);
      toast.error(errorText(err, 'Duyurular yüklenemedi.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnnouncements();
  }, [refreshKey]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.message.trim()) {
      toast.error('Başlık ve metin gerekli.');
      return;
    }

    setSubmitting(true);
    try {
      const row = { title: cleanText(form.title), message: cleanText(form.message), type: form.type, is_active: form.is_active };
      if (form.id) await mustAffect(supabase.from('announcements').update(row).eq('id', form.id));
      else {
        const { error } = await supabase.from('announcements').insert([row]);
        if (error) throw error;
      }
      setForm(null);
      toast.success('Duyuru kaydedildi.');
      fetchAnnouncements();
    } catch (err) {
      toast.error(errorText(err, 'Duyuru kaydedilemedi.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggle = async (item) => {
    try {
      const { error } = await supabase
        .from('announcements')
        .update({ is_active: !item.is_active })
        .eq('id', item.id);

      if (error) throw error;
      toast.success(item.is_active ? 'Duyuru yayından kaldırıldı.' : 'Duyuru yayında.');
      fetchAnnouncements();
    } catch (err) {
      toast.error(errorText(err, 'Durum güncellenemedi.'));
    }
  };

  const remove = async (item) => {
    await mustAffect(supabase.from('announcements').delete().eq('id', item.id));
    fetchAnnouncements();
  };

  const set = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-gray-600">Yayındaki duyurular bütün işletmelerin panelinde görünür.</p>
        <button type="button" onClick={() => setForm(EMPTY)} className="h-10 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer">
          <Plus size={16} /> Yeni duyuru
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 divide-y divide-gray-100">
        {(loading || announcements.length === 0) && (
          <p className="px-5 py-12 text-center text-sm text-gray-500">{loading ? 'Yükleniyor…' : 'Henüz duyuru yok.'}</p>
        )}
        {!loading && announcements.map((item) => (
          <article key={item.id} className="p-5 flex flex-col sm:flex-row sm:items-start gap-4">
            <div className={`min-w-0 flex-1 ${item.is_active ? '' : 'opacity-60'}`}>
              <h3 className="font-medium text-gray-900">{cleanText(item.title)}</h3>
              <p className="mt-1 text-sm text-gray-600 whitespace-pre-line">{cleanText(item.message)}</p>
              <p className="mt-2 text-xs text-gray-500">
                {[TYPES.find((t) => t.value === item.type)?.label, new Date(item.created_at).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }), item.is_active ? 'Yayında' : 'Yayında değil'].filter(Boolean).join(' · ')}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button type="button" onClick={() => handleToggle(item)} className="h-9 px-3.5 rounded-lg border border-gray-200 hover:border-gray-300 text-[13px] font-medium text-gray-800 cursor-pointer">
                {item.is_active ? 'Yayından kaldır' : 'Yayınla'}
              </button>
              <button type="button" onClick={() => setForm(item)} title="Düzenle" aria-label="Duyuruyu düzenle" className="h-9 w-9 rounded-lg inline-flex items-center justify-center text-gray-400 hover:bg-gray-100 hover:text-gray-800 cursor-pointer">
                <Pencil size={16} />
              </button>
              <button type="button" onClick={() => setToDelete(item)} title="Sil" aria-label="Duyuruyu sil" className="h-9 w-9 rounded-lg inline-flex items-center justify-center text-gray-400 hover:bg-red-50 hover:text-red-600 cursor-pointer">
                <Trash2 size={16} />
              </button>
            </div>
          </article>
        ))}
      </div>

      {toDelete && (
        <ConfirmDialog title="Duyuru silinsin mi?" confirmLabel="Sil" danger onClose={() => setToDelete(null)} onConfirm={() => remove(toDelete)}>
          <p>“{cleanText(toDelete.title)}” işletme panellerinden de kalkar.</p>
        </ConfirmDialog>
      )}
      {form && (
        <Modal keepOpen title={form.id ? 'Duyuruyu düzenle' : 'Yeni duyuru'} onClose={() => setForm(null)}>
          <form onSubmit={handleSubmit} className="space-y-4">
            <Field label="Başlık"><input required className="input-field" value={form.title} onChange={set('title')} /></Field>
            <Field label="Tür">
              <select className="input-field" value={form.type} onChange={set('type')}>
                {TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
            </Field>
            <Field label="Metin"><textarea required rows={4} className="input-field !h-auto py-2" value={form.message} onChange={set('message')} /></Field>
            <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
              <input type="checkbox" className="h-4 w-4 accent-emerald-600" checked={form.is_active} onChange={(e) => setForm((prev) => ({ ...prev, is_active: e.target.checked }))} />
              {form.id ? 'Yayında' : 'Hemen yayınla'}
            </label>
            <ModalActions onCancel={() => setForm(null)} disabled={submitting} submitLabel={submitting ? 'Kaydediliyor…' : 'Kaydet'} />
          </form>
        </Modal>
      )}
    </div>
  );
}
