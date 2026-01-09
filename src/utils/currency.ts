export const formatRupiah = (amount: number): string => {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
};

export const parseRupiah = (formatted: string): number => {
  // Remove all non-digit characters
  const clean = formatted.replace(/[^\d]/g, '');
  return clean ? parseInt(clean, 10) : 0;
};
