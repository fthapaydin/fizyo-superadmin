import { useEffect } from 'react';
import { X } from 'lucide-react';

// keepOpen: dışarı tıklayınca ya da Esc ile kapanmaz (doldurulmuş form yanlışlıkla kaybolmasın)
export default function Modal({ title, onClose, wide = false, keepOpen = false, children }) {
  useEffect(() => {
    if (keepOpen) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose, keepOpen]);

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-gray-900/40" onMouseDown={(e) => { if (!keepOpen && e.target === e.currentTarget) onClose(); }}>
      <div className="min-h-full flex items-start sm:items-center justify-center p-4 pointer-events-none">
        <div role="dialog" aria-modal="true" aria-label={title} className={`pointer-events-auto w-full ${wide ? 'max-w-2xl' : 'max-w-lg'} bg-white rounded-2xl shadow-2xl`}>
          <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-gray-100">
            <h3 className="text-base font-semibold text-gray-900">{title}</h3>
            <button type="button" onClick={onClose} aria-label="Kapat" className="h-8 w-8 rounded-lg flex items-center justify-center text-gray-400 hover:bg-gray-100 hover:text-gray-700 cursor-pointer">
              <X size={17} />
            </button>
          </div>
          <div className="px-6 py-5">{children}</div>
        </div>
      </div>
    </div>
  );
}

export function Field({ label, hint, className = '', children }) {
  return (
    <label className={`block ${className}`}>
      <span className="block text-[13px] font-medium text-gray-700 mb-1.5">{label}</span>
      {children}
      {hint && <span className="block mt-1 text-xs text-gray-500">{hint}</span>}
    </label>
  );
}

export function ModalActions({ onCancel, submitLabel, disabled }) {
  return (
    <div className="flex justify-end gap-2 pt-4 border-t border-gray-100">
      <button type="button" onClick={onCancel} className="h-10 px-4 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-100 cursor-pointer">Vazgeç</button>
      <button type="submit" disabled={disabled} className="h-10 px-5 rounded-lg text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 cursor-pointer">{submitLabel}</button>
    </div>
  );
}
