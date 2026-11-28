import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  MessageCircle,
  Moon,
  Receipt,
  Sun,
  Upload,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { computeInvoiceRemaining } from '../logic/financialEngine';
import { StudentPayment } from '../types/finance';
import {
  buildWhatsappUrl,
  formatDateID,
  formatRupiah,
  todayISO,
} from '../utils/formatters';
import {
  Modal,
  ReceiptPreviewModal,
  SakitaFooter,
  StatusLabel,
} from '../components/ui/Primitives';

export const ParentPortalPage: React.FC = () => {
  const {
    state,
    currentUser,
    darkMode,
    toggleDarkMode,
    exitToLanding,
    switchDemoRole,
    submitTransferProof,
    notify,
  } = useFinance();

  const { settings } = state;

  // Strict child isolation: Guardian ONLY sees students linked to their guardian account!
  const linkedChildren = useMemo(() => {
    const ids = new Set(currentUser.linkedStudentIds || ['STD-001', 'STD-002']);
    return state.students.filter((s) => ids.has(s.id));
  }, [state.students, currentUser.linkedStudentIds]);

  const [selectedChildId, setSelectedChildId] = useState<string>(
    linkedChildren[0]?.id || 'STD-001'
  );
  const child =
    linkedChildren.find((c) => c.id === selectedChildId) || linkedChildren[0];

  const [previewReceipt, setPreviewReceipt] = useState<StudentPayment | null>(null);
  const [uploadInvoiceId, setUploadInvoiceId] = useState<string | null>(null);
  const [proofForm, setProofForm] = useState({
    amount: 0,
    transferDate: todayISO(),
    bankName: 'BSI Mobile',
    proofFileName: '',
    notes: '',
  });

  const unit = state.units.find((u) => u.id === child?.unitId);
  const cls = state.classes.find((c) => c.id === child?.classId);

  const childInvoices = useMemo(
    () =>
      child
        ? state.invoices
            .filter((i) => i.studentId === child.id && i.status !== 'DIBATALKAN')
            .sort((a, b) => b.period.localeCompare(a.period))
        : [],
    [state.invoices, child]
  );

  const childPayments = useMemo(
    () =>
      child
        ? state.studentPayments.filter((p) => p.studentId === child.id)
        : [],
    [state.studentPayments, child]
  );

  const childScholarships = useMemo(
    () =>
      child
        ? state.scholarships.filter((sc) => sc.studentId === child.id && sc.isActive)
        : [],
    [state.scholarships, child]
  );

  const childProofs = useMemo(
    () =>
      child
        ? state.transferProofs.filter((p) => p.studentId === child.id)
        : [],
    [state.transferProofs, child]
  );

  const totalArrears = childInvoices.reduce(
    (s, i) => s + computeInvoiceRemaining(i),
    0
  );

  const openUploadForInvoice = (invoiceId: string, remaining: number) => {
    setUploadInvoiceId(invoiceId);
    setProofForm({
      amount: remaining,
      transferDate: todayISO(),
      bankName: 'BSI Mobile',
      proofFileName: `bukti-transfer-${child?.nis || 'siswa'}.jpg`,
      notes: '',
    });
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#07101E] dark:text-slate-100">
      {/* Top Bar */}
      <header
        className="sticky top-0 z-30 border-b border-white/10 text-white no-print"
        style={{ backgroundColor: settings.primaryColor || '#0B192E' }}
      >
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-4 py-3.5">
          <div className="flex min-w-0 items-center gap-3">
            <img
              src={settings.logoUrl}
              alt={settings.name}
              referrerPolicy="no-referrer"
              className="h-9 w-9 shrink-0 rounded-lg border border-white/20 object-cover"
            />
            <div className="min-w-0">
              <div className="truncate text-sm font-bold">
                Portal Wali {settings.studentTerm}
              </div>
              <div className="truncate text-[11px] text-[#E3CD9E]">{settings.name}</div>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleDarkMode}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 text-[#E3CD9E] hover:bg-white/10"
              aria-label="Ubah tema"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => switchDemoRole('BENDAHARA')}
              className="hidden rounded-lg border border-white/20 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/10 sm:inline-flex"
            >
              Ke Panel Bendahara
            </button>
            <button
              type="button"
              onClick={exitToLanding}
              className="inline-flex items-center gap-1 rounded-lg bg-[#D4B77C] px-3 py-1.5 text-xs font-semibold text-[#0B192E]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Beranda
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-6">
        {/* Demo Transparency Banner */}
        <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs text-amber-900 dark:border-[#D4B77C]/30 dark:bg-[#D4B77C]/10 dark:text-[#E3CD9E]">
          <strong>Mode Demo Portal Wali ({currentUser.name}):</strong> Akun ini hanya dapat melihat
          data {linkedChildren.length} anak yang terhubung langsung. Pada versi produksi, akses wali
          wajib menggunakan autentikasi akun (email/OTP) + Row Level Security, tidak boleh hanya
          menggunakan nomor induk (NIS).
        </div>

        {/* Child Switcher */}
        <div className="mb-5 flex flex-wrap gap-2">
          {linkedChildren.map((c) => {
            const active = c.id === child?.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedChildId(c.id)}
                className={`rounded-xl border px-4 py-2.5 text-left text-xs transition ${
                  active
                    ? 'border-[#0B192E] bg-[#0B192E] text-white dark:border-[#D4B77C] dark:bg-[#132542]'
                    : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-800 dark:bg-[#0E1C33]'
                }`}
              >
                <div className="font-bold">{c.fullName}</div>
                <div className={active ? 'text-[#E3CD9E]' : 'text-slate-500'}>
                  NIS {c.nis}
                </div>
              </button>
            );
          })}
        </div>

        {child && (
          <div className="space-y-5">
            {/* Child Profile & Summary */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0E1C33]">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="text-xs font-semibold text-amber-700 dark:text-[#E3CD9E]">
                    Profil {settings.studentTerm} · NIS {child.nis}
                  </div>
                  <h1 className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
                    {child.fullName}
                  </h1>
                  <div className="mt-1 text-xs text-slate-500">
                    {unit?.name} · {cls?.name} · Tahun Pelajaran {settings.activeAcademicYear}
                  </div>
                </div>
                <div className="text-left sm:text-right">
                  <div className="text-xs text-slate-500">Total Sisa Tagihan Saat Ini</div>
                  <div
                    className={`mt-0.5 font-mono text-2xl font-extrabold tabular-nums ${
                      totalArrears > 0
                        ? 'text-rose-700 dark:text-rose-400'
                        : 'text-emerald-700 dark:text-emerald-400'
                    }`}
                  >
                    {formatRupiah(totalArrears, settings.currencySymbol)}
                  </div>
                </div>
              </div>

              {childScholarships.length > 0 && (
                <div className="mt-4 rounded-xl border border-emerald-200/80 bg-emerald-50/50 p-3.5 text-xs dark:border-emerald-900/50 dark:bg-emerald-950/20">
                  <div className="font-bold text-emerald-900 dark:text-emerald-300">
                    Program Beasiswa / Keringanan Aktif
                  </div>
                  {childScholarships.map((sc) => (
                    <div key={sc.id} className="mt-1 text-emerald-800 dark:text-slate-300">
                      {sc.title} — Potongan{' '}
                      <strong>
                        {sc.discountMode === 'PERSEN' ? `${sc.value}%` : formatRupiah(sc.value)}
                      </strong>{' '}
                      (Berlaku {sc.validFrom} s/d {sc.validTo})
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Payment Bank Info & Bendahara Contact */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-white p-4 text-xs dark:border-slate-800 dark:bg-[#0E1C33]">
                <div className="flex items-center gap-1.5 font-bold text-slate-900 dark:text-white">
                  <Building2 className="h-3.5 w-3.5 text-[#D4B77C]" />
                  Rekening Pembayaran Resmi Lembaga
                </div>
                <p className="mt-2 leading-relaxed text-slate-600 dark:text-slate-300">
                  {settings.paymentBankInfo}
                </p>
              </div>
              <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 text-xs dark:border-slate-800 dark:bg-[#0E1C33]">
                <div>
                  <div className="font-bold text-slate-900 dark:text-white">
                    Kontak Bagian Keuangan / Bendahara
                  </div>
                  <p className="mt-1 text-slate-600 dark:text-slate-300">
                    {settings.treasurerName} ({settings.treasurerTitle})
                  </p>
                </div>
                <a
                  href={buildWhatsappUrl(
                    settings.whatsapp,
                    `Assalamu'alaikum Ibu/Bapak Bendahara ${settings.name}, saya ${currentUser.name} wali dari ${child.fullName} (NIS ${child.nis}) ingin menanyakan informasi pembayaran SPP.`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 inline-flex w-fit items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 font-semibold text-white hover:bg-emerald-700"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  Hubungi Bendahara via WhatsApp
                </a>
              </div>
            </div>

            {/* Invoices List */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0E1C33]">
              <h2 className="text-sm font-bold">Tagihan Pendidikan</h2>
              <div className="mt-3 space-y-2.5">
                {childInvoices.map((inv) => {
                  const rem = computeInvoiceRemaining(inv);
                  return (
                    <div
                      key={inv.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-3.5 text-xs dark:border-slate-800"
                    >
                      <div>
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {inv.feeTypeName} — {inv.periodLabel}
                        </div>
                        <div className="mt-0.5 text-slate-500">
                          Tagihan {formatRupiah(inv.netAmount)}
                          {inv.discountAmount > 0 &&
                            ` (Normal ${formatRupiah(inv.grossAmount)} - Keringanan ${formatRupiah(inv.discountAmount)})`}
                          {' · '}Terbayar {formatRupiah(inv.paidAmount)} · JT {formatDateID(inv.dueDate)}
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <StatusLabel status={inv.status} />
                          {rem > 0 && (
                            <div className="font-mono font-bold text-rose-700 dark:text-rose-400">
                              Sisa {formatRupiah(rem)}
                            </div>
                          )}
                        </div>
                        {rem > 0 && (
                          <button
                            type="button"
                            onClick={() => openUploadForInvoice(inv.id, rem)}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#0B192E] px-3 py-1.5 font-semibold text-white dark:bg-[#D4B77C] dark:text-[#0B192E]"
                          >
                            <Upload className="h-3 w-3" />
                            Unggah Bukti
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Uploaded Transfer Proofs Status */}
            {childProofs.length > 0 && (
              <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0E1C33]">
                <h2 className="text-sm font-bold">Status Bukti Transfer yang Diunggah</h2>
                <div className="mt-3 space-y-2 text-xs">
                  {childProofs.map((prf) => (
                    <div
                      key={prf.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 px-3.5 py-2.5 dark:border-slate-800"
                    >
                      <div>
                        <span className="font-semibold">{formatRupiah(prf.amount)}</span> ·{' '}
                        {prf.bankName} · {formatDateID(prf.transferDate)} · {prf.proofFileName}
                      </div>
                      <StatusLabel status={prf.status} />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Payment History & Receipts */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0E1C33]">
              <h2 className="text-sm font-bold">Riwayat Pembayaran & Kuitansi Digital</h2>
              <div className="mt-3 space-y-2 text-xs">
                {childPayments.map((pay) => (
                  <div
                    key={pay.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 px-3.5 py-3 dark:border-slate-800"
                  >
                    <div>
                      <div className="font-semibold text-slate-900 dark:text-white">
                        {pay.feeTypeName} ({pay.periodLabel})
                      </div>
                      <div className="text-slate-500">
                        {pay.receiptNumber} · {formatDateID(pay.paymentDate)} ·{' '}
                        {pay.method.replace('_', ' ')}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400">
                        {formatRupiah(pay.amount)}
                      </span>
                      <button
                        type="button"
                        onClick={() => setPreviewReceipt(pay)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 font-semibold hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
                      >
                        <Receipt className="h-3 w-3" />
                        Kuitansi
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        <SakitaFooter />
      </main>

      {/* Upload Transfer Proof Modal */}
      <Modal
        open={Boolean(uploadInvoiceId)}
        title="Unggah Bukti Transfer Pembayaran"
        subtitle="Bukti transfer akan masuk ke antrean verifikasi Bendahara."
        onClose={() => setUploadInvoiceId(null)}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!child || !uploadInvoiceId) return;
            const res = submitTransferProof({
              studentId: child.id,
              invoiceId: uploadInvoiceId,
              amount: proofForm.amount,
              transferDate: proofForm.transferDate,
              bankName: proofForm.bankName,
              proofFileName: proofForm.proofFileName || 'bukti-transfer-demo.jpg',
              notes: proofForm.notes,
            });
            if (!res.ok) notify('error', 'Gagal', res.message);
            else setUploadInvoiceId(null);
          }}
          className="space-y-3 text-xs"
        >
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block font-semibold">Nominal Transfer (Rp)</label>
              <input
                type="number"
                min={1}
                required
                value={proofForm.amount}
                onChange={(e) =>
                  setProofForm((f) => ({ ...f, amount: Number(e.target.value) || 0 }))
                }
                className="h-9 w-full rounded-lg border border-slate-200 px-3 font-mono dark:border-slate-700 dark:bg-[#0B192E]"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold">Tanggal Transfer</label>
              <input
                type="date"
                required
                value={proofForm.transferDate}
                onChange={(e) =>
                  setProofForm((f) => ({ ...f, transferDate: e.target.value }))
                }
                className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block font-semibold">Bank Pengirim</label>
            <input
              required
              value={proofForm.bankName}
              onChange={(e) => setProofForm((f) => ({ ...f, bankName: e.target.value }))}
              className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
            />
          </div>
          <div>
            <label className="mb-1 block font-semibold">Pilih Berkas Bukti (Simulasi Demo)</label>
            <input
              type="file"
              accept="image/*,.pdf"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) setProofForm((f) => ({ ...f, proofFileName: file.name }));
              }}
              className="block w-full text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block font-semibold">Catatan (Opsional)</label>
            <input
              value={proofForm.notes}
              onChange={(e) => setProofForm((f) => ({ ...f, notes: e.target.value }))}
              placeholder="Contoh: Transfer via BSI Mobile"
              className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
            />
          </div>
          <div className="flex justify-end gap-2 pt-3">
            <button
              type="button"
              onClick={() => setUploadInvoiceId(null)}
              className="rounded-lg border border-slate-200 px-4 py-2 font-semibold dark:border-slate-700"
            >
              Batal
            </button>
            <button
              type="submit"
              className="rounded-lg bg-emerald-600 px-4 py-2 font-semibold text-white hover:bg-emerald-700"
            >
              Kirim Bukti Transfer
            </button>
          </div>
        </form>
      </Modal>

      <ReceiptPreviewModal payment={previewReceipt} onClose={() => setPreviewReceipt(null)} />
    </div>
  );
};
