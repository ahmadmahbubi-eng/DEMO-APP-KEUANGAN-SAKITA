import React, { useMemo, useState } from 'react';
import {
  Ban,
  CheckCircle2,
  Download,
  Edit3,
  MessageCircle,
  Plus,
  Printer,
  Receipt,
  Search,
  Zap,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import {
  FeeType,
  InvoiceStatus,
  PaymentMethod,
  ScholarshipRecord,
  ScholarshipType,
  StudentPayment,
} from '../types/finance';
import {
  computeArrearsSummary,
  computeInvoiceRemaining,
} from '../logic/financialEngine';
import {
  buildWhatsappUrl,
  exportRowsToExcel,
  formatDateID,
  formatRupiah,
  interpolateTemplate,
  ROLE_MATRIX,
  todayISO,
} from '../utils/formatters';
import {
  EmptyState,
  Modal,
  PageHeader,
  Pagination,
  ReceiptPreviewModal,
  StatCard,
  StatusLabel,
} from '../components/ui/Primitives';

/* ===================== 7. PENGATURAN BIAYA ===================== */
export const FeeSettingsPage: React.FC = () => {
  const { state, saveFeeType, notify } = useFinance();
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<FeeType | null>(null);
  const [form, setForm] = useState<Omit<FeeType, 'id'>>({
    code: '',
    name: '',
    frequency: 'BULANAN',
    defaultAmount: 500000,
    dueDayOfMonth: 10,
    unitOverrides: {},
    isActive: true,
  });

  const openEdit = (ft: FeeType) => {
    setEditing(ft);
    const { id: _id, ...rest } = ft;
    setForm({ ...rest, unitOverrides: { ...ft.unitOverrides } });
    setShowForm(true);
  };

  return (
    <div>
      <PageHeader
        title="Pengaturan Biaya Pendidikan"
        subtitle="Atur nominal SPP, daftar ulang, uang gedung, seragam, kegiatan, dan biaya khusus berdasarkan unit pendidikan."
        actions={
          <button
            type="button"
            onClick={() => {
              setEditing(null);
              setForm({
                code: '',
                name: '',
                frequency: 'SEKALI',
                defaultAmount: 350000,
                dueDayOfMonth: 15,
                unitOverrides: {},
                isActive: true,
              });
              setShowForm(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B192E] px-3.5 py-2 text-xs font-semibold text-white dark:bg-[#D4B77C] dark:text-[#0B192E]"
          >
            <Plus className="h-3.5 w-3.5" />
            Tambah Jenis Biaya
          </button>
        }
      />

      <div className="space-y-4">
        {state.feeTypes.map((ft) => (
          <div
            key={ft.id}
            className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0E1C33]"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="text-xs font-semibold text-amber-700 dark:text-[#E3CD9E]">
                  {ft.code} · {ft.frequency} · Jatuh tempo tgl {ft.dueDayOfMonth}
                </div>
                <h3 className="mt-0.5 text-base font-bold text-slate-900 dark:text-white">
                  {ft.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => openEdit(ft)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
              >
                <Edit3 className="h-3.5 w-3.5" />
                Ubah Tarif
              </button>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 text-xs sm:grid-cols-3 lg:grid-cols-5 dark:border-slate-800">
              {state.units.map((u) => (
                <div key={u.id}>
                  <div className="text-slate-500">{u.code}</div>
                  <div className="mt-0.5 font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                    {formatRupiah(ft.unitOverrides[u.id] ?? ft.defaultAmount)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <Modal
        open={showForm}
        title={editing ? `Edit Tarif: ${editing.name}` : 'Tambah Jenis Biaya Baru'}
        onClose={() => setShowForm(false)}
        size="lg"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const res = saveFeeType(editing ? { ...form, id: editing.id } : form);
            if (!res.ok) notify('error', 'Validasi Gagal', res.message);
            else setShowForm(false);
          }}
          className="space-y-4 text-xs"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block font-semibold">Kode Biaya *</label>
              <input
                required
                value={form.code}
                onChange={(e) => setForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))}
                className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block font-semibold">Nama Jenis Biaya *</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold">Frekuensi</label>
              <select
                value={form.frequency}
                onChange={(e) =>
                  setForm((f) => ({ ...f, frequency: e.target.value as FeeType['frequency'] }))
                }
                className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
              >
                <option value="BULANAN">Bulanan</option>
                <option value="TAHUNAN">Tahunan</option>
                <option value="SEKALI">Sekali Bayar / Khusus</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block font-semibold">Nominal Default (Rp)</label>
              <input
                type="number"
                min={0}
                value={form.defaultAmount}
                onChange={(e) =>
                  setForm((f) => ({ ...f, defaultAmount: Number(e.target.value) || 0 }))
                }
                className="h-9 w-full rounded-lg border border-slate-200 px-3 font-mono dark:border-slate-700 dark:bg-[#0B192E]"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold">Tgl Jatuh Tempo</label>
              <input
                type="number"
                min={1}
                max={28}
                value={form.dueDayOfMonth}
                onChange={(e) =>
                  setForm((f) => ({ ...f, dueDayOfMonth: Number(e.target.value) || 10 }))
                }
                className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
              />
            </div>
          </div>

          <div className="border-t border-slate-200 pt-3 dark:border-slate-800">
            <div className="mb-2 font-semibold">Tarif Khusus per Unit Pendidikan (Rp)</div>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {state.units.map((u) => (
                <div key={u.id} className="flex items-center justify-between gap-2">
                  <span className="text-slate-600 dark:text-slate-300">{u.name}</span>
                  <input
                    type="number"
                    min={0}
                    value={form.unitOverrides[u.id] ?? form.defaultAmount}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        unitOverrides: {
                          ...f.unitOverrides,
                          [u.id]: Number(e.target.value) || 0,
                        },
                      }))
                    }
                    className="h-8 w-36 rounded-lg border border-slate-200 px-2.5 text-right font-mono dark:border-slate-700 dark:bg-[#0B192E]"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 font-semibold dark:border-slate-700"
            >
              Batal
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#0B192E] px-4 py-2 font-semibold text-white dark:bg-[#D4B77C] dark:text-[#0B192E]"
            >
              Simpan Pengaturan
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

/* ===================== 8. TAGIHAN SPP OTOMATIS ===================== */
export const SppInvoicesPage: React.FC = () => {
  const { state, generateInvoices, cancelInvoice, notify } = useFinance();
  const [search, setSearch] = useState('');
  const [periodFilter, setPeriodFilter] = useState('2026-11');
  const [unitFilter, setUnitFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [page, setPage] = useState(1);
  const pageSize = 15;

  const [showGen, setShowGen] = useState(false);
  const [genForm, setGenForm] = useState({
    feeTypeId: state.feeTypes[0]?.id || 'FEE-SPP',
    period: '2026-12',
    dueDate: '2026-12-10',
    scope: 'ALL' as 'ALL' | 'UNIT' | 'CLASS' | 'STUDENT',
    targetId: '',
    customAmount: '',
  });

  const [cancelTarget, setCancelTarget] = useState<string | null>(null);
  const [cancelReason, setCancelReason] = useState('');

  const studentMap = useMemo(() => new Map(state.students.map((s) => [s.id, s])), [state.students]);
  const classMap = useMemo(() => new Map(state.classes.map((c) => [c.id, c.name])), [state.classes]);

  const availablePeriods = useMemo(() => {
    const s = new Set(state.invoices.map((i) => i.period));
    return Array.from(s).sort().reverse();
  }, [state.invoices]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.invoices.filter((inv) => {
      if (periodFilter !== 'ALL' && inv.period !== periodFilter) return false;
      if (unitFilter !== 'ALL' && inv.unitId !== unitFilter) return false;
      if (statusFilter !== 'ALL' && inv.status !== statusFilter) return false;
      const st = studentMap.get(inv.studentId);
      if (
        q &&
        !inv.invoiceNumber.toLowerCase().includes(q) &&
        !(st?.fullName || '').toLowerCase().includes(q) &&
        !(st?.nis || '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [state.invoices, periodFilter, unitFilter, statusFilter, search, studentMap]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  const summary = useMemo(() => {
    const active = filtered.filter((i) => i.status !== 'DIBATALKAN');
    return {
      gross: active.reduce((s, i) => s + i.grossAmount, 0),
      discount: active.reduce((s, i) => s + i.discountAmount, 0),
      net: active.reduce((s, i) => s + i.netAmount, 0),
      paid: active.reduce((s, i) => s + i.paidAmount, 0),
    };
  }, [filtered]);

  return (
    <div>
      <PageHeader
        title="Tagihan SPP & Biaya Pendidikan"
        subtitle="Penerbitan tagihan massal, per unit, per kelas, atau per siswa dengan proteksi anti tagihan ganda."
        actions={
          <button
            type="button"
            onClick={() => setShowGen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B192E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#132542] dark:bg-[#D4B77C] dark:text-[#0B192E]"
          >
            <Zap className="h-3.5 w-3.5" />
            Simulasi Generate Tagihan
          </button>
        }
      />

      <div className="mb-4 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs text-slate-600 dark:border-slate-800 dark:bg-[#0B192E] dark:text-slate-300">
        <strong>Catatan Mode Demo:</strong> Otomatisasi penjadwalan tagihan bulanan dijalankan
        melalui tombol simulasi di atas (belum menggunakan cron terjadwal di server produksi).
        Proteksi tagihan ganda aktif berdasarkan kombinasi siswa + periode + jenis tagihan.
      </div>

      <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-4">
        <StatCard label="Tagihan Bruto (Normal)" value={formatRupiah(summary.gross)} />
        <StatCard
          label="Total Potongan / Keringanan"
          value={formatRupiah(summary.discount)}
          sublabel="Mengurangi kewajiban (bukan kas masuk)"
          tone="gold"
        />
        <StatCard label="Tagihan Netto" value={formatRupiah(summary.net)} />
        <StatCard
          label="Sudah Dibayarkan"
          value={formatRupiah(summary.paid)}
          tone="emerald"
        />
      </div>

      <div className="mb-4 flex flex-wrap gap-2.5 rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-[#0E1C33]">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Cari nomor tagihan, nama, atau NIS..."
            className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pr-3 pl-9 text-xs dark:border-slate-700 dark:bg-[#0B192E]"
          />
        </div>
        <select
          value={periodFilter}
          onChange={(e) => {
            setPeriodFilter(e.target.value);
            setPage(1);
          }}
          className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs dark:border-slate-700 dark:bg-[#0B192E]"
        >
          <option value="ALL">Semua Periode</option>
          {availablePeriods.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
        <select
          value={unitFilter}
          onChange={(e) => {
            setUnitFilter(e.target.value);
            setPage(1);
          }}
          className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs dark:border-slate-700 dark:bg-[#0B192E]"
        >
          <option value="ALL">Semua Unit</option>
          {state.units.map((u) => (
            <option key={u.id} value={u.id}>
              {u.name}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs dark:border-slate-700 dark:bg-[#0B192E]"
        >
          <option value="ALL">Semua Status</option>
          {(
            [
              'BELUM_BAYAR',
              'BAYAR_SEBAGIAN',
              'LUNAS',
              'JATUH_TEMPO',
              'DIBEBASKAN',
              'DIBATALKAN',
            ] as InvoiceStatus[]
          ).map((st) => (
            <option key={st} value={st}>
              {st.replace('_', ' ')}
            </option>
          ))}
        </select>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0E1C33]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#0B192E]">
              <tr>
                <th className="px-4 py-3 font-semibold">No. Tagihan & Periode</th>
                <th className="px-4 py-3 font-semibold">{state.settings.studentTerm} & Kelas</th>
                <th className="px-4 py-3 font-semibold">Jenis Biaya</th>
                <th className="px-4 py-3 text-right font-semibold">Normal</th>
                <th className="px-4 py-3 text-right font-semibold">Keringanan</th>
                <th className="px-4 py-3 text-right font-semibold">Tagihan / Sisa</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 text-right font-semibold">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {paginated.map((inv) => {
                const st = studentMap.get(inv.studentId);
                const rem = computeInvoiceRemaining(inv);
                return (
                  <tr key={inv.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3">
                      <div className="font-mono text-[11px] font-semibold">{inv.invoiceNumber}</div>
                      <div className="text-[11px] text-slate-500">
                        {inv.periodLabel} · JT {formatDateID(inv.dueDate)}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900 dark:text-white">
                        {st?.fullName || inv.studentId}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        NIS {st?.nis} · {classMap.get(inv.classId)}
                      </div>
                    </td>
                    <td className="px-4 py-3">{inv.feeTypeName}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">
                      {formatRupiah(inv.grossAmount)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-amber-700 dark:text-[#E3CD9E]">
                      {inv.discountAmount > 0 ? `-${formatRupiah(inv.discountAmount)}` : '-'}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">
                      <div className="font-semibold">{formatRupiah(inv.netAmount)}</div>
                      {rem > 0 && (
                        <div className="text-[11px] text-rose-600 dark:text-rose-400">
                          Sisa {formatRupiah(rem)}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <StatusLabel status={inv.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      {inv.status !== 'DIBATALKAN' && inv.paidAmount === 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setCancelTarget(inv.id);
                            setCancelReason('');
                          }}
                          title="Batalkan Tagihan"
                          className="rounded-md p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                        >
                          <Ban className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <Pagination
          page={page}
          totalPages={totalPages}
          totalItems={filtered.length}
          pageSize={pageSize}
          onPageChange={setPage}
        />
      </div>

      {/* Generate Invoice Modal */}
      <Modal
        open={showGen}
        title="Simulasi Generate Tagihan Otomatis"
        subtitle="Pilih periode (contoh: 2026-12 untuk Desember 2026) dan cakupan penerima tagihan."
        onClose={() => setShowGen(false)}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const res = generateInvoices({
              feeTypeId: genForm.feeTypeId,
              period: genForm.period,
              dueDate: genForm.dueDate,
              scope: genForm.scope,
              targetId: genForm.targetId || undefined,
              customAmount: genForm.customAmount ? Number(genForm.customAmount) : undefined,
            });
            if (res.ok) {
              setPeriodFilter(genForm.period);
              setShowGen(false);
            }
          }}
          className="space-y-3 text-xs"
        >
          <div>
            <label className="mb-1 block font-semibold">Jenis Tagihan</label>
            <select
              value={genForm.feeTypeId}
              onChange={(e) => setGenForm((f) => ({ ...f, feeTypeId: e.target.value }))}
              className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
            >
              {state.feeTypes.map((ft) => (
                <option key={ft.id} value={ft.id}>
                  {ft.name} ({ft.frequency})
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block font-semibold">Periode (YYYY-MM)</label>
              <input
                type="month"
                required
                value={genForm.period}
                onChange={(e) =>
                  setGenForm((f) => ({
                    ...f,
                    period: e.target.value,
                    dueDate: `${e.target.value}-10`,
                  }))
                }
                className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold">Tanggal Jatuh Tempo</label>
              <input
                type="date"
                required
                value={genForm.dueDate}
                onChange={(e) => setGenForm((f) => ({ ...f, dueDate: e.target.value }))}
                className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block font-semibold">Cakupan Target</label>
            <select
              value={genForm.scope}
              onChange={(e) =>
                setGenForm((f) => ({
                  ...f,
                  scope: e.target.value as 'ALL' | 'UNIT' | 'CLASS' | 'STUDENT',
                  targetId: '',
                }))
              }
              className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
            >
              <option value="ALL">Massal — Seluruh {state.settings.studentTerm} Aktif</option>
              <option value="UNIT">Per Unit Pendidikan</option>
              <option value="CLASS">Per Kelas / Rombel</option>
              <option value="STUDENT">Per {state.settings.studentTerm} Tertentu</option>
            </select>
          </div>

          {genForm.scope === 'UNIT' && (
            <div>
              <label className="mb-1 block font-semibold">Pilih Unit</label>
              <select
                required
                value={genForm.targetId}
                onChange={(e) => setGenForm((f) => ({ ...f, targetId: e.target.value }))}
                className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
              >
                <option value="">-- Pilih Unit --</option>
                {state.units.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {genForm.scope === 'CLASS' && (
            <div>
              <label className="mb-1 block font-semibold">Pilih Kelas</label>
              <select
                required
                value={genForm.targetId}
                onChange={(e) => setGenForm((f) => ({ ...f, targetId: e.target.value }))}
                className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
              >
                <option value="">-- Pilih Kelas --</option>
                {state.classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {genForm.scope === 'STUDENT' && (
            <div>
              <label className="mb-1 block font-semibold">Pilih {state.settings.studentTerm}</label>
              <select
                required
                value={genForm.targetId}
                onChange={(e) => setGenForm((f) => ({ ...f, targetId: e.target.value }))}
                className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
              >
                <option value="">-- Pilih --</option>
                {state.students
                  .filter((s) => s.status === 'AKTIF')
                  .map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nis} — {s.fullName}
                    </option>
                  ))}
              </select>
            </div>
          )}

          <div>
            <label className="mb-1 block font-semibold">
              Nominal Khusus (Opsional — kosongkan untuk tarif otomatis & beasiswa)
            </label>
            <input
              type="number"
              min={0}
              value={genForm.customAmount}
              onChange={(e) => setGenForm((f) => ({ ...f, customAmount: e.target.value }))}
              placeholder="Otomatis mengikuti tarif unit/kelas & beasiswa"
              className="h-9 w-full rounded-lg border border-slate-200 px-3 font-mono dark:border-slate-700 dark:bg-[#0B192E]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3">
            <button
              type="button"
              onClick={() => setShowGen(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 font-semibold dark:border-slate-700"
            >
              Batal
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#0B192E] px-4 py-2 font-semibold text-white dark:bg-[#D4B77C] dark:text-[#0B192E]"
            >
              Terbitkan Tagihan Sekarang
            </button>
          </div>
        </form>
      </Modal>

      {/* Cancel Invoice Modal */}
      <Modal
        open={Boolean(cancelTarget)}
        title="Batalkan Tagihan"
        subtitle="Pembatalan tagihan dicatat permanen dalam Audit Log."
        onClose={() => setCancelTarget(null)}
      >
        <div className="space-y-3 text-xs">
          <div>
            <label className="mb-1 block font-semibold">Alasan Pembatalan *</label>
            <textarea
              rows={3}
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Contoh: Siswa pindah sekolah sebelum bulan berjalan..."
              className="w-full rounded-lg border border-slate-200 p-2.5 dark:border-slate-700 dark:bg-[#0B192E]"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setCancelTarget(null)}
              className="rounded-lg border border-slate-200 px-4 py-2 font-semibold dark:border-slate-700"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={() => {
                if (!cancelTarget) return;
                const res = cancelInvoice(cancelTarget, cancelReason);
                if (!res.ok) notify('error', 'Gagal', res.message);
                else setCancelTarget(null);
              }}
              className="rounded-lg bg-rose-600 px-4 py-2 font-semibold text-white hover:bg-rose-700"
            >
              Konfirmasi Pembatalan
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

/* ===================== 9. PEMBAYARAN SISWA (KASIR POS) ===================== */
export const StudentPaymentsPage: React.FC = () => {
  const {
    state,
    currentUser,
    recordStudentPayment,
    voidStudentPayment,
    verifyTransferProof,
    notify,
  } = useFinance();

  const [tab, setTab] = useState<'POS' | 'PROOFS' | 'HISTORY'>('POS');
  const [studentQuery, setStudentQuery] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState<string>('STD-001');
  const [allocMap, setAllocMap] = useState<Record<string, number>>({});
  const [totalCashTendered, setTotalCashTendered] = useState<string>('');
  const [method, setMethod] = useState<PaymentMethod>('TRANSFER_BANK');
  const [accountId, setAccountId] = useState<string>('ACC-BSI');
  const [paymentDate, setPaymentDate] = useState<string>(todayISO());
  const [notes, setNotes] = useState('');

  const [previewReceipt, setPreviewReceipt] = useState<StudentPayment | null>(null);
  const [voidTarget, setVoidTarget] = useState<StudentPayment | null>(null);
  const [voidReason, setVoidReason] = useState('');

  const studentMap = useMemo(() => new Map(state.students.map((s) => [s.id, s])), [state.students]);
  const classMap = useMemo(() => new Map(state.classes.map((c) => [c.id, c.name])), [state.classes]);
  const unitMap = useMemo(() => new Map(state.units.map((u) => [u.id, u.name])), [state.units]);

  const matchedStudents = useMemo(() => {
    const q = studentQuery.trim().toLowerCase();
    if (!q) return state.students.slice(0, 8);
    return state.students
      .filter(
        (s) =>
          s.fullName.toLowerCase().includes(q) ||
          s.nis.toLowerCase().includes(q) ||
          s.guardianName.toLowerCase().includes(q)
      )
      .slice(0, 10);
  }, [state.students, studentQuery]);

  const selectedStudent = studentMap.get(selectedStudentId);

  const openInvoices = useMemo(() => {
    if (!selectedStudent) return [];
    return state.invoices
      .filter(
        (i) =>
          i.studentId === selectedStudent.id &&
          i.status !== 'DIBATALKAN' &&
          i.status !== 'LUNAS' &&
          i.status !== 'DIBEBASKAN' &&
          computeInvoiceRemaining(i) > 0
      )
      .sort((a, b) => a.period.localeCompare(b.period));
  }, [state.invoices, selectedStudent]);

  const totalAllocated = useMemo(
    () =>
      openInvoices.reduce(
        (sum, inv) => sum + Math.max(0, Math.round(allocMap[inv.id] || 0)),
        0
      ),
    [openInvoices, allocMap]
  );

  const totalOutstandingStudent = useMemo(
    () => openInvoices.reduce((s, i) => s + computeInvoiceRemaining(i), 0),
    [openInvoices]
  );

  const handleAutoAllocate = (amountInput: number) => {
    let pool = Math.max(0, Math.round(amountInput));
    const next: Record<string, number> = {};
    for (const inv of openInvoices) {
      if (pool <= 0) break;
      const rem = computeInvoiceRemaining(inv);
      const take = Math.min(pool, rem);
      next[inv.id] = take;
      pool -= take;
    }
    setAllocMap(next);
    if (pool > 0) {
      notify(
        'warning',
        'Nominal Melebihi Total Tagihan Terbuka',
        `Kelebihan ${formatRupiah(pool)} tidak dicatat otomatis. Sesuaikan nominal agar tidak terjadi saldo mengendap tanpa tagihan.`
      );
    }
  };

  const handleSelectFullInvoice = (invoiceId: string, remaining: number) => {
    setAllocMap((prev) => ({
      ...prev,
      [invoiceId]: prev[invoiceId] === remaining ? 0 : remaining,
    }));
  };

  const handleProcessPayment = () => {
    if (!selectedStudent) return;
    const allocations = openInvoices
      .map((inv) => ({
        invoiceId: inv.id,
        amount: Math.round(allocMap[inv.id] || 0),
      }))
      .filter((a) => a.amount > 0);

    if (allocations.length === 0) {
      notify('error', 'Pilih Tagihan', 'Masukkan nominal pembayaran pada minimal satu tagihan.');
      return;
    }

    const res = recordStudentPayment({
      studentId: selectedStudent.id,
      allocations,
      method,
      accountId,
      paymentDate,
      notes,
    });

    if (!res.ok) {
      notify('error', 'Pembayaran Ditolak', res.message);
      return;
    }

    setAllocMap({});
    setTotalCashTendered('');
    setNotes('');
    const createdList = res.data as StudentPayment[] | undefined;
    if (createdList && createdList.length > 0) {
      setPreviewReceipt(createdList[0]);
    }
  };

  const pendingProofs = state.transferProofs.filter(
    (p) => p.status === 'MENUNGGU_VERIFIKASI'
  );

  return (
    <div>
      <PageHeader
        title={`Kasir Pembayaran ${state.settings.studentTerm}`}
        subtitle="Terima pembayaran penuh, cicilan sebagian, multi-tagihan, verifikasi bukti transfer wali, dan koreksi transaksi beraudit."
      />

      {/* Segmented Tabs */}
      <div className="mb-5 flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 p-1 w-fit dark:bg-[#0E1C33]">
        {[
          { id: 'POS', label: 'Kasir Pembayaran' },
          { id: 'PROOFS', label: `Bukti Transfer Wali (${pendingProofs.length})` },
          { id: 'HISTORY', label: 'Riwayat & Koreksi Transaksi' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as typeof tab)}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition whitespace-nowrap ${
              tab === t.id
                ? 'bg-white text-slate-900 shadow-xs dark:bg-[#1D3559] dark:text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'POS' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left: Student Selector */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 lg:col-span-4 dark:border-slate-800 dark:bg-[#0E1C33]">
            <div className="text-xs font-bold text-slate-900 dark:text-white">
              1. Cari & Pilih {state.settings.studentTerm}
            </div>
            <div className="relative mt-2.5">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                value={studentQuery}
                onChange={(e) => setStudentQuery(e.target.value)}
                placeholder="Ketik nama, NIS, atau wali..."
                className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pr-3 pl-9 text-xs dark:border-slate-700 dark:bg-[#0B192E]"
              />
            </div>
            <div className="mt-3 max-h-[420px] space-y-1.5 overflow-y-auto">
              {matchedStudents.map((s) => {
                const active = s.id === selectedStudentId;
                const unpaid = state.invoices
                  .filter((i) => i.studentId === s.id && i.status !== 'DIBATALKAN')
                  .reduce((sum, i) => sum + computeInvoiceRemaining(i), 0);
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setSelectedStudentId(s.id);
                      setAllocMap({});
                      setTotalCashTendered('');
                    }}
                    className={`w-full rounded-lg border p-3 text-left text-xs transition ${
                      active
                        ? 'border-[#0B192E] bg-[#0B192E] text-white dark:border-[#D4B77C] dark:bg-[#1D3559]'
                        : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-800 dark:bg-[#0B192E]/50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold truncate">{s.fullName}</span>
                      <span
                        className={`font-mono text-[11px] font-bold tabular-nums whitespace-nowrap ${
                          unpaid > 0
                            ? active
                              ? 'text-[#E3CD9E]'
                              : 'text-rose-600 dark:text-rose-400'
                            : active
                            ? 'text-emerald-300'
                            : 'text-emerald-600'
                        }`}
                      >
                        {unpaid > 0 ? formatRupiah(unpaid) : 'Lunas'}
                      </span>
                    </div>
                    <div
                      className={`mt-0.5 text-[11px] ${
                        active ? 'text-slate-300' : 'text-slate-500'
                      }`}
                    >
                      NIS {s.nis} · {classMap.get(s.classId)}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Open Invoices & Payment Checkout */}
          <div className="space-y-4 lg:col-span-8">
            {selectedStudent && (
              <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0E1C33]">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
                  <div>
                    <div className="text-base font-bold text-slate-900 dark:text-white">
                      {selectedStudent.fullName}
                    </div>
                    <div className="mt-0.5 text-xs text-slate-500">
                      NIS {selectedStudent.nis} · {unitMap.get(selectedStudent.unitId)} ·{' '}
                      {classMap.get(selectedStudent.classId)} · Wali: {selectedStudent.guardianName}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-slate-500">Total Sisa Tagihan Terbuka</div>
                    <div className="font-mono text-lg font-bold tabular-nums text-rose-700 dark:text-rose-400">
                      {formatRupiah(totalOutstandingStudent)}
                    </div>
                  </div>
                </div>

                {/* Quick Auto-Allocate Helper */}
                {openInvoices.length > 0 && (
                  <div className="mt-4 flex flex-wrap items-center gap-2 rounded-lg bg-slate-50 p-3 text-xs dark:bg-[#0B192E]">
                    <span className="font-semibold text-slate-700 dark:text-slate-300">
                      Alokasi Cepat (Nominal Bayar):
                    </span>
                    <input
                      type="number"
                      min={0}
                      step={10000}
                      value={totalCashTendered}
                      onChange={(e) => setTotalCashTendered(e.target.value)}
                      placeholder="Misal: 500000"
                      className="h-8 w-40 rounded-lg border border-slate-200 bg-white px-2.5 font-mono dark:border-slate-700 dark:bg-[#0E1C33]"
                    />
                    <button
                      type="button"
                      onClick={() => handleAutoAllocate(Number(totalCashTendered) || 0)}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-semibold hover:bg-slate-100 dark:border-slate-700 dark:bg-[#132542]"
                    >
                      Alokasikan Otomatis
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAutoAllocate(totalOutstandingStudent)}
                      className="rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 font-semibold text-emerald-800 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"
                    >
                      Lunasi Semua
                    </button>
                  </div>
                )}

                {/* Open Invoice Lines */}
                <div className="mt-4">
                  {openInvoices.length === 0 ? (
                    <EmptyState
                      title="Tidak Ada Tagihan Terbuka"
                      description={`Seluruh tagihan atas nama ${selectedStudent.fullName} sudah lunas atau dibebaskan.`}
                    />
                  ) : (
                    <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 dark:bg-[#0B192E]">
                          <tr>
                            <th className="px-3 py-2.5 font-semibold">Periode & Jenis</th>
                            <th className="px-3 py-2.5 text-right font-semibold">Tagihan</th>
                            <th className="px-3 py-2.5 text-right font-semibold">Sudah Bayar</th>
                            <th className="px-3 py-2.5 text-right font-semibold">Sisa</th>
                            <th className="px-3 py-2.5 text-right font-semibold">Bayar Sekarang (Rp)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                          {openInvoices.map((inv) => {
                            const rem = computeInvoiceRemaining(inv);
                            const currentVal = allocMap[inv.id] || 0;
                            const afterPay = Math.max(0, rem - currentVal);
                            return (
                              <tr key={inv.id}>
                                <td className="px-3 py-2.5">
                                  <div className="font-semibold">{inv.periodLabel}</div>
                                  <div className="text-[11px] text-slate-500">
                                    {inv.feeTypeName} · <StatusLabel status={inv.status} />
                                  </div>
                                </td>
                                <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                                  {formatRupiah(inv.netAmount)}
                                </td>
                                <td className="px-3 py-2.5 text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                                  {formatRupiah(inv.paidAmount)}
                                </td>
                                <td className="px-3 py-2.5 text-right font-mono font-semibold tabular-nums">
                                  {formatRupiah(rem)}
                                </td>
                                <td className="px-3 py-2.5 text-right">
                                  <div className="flex flex-col items-end gap-1">
                                    <div className="flex items-center gap-1.5">
                                      <input
                                        type="number"
                                        min={0}
                                        max={rem}
                                        step={10000}
                                        value={currentVal || ''}
                                        placeholder="0"
                                        onChange={(e) => {
                                          const v = Math.max(0, Number(e.target.value) || 0);
                                          if (v > rem) {
                                            notify(
                                              'warning',
                                              'Melebihi Sisa Tagihan',
                                              `Maksimal untuk ${inv.periodLabel} adalah ${formatRupiah(rem)}. Gunakan tombol Alokasi Otomatis untuk membayar tagihan bulan lain.`
                                            );
                                            setAllocMap((prev) => ({ ...prev, [inv.id]: rem }));
                                          } else {
                                            setAllocMap((prev) => ({ ...prev, [inv.id]: v }));
                                          }
                                        }}
                                        className="h-8 w-32 rounded-lg border border-slate-200 px-2 text-right font-mono dark:border-slate-700 dark:bg-[#0B192E]"
                                      />
                                      <button
                                        type="button"
                                        onClick={() => handleSelectFullInvoice(inv.id, rem)}
                                        className="rounded-md border border-slate-200 px-2 py-1 text-[11px] font-semibold hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
                                      >
                                        Penuh
                                      </button>
                                    </div>
                                    {currentVal > 0 && (
                                      <span className="text-[11px] text-slate-500">
                                        Sisa setelah bayar: {formatRupiah(afterPay)}
                                      </span>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* Payment Method & Submit */}
                {openInvoices.length > 0 && (
                  <div className="mt-5 grid grid-cols-1 gap-3 border-t border-slate-200 pt-4 text-xs sm:grid-cols-3 dark:border-slate-800">
                    <div>
                      <label className="mb-1 block font-semibold">Metode Pembayaran</label>
                      <select
                        value={method}
                        onChange={(e) => {
                          const m = e.target.value as PaymentMethod;
                          setMethod(m);
                          if (m === 'TUNAI') setAccountId('ACC-KAS');
                          else setAccountId('ACC-BSI');
                        }}
                        className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
                      >
                        <option value="TUNAI">Tunai</option>
                        <option value="TRANSFER_BANK">Transfer Bank</option>
                        <option value="QRIS">QRIS</option>
                        <option value="LAINNYA">Metode Lainnya</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block font-semibold">Akun Kas / Bank Tujuan</label>
                      <select
                        value={accountId}
                        onChange={(e) => setAccountId(e.target.value)}
                        className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
                      >
                        {state.accounts.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block font-semibold">Tanggal Transaksi</label>
                      <input
                        type="date"
                        value={paymentDate}
                        onChange={(e) => setPaymentDate(e.target.value)}
                        className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <label className="mb-1 block font-semibold">Catatan Transaksi (Opsional)</label>
                      <input
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Contoh: Pembayaran angsuran tahap 1 / pelunasan via transfer BSI..."
                        className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
                      />
                    </div>

                    <div className="sm:col-span-3 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#0B192E] p-4 text-white">
                      <div>
                        <div className="text-[11px] text-slate-300">Total Pembayaran Diterima</div>
                        <div className="font-mono text-xl font-bold tabular-nums text-[#E3CD9E]">
                          {formatRupiah(totalAllocated)}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={handleProcessPayment}
                        disabled={totalAllocated <= 0}
                        className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white transition hover:bg-emerald-500 disabled:opacity-40"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        Verifikasi & Terbitkan Kuitansi
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'PROOFS' && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0E1C33]">
          <h2 className="text-sm font-bold">Bukti Transfer Diunggah dari Portal Wali</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Menyetujui bukti transfer otomatis mencatat pembayaran siswa, memperbarui tagihan, dan membukukan kas masuk.
          </p>
          <div className="mt-4 space-y-3">
            {state.transferProofs.length === 0 ? (
              <EmptyState
                title="Belum Ada Bukti Transfer"
                description="Bukti transfer yang diunggah wali melalui Portal Wali Siswa akan tampil di sini."
              />
            ) : (
              state.transferProofs.map((prf) => {
                const st = studentMap.get(prf.studentId);
                return (
                  <div
                    key={prf.id}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 p-4 text-xs dark:border-slate-800"
                  >
                    <div>
                      <div className="font-semibold text-slate-900 dark:text-white">
                        {st?.fullName || prf.studentId} — {formatRupiah(prf.amount)}
                      </div>
                      <div className="mt-0.5 text-slate-500">
                        Pengirim: {prf.guardianName} · Bank: {prf.bankName} · Tgl{' '}
                        {formatDateID(prf.transferDate)} · Berkas: {prf.proofFileName}
                      </div>
                      {prf.notes && <div className="mt-1 text-slate-600 dark:text-slate-300">{prf.notes}</div>}
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusLabel status={prf.status} />
                      {prf.status === 'MENUNGGU_VERIFIKASI' && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              const res = verifyTransferProof(prf.id, false);
                              if (!res.ok) notify('error', 'Gagal', res.message);
                            }}
                            className="rounded-lg border border-rose-200 px-3 py-1.5 font-semibold text-rose-700 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-400"
                          >
                            Tolak
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const res = verifyTransferProof(prf.id, true, 'ACC-BSI');
                              if (!res.ok) notify('error', 'Gagal', res.message);
                            }}
                            className="rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white hover:bg-emerald-700"
                          >
                            Verifikasi & Bukukan
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {tab === 'HISTORY' && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0E1C33]">
          <div className="border-b border-slate-200 px-4 py-3 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-300">
            Transaksi yang sudah diverifikasi tidak boleh dihapus langsung. Gunakan mekanisme{' '}
            <strong>Pembatalan / Koreksi</strong> dengan alasan wajib yang tercatat di Audit Log.
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#0B192E]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Kuitansi & Tanggal</th>
                  <th className="px-4 py-3 font-semibold">{state.settings.studentTerm}</th>
                  <th className="px-4 py-3 font-semibold">Periode & Metode</th>
                  <th className="px-4 py-3 text-right font-semibold">Nominal</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 text-right font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {state.studentPayments.slice(0, 40).map((pay) => {
                  const st = studentMap.get(pay.studentId);
                  return (
                    <tr key={pay.id}>
                      <td className="px-4 py-3">
                        <div className="font-mono font-semibold">{pay.receiptNumber}</div>
                        <div className="text-[11px] text-slate-500">
                          {formatDateID(pay.paymentDate)} · {pay.officerName}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-semibold">{st?.fullName || pay.studentId}</td>
                      <td className="px-4 py-3">
                        {pay.feeTypeName} ({pay.periodLabel}) · {pay.method.replace('_', ' ')}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                        {formatRupiah(pay.amount)}
                      </td>
                      <td className="px-4 py-3">
                        <StatusLabel status={pay.status} />
                        {pay.voidReason && (
                          <div className="text-[11px] text-rose-500">{pay.voidReason}</div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setPreviewReceipt(pay)}
                            className="font-semibold text-[#0B192E] hover:underline dark:text-[#E3CD9E]"
                          >
                            Kuitansi
                          </button>
                          {pay.status === 'TERVERIFIKASI' &&
                            ROLE_MATRIX[currentUser.role].canVoidTransaction && (
                              <button
                                type="button"
                                onClick={() => {
                                  setVoidTarget(pay);
                                  setVoidReason('');
                                }}
                                className="font-semibold text-rose-600 hover:underline dark:text-rose-400"
                              >
                                Batalkan
                              </button>
                            )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ReceiptPreviewModal payment={previewReceipt} onClose={() => setPreviewReceipt(null)} />

      <Modal
        open={Boolean(voidTarget)}
        title="Pembatalan & Koreksi Transaksi Terverifikasi"
        subtitle={voidTarget ? `Kuitansi ${voidTarget.receiptNumber} · ${formatRupiah(voidTarget.amount)}` : ''}
        onClose={() => setVoidTarget(null)}
      >
        <div className="space-y-3 text-xs">
          <p className="text-slate-600 dark:text-slate-300">
            Pembatalan ini tidak menghapus data historis, melainkan menandai kuitansi sebagai{' '}
            <strong>DIBATALKAN</strong>, mengembalikan sisa tagihan siswa, membalik saldo buku kas,
            dan mencatat alasan secara permanen pada Audit Log.
          </p>
          <div>
            <label className="mb-1 block font-semibold">Alasan Koreksi / Pembatalan *</label>
            <textarea
              rows={3}
              required
              value={voidReason}
              onChange={(e) => setVoidReason(e.target.value)}
              placeholder="Contoh: Salah pilih rekening tujuan / nominal input keliru..."
              className="w-full rounded-lg border border-slate-200 p-2.5 dark:border-slate-700 dark:bg-[#0B192E]"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setVoidTarget(null)}
              className="rounded-lg border border-slate-200 px-4 py-2 font-semibold dark:border-slate-700"
            >
              Tutup
            </button>
            <button
              type="button"
              onClick={() => {
                if (!voidTarget) return;
                const res = voidStudentPayment(voidTarget.id, voidReason);
                if (!res.ok) notify('error', 'Gagal Membatalkan', res.message);
                else setVoidTarget(null);
              }}
              className="rounded-lg bg-rose-600 px-4 py-2 font-semibold text-white hover:bg-rose-700"
            >
              Proses Pembatalan Beraudit
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

/* ===================== 10. MONITORING TUNGGAKAN ===================== */
export const ArrearsPage: React.FC = () => {
  const { state, logWaReminder, notify } = useFinance();
  const [search, setSearch] = useState('');
  const [unitFilter, setUnitFilter] = useState('ALL');
  const [viewMode, setViewMode] = useState<'LIST' | 'UNIT' | 'CLASS' | 'LOGS'>('LIST');
  const [waModalStudentId, setWaModalStudentId] = useState<string | null>(null);

  const arrears = useMemo(() => computeArrearsSummary(state), [state]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return arrears.filter((a) => {
      if (unitFilter !== 'ALL' && a.student.unitId !== unitFilter) return false;
      if (
        q &&
        !a.student.fullName.toLowerCase().includes(q) &&
        !a.student.nis.toLowerCase().includes(q) &&
        !a.className.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [arrears, search, unitFilter]);

  const totalArrearNominal = useMemo(
    () => filtered.reduce((s, a) => s + a.totalArrear, 0),
    [filtered]
  );

  const recapByUnit = useMemo(() => {
    return state.units.map((u) => {
      const items = arrears.filter((a) => a.student.unitId === u.id);
      return {
        unit: u,
        studentsCount: items.length,
        totalArrear: items.reduce((s, a) => s + a.totalArrear, 0),
      };
    });
  }, [state.units, arrears]);

  const recapByClass = useMemo(() => {
    return state.classes.map((c) => {
      const items = arrears.filter((a) => a.student.classId === c.id);
      return {
        cls: c,
        studentsCount: items.length,
        totalArrear: items.reduce((s, a) => s + a.totalArrear, 0),
      };
    });
  }, [state.classes, arrears]);

  const waTarget = arrears.find((a) => a.student.id === waModalStudentId);
  const waTemplate =
    state.waTemplates.find((t) => t.key === 'PENGINGAT_TUNGGAKAN')?.body || '';
  const waMessage = waTarget
    ? interpolateTemplate(waTemplate, {
        nama_wali: waTarget.student.guardianName,
        nama_siswa: waTarget.student.fullName,
        kelas: waTarget.className,
        sisa_tagihan: formatRupiah(waTarget.totalArrear),
        periode: waTarget.unpaidPeriods.join(', '),
        nama_lembaga: state.settings.name,
        rekening_pembayaran: state.settings.paymentBankInfo,
      })
    : '';

  const handleExport = () => {
    exportRowsToExcel(
      filtered.map((a) => ({
        NIS: a.student.nis,
        Nama: a.student.fullName,
        Unit: a.unitName,
        Kelas: a.className,
        Bulan_Belum_Bayar: a.unpaidPeriods.join(', '),
        Total_Tagihan: a.totalBilled,
        Sudah_Bayar: a.totalPaid,
        Sisa_Tunggakan: a.totalArrear,
        Hari_Terlambat: a.maxDaysLate,
        WhatsApp_Wali: a.student.guardianWhatsapp,
      })),
      'Monitoring_Tunggakan',
      'Laporan-Tunggakan-SAKITA.xlsx'
    );
    notify('success', 'Laporan Tunggakan Diekspor');
  };

  return (
    <div>
      <PageHeader
        title="Monitoring Tunggakan"
        subtitle="Pantau tunggakan per siswa, rekap per kelas/unit, dan kirim pengingat WhatsApp yang sopan dan santun."
        actions={
          <>
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-[#0E1C33]"
            >
              <Download className="h-3.5 w-3.5" />
              Ekspor Excel
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B192E] px-3.5 py-2 text-xs font-semibold text-white dark:bg-[#D4B77C] dark:text-[#0B192E]"
            >
              <Printer className="h-3.5 w-3.5" />
              Cetak Laporan
            </button>
          </>
        }
      />

      <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatCard
          label={`${state.settings.studentTerm} Memiliki Tunggakan`}
          value={`${filtered.length} ${state.settings.studentTerm}`}
        />
        <StatCard
          label="Total Sisa Tunggakan"
          value={formatRupiah(totalArrearNominal)}
          tone="crimson"
        />
        <StatCard
          label="Riwayat Pengingat WhatsApp"
          value={`${state.waLogs.length} catatan`}
          sublabel="Mode demo: tautan WhatsApp konfirmasi manual"
        />
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 no-print">
        <div className="flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1 dark:bg-[#0E1C33]">
          {[
            { id: 'LIST', label: `Daftar ${state.settings.studentTerm}` },
            { id: 'UNIT', label: 'Rekap per Unit' },
            { id: 'CLASS', label: 'Rekap per Kelas' },
            { id: 'LOGS', label: 'Riwayat Pengingat' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setViewMode(t.id as typeof viewMode)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
                viewMode === t.id
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-[#1D3559] dark:text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {viewMode === 'LIST' && (
          <div className="flex flex-wrap gap-2">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama atau kelas..."
              className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs dark:border-slate-700 dark:bg-[#0E1C33]"
            />
            <select
              value={unitFilter}
              onChange={(e) => setUnitFilter(e.target.value)}
              className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs dark:border-slate-700 dark:bg-[#0E1C33]"
            >
              <option value="ALL">Semua Unit</option>
              {state.units.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {viewMode === 'LIST' && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0E1C33]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#0B192E]">
                <tr>
                  <th className="px-4 py-3 font-semibold">{state.settings.studentTerm} & Kelas</th>
                  <th className="px-4 py-3 font-semibold">Bulan Belum Dibayar</th>
                  <th className="px-4 py-3 text-right font-semibold">Tagihan / Bayar</th>
                  <th className="px-4 py-3 text-right font-semibold">Sisa Tunggakan</th>
                  <th className="px-4 py-3 font-semibold">Keterlambatan</th>
                  <th className="px-4 py-3 text-right font-semibold no-print">Pengingat</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {filtered.slice(0, 50).map((a) => (
                  <tr key={a.student.id}>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900 dark:text-white">
                        {a.student.fullName}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {a.className} · WA: {a.student.guardianWhatsapp}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                      {a.unpaidPeriods.join(', ')}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">
                      <div>{formatRupiah(a.totalBilled)}</div>
                      <div className="text-[11px] text-emerald-700 dark:text-emerald-400">
                        Bayar: {formatRupiah(a.totalPaid)}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-bold tabular-nums text-rose-700 dark:text-rose-400">
                      {formatRupiah(a.totalArrear)}
                    </td>
                    <td className="px-4 py-3 tabular-nums">
                      {a.maxDaysLate > 0 ? `${a.maxDaysLate} hari` : 'Belum JT'}
                    </td>
                    <td className="px-4 py-3 text-right no-print">
                      <button
                        type="button"
                        onClick={() => setWaModalStudentId(a.student.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-emerald-700 whitespace-nowrap"
                      >
                        <MessageCircle className="h-3 w-3" />
                        Ingatkan WA
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {viewMode === 'UNIT' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {recapByUnit.map((r) => (
            <div
              key={r.unit.id}
              className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0E1C33]"
            >
              <div className="text-sm font-bold">{r.unit.name}</div>
              <div className="mt-2 font-mono text-lg font-bold text-rose-700 dark:text-rose-400">
                {formatRupiah(r.totalArrear)}
              </div>
              <div className="mt-1 text-xs text-slate-500">
                {r.studentsCount} {state.settings.studentTerm.toLowerCase()} memiliki sisa tagihan
              </div>
            </div>
          ))}
        </div>
      )}

      {viewMode === 'CLASS' && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0E1C33]">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#0B192E]">
              <tr>
                <th className="px-4 py-3 font-semibold">Kelas / Rombel</th>
                <th className="px-4 py-3 text-right font-semibold">Jumlah Menunggak</th>
                <th className="px-4 py-3 text-right font-semibold">Total Tunggakan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {recapByClass.map((r) => (
                <tr key={r.cls.id}>
                  <td className="px-4 py-3 font-semibold">{r.cls.name}</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">{r.studentsCount}</td>
                  <td className="px-4 py-3 text-right font-mono font-bold tabular-nums text-rose-700 dark:text-rose-400">
                    {formatRupiah(r.totalArrear)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {viewMode === 'LOGS' && (
        <div className="space-y-2.5">
          {state.waLogs.map((log) => (
            <div
              key={log.id}
              className="rounded-xl border border-slate-200 bg-white p-4 text-xs dark:border-slate-800 dark:bg-[#0E1C33]"
            >
              <div className="flex flex-wrap justify-between gap-2">
                <span className="font-semibold">
                  {log.studentName} ({log.guardianName} · {log.guardianWhatsapp})
                </span>
                <span className="text-slate-500">
                  {formatDateID(log.sentAt)} · oleh {log.sentBy} · Mode Link Demo
                </span>
              </div>
              <p className="mt-1.5 text-slate-600 dark:text-slate-300">{log.messagePreview}</p>
            </div>
          ))}
        </div>
      )}

      {/* Polite WA Reminder Preview Modal */}
      <Modal
        open={Boolean(waTarget)}
        title="Preview Pengingat Pembayaran WhatsApp"
        subtitle={
          waTarget
            ? `Penerima: ${waTarget.student.guardianName} (${waTarget.student.guardianWhatsapp})`
            : ''
        }
        onClose={() => setWaModalStudentId(null)}
      >
        {waTarget && (
          <div className="space-y-4 text-xs">
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-amber-900 dark:border-[#D4B77C]/30 dark:bg-[#D4B77C]/10 dark:text-[#E3CD9E]">
              Mode Demo: Sistem tidak mengirim pesan otomatis tanpa integrasi WhatsApp API aktif.
              Klik tombol di bawah untuk membuka WhatsApp secara manual dengan konfirmasi petugas.
            </div>
            <pre className="whitespace-pre-wrap rounded-xl border border-slate-200 bg-slate-50 p-4 font-sans text-xs leading-relaxed dark:border-slate-700 dark:bg-[#0B192E]">
              {waMessage}
            </pre>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setWaModalStudentId(null)}
                className="rounded-lg border border-slate-200 px-4 py-2 font-semibold dark:border-slate-700"
              >
                Batal
              </button>
              <a
                href={buildWhatsappUrl(waTarget.student.guardianWhatsapp, waMessage)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  logWaReminder({
                    studentId: waTarget.student.id,
                    templateKey: 'PENGINGAT_TUNGGAKAN',
                    messagePreview: waMessage,
                  });
                  setWaModalStudentId(null);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 font-semibold text-white hover:bg-emerald-700"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                Konfirmasi & Buka WhatsApp
              </a>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

/* ===================== 11. BEASISWA & KERINGANAN ===================== */
export const ScholarshipsPage: React.FC = () => {
  const { state, saveScholarship, toggleScholarshipActive, notify } = useFinance();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<Omit<ScholarshipRecord, 'id'>>({
    studentId: state.students[0]?.id || '',
    type: 'POTONGAN_NOMINAL',
    title: 'Keringanan SPP',
    discountMode: 'NOMINAL',
    value: 250000,
    fundingSource: 'POTONGAN_LEMBAGA',
    donorName: '',
    validFrom: '2026-07',
    validTo: '2027-06',
    isActive: true,
    notes: '',
  });

  const studentMap = useMemo(() => new Map(state.students.map((s) => [s.id, s])), [state.students]);

  const metrics = useMemo(() => {
    const activeInvs = state.invoices.filter((i) => i.status !== 'DIBATALKAN');
    const totalRelief = activeInvs.reduce((s, i) => s + i.discountAmount, 0);
    const totalSubsidyPledged = activeInvs.reduce((s, i) => s + i.subsidyAmount, 0);
    const totalDonorCashReceived = state.cashTransactions
      .filter(
        (t) =>
          t.status === 'TERVERIFIKASI' &&
          t.type === 'PEMASUKAN' &&
          t.category.toLowerCase().includes('subsidi')
      )
      .reduce((s, t) => s + t.amount, 0);
    return {
      totalRelief,
      institutionDiscount: Math.max(0, totalRelief - totalSubsidyPledged),
      totalSubsidyPledged,
      totalDonorCashReceived,
    };
  }, [state.invoices, state.cashTransactions]);

  return (
    <div>
      <PageHeader
        title="Beasiswa & Keringanan Biaya"
        subtitle="Pisahkan pencatatan diskon lembaga, subsidi yayasan/donatur, dan pembayaran siswa agar arus kas tidak terdistorsi."
        actions={
          <button
            type="button"
            onClick={() => setShowForm(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B192E] px-3.5 py-2 text-xs font-semibold text-white dark:bg-[#D4B77C] dark:text-[#0B192E]"
          >
            <Plus className="h-3.5 w-3.5" />
            Tambah Keringanan / Beasiswa
          </button>
        }
      />

      <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-4">
        <StatCard
          label="Total Keringanan Diberikan"
          value={formatRupiah(metrics.totalRelief)}
          sublabel="Pengurang tagihan (BUKAN uang masuk)"
          tone="gold"
        />
        <StatCard
          label="Potongan Langsung Lembaga"
          value={formatRupiah(metrics.institutionDiscount)}
          sublabel="Diskon prestasi / anak guru / sementara"
        />
        <StatCard
          label="Alokasi Subsidi Yayasan/Donatur"
          value={formatRupiah(metrics.totalSubsidyPledged)}
          sublabel="Tercatat terpisah dari kas masuk"
        />
        <StatCard
          label="Subsidi Donatur Benar-Benar Diterima"
          value={formatRupiah(metrics.totalDonorCashReceived)}
          sublabel="Masuk ke buku kas setelah dana cair"
          tone="emerald"
        />
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0E1C33]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#0B192E]">
              <tr>
                <th className="px-4 py-3 font-semibold">{state.settings.studentTerm}</th>
                <th className="px-4 py-3 font-semibold">Program & Jenis</th>
                <th className="px-4 py-3 font-semibold">Sumber Skema</th>
                <th className="px-4 py-3 text-right font-semibold">SPP Normal → Tagihan</th>
                <th className="px-4 py-3 font-semibold">Masa Berlaku</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 text-right font-semibold">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {state.scholarships.map((sc) => {
                const st = studentMap.get(sc.studentId);
                const normal = st?.monthlySppAmount || 0;
                const pot =
                  sc.type === 'BEASISWA_PENUH' || sc.type === 'PEMBEBASAN_BIAYA'
                    ? normal
                    : sc.discountMode === 'PERSEN'
                    ? Math.round((normal * sc.value) / 100)
                    : Math.min(normal, sc.value);
                const net = Math.max(0, normal - pot);
                return (
                  <tr key={sc.id}>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900 dark:text-white">
                        {st?.fullName || sc.studentId}
                      </div>
                      <div className="font-mono text-[11px] text-slate-500">NIS {st?.nis}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium">{sc.title}</div>
                      <div className="text-[11px] text-slate-500">
                        {sc.type.replace(/_/g, ' ')} ·{' '}
                        {sc.discountMode === 'PERSEN' ? `${sc.value}%` : formatRupiah(sc.value)}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div>{sc.fundingSource.replace(/_/g, ' ')}</div>
                      {sc.donorName && (
                        <div className="text-[11px] text-slate-500">{sc.donorName}</div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">
                      <div className="text-slate-500 line-through">{formatRupiah(normal)}</div>
                      <div className="font-bold text-emerald-700 dark:text-emerald-400">
                        Tagihan {formatRupiah(net)}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px]">
                      {sc.validFrom} s/d {sc.validTo}
                    </td>
                    <td className="px-4 py-3">
                      <StatusLabel status={sc.isActive ? 'AKTIF' : 'NONAKTIF'} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => toggleScholarshipActive(sc.id)}
                        className="text-xs font-semibold text-[#0B192E] hover:underline dark:text-[#E3CD9E]"
                      >
                        {sc.isActive ? 'Nonaktifkan' : 'Aktifkan'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={showForm}
        title="Tetapkan Beasiswa atau Keringanan Biaya"
        subtitle="Otomatis menyesuaikan tagihan SPP yang belum dibayar pada periode berlaku."
        onClose={() => setShowForm(false)}
        size="lg"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const res = saveScholarship(form);
            if (!res.ok) notify('error', 'Validasi Gagal', res.message);
            else setShowForm(false);
          }}
          className="space-y-3 text-xs"
        >
          <div>
            <label className="mb-1 block font-semibold">Pilih {state.settings.studentTerm}</label>
            <select
              value={form.studentId}
              onChange={(e) => setForm((f) => ({ ...f, studentId: e.target.value }))}
              className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
            >
              {state.students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nis} — {s.fullName} (SPP {formatRupiah(s.monthlySppAmount)})
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-semibold">Jenis Keringanan</label>
              <select
                value={form.type}
                onChange={(e) => {
                  const t = e.target.value as ScholarshipType;
                  setForm((f) => ({
                    ...f,
                    type: t,
                    discountMode:
                      t === 'BEASISWA_PENUH' || t === 'PEMBEBASAN_BIAYA' || t === 'POTONGAN_PERSEN'
                        ? 'PERSEN'
                        : f.discountMode,
                    value: t === 'BEASISWA_PENUH' || t === 'PEMBEBASAN_BIAYA' ? 100 : f.value,
                  }));
                }}
                className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
              >
                <option value="BEASISWA_PENUH">Beasiswa Penuh (100%)</option>
                <option value="BEASISWA_SEBAGIAN">Beasiswa Sebagian</option>
                <option value="POTONGAN_NOMINAL">Potongan Nominal (Rp)</option>
                <option value="POTONGAN_PERSEN">Potongan Persentase (%)</option>
                <option value="SUBSIDI_YAYASAN">Subsidi Yayasan</option>
                <option value="SUBSIDI_DONATUR">Subsidi Donatur</option>
                <option value="PEMBEBASAN_BIAYA">Pembebasan Biaya</option>
                <option value="KERINGANAN_SEMENTARA">Keringanan Sementara</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block font-semibold">Nama Program *</label>
              <input
                required
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold">Mode Potongan</label>
              <select
                value={form.discountMode}
                onChange={(e) =>
                  setForm((f) => ({ ...f, discountMode: e.target.value as 'NOMINAL' | 'PERSEN' }))
                }
                className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
              >
                <option value="NOMINAL">Nominal Rupiah (Rp)</option>
                <option value="PERSEN">Persentase (%)</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block font-semibold">
                Nilai ({form.discountMode === 'PERSEN' ? '%' : 'Rp'})
              </label>
              <input
                type="number"
                min={0}
                max={form.discountMode === 'PERSEN' ? 100 : undefined}
                value={form.value}
                onChange={(e) => setForm((f) => ({ ...f, value: Number(e.target.value) || 0 }))}
                className="h-9 w-full rounded-lg border border-slate-200 px-3 font-mono dark:border-slate-700 dark:bg-[#0B192E]"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold">Sumber Pencatatan</label>
              <select
                value={form.fundingSource}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    fundingSource: e.target.value as ScholarshipRecord['fundingSource'],
                  }))
                }
                className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
              >
                <option value="POTONGAN_LEMBAGA">Potongan Langsung Lembaga</option>
                <option value="SUBSIDI_YAYASAN">Subsidi Yayasan</option>
                <option value="SUBSIDI_DONATUR">Subsidi Donatur</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block font-semibold">Nama Donatur (Opsional)</label>
              <input
                value={form.donorName || ''}
                onChange={(e) => setForm((f) => ({ ...f, donorName: e.target.value }))}
                className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold">Berlaku Dari</label>
              <input
                type="month"
                value={form.validFrom}
                onChange={(e) => setForm((f) => ({ ...f, validFrom: e.target.value }))}
                className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold">Berlaku Sampai</label>
              <input
                type="month"
                value={form.validTo}
                onChange={(e) => setForm((f) => ({ ...f, validTo: e.target.value }))}
                className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-3">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 font-semibold dark:border-slate-700"
            >
              Batal
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#0B192E] px-4 py-2 font-semibold text-white dark:bg-[#D4B77C] dark:text-[#0B192E]"
            >
              Simpan Keringanan
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

/* ===================== 12. KUITANSI PEMBAYARAN ===================== */
export const ReceiptsPage: React.FC = () => {
  const { state } = useFinance();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<StudentPayment | null>(null);
  const pageSize = 15;

  const studentMap = useMemo(() => new Map(state.students.map((s) => [s.id, s])), [state.students]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.studentPayments.filter((p) => {
      const st = studentMap.get(p.studentId);
      if (!q) return true;
      return (
        p.receiptNumber.toLowerCase().includes(q) ||
        p.referenceNumber.toLowerCase().includes(q) ||
        (st?.fullName || '').toLowerCase().includes(q) ||
        (st?.nis || '').toLowerCase().includes(q)
      );
    });
  }, [state.studentPayments, search, studentMap]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div>
      <PageHeader
        title="Kuitansi Pembayaran Digital"
        subtitle="Preview, cetak, simpan PDF, unduh, dan bagikan ringkasan kuitansi resmi berwatermark DEMO melalui WhatsApp."
      />

      <div className="mb-4">
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Cari nomor kuitansi, referensi, atau nama siswa..."
            className="h-9 w-full rounded-lg border border-slate-200 bg-white pr-3 pl-9 text-xs dark:border-slate-700 dark:bg-[#0E1C33]"
          />
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0E1C33]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#0B192E]">
              <tr>
                <th className="px-4 py-3 font-semibold">No. Kuitansi</th>
                <th className="px-4 py-3 font-semibold">{state.settings.studentTerm}</th>
                <th className="px-4 py-3 font-semibold">Pembayaran & Periode</th>
                <th className="px-4 py-3 text-right font-semibold">Nominal</th>
                <th className="px-4 py-3 text-right font-semibold">Sisa</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 text-right font-semibold">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {paginated.map((p) => {
                const st = studentMap.get(p.studentId);
                return (
                  <tr key={p.id}>
                    <td className="px-4 py-3">
                      <div className="font-mono font-semibold">{p.receiptNumber}</div>
                      <div className="text-[11px] text-slate-500">
                        {formatDateID(p.paymentDate)} · {p.method.replace('_', ' ')}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-semibold">{st?.fullName || p.studentId}</td>
                    <td className="px-4 py-3">
                      {p.feeTypeName} ({p.periodLabel})
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                      {formatRupiah(p.amount)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">
                      {formatRupiah(p.remainingAfterPayment)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusLabel status={p.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setSelected(p)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] font-semibold hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
                      >
                        <Receipt className="h-3 w-3" />
                        Lihat & Cetak
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <Pagination
          page={page}
          totalPages={totalPages}
          totalItems={filtered.length}
          pageSize={pageSize}
          onPageChange={setPage}
        />
      </div>

      <ReceiptPreviewModal payment={selected} onClose={() => setSelected(null)} />
    </div>
  );
};
