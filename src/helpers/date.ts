export const formatDate = (dateString: string) => {
  // Asumsi format input dari API adalah "DD-MM-YYYY" (misal: "06-06-2026")
  const [day, month, year] = dateString.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  
  return date.toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });
};