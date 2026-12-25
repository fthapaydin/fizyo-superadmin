import { useState } from 'react';
import Modal, { Field } from './Modal';
import { errorText } from '../../lib/errors';

/** onConfirm bir Promise döner; hata olursa pencere açık kalır ve neden gösterilir. */
export default function ConfirmDialog({ title, children, confirmLabel, danger = false, typeToConfirm = '', onConfirm, onClose }) {
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const blocked = busy || (typeToConfirm && typed.trim() !== typeToConfirm.trim());

  const submit = async (e) => {
    e.preventDefault();
    if (blocked) return;
    setBusy(true);
    setError('');
    try {
      await onConfirm();
      onClose();
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  };

  return (
    <Modal title={title} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div className="text-sm text-gray-700 space-y-2">{children}</div>
        {typeToConfirm && (
          <Field label={`Onaylamak için işletmenin adını yazın: ${typeToConfirm}`}>
            <input autoFocus autoComplete="off" className="input-field" value={typed} onChange={(e) => setTyped(e.target.value)} />
          </Field>
        )}
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        <div className="flex justify-end gap-2 pt-4 border-t border-gray-100">
          <button type="button" onClick={onClose} className="h-10 px-4 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-100 cursor-pointer">Vazgeç</button>
          <button type="submit" disabled={Boolean(blocked)} className={`h-10 px-5 rounded-lg text-sm font-medium text-white disabled:opacity-50 cursor-pointer ${danger ? 'bg-red-600 hover:bg-red-700' : 'bg-emerald-600 hover:bg-emerald-700'}`}>
            {busy ? 'Bekleyin…' : confirmLabel}
          </button>
        </div>
      </form>
    </Modal>
  );
}
