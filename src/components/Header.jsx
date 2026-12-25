import { RefreshCw } from 'lucide-react';
import { MobileMenuButton } from './Sidebar';

export default function Header({ title, subtitle, onRefresh, refreshing, onMenuClick }) {
  return (
    <header className="h-16 bg-white border-b border-gray-200 px-4 md:px-8 flex items-center justify-between gap-4 shrink-0">
      <div className="flex items-center min-w-0">
        <MobileMenuButton onClick={onMenuClick} />
        <div className="min-w-0">
          <h1 className="text-[16px] font-semibold text-gray-900 leading-tight truncate">{title}</h1>
          {subtitle && <p className="text-[12px] text-gray-500 mt-0.5 hidden sm:block truncate">{subtitle}</p>}
        </div>
      </div>

      <button
        type="button"
        onClick={onRefresh}
        disabled={refreshing}
        title="Verileri yenile"
        aria-label="Verileri yenile"
        className="h-9 w-9 rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-800 flex items-center justify-center transition-colors cursor-pointer"
      >
        <RefreshCw size={15} className={refreshing ? 'animate-spin' : ''} />
      </button>
    </header>
  );
}
