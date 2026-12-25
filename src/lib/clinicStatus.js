export const CLINIC_STATUS = {
  aktif: { label: 'Aktif', className: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  deneme: { label: 'Deneme', className: 'bg-amber-50 text-amber-800 border-amber-200' },
  pasif: { label: 'Pasif', className: 'bg-gray-100 text-gray-600 border-gray-200' }
};

export const clinicStatus = (status) => CLINIC_STATUS[status] || CLINIC_STATUS.pasif;
