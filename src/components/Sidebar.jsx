import { Building2, LayoutGrid, LogOut, ExternalLink, Menu, X, Megaphone, Inbox } from 'lucide-react';

const PANEL_URL = import.meta.env.VITE_PANEL_URL || 'https://fizyotim.com';
const BOOKING_URL = import.meta.env.VITE_BOOKING_URL || 'https://randevu.fizyotim.com';

const navItems = [
  { id: 'dashboard', label: 'Özet', icon: LayoutGrid },
  { id: 'clinics', label: 'İşletmeler', icon: Building2 },
  { id: 'demo-requests', label: 'Demo talepleri', icon: Inbox },
  { id: 'announcements', label: 'Duyurular', icon: Megaphone },
];

export default function Sidebar({ activeTab, setActiveTab, mobileOpen, setMobileOpen, onLogout, clinicCount = 0, demoRequestsCount = 0 }) {
  const content = (
    <>
      <div className="h-16 flex items-center justify-between pl-4 pr-2 shrink-0">
        <div className="flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-lg bg-emerald-700 text-white flex items-center justify-center text-[12px] font-semibold">FT</span>
          <div>
            <span className="block text-[14px] font-semibold text-gray-900 leading-tight">Fizyotim</span>
            <span className="block text-[11px] text-gray-400">Platform yönetimi</span>
          </div>
        </div>
        <button type="button" onClick={() => setMobileOpen(false)} aria-label="Menüyü kapat" className="md:hidden p-2 rounded-lg text-gray-400 hover:bg-gray-100">
          <X size={18} />
        </button>
      </div>

      <nav className="flex-1 px-3 py-2 space-y-0.5">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          const count = item.id === 'clinics' ? clinicCount : item.id === 'demo-requests' ? demoRequestsCount : 0;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => { setActiveTab(item.id); setMobileOpen(false); }}
              aria-current={isActive ? 'page' : undefined}
              className={`w-full flex items-center gap-3 px-3 h-9 rounded-lg text-[14px] transition-colors cursor-pointer ${
                isActive ? 'bg-gray-100 text-gray-900 font-medium' : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
              }`}
            >
              <Icon size={17} strokeWidth={isActive ? 2 : 1.75} className={isActive ? 'text-emerald-700' : 'text-gray-400'} />
              <span className="flex-1 text-left">{item.label}</span>
              {count > 0 && (
                <span className={`min-w-5 h-5 px-1.5 rounded-full text-[11px] font-semibold flex items-center justify-center ${
                  item.id === 'demo-requests' ? 'bg-amber-100 text-amber-800' : 'bg-gray-100 text-gray-600'
                }`}>
                  {count}
                </span>
              )}
            </button>
          );
        })}

        <div className="pt-5">
          <p className="px-3 pb-1 text-[12px] font-medium text-gray-400">Bağlantılar</p>
          {[
            { href: PANEL_URL, label: 'İşletme paneli' },
            { href: BOOKING_URL, label: 'Randevu sitesi' },
          ].map((l) => (
            <a key={l.href} href={l.href} target="_blank" rel="noreferrer" className="flex items-center justify-between px-3 h-9 rounded-lg text-[14px] text-gray-600 hover:bg-gray-50 hover:text-gray-900">
              <span>{l.label}</span>
              <ExternalLink size={13} className="text-gray-400" />
            </a>
          ))}
        </div>
      </nav>

      <div className="p-3 border-t border-gray-100 shrink-0">
        <button
          type="button"
          onClick={onLogout}
          className="w-full flex items-center gap-3 px-3 h-9 rounded-lg text-[14px] text-gray-600 hover:bg-red-50 hover:text-red-600 transition-colors cursor-pointer"
        >
          <LogOut size={16} />
          <span>Çıkış yap</span>
        </button>
      </div>
    </>
  );

  return (
    <>
      <aside className="hidden md:flex w-[240px] min-h-screen bg-white border-r border-gray-200 flex-col shrink-0">
        {content}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-gray-900/40" onClick={() => setMobileOpen(false)} />
          <aside className="absolute left-0 top-0 bottom-0 w-[272px] bg-white flex flex-col shadow-xl z-10">
            {content}
          </aside>
        </div>
      )}
    </>
  );
}

export function MobileMenuButton({ onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Menüyü aç"
      className="md:hidden w-9 h-9 rounded-lg border border-gray-200 bg-white flex items-center justify-center text-gray-600 hover:bg-gray-50 mr-3"
    >
      <Menu size={18} />
    </button>
  );
}
