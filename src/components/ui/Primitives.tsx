import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Info,
  MessageCircle,
  Printer,
  X,
  XCircle,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import {
  ExpenseApprovalStatus,
  InvoiceStatus,
  PayrollRecord,
  StaffMember,
  Student,
  StudentPayment,
} from '../../types/finance';
import {
  buildWhatsappUrl,
  formatDateID,
  formatRupiah,
} from '../../utils/formatters';

export const PageHeader: React.FC<{
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}> = ({ title, subtitle, actions }) => (
  <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between no-print">
    <div>
      <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
        {title}
      </h1>
      {subtitle && (
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{subtitle}</p>
      )}
    </div>
    {actions && (
      <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>
    )}
  </div>
);

export const StatCard: React.FC<{
  label: string;
  value: string;
  sublabel?: string;
  tone?: 'default' | 'emerald' | 'gold' | 'crimson';
}> = ({ label, value, sublabel, tone = 'default' }) => {
  const valueTone =
    tone === 'emerald'
      ? 'text-emerald-700 dark:text-emerald-400'
      : tone === 'gold'
      ? 'text-amber-700 dark:text-[#E3CD9E]'
      : tone === 'crimson'
      ? 'text-rose-700 dark:text-rose-400'
      : 'text-slate-900 dark:text-white';

  return (
    <div className="rounded-xl border border-slate-200/80 bg-white p-4 transition-colors dark:border-slate-800 dark:bg-[#0E1C33]">
      <div className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</div>
      <div className={`mt-2 text-xl font-bold tracking-tight tabular-nums ${valueTone}`}>
        {value}
      </div>
      {sublabel && (
        <div className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">{sublabel}</div>
      )}
    </div>
  );
};

export const StatusLabel: React.FC<{
  status: InvoiceStatus | ExpenseApprovalStatus | PayrollRecord['status'] | string;
}> = ({ status }) => {
  const map: Record<string, { label: string; cls: string }> = {
    LUNAS: { label: 'Lunas', cls: 'text-emerald-700 dark:text-emerald-400' },
    TERVERIFIKASI: { label: 'Terverifikasi', cls: 'text-emerald-700 dark:text-emerald-400' },
    DIVERIFIKASI: { label: 'Diverifikasi', cls: 'text-emerald-700 dark:text-emerald-400' },
    DIBAYAR: { label: 'Disetujui & Dibayar', cls: 'text-emerald-700 dark:text-emerald-400' },
    DISETUJUI: { label: 'Disetujui', cls: 'text-emerald-700 dark:text-emerald-400' },
    AKTIF: { label: 'Aktif', cls: 'text-emerald-700 dark:text-emerald-400' },
    BAYAR_SEBAGIAN: { label: 'Bayar Sebagian', cls: 'text-amber-700 dark:text-[#E3CD9E]' },
    DIBAYAR_SEBAGIAN: { label: 'Dibayar Sebagian', cls: 'text-amber-700 dark:text-[#E3CD9E]' },
    MENUNGGU_PERSETUJUAN: { label: 'Menunggu Persetujuan', cls: 'text-amber-700 dark:text-[#E3CD9E]' },
    MENUNGGU_VERIFIKASI: { label: 'Menunggu Verifikasi', cls: 'text-amber-700 dark:text-[#E3CD9E]' },
    CUTI: { label: 'Cuti', cls: 'text-amber-700 dark:text-[#E3CD9E]' },
    JATUH_TEMPO: { label: 'Jatuh Tempo', cls: 'text-rose-700 dark:text-rose-400' },
    DITOLAK: { label: 'Ditolak', cls: 'text-rose-700 dark:text-rose-400' },
    DIBATALKAN: { label: 'Dibatalkan', cls: 'text-rose-700 dark:text-rose-400' },
    BELUM_BAYAR: { label: 'Belum Bayar', cls: 'text-slate-600 dark:text-slate-300' },
    BELUM_DIBAYAR: { label: 'Belum Dibayar', cls: 'text-slate-600 dark:text-slate-300' },
    NONAKTIF: { label: 'Nonaktif', cls: 'text-slate-500 dark:text-slate-400' },
    DIBEBASKAN: { label: 'Dibebaskan', cls: 'text-sky-700 dark:text-sky-400' },
    LULUS: { label: 'Lulus', cls: 'text-sky-700 dark:text-sky-400' },
  };
  const spec = map[status] || { label: status, cls: 'text-slate-600 dark:text-slate-300' };
  return <span className={`text-xs font-semibold whitespace-nowrap ${spec.cls}`}>{spec.label}</span>;
};

export const EmptyState: React.FC<{
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ title, description, action }) => (
  <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50/50 px-6 py-12 text-center dark:border-slate-700 dark:bg-[#0B192E]/40">
    <p className="text-sm font-semibold text-slate-900 dark:text-white">{title}</p>
    <p className="mt-1 max-w-md text-xs text-slate-500 dark:text-slate-400">{description}</p>
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export const Pagination: React.FC<{
  page: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
}> = ({ page, totalPages, totalItems, pageSize, onPageChange }) => {
  if (totalItems === 0) return null;
  const start = (page - 1) * pageSize + 1;
  const end = Math.min(totalItems, page * pageSize);

  return (
    <div className="flex flex-col gap-2 border-t border-slate-200 px-4 py-3 text-xs text-slate-600 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:text-slate-400">
      <div className="tabular-nums">
        Menampilkan <span className="font-semibold text-slate-900 dark:text-white">{start}–{end}</span> dari{' '}
        <span className="font-semibold text-slate-900 dark:text-white">{totalItems}</span> data
      </div>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(Math.max(1, page - 1))}
          disabled={page <= 1}
          className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 px-2.5 font-medium text-slate-700 transition hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          Sebelumnya
        </button>
        <span className="px-2 tabular-nums">
          Hal {page} / {Math.max(1, totalPages)}
        </span>
        <button
          type="button"
          onClick={() => onPageChange(Math.min(totalPages, page + 1))}
          disabled={page >= totalPages}
          className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 px-2.5 font-medium text-slate-700 transition hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          Berikutnya
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
};

export const Modal: React.FC<{
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  size?: 'md' | 'lg' | 'xl';
  children: React.ReactNode;
}> = ({ open, title, subtitle, onClose, size = 'md', children }) => {
  if (!open) return null;
  const maxW =
    size === 'xl' ? 'max-w-4xl' : size === 'lg' ? 'max-w-2xl' : 'max-w-lg';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`flex max-h-[90vh] w-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-[#0E1C33] ${maxW}`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4 no-print dark:border-slate-800">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">{title}</h2>
            {subtitle && (
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="overflow-y-auto px-6 py-5">{children}</div>
      </div>
    </div>
  );
};

export const ConfirmDialog: React.FC = () => {
  const { confirmRequest, closeConfirm } = useFinance();
  if (!confirmRequest) return null;
  return (
    <Modal
      open={true}
      title={confirmRequest.title}
      onClose={closeConfirm}
      size="md"
    >
      <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
        {confirmRequest.description}
      </p>
      <div className="mt-6 flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={closeConfirm}
          className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          Batal
        </button>
        <button
          type="button"
          onClick={() => {
            confirmRequest.onConfirm();
            closeConfirm();
          }}
          className={`rounded-lg px-4 py-2 text-xs font-semibold text-white transition ${
            confirmRequest.danger
              ? 'bg-rose-600 hover:bg-rose-700'
              : 'bg-[#0B192E] hover:bg-[#132542] dark:bg-[#D4B77C] dark:text-[#0B192E] dark:hover:bg-[#E3CD9E]'
          }`}
        >
          {confirmRequest.confirmLabel || 'Konfirmasi'}
        </button>
      </div>
    </Modal>
  );
};

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useFinance();
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-[60] flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0 no-print">
      {toasts.map((t) => {
        const Icon =
          t.type === 'success'
            ? CheckCircle2
            : t.type === 'error'
            ? XCircle
            : t.type === 'warning'
            ? AlertTriangle
            : Info;
        const iconTone =
          t.type === 'success'
            ? 'text-emerald-600 dark:text-emerald-400'
            : t.type === 'error'
            ? 'text-rose-600 dark:text-rose-400'
            : t.type === 'warning'
            ? 'text-amber-600 dark:text-[#E3CD9E]'
            : 'text-sky-600 dark:text-sky-400';

        return (
          <div
            key={t.id}
            className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-lg dark:border-slate-700 dark:bg-[#0E1C33]"
          >
            <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${iconTone}`} />
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-slate-900 dark:text-white">
                {t.title}
              </div>
              {t.description && (
                <div className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                  {t.description}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              className="text-slate-400 hover:text-slate-700 dark:hover:text-white"
              aria-label="Tutup notifikasi"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};

export const ReceiptPreviewModal: React.FC<{
  payment: StudentPayment | null;
  onClose: () => void;
}> = ({ payment, onClose }) => {
  const { state, logWaReminder } = useFinance();
  if (!payment) return null;

  const student: Student | undefined = state.students.find(
    (s) => s.id === payment.studentId
  );
  const cls = state.classes.find((c) => c.id === student?.classId);
  const unit = state.units.find((u) => u.id === student?.unitId);
  const { settings } = state;

  const waMessage = [
    `KUITANSI PEMBAYARAN DIGITAL (MODE DEMO)`,
    `${settings.name}`,
    `No. Kuitansi: ${payment.receiptNumber}`,
    `Nama ${settings.studentTerm}: ${student?.fullName || '-'} (${student?.nis || '-'})`,
    `Unit / Kelas: ${unit?.name || '-'} / ${cls?.name || '-'}`,
    `Jenis Pembayaran: ${payment.feeTypeName}`,
    `Periode: ${payment.periodLabel}`,
    `Nominal Diterima: ${formatRupiah(payment.amount, settings.currencySymbol)}`,
    `Sisa Tagihan: ${formatRupiah(payment.remainingAfterPayment, settings.currencySymbol)}`,
    `Metode: ${payment.method.replace('_', ' ')}`,
    `Tanggal: ${formatDateID(payment.paymentDate)}`,
    `Petugas: ${payment.officerName}`,
    `Status: ${payment.status}`,
  ].join('\n');

  const waUrl = student ? buildWhatsappUrl(student.guardianWhatsapp, waMessage) : '#';

  const handleDownloadHtml = () => {
    const html = `<!doctype html><html lang="id"><head><meta charset="utf-8"/><title>Kuitansi ${payment.receiptNumber}</title><style>body{font-family:sans-serif;padding:32px;color:#0f172a;max-width:680px;margin:0 auto;}table{width:100%;border-collapse:collapse;margin:16px 0;}td{padding:8px 0;border-bottom:1px solid #e2e8f0;font-size:14px;}.wm{font-size:12px;color:#b45309;font-weight:700;letter-spacing:2px;margin-bottom:8px;}</style></head><body><div class="wm">MODE DEMO — KUITANSI SIMULASI SAKITA FINANCE</div><h2>${settings.name}</h2><p style="font-size:12px;color:#475569">${settings.address}</p><hr/><h3>Kuitansi Pembayaran: ${payment.receiptNumber}</h3><table><tr><td>Nama ${settings.studentTerm}</td><td><strong>${student?.fullName || '-'}</strong> (${student?.nis || '-'})</td></tr><tr><td>Kelas / Unit</td><td>${cls?.name || '-'} / ${unit?.name || '-'}</td></tr><tr><td>Jenis Pembayaran</td><td>${payment.feeTypeName} (${payment.periodLabel})</td></tr><tr><td>Nominal Dibayar</td><td><strong>${formatRupiah(payment.amount, settings.currencySymbol)}</strong></td></tr><tr><td>Sisa Tagihan</td><td>${formatRupiah(payment.remainingAfterPayment, settings.currencySymbol)}</td></tr><tr><td>Metode & Tanggal</td><td>${payment.method} · ${formatDateID(payment.paymentDate)}</td></tr><tr><td>Petugas Penerima</td><td>${payment.officerName}</td></tr></table><p style="font-size:11px;color:#64748b">Dicetak dari SAKITA FINANCE (Mode Demo) — Developed by SEKOLAH AI KITA</p></body></html>`;
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Kuitansi-${payment.receiptNumber.replace(/[^a-zA-Z0-9-]/g, '_')}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Modal
      open={true}
      title="Preview Kuitansi Digital"
      subtitle={`Nomor Referensi: ${payment.referenceNumber}`}
      onClose={onClose}
      size="lg"
    >
      <div className="print-area relative overflow-hidden rounded-xl border border-slate-200 bg-white p-6 text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100">
        {/* Mandatory DEMO watermark on demo receipt */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden select-none"
        >
          <span className="-rotate-24 text-6xl font-extrabold tracking-[0.25em] text-amber-500/12 dark:text-[#D4B77C]/12">
            MODE DEMO
          </span>
        </div>

        <div className="relative">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
            <div className="flex items-center gap-3">
              <img
                src={settings.logoUrl}
                alt={settings.name}
                referrerPolicy="no-referrer"
                className="h-12 w-12 rounded-lg object-cover border border-slate-200 dark:border-slate-700"
              />
              <div>
                <div className="text-base font-bold">{settings.name}</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {settings.address}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {settings.email} · WA {settings.whatsapp}
                </div>
              </div>
            </div>
            <div className="text-right">
              <div className="text-xs font-semibold text-amber-700 dark:text-[#D4B77C]">
                KUITANSI PEMBAYARAN (DEMO)
              </div>
              <div className="mt-0.5 font-mono text-sm font-bold">{payment.receiptNumber}</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {formatDateID(payment.paymentDate)}
              </div>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
            <div>
              <span className="text-slate-500 dark:text-slate-400">
                Nama {settings.studentTerm}:
              </span>
              <div className="font-semibold text-sm">{student?.fullName || '-'}</div>
              <div className="text-slate-500 dark:text-slate-400">
                NIS {student?.nis || '-'} · {cls?.name || '-'} · {unit?.name || '-'}
              </div>
            </div>
            <div className="sm:text-right">
              <span className="text-slate-500 dark:text-slate-400">Status Transaksi:</span>
              <div className="mt-0.5">
                <StatusLabel status={payment.status} />
              </div>
              <div className="text-slate-500 dark:text-slate-400">
                Metode: {payment.method.replace('_', ' ')}
              </div>
            </div>
          </div>

          <div className="mt-5 overflow-hidden rounded-lg border border-slate-200 dark:border-slate-800">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-900">
                <tr>
                  <th className="px-3.5 py-2.5 font-semibold">Jenis Pembayaran</th>
                  <th className="px-3.5 py-2.5 font-semibold">Periode</th>
                  <th className="px-3.5 py-2.5 text-right font-semibold">Nominal Dibayar</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-t border-slate-200 dark:border-slate-800">
                  <td className="px-3.5 py-3 font-medium">{payment.feeTypeName}</td>
                  <td className="px-3.5 py-3">{payment.periodLabel}</td>
                  <td className="px-3.5 py-3 text-right font-mono text-sm font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                    {formatRupiah(payment.amount, settings.currencySymbol)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-4 text-xs dark:border-slate-800">
            <div>
              <div className="text-slate-500 dark:text-slate-400">Sisa Tagihan Setelah Transaksi</div>
              <div className="mt-0.5 font-mono text-sm font-bold tabular-nums">
                {formatRupiah(payment.remainingAfterPayment, settings.currencySymbol)}
              </div>
              {payment.notes && (
                <div className="mt-1 text-slate-500 dark:text-slate-400">
                  Catatan: {payment.notes}
                </div>
              )}
            </div>
            <div className="text-right">
              <div className="text-slate-500 dark:text-slate-400">Petugas Penerima</div>
              <div className="mt-6 font-semibold">{payment.officerName}</div>
              <div className="text-slate-500 dark:text-slate-400">{settings.treasurerTitle}</div>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 no-print">
        <a
          href={waUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => {
            if (student) {
              logWaReminder({
                studentId: student.id,
                templateKey: 'KIRIM_KUITANSI',
                messagePreview: waMessage,
              });
            }
          }}
          className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700 whitespace-nowrap"
        >
          <MessageCircle className="h-3.5 w-3.5" />
          Bagikan via WhatsApp
        </a>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadHtml}
            className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            Unduh Dokumen
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-lg bg-[#0B192E] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#132542] dark:bg-[#D4B77C] dark:text-[#0B192E] whitespace-nowrap"
          >
            <Printer className="h-3.5 w-3.5" />
            Cetak / Simpan PDF
          </button>
        </div>
      </div>
    </Modal>
  );
};

export const SalarySlipModal: React.FC<{
  payroll: PayrollRecord | null;
  staff: StaffMember | null;
  onClose: () => void;
}> = ({ payroll, staff, onClose }) => {
  const { state } = useFinance();
  if (!payroll || !staff) return null;
  const { settings } = state;
  const unit = state.units.find((u) => u.id === staff.unitId);
  const remaining = Math.max(0, payroll.netSalary - payroll.paidAmount);

  return (
    <Modal
      open={true}
      title={`Slip ${settings.payrollTerm} — ${payroll.periodLabel}`}
      subtitle={`${staff.fullName} · ${staff.position}`}
      onClose={onClose}
      size="lg"
    >
      <div className="print-area relative overflow-hidden rounded-xl border border-slate-200 bg-white p-6 text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center select-none"
        >
          <span className="-rotate-24 text-5xl font-extrabold tracking-[0.25em] text-amber-500/12">
            MODE DEMO
          </span>
        </div>
        <div className="relative">
          <div className="flex items-center justify-between border-b border-slate-200 pb-4 dark:border-slate-800">
            <div>
              <div className="text-base font-bold">{settings.name}</div>
              <div className="text-xs text-slate-500">{settings.address}</div>
            </div>
            <div className="text-right">
              <div className="text-xs font-semibold text-amber-700 dark:text-[#D4B77C]">
                SLIP {settings.payrollTerm.toUpperCase()}
              </div>
              <div className="text-sm font-bold">{payroll.periodLabel}</div>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
            <div>
              <div className="text-slate-500">Nama Pegawai</div>
              <div className="font-semibold">{staff.fullName}</div>
              <div className="text-slate-500">NIP/NIY: {staff.nip}</div>
            </div>
            <div className="text-right">
              <div className="text-slate-500">Jabatan / Unit</div>
              <div className="font-semibold">{staff.position}</div>
              <div className="text-slate-500">{unit?.name || '-'}</div>
            </div>
          </div>

          <div className="mt-4 space-y-2 border-t border-b border-slate-200 py-4 text-xs dark:border-slate-800">
            <div className="flex justify-between">
              <span>{settings.payrollTerm} Pokok</span>
              <span className="font-mono tabular-nums">{formatRupiah(payroll.baseSalary)}</span>
            </div>
            <div className="flex justify-between">
              <span>Tunjangan</span>
              <span className="font-mono tabular-nums">{formatRupiah(payroll.allowance)}</span>
            </div>
            <div className="flex justify-between">
              <span>Bonus / Insentif</span>
              <span className="font-mono tabular-nums">{formatRupiah(payroll.bonus)}</span>
            </div>
            <div className="flex justify-between text-rose-600 dark:text-rose-400">
              <span>Potongan</span>
              <span className="font-mono tabular-nums">-{formatRupiah(payroll.deduction)}</span>
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-bold dark:border-slate-800">
              <span>Total {settings.payrollTerm} Bersih</span>
              <span className="font-mono tabular-nums">{formatRupiah(payroll.netSalary)}</span>
            </div>
            <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
              <span>Sudah Dibayarkan</span>
              <span className="font-mono font-semibold tabular-nums">
                {formatRupiah(payroll.paidAmount)}
              </span>
            </div>
            <div className="flex justify-between text-amber-700 dark:text-[#E3CD9E]">
              <span>Sisa Kewajiban</span>
              <span className="font-mono font-semibold tabular-nums">
                {formatRupiah(remaining)}
              </span>
            </div>
          </div>

          <div className="mt-4 flex justify-between text-xs text-slate-500">
            <div>
              Rekening Tujuan: {staff.bankName} · {staff.bankAccountNumber}
            </div>
            <div className="text-right">
              <div>{settings.treasurerName}</div>
              <div>{settings.treasurerTitle}</div>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-4 flex justify-end gap-2 no-print">
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200"
        >
          Tutup
        </button>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 rounded-lg bg-[#0B192E] px-4 py-2 text-xs font-semibold text-white dark:bg-[#D4B77C] dark:text-[#0B192E]"
        >
          <Printer className="h-3.5 w-3.5" />
          Cetak / Simpan PDF
        </button>
      </div>
    </Modal>
  );
};

export const SakitaFooter: React.FC = () => (
  <footer className="mt-10 border-t border-slate-200/80 pt-6 pb-8 text-xs text-slate-500 no-print dark:border-slate-800 dark:text-slate-400">
    <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
      <div>
        <div className="font-bold tracking-tight text-slate-900 dark:text-white">
          SAKITA FINANCE · Part of SAKITA Digital Suite
        </div>
        <div className="mt-0.5">
          Developed by SEKOLAH AI KITA ·{' '}
          <a
            href="https://sekolahaikita.my.id"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-slate-700 underline-offset-2 hover:underline dark:text-[#E3CD9E]"
          >
            www.sekolahaikita.my.id
          </a>
        </div>
      </div>
      <a
        href="https://sekolahaikita.my.id"
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 transition hover:border-[#0B192E] hover:bg-slate-50 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-[#0E1C33] dark:text-slate-100 dark:hover:border-[#D4B77C]"
      >
        Pelajari Cara Membuat Aplikasi Ini
        <ExternalLink className="h-3.5 w-3.5" />
      </a>
    </div>
  </footer>
);
