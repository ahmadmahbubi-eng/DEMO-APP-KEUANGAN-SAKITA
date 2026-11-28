import * as XLSX from 'xlsx';
import { RoleMeta, RoleType, PageId } from '../types/finance';

export const INDONESIAN_MONTHS = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export function formatRupiah(amount: number, symbol = 'Rp'): string {
  const safe = Math.round(Number.isFinite(amount) ? amount : 0);
  const abs = Math.abs(safe);
  const formatted = abs.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return safe < 0 ? `-${symbol}${formatted}` : `${symbol}${formatted}`;
}

export function formatRupiahCompact(amount: number): string {
  const safe = Math.round(Number.isFinite(amount) ? amount : 0);
  const abs = Math.abs(safe);
  const sign = safe < 0 ? '-' : '';
  if (abs >= 1_000_000_000) {
    return `${sign}Rp${(abs / 1_000_000_000).toFixed(2).replace('.', ',')} M`;
  }
  if (abs >= 1_000_000) {
    return `${sign}Rp${(abs / 1_000_000).toFixed(1).replace('.', ',')} Jt`;
  }
  if (abs >= 1_000) {
    return `${sign}Rp${Math.round(abs / 1_000)} Rb`;
  }
  return formatRupiah(safe);
}

export function formatDateID(isoDate?: string): string {
  if (!isoDate) return '-';
  const parts = isoDate.slice(0, 10).split('-');
  if (parts.length !== 3) return isoDate;
  const year = Number(parts[0]);
  const monthIdx = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  if (Number.isNaN(year) || Number.isNaN(monthIdx) || Number.isNaN(day)) return isoDate;
  return `${day} ${INDONESIAN_MONTHS[monthIdx] || ''} ${year}`;
}

export function formatDateTimeID(isoTimestamp?: string): string {
  if (!isoTimestamp) return '-';
  const d = new Date(isoTimestamp);
  if (Number.isNaN(d.getTime())) return isoTimestamp;
  const datePart = `${d.getDate()} ${INDONESIAN_MONTHS[d.getMonth()]} ${d.getFullYear()}`;
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${datePart}, ${hh}:${mm}`;
}

export function formatPeriodLabel(period: string): string {
  const [y, m] = period.split('-');
  const mIdx = Number(m) - 1;
  if (!y || Number.isNaN(mIdx) || mIdx < 0 || mIdx > 11) return period;
  return `${INDONESIAN_MONTHS[mIdx]} ${y}`;
}

export function todayISO(): string {
  return '2026-11-28';
}

export function currentPeriodISO(): string {
  return '2026-11';
}

export function generateId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`.toUpperCase();
}

export function normalizeWhatsappNumber(phone: string): string {
  const digits = phone.replace(/[^0-9]/g, '');
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  if (digits.startsWith('62')) return digits;
  return `62${digits}`;
}

export function buildWhatsappUrl(phone: string, message: string): string {
  const normalized = normalizeWhatsappNumber(phone);
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

export function exportRowsToExcel(
  rows: Record<string, string | number>[],
  sheetName: string,
  fileName: string
): void {
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31));
  XLSX.writeFile(wb, fileName.endsWith('.xlsx') ? fileName : `${fileName}.xlsx`);
}

export function daysLateFromDueDate(dueDate: string, referenceDate = todayISO()): number {
  const due = new Date(`${dueDate}T00:00:00`).getTime();
  const ref = new Date(`${referenceDate}T00:00:00`).getTime();
  if (Number.isNaN(due) || Number.isNaN(ref) || ref <= due) return 0;
  return Math.floor((ref - due) / (1000 * 60 * 60 * 24));
}

const ALL_ADMIN_PAGES: PageId[] = [
  'dashboard',
  'students',
  'staff',
  'units',
  'classes',
  'academic-years',
  'fee-settings',
  'spp-invoices',
  'student-payments',
  'arrears',
  'scholarships',
  'receipts',
  'incomes',
  'expenses',
  'cash-accounts',
  'transfers',
  'payroll',
  'budgets',
  'report-cashflow',
  'report-spp',
  'report-arrears',
  'report-incomes',
  'report-expenses',
  'report-payroll',
  'report-budgets',
  'whatsapp-notifications',
  'users',
  'institution-settings',
  'audit-log',
  'backup-restore',
];

export const ROLE_MATRIX: Record<RoleType, RoleMeta> = {
  SUPER_ADMIN: {
    role: 'SUPER_ADMIN',
    label: 'Super Admin',
    description: 'Akses penuh seluruh modul, konfigurasi white-label, hak akses, dan audit.',
    allowedPages: ALL_ADMIN_PAGES,
    canApproveExpense: true,
    canVoidTransaction: true,
    canManagePayroll: true,
    canViewPayroll: true,
    canManageSettings: true,
    canInputPayment: true,
    canManageMasterData: true,
  },
  PIMPINAN: {
    role: 'PIMPINAN',
    label: 'Pimpinan / Kepala Yayasan',
    description: 'Memantau ringkasan eksekutif, laporan keuangan, dan menyetujui pengeluaran.',
    allowedPages: [
      'dashboard',
      'students',
      'staff',
      'units',
      'spp-invoices',
      'arrears',
      'scholarships',
      'incomes',
      'expenses',
      'cash-accounts',
      'payroll',
      'budgets',
      'report-cashflow',
      'report-spp',
      'report-arrears',
      'report-incomes',
      'report-expenses',
      'report-payroll',
      'report-budgets',
      'audit-log',
    ],
    canApproveExpense: true,
    canVoidTransaction: true,
    canManagePayroll: false,
    canViewPayroll: true,
    canManageSettings: false,
    canInputPayment: false,
    canManageMasterData: false,
  },
  ADMINISTRATOR: {
    role: 'ADMINISTRATOR',
    label: 'Administrator Lembaga',
    description: 'Mengelola data master siswa, guru, unit, kelas, tahun pelajaran, dan white-label.',
    allowedPages: [
      'dashboard',
      'students',
      'staff',
      'units',
      'classes',
      'academic-years',
      'fee-settings',
      'spp-invoices',
      'scholarships',
      'whatsapp-notifications',
      'users',
      'institution-settings',
      'audit-log',
      'backup-restore',
    ],
    canApproveExpense: false,
    canVoidTransaction: false,
    canManagePayroll: false,
    canViewPayroll: false,
    canManageSettings: true,
    canInputPayment: false,
    canManageMasterData: true,
  },
  BENDAHARA: {
    role: 'BENDAHARA',
    label: 'Bendahara Yayasan',
    description: 'Mengelola tagihan SPP, pembayaran, kas & bank, pemasukan, pengeluaran, dan penggajian.',
    allowedPages: [
      'dashboard',
      'students',
      'staff',
      'fee-settings',
      'spp-invoices',
      'student-payments',
      'arrears',
      'scholarships',
      'receipts',
      'incomes',
      'expenses',
      'cash-accounts',
      'transfers',
      'payroll',
      'budgets',
      'report-cashflow',
      'report-spp',
      'report-arrears',
      'report-incomes',
      'report-expenses',
      'report-payroll',
      'report-budgets',
      'whatsapp-notifications',
      'audit-log',
    ],
    canApproveExpense: false,
    canVoidTransaction: true,
    canManagePayroll: true,
    canViewPayroll: true,
    canManageSettings: false,
    canInputPayment: true,
    canManageMasterData: false,
  },
  KASIR: {
    role: 'KASIR',
    label: 'Petugas Kasir',
    description: 'Menerima pembayaran siswa, mencetak kuitansi, dan memantau tagihan harian.',
    allowedPages: [
      'dashboard',
      'students',
      'spp-invoices',
      'student-payments',
      'arrears',
      'receipts',
      'whatsapp-notifications',
    ],
    canApproveExpense: false,
    canVoidTransaction: false,
    canManagePayroll: false,
    canViewPayroll: false,
    canManageSettings: false,
    canInputPayment: true,
    canManageMasterData: false,
  },
  AUDITOR: {
    role: 'AUDITOR',
    label: 'Auditor Internal',
    description: 'Akses baca seluruh laporan keuangan, buku kas, penggajian, dan riwayat audit log.',
    allowedPages: [
      'dashboard',
      'spp-invoices',
      'arrears',
      'scholarships',
      'receipts',
      'incomes',
      'expenses',
      'cash-accounts',
      'transfers',
      'payroll',
      'budgets',
      'report-cashflow',
      'report-spp',
      'report-arrears',
      'report-incomes',
      'report-expenses',
      'report-payroll',
      'report-budgets',
      'audit-log',
    ],
    canApproveExpense: false,
    canVoidTransaction: false,
    canManagePayroll: false,
    canViewPayroll: true,
    canManageSettings: false,
    canInputPayment: false,
    canManageMasterData: false,
  },
  WALI_SISWA: {
    role: 'WALI_SISWA',
    label: 'Wali Siswa / Santri',
    description: 'Portal khusus wali untuk melihat tagihan, riwayat bayar, kuitansi, dan unggah bukti transfer anak.',
    allowedPages: [],
    canApproveExpense: false,
    canVoidTransaction: false,
    canManagePayroll: false,
    canViewPayroll: false,
    canManageSettings: false,
    canInputPayment: false,
    canManageMasterData: false,
  },
};

export function interpolateTemplate(
  template: string,
  vars: Record<string, string>
): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key: string) => vars[key] ?? `{{${key}}}`);
}
