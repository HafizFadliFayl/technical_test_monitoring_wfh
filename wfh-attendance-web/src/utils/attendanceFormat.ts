export function formatDateTime(value: string | Date) {
    const date = typeof value === 'string' ? new Date(value) : value;
    if (Number.isNaN(date.getTime())) return '-';
    return date.toLocaleString('id-ID', {
      dateStyle: 'full',
      timeStyle: 'medium',
    });
  }
  
  export function formatTimeOnly(value?: string | null) {
    if (!value) return '-';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '-';
    return date.toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  }
  
  export function formatWorkDuration(startValue?: string | null, endValue?: string | null) {
    if (!startValue || !endValue) return 'Sedang berjalan';
    const start = new Date(startValue).getTime();
    const end = new Date(endValue).getTime();
    if (Number.isNaN(start) || Number.isNaN(end) || end < start) return '-';
  
    const totalMinutes = Math.floor((end - start) / 60000);
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    return `${hours} jam ${minutes} menit`;
  }