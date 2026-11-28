import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  CheckCircle2,
  FileText,
  Landmark,
  Plus,
  Scale,
  Wallet,
  XCircle,
  Zap,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useFinance } from '../context/FinanceContext';
import {
  BudgetPlan,
  CashAccount,
  PaymentMethod,
  PayrollRecord,
  StaffMember,
} from '../types/finance';
import {
  formatDateID,
  formatPeriodLabel,
  formatRupiah,
  formatRupiahCompact,
  ROLE_MATRIX,
  todayISO,
} from '../utils/formatters';
import {
  EmptyState,
  Modal,
  PageHeader,
  Pagination,
  SalarySlipModal,
  StatCard,
  StatusLabel,
} from '../components/ui/Primitives';

/* ===================== 13. PEMASUKAN LEMBAGA ===================== */
export const IncomesPage: React.FC = () => {
  const { state, addManualIncome, addIncomeCategory, notify } = useFinance();
  const [catFilter, setCatFilter] = useState('ALL');
  const [sourceFilter, setSourceFilter] = useState<'ALL' | 'SPP_PAYMENT' | 'MANUAL_INCOME'>('ALL');
  const [page, setPage] = useState(1);
  const pageSize = 15;

  const [showAdd, setShowAdd] = useState(false);
  const [showAddCat, setShowAddCat] = useState(false);
  const [newCategory, setNewCategory] = useState('');
  const [form, setForm] = useState({
    date: todayISO(),
    category: 'Donasi',
    accountId: 'ACC-DONASI',
    unitId: '',
    amount: 0,
    description: '',
    counterparty: '',
    evidenceNote: '',
  });

  const accMap = useMemo(() => new Map(state.accounts.map((a) => [a.id, a.name])), [state.accounts]);

  const incomes = useMemo(() => {
    return state.cashTransactions.filter((tx) => {
      if (tx.type !== 'PEMASUKAN') return false;
      if (catFilter !== 'ALL' && tx.category !== catFilter) return false;
      if (sourceFilter !== 'ALL' && tx.sourceType !== sourceFilter) return false;
      return true;
    });
  }, [state.cashTransactions, catFilter, sourceFilter]);

  const verifiedTotal = useMemo(
    () =>
      incomes
        .filter((i) => i.status === 'TERVERIFIKASI')
        .reduce((s, i) => s + i.amount, 0),
    [incomes]
  );

  const sppLinkedTotal = useMemo(
    () =>
      incomes
        .filter((i) => i.status === 'TERVERIFIKASI' && i.sourceType === 'SPP_PAYMENT')
        .reduce((s, i) => s + i.amount, 0),
    [incomes]
  );

  const totalPages = Math.max(1, Math.ceil(incomes.length / pageSize));
  const paginated = incomes.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div>
      <PageHeader
        title="Pemasukan Lembaga"
        subtitle="Seluruh penerimaan kas & bank lembaga. Pembayaran SPP terhubung otomatis satu kali agar tidak terjadi pencatatan ganda."
        actions={
          <>
            <button
              type="button"
              onClick={() => setShowAddCat(true)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-[#0E1C33]"
            >
              + Kategori Pemasukan
            </button>
            <button
              type="button"
              onClick={() => setShowAdd(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B192E] px-3.5 py-2 text-xs font-semibold text-white dark:bg-[#D4B77C] dark:text-[#0B192E]"
            >
              <Plus className="h-3.5 w-3.5" />
              Catat Pemasukan Non-SPP
            </button>
          </>
        }
      />

      <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatCard
          label="Total Pemasukan Terfilter"
          value={formatRupiah(verifiedTotal)}
          tone="emerald"
        />
        <StatCard
          label="Pemasukan SPP (Otomatis dari Kasir)"
          value={formatRupiah(sppLinkedTotal)}
          sublabel="Terhubung langsung ke buku kas tanpa input ulang"
        />
        <StatCard
          label="Pemasukan Non-SPP (Donasi, BOS, Usaha)"
          value={formatRupiah(verifiedTotal - sppLinkedTotal)}
          tone="gold"
        />
      </div>

      <div className="mb-4 flex flex-wrap gap-2.5">
        <select
          value={catFilter}
          onChange={(e) => {
            setCatFilter(e.target.value);
            setPage(1);
          }}
          className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs dark:border-slate-700 dark:bg-[#0E1C33]"
        >
          <option value="ALL">Semua Kategori</option>
          {state.settings.incomeCategories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select
          value={sourceFilter}
          onChange={(e) => {
            setSourceFilter(e.target.value as typeof sourceFilter);
            setPage(1);
          }}
          className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs dark:border-slate-700 dark:bg-[#0E1C33]"
        >
          <option value="ALL">Semua Sumber</option>
          <option value="SPP_PAYMENT">Otomatis dari Pembayaran Siswa</option>
          <option value="MANUAL_INCOME">Input Manual Non-SPP</option>
        </select>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0E1C33]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#0B192E]">
              <tr>
                <th className="px-4 py-3 font-semibold">Tanggal & Referensi</th>
                <th className="px-4 py-3 font-semibold">Kategori & Sumber</th>
                <th className="px-4 py-3 font-semibold">Keterangan</th>
                <th className="px-4 py-3 font-semibold">Akun Tujuan</th>
                <th className="px-4 py-3 text-right font-semibold">Nominal</th>
                <th className="px-4 py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {paginated.map((tx) => (
                <tr key={tx.id}>
                  <td className="px-4 py-3">
                    <div className="font-mono text-[11px] font-semibold">{tx.referenceNumber}</div>
                    <div className="text-[11px] text-slate-500">{formatDateID(tx.date)}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-semibold">{tx.category}</div>
                    <div className="text-[11px] text-slate-500">
                      {tx.sourceType === 'SPP_PAYMENT'
                        ? 'Terhubung Pembayaran Siswa'
                        : tx.counterparty || 'Input Manual'}
                    </div>
                  </td>
                  <td className="px-4 py-3 max-w-xs">
                    <div className="truncate">{tx.description}</div>
                    {tx.evidenceNote && (
                      <div className="text-[11px] text-slate-500">Bukti: {tx.evidenceNote}</div>
                    )}
                  </td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                    {accMap.get(tx.accountId) || tx.accountId}
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                    {formatRupiah(tx.amount)}
                  </td>
                  <td className="px-4 py-3">
                    <StatusLabel status={tx.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pagination
          page={page}
          totalPages={totalPages}
          totalItems={incomes.length}
          pageSize={pageSize}
          onPageChange={setPage}
        />
      </div>

      <Modal
        open={showAdd}
        title="Catat Pemasukan Non-SPP"
        subtitle="Pembayaran SPP dicatat melalui menu Pembayaran Siswa untuk mencegah pencatatan ganda."
        onClose={() => setShowAdd(false)}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const res = addManualIncome(form);
            if (!res.ok) notify('error', 'Validasi Gagal', res.message);
            else {
              setShowAdd(false);
              setForm((f) => ({ ...f, amount: 0, description: '', counterparty: '', evidenceNote: '' }));
            }
          }}
          className="space-y-3 text-xs"
        >
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block font-semibold">Tanggal *</label>
              <input
                type="date"
                required
                value={form.date}
                onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
                className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold">Kategori Pemasukan *</label>
              <select
                value={form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
              >
                {state.settings.incomeCategories
                  .filter((c) => c !== 'SPP')
                  .map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block font-semibold">Nominal (Rp) *</label>
              <input
                type="number"
                min={1}
                required
                value={form.amount || ''}
                onChange={(e) => setForm((f) => ({ ...f, amount: Number(e.target.value) || 0 }))}
                className="h-9 w-full rounded-lg border border-slate-200 px-3 font-mono dark:border-slate-700 dark:bg-[#0B192E]"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold">Rekening / Kas Tujuan *</label>
              <select
                value={form.accountId}
                onChange={(e) => setForm((f) => ({ ...f, accountId: e.target.value }))}
                className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
              >
                {state.accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1 block font-semibold">Sumber Dana / Donatur *</label>
            <input
              required
              value={form.counterparty}
              onChange={(e) => setForm((f) => ({ ...f, counterparty: e.target.value }))}
              placeholder="Contoh: Dinas Pendidikan / Donatur Tetap / Koperasi"
              className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
            />
          </div>
          <div>
            <label className="mb-1 block font-semibold">Keterangan *</label>
            <textarea
              rows={2}
              required
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              className="w-full rounded-lg border border-slate-200 p-2.5 dark:border-slate-700 dark:bg-[#0B192E]"
            />
          </div>
          <div>
            <label className="mb-1 block font-semibold">Referensi Bukti Transaksi (Opsional)</label>
            <input
              value={form.evidenceNote}
              onChange={(e) => setForm((f) => ({ ...f, evidenceNote: e.target.value }))}
              placeholder="Nomor mutasi bank / nama berkas bukti transfer"
              className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
            />
          </div>
          <div className="flex justify-end gap-2 pt-3">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 font-semibold dark:border-slate-700"
            >
              Batal
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#0B192E] px-4 py-2 font-semibold text-white dark:bg-[#D4B77C] dark:text-[#0B192E]"
            >
              Simpan Pemasukan
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={showAddCat}
        title="Tambah Kategori Pemasukan"
        onClose={() => setShowAddCat(false)}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const res = addIncomeCategory(newCategory);
            if (!res.ok) notify('error', 'Gagal', res.message);
            else {
              setNewCategory('');
              setShowAddCat(false);
            }
          }}
          className="space-y-3 text-xs"
        >
          <input
            required
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value)}
            placeholder="Contoh: Wakaf Produktif / Sewa Aula"
            className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddCat(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 font-semibold dark:border-slate-700"
            >
              Batal
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#0B192E] px-4 py-2 font-semibold text-white dark:bg-[#D4B77C] dark:text-[#0B192E]"
            >
              Tambahkan
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

/* ===================== 14. PENGELUARAN LEMBAGA ===================== */
export const ExpensesPage: React.FC = () => {
  const { state, currentUser, addExpense, approveOrRejectExpense, notify } = useFinance();
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [catFilter, setCatFilter] = useState('ALL');
  const [showAdd, setShowAdd] = useState(false);

  const [form, setForm] = useState({
    date: todayISO(),
    category: 'Operasional Pendidikan',
    unitId: state.units[0]?.id || '',
    accountId: 'ACC-KAS',
    amount: 0,
    description: '',
    vendorName: '',
    evidenceNote: '',
  });

  const canApprove = ROLE_MATRIX[currentUser.role].canApproveExpense;
  const accMap = useMemo(() => new Map(state.accounts.map((a) => [a.id, a.name])), [state.accounts]);
  const unitMap = useMemo(() => new Map(state.units.map((u) => [u.id, u.code])), [state.units]);

  const filtered = useMemo(
    () =>
      state.expenses.filter((e) => {
        if (statusFilter !== 'ALL' && e.status !== statusFilter) return false;
        if (catFilter !== 'ALL' && e.category !== catFilter) return false;
        return true;
      }),
    [state.expenses, statusFilter, catFilter]
  );

  const pendingCount = state.expenses.filter((e) => e.status === 'MENUNGGU_PERSETUJUAN').length;
  const approvedSum = filtered
    .filter((e) => e.status === 'DIBAYAR')
    .reduce((s, e) => s + e.amount, 0);

  return (
    <div>
      <PageHeader
        title="Pengeluaran Lembaga"
        subtitle="Catat belanja operasional dengan alur persetujuan Pimpinan sebelum mengurangi saldo buku kas."
        actions={
          <button
            type="button"
            onClick={() => setShowAdd(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B192E] px-3.5 py-2 text-xs font-semibold text-white dark:bg-[#D4B77C] dark:text-[#0B192E]"
          >
            <Plus className="h-3.5 w-3.5" />
            {canApprove ? 'Catat Pengeluaran' : 'Ajukan Pengeluaran'}
          </button>
        }
      />

      <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatCard
          label="Total Pengeluaran Disetujui (Filter)"
          value={formatRupiah(approvedSum)}
          tone="crimson"
        />
        <StatCard
          label="Menunggu Persetujuan Pimpinan"
          value={`${pendingCount} pengajuan`}
          sublabel={
            canApprove
              ? 'Anda memiliki wewenang menyetujui atau menolak pengajuan.'
              : 'Ganti peran ke Pimpinan/Super Admin untuk menguji persetujuan.'
          }
          tone="gold"
        />
        <StatCard
          label="Total Item Pengeluaran"
          value={`${filtered.length} transaksi`}
        />
      </div>

      <div className="mb-4 flex flex-wrap gap-2.5">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs dark:border-slate-700 dark:bg-[#0E1C33]"
        >
          <option value="ALL">Semua Status</option>
          <option value="MENUNGGU_PERSETUJUAN">Menunggu Persetujuan</option>
          <option value="DIBAYAR">Disetujui & Dibayar</option>
          <option value="DITOLAK">Ditolak</option>
        </select>
        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs dark:border-slate-700 dark:bg-[#0E1C33]"
        >
          <option value="ALL">Semua Kategori</option>
          {state.settings.expenseCategories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0E1C33]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#0B192E]">
              <tr>
                <th className="px-4 py-3 font-semibold">Tanggal & Ref</th>
                <th className="px-4 py-3 font-semibold">Kategori & Unit</th>
                <th className="px-4 py-3 font-semibold">Keterangan & Sumber Kas</th>
                <th className="px-4 py-3 text-right font-semibold">Nominal</th>
                <th className="px-4 py-3 font-semibold">Persetujuan</th>
                <th className="px-4 py-3 text-right font-semibold">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {filtered.map((exp) => (
                <tr key={exp.id}>
                  <td className="px-4 py-3">
                    <div className="font-mono text-[11px] font-semibold">{exp.referenceNumber}</div>
                    <div className="text-[11px] text-slate-500">{formatDateID(exp.date)}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-semibold">{exp.category}</div>
                    <div className="text-[11px] text-slate-500">
                      Unit {unitMap.get(exp.unitId) || '-'} · {exp.vendorName || '-'}
                    </div>
                  </td>
                  <td className="px-4 py-3 max-w-xs">
                    <div>{exp.description}</div>
                    <div className="text-[11px] text-slate-500">
                      Kas: {accMap.get(exp.accountId)} · Diajukan: {exp.requestedBy}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-bold tabular-nums text-rose-700 dark:text-rose-400">
                    {formatRupiah(exp.amount)}
                  </td>
                  <td className="px-4 py-3">
                    <StatusLabel status={exp.status} />
                    {exp.approvedBy && (
                      <div className="text-[11px] text-slate-500">oleh {exp.approvedBy}</div>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {exp.status === 'MENUNGGU_PERSETUJUAN' && canApprove && (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            const res = approveOrRejectExpense(exp.id, true);
                            if (!res.ok) notify('error', 'Gagal Menyetujui', res.message);
                          }}
                          className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700"
                        >
                          <CheckCircle2 className="h-3 w-3" />
                          Setujui
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const res = approveOrRejectExpense(exp.id, false, 'Ditunda periode berikutnya');
                            if (!res.ok) notify('error', 'Gagal', res.message);
                          }}
                          className="inline-flex items-center gap-1 rounded-md border border-rose-200 px-2.5 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-400"
                        >
                          <XCircle className="h-3 w-3" />
                          Tolak
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={showAdd}
        title={canApprove ? 'Catat Pengeluaran Lembaga' : 'Ajukan Pengeluaran Baru'}
        subtitle={
          canApprove
            ? 'Sebagai Pimpinan/Super Admin, pengeluaran langsung disetujui & mengurangi saldo kas.'
            : 'Pengeluaran akan berstatus Menunggu Persetujuan Pimpinan sebelum mengurangi kas.'
        }
        onClose={() => setShowAdd(false)}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const res = addExpense(form);
            if (!res.ok) notify('error', 'Validasi Gagal', res.message);
            else {
              setShowAdd(false);
              setForm((f) => ({ ...f, amount: 0, description: '', vendorName: '', evidenceNote: '' }));
            }
          }}
          className="space-y-3 text-xs"
        >
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block font-semibold">Tanggal *</label>
              <input
                type="date"
                required
                value={form.date}
                onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
                className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold">Kategori Pengeluaran *</label>
              <select
                value={form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
              >
                {state.settings.expenseCategories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block font-semibold">Unit Pendidikan</label>
              <select
                value={form.unitId}
                onChange={(e) => setForm((f) => ({ ...f, unitId: e.target.value }))}
                className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
              >
                {state.units.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block font-semibold">Sumber Kas / Bank *</label>
              <select
                value={form.accountId}
                onChange={(e) => setForm((f) => ({ ...f, accountId: e.target.value }))}
                className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
              >
                {state.accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block font-semibold">Nominal (Rp) *</label>
              <input
                type="number"
                min={1}
                required
                value={form.amount || ''}
                onChange={(e) => setForm((f) => ({ ...f, amount: Number(e.target.value) || 0 }))}
                className="h-9 w-full rounded-lg border border-slate-200 px-3 font-mono dark:border-slate-700 dark:bg-[#0B192E]"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold">Vendor / Penerima</label>
              <input
                value={form.vendorName}
                onChange={(e) => setForm((f) => ({ ...f, vendorName: e.target.value }))}
                placeholder="Nama toko / penyedia"
                className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block font-semibold">Keterangan Pengeluaran *</label>
            <textarea
              rows={2}
              required
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              className="w-full rounded-lg border border-slate-200 p-2.5 dark:border-slate-700 dark:bg-[#0B192E]"
            />
          </div>
          <div>
            <label className="mb-1 block font-semibold">Bukti / Nota Pembayaran</label>
            <input
              value={form.evidenceNote}
              onChange={(e) => setForm((f) => ({ ...f, evidenceNote: e.target.value }))}
              placeholder="Contoh: Nota-ATK-2811.pdf"
              className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
            />
          </div>
          <div className="flex justify-end gap-2 pt-3">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 font-semibold dark:border-slate-700"
            >
              Batal
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#0B192E] px-4 py-2 font-semibold text-white dark:bg-[#D4B77C] dark:text-[#0B192E]"
            >
              Simpan Pengeluaran
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

/* ===================== 15. KAS & BANK ===================== */
export const CashAccountsPage: React.FC = () => {
  const { state, accountBalances, saveCashAccount, reconcileAccount, notify } = useFinance();
  const [selectedAccId, setSelectedAccId] = useState<string>(state.accounts[0]?.id || 'ACC-KAS');
  const [showAdd, setShowAdd] = useState(false);
  const [reconAcc, setReconAcc] = useState<CashAccount | null>(null);
  const [reconAmount, setReconAmount] = useState<number>(0);

  const [form, setForm] = useState<Omit<CashAccount, 'id'>>({
    code: '1105',
    name: '',
    accountType: 'BANK_OPERASIONAL',
    bankName: '',
    accountNumber: '',
    accountHolder: state.settings.name,
    openingBalance: 0,
    isActive: true,
  });

  const totalAll = Object.values(accountBalances).reduce((s, v) => s + v, 0);

  const ledgerRows = useMemo(() => {
    return state.cashTransactions
      .filter((t) => t.accountId === selectedAccId)
      .slice(0, 60);
  }, [state.cashTransactions, selectedAccId]);

  const selectedAcc = state.accounts.find((a) => a.id === selectedAccId);

  return (
    <div>
      <PageHeader
        title="Manajemen Kas & Bank"
        subtitle="Seluruh saldo dihitung secara akurat dari saldo awal ditambah transaksi kas terverifikasi."
        actions={
          <button
            type="button"
            onClick={() => setShowAdd(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B192E] px-3.5 py-2 text-xs font-semibold text-white dark:bg-[#D4B77C] dark:text-[#0B192E]"
          >
            <Plus className="h-3.5 w-3.5" />
            Tambah Akun Kas / Bank
          </button>
        }
      />

      <div className="mb-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        {state.accounts.map((acc) => {
          const bal = accountBalances[acc.id] || 0;
          const active = acc.id === selectedAccId;
          return (
            <div
              key={acc.id}
              onClick={() => setSelectedAccId(acc.id)}
              className={`cursor-pointer rounded-xl border p-4 transition ${
                active
                  ? 'border-[#0B192E] bg-[#0B192E] text-white dark:border-[#D4B77C] dark:bg-[#132542]'
                  : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-[#0E1C33]'
              }`}
            >
              <div className="flex items-center justify-between text-xs">
                <span className={active ? 'text-[#E3CD9E] font-semibold' : 'text-slate-500'}>
                  {acc.code} · {acc.accountType.replace(/_/g, ' ')}
                </span>
                <Landmark className="h-3.5 w-3.5 opacity-60" />
              </div>
              <div className="mt-1.5 text-sm font-bold">{acc.name}</div>
              {acc.accountNumber && (
                <div className={`mt-0.5 font-mono text-[11px] ${active ? 'text-slate-300' : 'text-slate-500'}`}>
                  No. Rek {acc.accountNumber}
                </div>
              )}
              <div className="mt-3 font-mono text-lg font-bold tabular-nums">
                {formatRupiah(bal)}
              </div>
              <div className="mt-2 flex items-center justify-between text-[11px]">
                <span className={active ? 'text-slate-300' : 'text-slate-500'}>
                  Saldo Awal {formatRupiahCompact(acc.openingBalance)}
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setReconAcc(acc);
                    setReconAmount(bal);
                  }}
                  className={`inline-flex items-center gap-1 font-semibold underline ${
                    active ? 'text-[#E3CD9E]' : 'text-[#0B192E] dark:text-[#E3CD9E]'
                  }`}
                >
                  <Scale className="h-3 w-3" />
                  Rekonsiliasi
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Ledger Book for Selected Account */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0E1C33]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
          <div>
            <h2 className="text-sm font-bold">Buku Kas: {selectedAcc?.name}</h2>
            <p className="text-xs text-slate-500">
              Total Gabungan Seluruh Akun Lembaga: <strong>{formatRupiah(totalAll)}</strong>
              {selectedAcc?.lastReconciledDate &&
                ` · Rekonsiliasi terakhir ${formatDateID(selectedAcc.lastReconciledDate)}`}
            </p>
          </div>
          <div className="font-mono text-sm font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
            Saldo Buku: {formatRupiah(accountBalances[selectedAccId] || 0)}
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#0B192E]">
              <tr>
                <th className="px-4 py-3 font-semibold">Tanggal & Ref</th>
                <th className="px-4 py-3 font-semibold">Jenis & Kategori</th>
                <th className="px-4 py-3 font-semibold">Keterangan</th>
                <th className="px-4 py-3 text-right font-semibold">Debit (Masuk)</th>
                <th className="px-4 py-3 text-right font-semibold">Kredit (Keluar)</th>
                <th className="px-4 py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {ledgerRows.map((tx) => {
                const isIn = tx.type === 'PEMASUKAN' || tx.type === 'TRANSFER_MASUK';
                return (
                  <tr key={tx.id}>
                    <td className="px-4 py-2.5">
                      <div className="font-mono text-[11px] font-semibold">{tx.referenceNumber}</div>
                      <div className="text-[11px] text-slate-500">{formatDateID(tx.date)}</div>
                    </td>
                    <td className="px-4 py-2.5">
                      <div className="font-medium">{tx.category}</div>
                      <div className="text-[11px] text-slate-500">{tx.type.replace('_', ' ')}</div>
                    </td>
                    <td className="px-4 py-2.5 max-w-sm truncate">{tx.description}</td>
                    <td className="px-4 py-2.5 text-right font-mono font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                      {isIn ? formatRupiah(tx.amount) : '-'}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono font-semibold tabular-nums text-rose-700 dark:text-rose-400">
                      {!isIn ? formatRupiah(tx.amount) : '-'}
                    </td>
                    <td className="px-4 py-2.5">
                      <StatusLabel status={tx.status} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Account Modal */}
      <Modal open={showAdd} title="Tambah Akun Kas / Bank" onClose={() => setShowAdd(false)}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const res = saveCashAccount(form);
            if (!res.ok) notify('error', 'Gagal', res.message);
            else setShowAdd(false);
          }}
          className="space-y-3 text-xs"
        >
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block font-semibold">Kode Akun *</label>
              <input
                required
                value={form.code}
                onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))}
                className="h-9 w-full rounded-lg border border-slate-200 px-3 font-mono dark:border-slate-700 dark:bg-[#0B192E]"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold">Tipe Akun</label>
              <select
                value={form.accountType}
                onChange={(e) =>
                  setForm((f) => ({ ...f, accountType: e.target.value as CashAccount['accountType'] }))
                }
                className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
              >
                <option value="KAS_TUNAI">Kas Tunai</option>
                <option value="BANK_OPERASIONAL">Bank Operasional</option>
                <option value="BANK_PEMBANGUNAN">Rekening Pembangunan</option>
                <option value="BANK_DONASI">Rekening Donasi</option>
                <option value="LAINNYA">Rekening Lainnya</option>
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1 block font-semibold">Nama Akun *</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="Contoh: BRI — Rekening Unit Usaha"
              className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block font-semibold">Nomor Rekening</label>
              <input
                value={form.accountNumber || ''}
                onChange={(e) => setForm((f) => ({ ...f, accountNumber: e.target.value }))}
                className="h-9 w-full rounded-lg border border-slate-200 px-3 font-mono dark:border-slate-700 dark:bg-[#0B192E]"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold">Saldo Awal (Rp)</label>
              <input
                type="number"
                min={0}
                value={form.openingBalance}
                onChange={(e) =>
                  setForm((f) => ({ ...f, openingBalance: Number(e.target.value) || 0 }))
                }
                className="h-9 w-full rounded-lg border border-slate-200 px-3 font-mono dark:border-slate-700 dark:bg-[#0B192E]"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-3">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 font-semibold dark:border-slate-700"
            >
              Batal
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#0B192E] px-4 py-2 font-semibold text-white dark:bg-[#D4B77C] dark:text-[#0B192E]"
            >
              Simpan Akun
            </button>
          </div>
        </form>
      </Modal>

      {/* Simple Reconciliation Modal */}
      <Modal
        open={Boolean(reconAcc)}
        title="Rekonsiliasi Sederhana Kas / Bank"
        subtitle={reconAcc?.name}
        onClose={() => setReconAcc(null)}
      >
        {reconAcc && (
          <div className="space-y-4 text-xs">
            <div className="rounded-lg bg-slate-50 p-3 dark:bg-[#0B192E]">
              <div className="text-slate-500">Saldo Tercatat di Sistem (Buku Kas)</div>
              <div className="mt-1 font-mono text-base font-bold">
                {formatRupiah(accountBalances[reconAcc.id] || 0)}
              </div>
            </div>
            <div>
              <label className="mb-1 block font-semibold">
                Saldo Fisik Tunai / Rekening Koran Bank Saat Ini (Rp)
              </label>
              <input
                type="number"
                min={0}
                value={reconAmount}
                onChange={(e) => setReconAmount(Number(e.target.value) || 0)}
                className="h-9 w-full rounded-lg border border-slate-200 px-3 font-mono dark:border-slate-700 dark:bg-[#0B192E]"
              />
            </div>
            <div className="text-xs">
              Selisih:{' '}
              <span className="font-mono font-bold">
                {formatRupiah(reconAmount - (accountBalances[reconAcc.id] || 0))}
              </span>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReconAcc(null)}
                className="rounded-lg border border-slate-200 px-4 py-2 font-semibold dark:border-slate-700"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  reconcileAccount(reconAcc.id, reconAmount);
                  setReconAcc(null);
                }}
                className="rounded-lg bg-[#0B192E] px-4 py-2 font-semibold text-white dark:bg-[#D4B77C] dark:text-[#0B192E]"
              >
                Simpan Hasil Rekonsiliasi
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

/* ===================== 16. TRANSFER ANTAR KAS ===================== */
export const TransfersPage: React.FC = () => {
  const { state, accountBalances, createInternalTransfer, notify } = useFinance();
  const [form, setForm] = useState({
    date: todayISO(),
    fromAccountId: state.accounts[1]?.id || 'ACC-BSI',
    toAccountId: state.accounts[0]?.id || 'ACC-KAS',
    amount: 0,
    description: '',
  });

  const accMap = useMemo(() => new Map(state.accounts.map((a) => [a.id, a.name])), [state.accounts]);

  return (
    <div>
      <PageHeader
        title="Transfer Antar Kas & Bank"
        subtitle="Pindahkan saldo antar akun internal lembaga. Transfer antar kas TIDAK dihitung sebagai pemasukan atau pengeluaran eksternal."
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-5 dark:border-slate-800 dark:bg-[#0E1C33]">
          <h2 className="text-sm font-bold">Buat Transfer Internal Baru</h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const res = createInternalTransfer(form);
              if (!res.ok) notify('error', 'Transfer Gagal', res.message);
              else setForm((f) => ({ ...f, amount: 0, description: '' }));
            }}
            className="mt-4 space-y-3 text-xs"
          >
            <div>
              <label className="mb-1 block font-semibold">Tanggal Transfer</label>
              <input
                type="date"
                required
                value={form.date}
                onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
                className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold">Dari Akun Sumber</label>
              <select
                value={form.fromAccountId}
                onChange={(e) => setForm((f) => ({ ...f, fromAccountId: e.target.value }))}
                className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
              >
                {state.accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} ({formatRupiah(accountBalances[a.id] || 0)})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block font-semibold">Ke Akun Tujuan</label>
              <select
                value={form.toAccountId}
                onChange={(e) => setForm((f) => ({ ...f, toAccountId: e.target.value }))}
                className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
              >
                {state.accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} ({formatRupiah(accountBalances[a.id] || 0)})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block font-semibold">Nominal Transfer (Rp) *</label>
              <input
                type="number"
                min={1}
                required
                value={form.amount || ''}
                onChange={(e) => setForm((f) => ({ ...f, amount: Number(e.target.value) || 0 }))}
                className="h-9 w-full rounded-lg border border-slate-200 px-3 font-mono dark:border-slate-700 dark:bg-[#0B192E]"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold">Keterangan</label>
              <input
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                placeholder="Contoh: Setoran tunai SPP ke bank operasional"
                className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
              />
            </div>
            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#0B192E] py-2.5 font-semibold text-white hover:bg-[#132542] dark:bg-[#D4B77C] dark:text-[#0B192E]"
            >
              <ArrowLeftRight className="h-3.5 w-3.5" />
              Proses Transfer Antar Kas
            </button>
          </form>
        </div>

        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white lg:col-span-7 dark:border-slate-800 dark:bg-[#0E1C33]">
          <div className="border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
            <h2 className="text-sm font-bold">Riwayat Transfer Internal</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#0B192E]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Tanggal & Ref</th>
                  <th className="px-4 py-3 font-semibold">Dari → Ke</th>
                  <th className="px-4 py-3 text-right font-semibold">Nominal</th>
                  <th className="px-4 py-3 font-semibold">Petugas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {state.transfers.map((tr) => (
                  <tr key={tr.id}>
                    <td className="px-4 py-3">
                      <div className="font-mono text-[11px] font-semibold">{tr.referenceNumber}</div>
                      <div className="text-[11px] text-slate-500">{formatDateID(tr.date)}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold">
                        {accMap.get(tr.fromAccountId)} → {accMap.get(tr.toAccountId)}
                      </div>
                      <div className="text-[11px] text-slate-500">{tr.description}</div>
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-bold tabular-nums">
                      {formatRupiah(tr.amount)}
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                      {tr.createdBy}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ===================== 17. PENGGAJIAN & UJRAH ===================== */
export const PayrollPage: React.FC = () => {
  const { state, currentUser, generateMonthlyPayroll, payPayroll, notify } = useFinance();
  const { settings } = state;
  const term = settings.payrollTerm;

  const [period, setPeriod] = useState('2026-11');
  const [payModal, setPayModal] = useState<PayrollRecord | null>(null);
  const [slipModal, setSlipModal] = useState<{ pr: PayrollRecord; st: StaffMember } | null>(null);
  const [payAmount, setPayAmount] = useState<number>(0);
  const [payAccountId, setPayAccountId] = useState('ACC-BSI');
  const [payMethod, setPayMethod] = useState<PaymentMethod>('TRANSFER_BANK');
  const [payNotes, setPayNotes] = useState('');

  if (!ROLE_MATRIX[currentUser.role].canViewPayroll) {
    return (
      <EmptyState
        title={`Akses ${term} Terbatas`}
        description="Data penggajian bersifat rahasia dan hanya dapat diakses oleh Pimpinan, Bendahara, Auditor, dan Super Admin."
      />
    );
  }

  const canManage = ROLE_MATRIX[currentUser.role].canManagePayroll;
  const staffMap = useMemo(() => new Map(state.staff.map((s) => [s.id, s])), [state.staff]);
  const unitMap = useMemo(() => new Map(state.units.map((u) => [u.id, u.code])), [state.units]);

  const rows = useMemo(
    () => state.payrolls.filter((p) => p.period === period),
    [state.payrolls, period]
  );

  const totalObligation = rows.reduce((s, r) => s + r.netSalary, 0);
  const totalPaid = rows.reduce((s, r) => s + r.paidAmount, 0);
  const totalRemaining = Math.max(0, totalObligation - totalPaid);

  return (
    <div>
      <PageHeader
        title={`Penggajian & ${term} Guru / Karyawan`}
        subtitle={`Mendukung pembayaran penuh maupun pembayaran sebagian. Hanya nominal yang benar-benar dibayarkan yang dicatat sebagai pengeluaran kas.`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="month"
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
              className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs dark:border-slate-700 dark:bg-[#0E1C33]"
            />
            {canManage && (
              <button
                type="button"
                onClick={() => generateMonthlyPayroll(period)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B192E] px-3.5 py-2 text-xs font-semibold text-white dark:bg-[#D4B77C] dark:text-[#0B192E]"
              >
                <Zap className="h-3.5 w-3.5" />
                Generate {term} {formatPeriodLabel(period)}
              </button>
            )}
          </div>
        }
      />

      <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatCard
          label={`Total Kewajiban ${term} (${formatPeriodLabel(period)})`}
          value={formatRupiah(totalObligation)}
          sublabel={`${rows.length} pegawai pada daftar periode ini`}
        />
        <StatCard
          label="Sudah Dibayarkan (Masuk Pengeluaran Kas)"
          value={formatRupiah(totalPaid)}
          tone="emerald"
        />
        <StatCard
          label={`Sisa Kewajiban ${term}`}
          value={formatRupiah(totalRemaining)}
          tone={totalRemaining > 0 ? 'gold' : 'emerald'}
        />
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0E1C33]">
        {rows.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title={`Belum Ada Daftar ${term} untuk ${formatPeriodLabel(period)}`}
              description={`Klik tombol "Generate ${term}" di atas untuk menerbitkan daftar ${term.toLowerCase()} bulanan bagi seluruh guru & karyawan aktif.`}
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#0B192E]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Pegawai & Jabatan</th>
                  <th className="px-4 py-3 text-right font-semibold">{term} Bersih</th>
                  <th className="px-4 py-3 text-right font-semibold">Sudah Dibayar</th>
                  <th className="px-4 py-3 text-right font-semibold">Sisa Kewajiban</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 text-right font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {rows.map((pr) => {
                  const st = staffMap.get(pr.staffId);
                  const rem = Math.max(0, pr.netSalary - pr.paidAmount);
                  return (
                    <tr key={pr.id}>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {st?.fullName || pr.staffId}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {st?.position} · {unitMap.get(pr.unitId)} · {st?.bankName} {st?.bankAccountNumber}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums">
                        {formatRupiah(pr.netSalary)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                        {formatRupiah(pr.paidAmount)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-bold tabular-nums text-amber-700 dark:text-[#E3CD9E]">
                        {formatRupiah(rem)}
                      </td>
                      <td className="px-4 py-3">
                        <StatusLabel status={pr.status} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          {st && (
                            <button
                              type="button"
                              onClick={() => setSlipModal({ pr, st })}
                              className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-[11px] font-semibold hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
                            >
                              <FileText className="h-3 w-3" />
                              Slip
                            </button>
                          )}
                          {canManage && rem > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                setPayModal(pr);
                                setPayAmount(rem);
                                setPayNotes('');
                              }}
                              className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700"
                            >
                              <Wallet className="h-3 w-3" />
                              Bayar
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
        )}
      </div>

      {/* Pay Partial or Full Payroll Modal */}
      <Modal
        open={Boolean(payModal)}
        title={`Pembayaran ${term} — ${payModal ? staffMap.get(payModal.staffId)?.fullName : ''}`}
        subtitle={payModal ? `Periode ${payModal.periodLabel} · Sisa kewajiban ${formatRupiah(Math.max(0, payModal.netSalary - payModal.paidAmount))}` : ''}
        onClose={() => setPayModal(null)}
      >
        {payModal && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const res = payPayroll({
                payrollId: payModal.id,
                amount: payAmount,
                accountId: payAccountId,
                method: payMethod,
                paymentDate: todayISO(),
                notes: payNotes,
              });
              if (!res.ok) notify('error', 'Pembayaran Gagal', res.message);
              else setPayModal(null);
            }}
            className="space-y-3 text-xs"
          >
            <div>
              <label className="mb-1 block font-semibold">
                Nominal Dibayarkan Sekarang (Rp) — Boleh Sebagian *
              </label>
              <input
                type="number"
                min={1}
                max={Math.max(0, payModal.netSalary - payModal.paidAmount)}
                required
                value={payAmount}
                onChange={(e) => setPayAmount(Number(e.target.value) || 0)}
                className="h-9 w-full rounded-lg border border-slate-200 px-3 font-mono dark:border-slate-700 dark:bg-[#0B192E]"
              />
              <div className="mt-1 text-[11px] text-slate-500">
                Sisa kewajiban setelah pembayaran ini:{' '}
                <strong>
                  {formatRupiah(Math.max(0, payModal.netSalary - payModal.paidAmount - payAmount))}
                </strong>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block font-semibold">Sumber Kas / Bank</label>
                <select
                  value={payAccountId}
                  onChange={(e) => setPayAccountId(e.target.value)}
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
                <label className="mb-1 block font-semibold">Metode</label>
                <select
                  value={payMethod}
                  onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}
                  className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
                >
                  <option value="TRANSFER_BANK">Transfer Bank</option>
                  <option value="TUNAI">Tunai</option>
                </select>
              </div>
            </div>
            <div>
              <label className="mb-1 block font-semibold">Catatan (Opsional)</label>
              <input
                value={payNotes}
                onChange={(e) => setPayNotes(e.target.value)}
                placeholder="Contoh: Pembayaran tahap 2 / pelunasan"
                className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
              />
            </div>
            <div className="flex justify-end gap-2 pt-3">
              <button
                type="button"
                onClick={() => setPayModal(null)}
                className="rounded-lg border border-slate-200 px-4 py-2 font-semibold dark:border-slate-700"
              >
                Batal
              </button>
              <button
                type="submit"
                className="rounded-lg bg-emerald-600 px-4 py-2 font-semibold text-white hover:bg-emerald-700"
              >
                Bayar & Catat Pengeluaran Kas
              </button>
            </div>
          </form>
        )}
      </Modal>

      <SalarySlipModal
        payroll={slipModal?.pr || null}
        staff={slipModal?.st || null}
        onClose={() => setSlipModal(null)}
      />
    </div>
  );
};

/* ===================== 18. ANGGARAN LEMBAGA ===================== */
export const BudgetsPage: React.FC = () => {
  const { state, saveBudgetPlan, notify } = useFinance();
  const [period, setPeriod] = useState('2026-11');
  const [showAdd, setShowAdd] = useState(false);

  const [form, setForm] = useState<Omit<BudgetPlan, 'id'>>({
    academicYearId: 'AY-2026',
    periodType: 'BULANAN',
    period: '2026-11',
    unitId: 'ALL',
    category: 'Operasional Pendidikan',
    budgetType: 'PENGELUARAN',
    plannedAmount: 10000000,
    notes: '',
  });

  const rows = useMemo(() => {
    const plans = state.budgets.filter((b) => b.period === period);
    return plans.map((b) => {
      const actual = state.cashTransactions
        .filter(
          (tx) =>
            tx.status === 'TERVERIFIKASI' &&
            tx.type === b.budgetType &&
            tx.date.startsWith(period) &&
            tx.category === b.category &&
            (b.unitId === 'ALL' || !tx.unitId || tx.unitId === b.unitId)
        )
        .reduce((s, t) => s + t.amount, 0);
      const remaining = b.plannedAmount - actual;
      const pct = b.plannedAmount > 0 ? Math.round((actual / b.plannedAmount) * 100) : 0;
      return { plan: b, actual, remaining, pct, over: actual > b.plannedAmount };
    });
  }, [state.budgets, state.cashTransactions, period]);

  const totalPlan = rows.reduce((s, r) => s + r.plan.plannedAmount, 0);
  const totalActual = rows.reduce((s, r) => s + r.actual, 0);
  const overCount = rows.filter((r) => r.over).length;

  return (
    <div>
      <PageHeader
        title="Anggaran & Realisasi Lembaga"
        subtitle="Rencanakan plafon anggaran bulanan/tahunan dan pantau realisasi otomatis dari transaksi kas terverifikasi."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="month"
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
              className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs dark:border-slate-700 dark:bg-[#0E1C33]"
            />
            <button
              type="button"
              onClick={() => {
                setForm((f) => ({ ...f, period }));
                setShowAdd(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B192E] px-3.5 py-2 text-xs font-semibold text-white dark:bg-[#D4B77C] dark:text-[#0B192E]"
            >
              <Plus className="h-3.5 w-3.5" />
              Tetapkan Anggaran
            </button>
          </div>
        }
      />

      <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-4">
        <StatCard label="Total Plafon Anggaran" value={formatRupiah(totalPlan)} />
        <StatCard label="Total Realisasi Aktual" value={formatRupiah(totalActual)} tone="emerald" />
        <StatCard
          label="Sisa Anggaran"
          value={formatRupiah(totalPlan - totalActual)}
          tone={totalPlan >= totalActual ? 'default' : 'crimson'}
        />
        <StatCard
          label="Peringatan Over-Budget"
          value={`${overCount} pos terlampaui`}
          tone={overCount > 0 ? 'crimson' : 'emerald'}
        />
      </div>

      {/* Comparison Chart */}
      {rows.length > 0 && (
        <div className="mb-5 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0E1C33]">
          <h2 className="mb-3 text-sm font-bold">
            Grafik Anggaran vs Realisasi ({formatPeriodLabel(period)})
          </h2>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={rows.map((r) => ({
                  kategori: r.plan.category.slice(0, 18),
                  anggaran: r.plan.plannedAmount,
                  realisasi: r.actual,
                }))}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
                <XAxis dataKey="kategori" tick={{ fontSize: 11 }} />
                <YAxis tickFormatter={(v) => formatRupiahCompact(Number(v))} tick={{ fontSize: 11 }} width={76} />
                <Tooltip formatter={(v) => formatRupiah(Number(v))} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="anggaran" name="Anggaran" fill="#D4B77C" radius={[4, 4, 0, 0]} />
                <Bar dataKey="realisasi" name="Realisasi" fill="#059669" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Detailed Budget Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0E1C33]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#0B192E]">
              <tr>
                <th className="px-4 py-3 font-semibold">Kategori Anggaran</th>
                <th className="px-4 py-3 text-right font-semibold">Plafon</th>
                <th className="px-4 py-3 text-right font-semibold">Realisasi</th>
                <th className="px-4 py-3 text-right font-semibold">Sisa</th>
                <th className="px-4 py-3 font-semibold">Penggunaan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {rows.map(({ plan, actual, remaining, pct, over }) => (
                <tr key={plan.id}>
                  <td className="px-4 py-3">
                    <div className="font-semibold text-slate-900 dark:text-white">
                      {plan.category}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {plan.unitId === 'ALL'
                        ? 'Seluruh Lembaga'
                        : state.units.find((u) => u.id === plan.unitId)?.name}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">
                    {formatRupiah(plan.plannedAmount)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums">
                    {formatRupiah(actual)}
                  </td>
                  <td
                    className={`px-4 py-3 text-right font-mono font-bold tabular-nums ${
                      over ? 'text-rose-700 dark:text-rose-400' : 'text-emerald-700 dark:text-emerald-400'
                    }`}
                  >
                    {formatRupiah(remaining)}
                  </td>
                  <td className="px-4 py-3 min-w-[180px]">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className={`font-semibold tabular-nums ${over ? 'text-rose-600' : ''}`}>
                        {pct}% {over ? '· Anggaran Terlampaui' : ''}
                      </span>
                    </div>
                    <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className={`h-full rounded-full ${
                          over ? 'bg-rose-600' : pct > 85 ? 'bg-amber-500' : 'bg-emerald-600'
                        }`}
                        style={{ width: `${Math.min(100, pct)}%` }}
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={showAdd} title="Tetapkan Pos Anggaran" onClose={() => setShowAdd(false)}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const res = saveBudgetPlan(form);
            if (!res.ok) notify('error', 'Gagal', res.message);
            else setShowAdd(false);
          }}
          className="space-y-3 text-xs"
        >
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block font-semibold">Periode (YYYY-MM)</label>
              <input
                type="month"
                required
                value={form.period}
                onChange={(e) => setForm((f) => ({ ...f, period: e.target.value }))}
                className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold">Unit Pendidikan</label>
              <select
                value={form.unitId}
                onChange={(e) => setForm((f) => ({ ...f, unitId: e.target.value }))}
                className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
              >
                <option value="ALL">Seluruh Lembaga</option>
                {state.units.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1 block font-semibold">Kategori Pengeluaran</label>
            <select
              value={form.category}
              onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
              className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
            >
              {state.settings.expenseCategories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block font-semibold">Plafon Anggaran (Rp)</label>
            <input
              type="number"
              min={0}
              required
              value={form.plannedAmount}
              onChange={(e) =>
                setForm((f) => ({ ...f, plannedAmount: Number(e.target.value) || 0 }))
              }
              className="h-9 w-full rounded-lg border border-slate-200 px-3 font-mono dark:border-slate-700 dark:bg-[#0B192E]"
            />
          </div>
          <div className="flex justify-end gap-2 pt-3">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 font-semibold dark:border-slate-700"
            >
              Batal
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#0B192E] px-4 py-2 font-semibold text-white dark:bg-[#D4B77C] dark:text-[#0B192E]"
            >
              Simpan Anggaran
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
