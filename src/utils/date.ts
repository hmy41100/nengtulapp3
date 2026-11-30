export function toISODate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function addDaysISO(days: number, baseDate = new Date()): string {
  const d = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate());
  d.setDate(d.getDate() + days);
  return toISODate(d);
}

/**
 * Returns remaining days from today (local calendar day) to expiryDate.
 * Positive => days remaining, 0 => expires today (D-Day), negative => expired.
 */
export function getDaysUntilExpiry(expiryDate: string | null, today = new Date()): number | null {
  if (!expiryDate) return null;
  const parts = expiryDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;

  const target = new Date(parts[0], parts[1] - 1, parts[2]);
  const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const diffMs = target.getTime() - startOfToday.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

export type ExpiryStatus = 'expired' | 'urgent' | 'soon' | 'fresh' | 'none';

export function getExpiryStatus(daysLeft: number | null): ExpiryStatus {
  if (daysLeft === null) return 'none';
  if (daysLeft < 0) return 'expired';
  if (daysLeft <= 3) return 'urgent';
  if (daysLeft <= 7) return 'soon';
  return 'fresh';
}

export function formatDDayLabel(daysLeft: number | null): string {
  if (daysLeft === null) return '기한 없음';
  if (daysLeft === 0) return 'D-Day';
  if (daysLeft > 0) return `D-${daysLeft}`;
  return `D+${Math.abs(daysLeft)} 만료`;
}

export function formatDateTimeKorean(iso: string | null): string {
  if (!iso) return '기록 없음';
  try {
    return new Intl.DateTimeFormat('ko-KR', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}
