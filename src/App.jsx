import { useCallback, useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { supabase, getAdminToken, clearAdminToken } from './lib/supabase';
import { errorText, isSessionError } from './lib/errors';
import { fetchRequests, requestStatus } from './lib/requests';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import OfflineBanner from './components/OfflineBanner';
import ClinicForm from './components/ClinicForm';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Clinics from './pages/Clinics';
import Announcements from './pages/Announcements';
import DemoRequests from './pages/DemoRequests';
import AuditLog from './pages/AuditLog';

const PAGES = {
  dashboard: { title: 'Özet', subtitle: 'Bakmanız gerekenler ve platformun genel durumu' },
  clinics: { title: 'İşletmeler', subtitle: 'Hesaplar, abonelikler ve kullanım' },
  'demo-requests': { title: 'Talepler', subtitle: 'Siteden gelen başvurular ve abonelik istekleri' },
  announcements: { title: 'Duyurular', subtitle: 'İşletme panellerinde görünen duyurular' },
  history: { title: 'İşlem geçmişi', subtitle: 'Hesaplarda yapılan değişiklikler' }
};

const pageFromHash = () => {
  const id = window.location.hash.slice(1);
  return PAGES[id] ? id : 'dashboard';
};

function savedAdmin() {
  try {
    // Oturum süresi dolduysa yeniden giriş gerekir
    return getAdminToken() ? JSON.parse(localStorage.getItem('fizyo_superadmin')) : null;
  } catch {
    return null;
  }
}

const EMPTY = { clinics: [], requests: [], overview: null, loaded: false };

export default function App() {
  const [admin, setAdmin] = useState(savedAdmin);
  const [page, setPage] = useState(pageFromHash);
  const [clinicFilter, setClinicFilter] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [data, setData] = useState(EMPTY);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0); // kendi verisini çeken sayfalar bununla yenilenir
  const [form, setForm] = useState(null); // { clinic, request }

  const logout = useCallback(() => {
    localStorage.removeItem('fizyo_superadmin');
    clearAdminToken();
    setData(EMPTY);
    setForm(null);
    setAdmin(null);
  }, []);

  const refresh = useCallback(async () => {
    // Süresi dolmuş oturumla sorgu atılırsa listeler boş gelir ve "hiç işletme yok" sanılır
    if (!getAdminToken()) {
      logout();
      return;
    }
    setLoading(true);
    try {
      const [clinicsRes, overviewRes, requests] = await Promise.all([
        supabase.from('clinics').select('*').order('created_at', { ascending: false }),
        supabase.rpc('admin_overview'),
        fetchRequests()
      ]);
      if (clinicsRes.error) throw clinicsRes.error;
      if (overviewRes.error) console.error('Kullanım sayıları alınamadı:', overviewRes.error);
      setData({ clinics: clinicsRes.data || [], requests, overview: overviewRes.data || null, loaded: true });
      setLoadError('');
      setRefreshKey((k) => k + 1);
    } catch (err) {
      if (isSessionError(err)) logout();
      else setLoadError(errorText(err, 'Veriler yüklenemedi.'));
    } finally {
      setLoading(false);
    }
  }, [logout]);

  useEffect(() => {
    if (admin) refresh();
  }, [admin, refresh]);

  // Açık kalan ekranda oturum dolduğunda beklemeden giriş ekranına dön
  useEffect(() => {
    if (!admin) return undefined;
    const timer = setInterval(() => { if (!getAdminToken()) logout(); }, 30000);
    return () => clearInterval(timer);
  }, [admin, logout]);

  useEffect(() => {
    const onHash = () => setPage(pageFromHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const go = (next, filter = '') => {
    setClinicFilter(filter);
    setPage(next);
    window.location.hash = next;
  };

  if (!admin) {
    return (
      <>
        <OfflineBanner />
        <Login onLogin={setAdmin} />
      </>
    );
  }

  const { clinics, requests, overview, loaded } = data;
  const meta = PAGES[page];

  return (
    <div className="flex h-screen overflow-hidden relative">
      <OfflineBanner />
      <Sidebar
        activeTab={page}
        setActiveTab={(next) => go(next)}
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
        onLogout={logout}
        clinicCount={clinics.length}
        demoRequestsCount={requests.filter((r) => requestStatus(r) === 'bekliyor').length}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <Header title={meta.title} subtitle={meta.subtitle} onRefresh={refresh} refreshing={loading} onMenuClick={() => setMobileOpen(true)} />

        <main className="flex-1 overflow-y-auto bg-gray-50">
          <div className="max-w-[1300px] mx-auto p-4 md:p-8">
            {loadError && (
              <div role="alert" className="mb-5 px-4 py-3 rounded-xl bg-red-50 border border-red-100 text-sm text-red-800 flex flex-wrap items-center justify-between gap-3">
                <span>{loadError}{loaded && ' Aşağıdaki bilgiler son yüklemeden kalma.'}</span>
                <button type="button" onClick={refresh} className="font-medium underline underline-offset-2 cursor-pointer">Tekrar dene</button>
              </div>
            )}
            {!loaded ? (
              loading && <div className="flex items-center justify-center h-64"><Loader2 size={28} className="text-emerald-600 animate-spin" /></div>
            ) : (
              <>
                {page === 'dashboard' && (
                  <Dashboard clinics={clinics} requests={requests} overview={overview} refreshKey={refreshKey} onNavigate={go}
                    onAddClinic={() => setForm({ clinic: null, request: null })} onEditClinic={(clinic) => setForm({ clinic, request: null })} />
                )}
                {page === 'clinics' && (
                  <Clinics key={clinicFilter} clinics={clinics} overview={overview} refresh={refresh} initialFilter={clinicFilter}
                    onAdd={() => setForm({ clinic: null, request: null })} onEdit={(clinic) => setForm({ clinic, request: null })} />
                )}
                {page === 'demo-requests' && (
                  <DemoRequests requests={requests} clinics={clinics} refresh={refresh} onOpenAccount={(request) => setForm({ clinic: null, request })} />
                )}
                {page === 'announcements' && <Announcements refreshKey={refreshKey} />}
                {page === 'history' && <AuditLog refreshKey={refreshKey} />}
              </>
            )}
          </div>
        </main>
      </div>

      {form && <ClinicForm clinic={form.clinic} request={form.request} onClose={() => setForm(null)} onSaved={refresh} />}
    </div>
  );
}
