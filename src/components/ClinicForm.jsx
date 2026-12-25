import { useEffect, useState } from 'react';
import axios from 'axios';
import { Check, Copy, Eye, EyeOff } from 'lucide-react';
import Modal, { Field, ModalActions } from './ui/Modal';
import { useToast } from './ui/Toast';
import { supabase, adminAuthHeaders } from '../lib/supabase';
import { API_URL, bookingUrlFor, PANEL_URL } from '../lib/api';
import { errorText, mustAffect } from '../lib/errors';
import { PLANS } from '../lib/subscription';
import { CLINIC_STATUS } from '../lib/clinicStatus';
import { TURKEY_CITIES } from '../lib/turkeyCities';
import { getClinicModules, getClinicSectorConfig, getClinicSettings, MODULES, SECTOR_LIST } from '../lib/sectorUtils';

const THEME_COLORS = [
  ['#386e5e', 'Yeşil'], ['#4b7a9c', 'Mavi'], ['#4f5879', 'Lacivert'], ['#65527a', 'Mor'], ['#b7793f', 'Turuncu']
];

// 12 karakterlik tahmin edilemez başlangıç şifresi
function generatePassword() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
  return Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => chars[b % chars.length]).join('');
}

function slugify(text) {
  const map = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' };
  return String(text || '')
    .toLocaleLowerCase('tr-TR')
    .replace(/[çğıöşü]/g, (ch) => map[ch])
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const sectorDefaults = (sectorType) => getClinicModules({ working_days: { sector_type: sectorType } });

/** Türkiye saatiyle YYYY-MM-DD */
const dateInput = (v) => new Date(v).toLocaleDateString('sv-SE', { timeZone: 'Europe/Istanbul' });
const inTwoWeeks = () => dateInput(Date.now() + 14 * 86400000);

function initialForm(clinic, request) {
  if (clinic) {
    return {
      name: clinic.name || '', slug: clinic.slug || '', owner_name: clinic.owner_name || '',
      phone: clinic.phone || '', email: clinic.email || '', password: '',
      status: CLINIC_STATUS[clinic.status] ? clinic.status : 'pasif', plan: PLANS[clinic.plan] ? clinic.plan : 'standart',
      trial_ends: clinic.trial_ends_at ? dateInput(clinic.trial_ends_at) : inTwoWeeks(),
      city: clinic.city || 'İstanbul', district: clinic.district || '', address: clinic.address || '',
      theme_color: clinic.theme_color || THEME_COLORS[0][0], logo_url: clinic.logo_url || '', notes: null // kapalı tablodan ayrıca yüklenir
    };
  }
  const [cityPart, districtPart] = String(request?.city || '').split(',').map((v) => v.trim());
  const city = TURKEY_CITIES.find((c) => c.name.toLocaleLowerCase('tr-TR') === (cityPart || '').toLocaleLowerCase('tr-TR')) || TURKEY_CITIES.find((c) => c.name === 'İstanbul') || TURKEY_CITIES[0];
  return {
    name: request?.clinic_name || '', slug: slugify(request?.clinic_name), owner_name: request?.full_name || '',
    phone: request?.phone || '', email: request?.email || '', password: generatePassword(),
    status: request && request.plan !== '14-gun-deneme' ? 'aktif' : 'deneme',
    plan: { 'yillik-kampanya': 'premium', 'ozel-teklif': 'kurumsal' }[request?.plan] || 'standart', trial_ends: inTwoWeeks(),
    city: city.name, district: city.districts.includes(districtPart) ? districtPart : '',
    address: '', theme_color: THEME_COLORS[0][0], logo_url: '', notes: request?.notes || ''
  };
}

/** Hesap açıldıktan sonra: şifre yalnızca bu ekranda görünür, işletmeye iletilecek metin hazır gelir. */
function AccountReady({ clinic, password, onClose }) {
  const [copied, setCopied] = useState(false);
  const text = [
    `Merhaba ${clinic.owner_name}, ${clinic.name} hesabınız hazır.`,
    '', `Panel: ${PANEL_URL}`, `E-posta: ${clinic.email}`, `Şifre: ${password}`,
    '', `Müşterileriniz için randevu sayfanız: ${bookingUrlFor(clinic.slug)}`,
    '', 'İlk girişten sonra şifrenizi değiştirmenizi öneririz.'
  ].join('\n');
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };
  return (
    <Modal keepOpen title="Hesap açıldı" onClose={onClose}>
      <p className="text-sm text-gray-700">Şifre bir daha gösterilmez. Aşağıdaki metni kopyalayıp işletmeye gönderin.</p>
      <textarea readOnly rows={10} value={text} onFocus={(e) => e.target.select()} aria-label="İşletmeye gönderilecek metin" className="input-field !h-auto py-3 mt-4 leading-relaxed" />
      <div className="mt-4 flex justify-end gap-2">
        <button type="button" onClick={onClose} className="h-10 px-4 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-100 cursor-pointer">Kapat</button>
        <button type="button" onClick={copy} className="h-10 px-5 rounded-lg text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 inline-flex items-center gap-2 cursor-pointer">
          {copied ? <Check size={16} /> : <Copy size={16} />} {copied ? 'Kopyalandı' : 'Metni kopyala'}
        </button>
      </div>
    </Modal>
  );
}

// Tanıtım sayfasındaki form, seçilen iş türünü notun başına yazar ("İş türü: Halı Saha")
function sectorFromRequest(request) {
  const label = /^İş türü: (.+)$/m.exec(request?.notes || '')?.[1]?.trim();
  return SECTOR_LIST.find((s) => s.shortLabel === label)?.id || 'genel';
}

export default function ClinicForm({ clinic, request, onClose, onSaved }) {
  const { toast } = useToast();
  const isEdit = Boolean(clinic);
  const originalSector = isEdit ? getClinicSectorConfig(clinic).sectorKey : null;

  const [form, setForm] = useState(() => initialForm(clinic, request));
  const [sectorType, setSectorType] = useState(() => originalSector || sectorFromRequest(request));
  const [modules, setModules] = useState(() => (isEdit ? getClinicModules(clinic) : sectorDefaults(sectorFromRequest(request))));
  const [slugTouched, setSlugTouched] = useState(isEdit);
  const [showPassword, setShowPassword] = useState(!isEdit);
  const [saving, setSaving] = useState(false);
  const [created, setCreated] = useState(null);

  useEffect(() => {
    if (!clinic) return undefined;
    let current = true;
    supabase.from('clinic_private').select('admin_notes').eq('clinic_id', clinic.id).maybeSingle().then(({ data, error }) => {
      // Okunamadıysa alan kapalı kalır; boş görünüp üzerine yazılmasın
      if (current && !error) setForm((prev) => ({ ...prev, notes: data?.admin_notes || '' }));
    });
    return () => { current = false; };
  }, [clinic]);

  const set = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));
  const city = TURKEY_CITIES.find((c) => c.name === form.city) || TURKEY_CITIES[0];
  const districts = !form.district || city.districts.includes(form.district) ? city.districts : [form.district, ...city.districts];
  const colors = THEME_COLORS.some(([hex]) => hex === form.theme_color) ? THEME_COLORS : [[form.theme_color, 'Şu anki renk'], ...THEME_COLORS];

  const changeSector = (e) => {
    setSectorType(e.target.value);
    setModules(sectorDefaults(e.target.value));
  };

  // Gün sonuna kadar geçerli (Türkiye saati)
  const trialEndsAt = form.status === 'deneme' ? `${form.trial_ends}T23:59:59+03:00` : null;

  const create = async () => {
    const { trial_ends: _trial, ...fields } = form;
    const { data } = await axios.post(`${API_URL}/superadmin/clinics`, {
      ...fields, slug: slugify(form.slug), sector_type: sectorType, modules, trial_ends_at: trialEndsAt, demo_request_id: request?.id
    }, adminAuthHeaders());
    setCreated(data);
  };

  const update = async () => {
    const { password, trial_ends: _trial, notes, ...fields } = form;
    // İşletme bu arada ayarlarını değiştirmiş olabilir: üzerine yazmadan önce güncel halini al
    const { data: fresh, error: readError } = await supabase.from('clinics').select('working_days, working_schedule').eq('id', clinic.id).single();
    if (readError) throw readError;
    const settings = { ...getClinicSettings(fresh), sector_type: sectorType, modules };
    if (sectorType !== originalSector) delete settings.custom_terms;

    await mustAffect(supabase.from('clinics').update({
      ...fields,
      ...(notes === null ? {} : { notes }),
      email: form.email.trim().toLowerCase(),
      slug: slugify(form.slug),
      trial_ends_at: trialEndsAt,
      working_days: settings
    }).eq('id', clinic.id));
    if (password) {
      await axios.put(`${API_URL}/superadmin/clinics/${clinic.id}/reset-password`, { new_password: password }, adminAuthHeaders());
    }
    toast.success('Değişiklikler kaydedildi.');
    onClose();
  };

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await (isEdit ? update() : create());
      onSaved();
    } catch (err) {
      toast.error(errorText(err, 'Kaydedilemedi.'));
      setSaving(false);
    }
  };

  if (created) return <AccountReady clinic={created} password={form.password} onClose={onClose} />;

  return (
    <Modal wide keepOpen title={isEdit ? clinic.name : 'Yeni işletme'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-6">
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="İşletme adı" className="sm:col-span-2">
            <input required className="input-field" value={form.name} onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value, slug: slugTouched ? prev.slug : slugify(e.target.value) }))} />
          </Field>
          <Field label="İş türü" hint={isEdit && sectorType !== originalSector ? 'Kaydedince panelin dili değişir, özel terimler sıfırlanır.' : 'Panelin dili ve hazır hizmetler buna göre gelir.'}>
            <select className="input-field" value={sectorType} onChange={changeSector}>
              {SECTOR_LIST.map((s) => <option key={s.id} value={s.id}>{s.shortLabel}</option>)}
            </select>
          </Field>
          <Field label="Randevu adresi" hint={isEdit && slugify(form.slug) !== clinic.slug ? 'Kaydedince eski bağlantı ve basılmış karekodlar çalışmaz.' : `?clinic=${slugify(form.slug) || '…'}`}>
            <input required className="input-field" value={form.slug} onChange={(e) => { setSlugTouched(true); set('slug')(e); }} />
          </Field>
          <Field label="Yetkili"><input required className="input-field" value={form.owner_name} onChange={set('owner_name')} /></Field>
          <Field label="Telefon">
            <input required type="tel" className="input-field" value={form.phone} onChange={(e) => setForm((prev) => ({ ...prev, phone: e.target.value.replace(/\D/g, '').slice(0, 11) }))} />
          </Field>
          <Field label="Giriş e-postası" hint={isEdit && form.email.trim().toLowerCase() !== clinic.email ? 'İşletme sahibi artık bu adresle giriş yapar.' : undefined}><input required type="email" className="input-field" value={form.email} onChange={set('email')} /></Field>
          <Field label={isEdit ? 'Yeni şifre' : 'Şifre'} hint={isEdit ? 'Boş bırakırsanız değişmez. Yazarsanız açık oturumlar kapanır.' : 'Hesap açılınca gönderilecek metinde de yer alır.'}>
            <span className="relative block">
              <input required={!isEdit} minLength={8} autoComplete="new-password" type={showPassword ? 'text' : 'password'} className="input-field !pr-10" value={form.password} onChange={set('password')} />
              <button type="button" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? 'Şifreyi gizle' : 'Şifreyi göster'} className="absolute right-1.5 top-1/2 -translate-y-1/2 h-8 w-8 flex items-center justify-center text-gray-400 hover:text-gray-700 cursor-pointer">
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </span>
          </Field>
          <Field label="Şehir">
            <select className="input-field" value={form.city} onChange={(e) => {
              setForm((prev) => ({ ...prev, city: e.target.value, district: '' }));
            }}>
              {TURKEY_CITIES.map((c) => <option key={c.name}>{c.name}</option>)}
            </select>
          </Field>
          <Field label="İlçe">
            <select className="input-field" value={form.district} onChange={set('district')}><option value="">Belirtilmedi</option>{districts.map((d) => <option key={d}>{d}</option>)}</select>
          </Field>
          <Field label="Adres" className="sm:col-span-2"><input className="input-field" value={form.address} onChange={set('address')} /></Field>
        </div>

        <fieldset>
          <legend className="text-[13px] font-medium text-gray-700">Açık bölümler</legend>
          <p className="mt-0.5 text-xs text-gray-500">Takvim, müşteriler, hizmetler ve ekip her hesapta var.</p>
          <div className="mt-3 grid sm:grid-cols-2 gap-x-6 gap-y-2.5">
            {MODULES.map((m) => (
              <label key={m.key} className="flex items-start gap-2.5 text-sm cursor-pointer">
                <input type="checkbox" className="mt-0.5 h-4 w-4 accent-emerald-600" checked={modules[m.key]} onChange={(e) => setModules((prev) => ({ ...prev, [m.key]: e.target.checked }))} />
                <span><span className="text-gray-800">{m.label}</span><span className="block text-xs text-gray-500">{m.description}</span></span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="grid sm:grid-cols-3 gap-4">
          <Field label="Durum">
            <select className="input-field" value={form.status} onChange={set('status')}>
              {Object.entries(CLINIC_STATUS).map(([key, s]) => <option key={key} value={key}>{s.label}</option>)}
            </select>
          </Field>
          <Field label="Paket" hint={PLANS[form.plan].price}>
            <select className="input-field" value={form.plan} onChange={set('plan')}>
              {Object.entries(PLANS).map(([key, p]) => <option key={key} value={key}>{p.label}</option>)}
            </select>
          </Field>
          {form.status === 'deneme' ? (
            <Field label="Deneme bitişi" hint="Bitince hesap salt okunur olur."><input required type="date" className="input-field" value={form.trial_ends} onChange={set('trial_ends')} /></Field>
          ) : <span className="hidden sm:block" />}
          <Field label="Renk">
            <select className="input-field" value={form.theme_color} onChange={set('theme_color')}>
              {colors.map(([hex, label]) => <option key={hex} value={hex}>{label}</option>)}
            </select>
          </Field>
          <Field label="Logo bağlantısı" className="sm:col-span-2"><input type="url" className="input-field" value={form.logo_url} onChange={set('logo_url')} /></Field>
          <Field label="Kendi notunuz" hint="Yalnızca siz görürsünüz." className="sm:col-span-3">
            <textarea rows={2} className="input-field !h-auto py-2" value={form.notes ?? ''} disabled={form.notes === null} placeholder={form.notes === null ? 'Yükleniyor…' : ''} onChange={set('notes')} />
          </Field>
        </div>

        <ModalActions onCancel={onClose} disabled={saving} submitLabel={saving ? 'Kaydediliyor…' : isEdit ? 'Kaydet' : 'Hesabı aç'} />
      </form>
    </Modal>
  );
}
