import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight } from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import {
  computeDashboardMetrics,
  DashboardFilter,
} from '../logic/financialEngine';
import {
  formatDateID,
  formatRupiah,
  formatRupiahCompact,
} from '../utils/formatters';
import { PageHeader, StatCard, StatusLabel } from '../components/ui/Primitives';

const CHART_COLORS = ['#0B192E', '#059669', '#D4B77C', '#2563EB', '#7C3AED', '#EA580C', '#64748B'];

export const DashboardPage: React.FC = () => {
  const { state, setActivePage, currentUser } = useFinance();
  const { settings } = state;

  const [filter, setFilter] = useState<DashboardFilter>({
    preset: 'THIS_MONTH',
    startDate: '2026-07-01',
    endDate: '2026-11-30',
    unitId: 'ALL',
    classId: 'ALL',
  });

  const classesForUnit = useMemo(
    () =>
      filter.unitId === 'ALL'
        ? state.classes
        : state.classes.filter((c) => c.unitId === filter.unitId),
    [state.classes, filter.unitId]
  );

  const metrics = useMemo(() => computeDashboardMetrics(state, filter), [state, filter]);

  const pendingExpenses = useMemo(
    () => state.expenses.filter((e) => e.status === 'MENUNGGU_PERSETUJUAN'),
    [state.expenses]
  );
  const pendingProofs = useMemo(
    () => state.transferProofs.filter((p) => p.status === 'MENUNGGU_VERIFIKASI'),
    [state.transferProofs]
  );

  const recentPayments = useMemo(
    () => state.studentPayments.filter((p) => p.status === 'TERVERIFIKASI').slice(0, 6),
    [state.studentPayments]
  );

  const studentMap = useMemo(
    () => new Map(state.students.map((s) => [s.id, s])),
    [state.students]
  );

  const presetLabel =
    filter.preset === 'TODAY'
      ? 'Hari Ini (28 Nov 2026)'
      : filter.preset === 'THIS_MONTH'
      ? 'Bulan Ini (Nov 2026)'
      : filter.preset === 'THIS_YEAR'
      ? 'Tahun 2026'
      : `${formatDateID(filter.startDate)} – ${formatDateID(filter.endDate)}`;

  return (
    <div>
      <PageHeader
        title="Dashboard Keuangan Lembaga"
        subtitle={`${settings.name} · Tahun Pelajaran ${settings.activeAcademicYear} · Periode: ${presetLabel}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {currentUser.role !== 'AUDITOR' && currentUser.role !== 'PIMPINAN' && (
              <button
                type="button"
                onClick={() => setActivePage('student-payments')}
                className="rounded-lg bg-[#0B192E] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#132542] whitespace-nowrap dark:bg-[#D4B77C] dark:text-[#0B192E]"
              >
                Terima Pembayaran {settings.studentTerm}
              </button>
            )}
            <button
              type="button"
              onClick={() => setActivePage('report-cashflow')}
              className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 whitespace-nowrap dark:border-slate-700 dark:bg-[#0E1C33] dark:text-slate-200"
            >
              Buka Laporan Arus Kas
            </button>
          </div>
        }
      />

      {/* Interactive Filter Toolbar */}
      <div className="mb-6 flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-[#0E1C33]">
        <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-[#0B192E]">
          {(
            [
              { id: 'TODAY', label: 'Hari Ini' },
              { id: 'THIS_MONTH', label: 'Bulan Ini' },
              { id: 'THIS_YEAR', label: 'Tahun Ini' },
              { id: 'CUSTOM', label: 'Rentang Tanggal' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter((f) => ({ ...f, preset: tab.id }))}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition whitespace-nowrap ${
                filter.preset === tab.id
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-[#1D3559] dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {filter.preset === 'CUSTOM' && (
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={filter.startDate}
              onChange={(e) => setFilter((f) => ({ ...f, startDate: e.target.value }))}
              className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-[#0B192E]"
            />
            <span className="text-xs text-slate-400">s/d</span>
            <input
              type="date"
              value={filter.endDate}
              onChange={(e) => setFilter((f) => ({ ...f, endDate: e.target.value }))}
              className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-[#0B192E]"
            />
          </div>
        )}

        <select
          value={filter.unitId}
          onChange={(e) =>
            setFilter((f) => ({ ...f, unitId: e.target.value, classId: 'ALL' }))
          }
          className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-[#0B192E] dark:text-slate-200"
        >
          <option value="ALL">Seluruh Unit Pendidikan</option>
          {state.units.map((u) => (
            <option key={u.id} value={u.id}>
              {u.name}
            </option>
          ))}
        </select>

        <select
          value={filter.classId}
          onChange={(e) => setFilter((f) => ({ ...f, classId: e.target.value }))}
          className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-[#0B192E] dark:text-slate-200"
        >
          <option value="ALL">Seluruh Kelas / Rombel</option>
          {classesForUnit.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {/* Actionable Alerts Bar (if pending expense approvals or transfer proofs exist) */}
      {(pendingExpenses.length > 0 || pendingProofs.length > 0) && (
        <div className="mb-6 grid grid-cols-1 gap-3 md:grid-cols-2">
          {pendingExpenses.length > 0 && (
            <div className="flex items-center justify-between gap-4 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs dark:border-[#D4B77C]/30 dark:bg-[#D4B77C]/10">
              <div>
                <div className="font-semibold text-amber-900 dark:text-[#E3CD9E]">
                  {pendingExpenses.length} Pengajuan Pengeluaran Menunggu Persetujuan Pimpinan
                </div>
                <div className="mt-0.5 text-amber-800/80 dark:text-slate-300">
                  Total nilai diajukan:{' '}
                  <span className="font-mono font-semibold tabular-nums">
                    {formatRupiah(pendingExpenses.reduce((s, e) => s + e.amount, 0))}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActivePage('expenses')}
                className="inline-flex items-center gap-1 font-semibold text-amber-900 hover:underline whitespace-nowrap dark:text-[#E3CD9E]"
              >
                Tinjau <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {pendingProofs.length > 0 && (
            <div className="flex items-center justify-between gap-4 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-xs dark:border-emerald-800/60 dark:bg-emerald-950/30">
              <div>
                <div className="font-semibold text-emerald-900 dark:text-emerald-300">
                  {pendingProofs.length} Bukti Transfer dari Portal Wali Menunggu Verifikasi
                </div>
                <div className="mt-0.5 text-emerald-800/80 dark:text-slate-300">
                  Segera verifikasi untuk menerbitkan kuitansi dan memperbarui saldo SPP.
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActivePage('student-payments')}
                className="inline-flex items-center gap-1 font-semibold text-emerald-900 hover:underline whitespace-nowrap dark:text-emerald-300"
              >
                Verifikasi <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* All 11 Required KPI Cards in Structured Grid */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label={`Total ${settings.studentTerm} Aktif`}
          value={`${metrics.activeStudentsCount.toLocaleString('id-ID')} ${settings.studentTerm}`}
          sublabel={`Dari total ${state.students.length} data terdaftar`}
        />
        <StatCard
          label="Total Pemasukan Periode"
          value={formatRupiah(metrics.totalIncomePeriod, settings.currencySymbol)}
          sublabel="Seluruh pemasukan kas & bank terverifikasi"
          tone="emerald"
        />
        <StatCard
          label="Total Pengeluaran Periode"
          value={formatRupiah(metrics.totalExpensePeriod, settings.currencySymbol)}
          sublabel="Pengeluaran disetujui & gaji dibayarkan"
          tone="crimson"
        />
        <StatCard
          label="Persentase Pembayaran SPP"
          value={`${metrics.paymentCollectionRate}%`}
          sublabel={`Terbayar ${formatRupiahCompact(metrics.totalSppPaid)} dari ${formatRupiahCompact(metrics.totalSppBilled)}`}
          tone="emerald"
        />

        <StatCard
          label="Saldo Kas Tunai"
          value={formatRupiah(metrics.cashBalance, settings.currencySymbol)}
          sublabel="Dihitung dari saldo awal + transaksi sah"
        />
        <StatCard
          label="Saldo Bank Lembaga"
          value={formatRupiah(metrics.bankBalance, settings.currencySymbol)}
          sublabel={`Total gabungan: ${formatRupiah(metrics.cashBalance + metrics.bankBalance)}`}
          tone="gold"
        />
        <StatCard
          label="Total Tagihan SPP (Netto)"
          value={formatRupiah(metrics.totalSppBilled, settings.currencySymbol)}
          sublabel={`Keringanan/beasiswa: ${formatRupiahCompact(metrics.totalScholarshipRelief)}`}
        />
        <StatCard
          label="Total Pembayaran SPP"
          value={formatRupiah(metrics.totalSppPaid, settings.currencySymbol)}
          sublabel="Sudah masuk buku kas tanpa pencatatan ganda"
          tone="emerald"
        />

        <StatCard
          label="Total Tunggakan Akumulatif"
          value={formatRupiah(metrics.totalArrears, settings.currencySymbol)}
          sublabel="Tagihan belum lunas s.d. periode aktif"
          tone="crimson"
        />
        <StatCard
          label={`Kewajiban ${settings.payrollTerm} Periode`}
          value={formatRupiah(metrics.totalPayrollObligation, settings.currencySymbol)}
          sublabel={`Sisa kewajiban: ${formatRupiah(Math.max(0, metrics.totalPayrollObligation - metrics.totalPayrollPaid))}`}
        />
        <StatCard
          label={`${settings.payrollTerm} Sudah Dibayarkan`}
          value={formatRupiah(metrics.totalPayrollPaid, settings.currencySymbol)}
          sublabel="Hanya nominal dibayar tercatat sebagai kas keluar"
          tone="emerald"
        />
        <StatCard
          label="Surplus / Defisit Operasional"
          value={formatRupiah(
            metrics.totalIncomePeriod - metrics.totalExpensePeriod,
            settings.currencySymbol
          )}
          sublabel="Selisih pemasukan & pengeluaran eksternal"
          tone={
            metrics.totalIncomePeriod >= metrics.totalExpensePeriod ? 'emerald' : 'crimson'
          }
        />
      </div>

      {/* Charts Row 1: Cashflow Monthly + SPP Payment Trend */}
      <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-7 dark:border-slate-800 dark:bg-[#0E1C33]">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Pemasukan dan Pengeluaran Bulanan
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Tidak memasukkan transfer antar kas internal
              </p>
            </div>
          </div>
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics.monthlySeries} barGap={6}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis
                  tickFormatter={(v) => formatRupiahCompact(Number(v))}
                  tick={{ fontSize: 11 }}
                  width={76}
                />
                <Tooltip
                  formatter={(v) => formatRupiah(Number(v))}
                  contentStyle={{
                    borderRadius: '10px',
                    border: '1px solid #cbd5e1',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="pemasukan" name="Pemasukan" fill="#059669" radius={[4, 4, 0, 0]} />
                <Bar dataKey="pengeluaran" name="Pengeluaran" fill="#0B192E" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-5 dark:border-slate-800 dark:bg-[#0E1C33]">
          <div className="mb-4">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Tren Tagihan & Pembayaran SPP
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Perbandingan tagihan netto dan realisasi penerimaan SPP
            </p>
          </div>
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={metrics.monthlySeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis
                  tickFormatter={(v) => formatRupiahCompact(Number(v))}
                  tick={{ fontSize: 11 }}
                  width={76}
                />
                <Tooltip
                  formatter={(v) => formatRupiah(Number(v))}
                  contentStyle={{
                    borderRadius: '10px',
                    border: '1px solid #cbd5e1',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Area
                  type="monotone"
                  dataKey="sppTagihan"
                  name="Tagihan SPP"
                  stroke="#D4B77C"
                  fill="#D4B77C"
                  fillOpacity={0.22}
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="sppTerbayar"
                  name="SPP Terbayar"
                  stroke="#059669"
                  fill="#059669"
                  fillOpacity={0.2}
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Charts Row 2: Payment Status + Income by Category + Expense by Category */}
      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0E1C33]">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            Status Pembayaran {settings.studentTerm}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Distribusi jumlah tagihan pada periode terpilih
          </p>
          <div className="mt-3 h-[210px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={metrics.paymentStatusBreakdown.filter((x) => x.count > 0)}
                  dataKey="count"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={82}
                  paddingAngle={2}
                >
                  {metrics.paymentStatusBreakdown
                    .filter((x) => x.count > 0)
                    .map((entry) => (
                      <Cell key={entry.status} fill={entry.color} />
                    ))}
                </Pie>
                <Tooltip
                  formatter={(v, name) => [`${v} tagihan`, String(name)]}
                  contentStyle={{ borderRadius: '10px', fontSize: '12px' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 space-y-1.5 text-xs">
            {metrics.paymentStatusBreakdown.map((item) => (
              <div key={item.status} className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                  <span
                    className="h-2.5 w-2.5 rounded-xs"
                    style={{ backgroundColor: item.color }}
                  />
                  {item.name}
                </span>
                <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                  {item.count} tagihan
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0E1C33]">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            Pemasukan per Kategori
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Komposisi sumber dana masuk periode terpilih
          </p>
          <div className="mt-3 h-[210px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={metrics.incomeByCategory}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={48}
                  outerRadius={80}
                >
                  {metrics.incomeByCategory.map((entry, idx) => (
                    <Cell key={entry.name} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(v) => formatRupiah(Number(v))}
                  contentStyle={{ borderRadius: '10px', fontSize: '12px' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 space-y-1.5 text-xs">
            {metrics.incomeByCategory.slice(0, 5).map((item, idx) => (
              <div key={item.name} className="flex items-center justify-between gap-2">
                <span className="flex min-w-0 items-center gap-2 truncate text-slate-600 dark:text-slate-300">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-xs"
                    style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                  />
                  <span className="truncate">{item.name}</span>
                </span>
                <span className="font-mono font-semibold tabular-nums whitespace-nowrap">
                  {formatRupiahCompact(item.value)}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0E1C33]">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            Pengeluaran per Kategori
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Distribusi belanja operasional & {settings.payrollTerm.toLowerCase()}
          </p>
          <div className="mt-3 h-[210px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={metrics.expenseByCategory.slice(0, 6)}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={48}
                  outerRadius={80}
                >
                  {metrics.expenseByCategory.slice(0, 6).map((entry, idx) => (
                    <Cell key={entry.name} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(v) => formatRupiah(Number(v))}
                  contentStyle={{ borderRadius: '10px', fontSize: '12px' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 space-y-1.5 text-xs">
            {metrics.expenseByCategory.slice(0, 5).map((item, idx) => (
              <div key={item.name} className="flex items-center justify-between gap-2">
                <span className="flex min-w-0 items-center gap-2 truncate text-slate-600 dark:text-slate-300">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-xs"
                    style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                  />
                  <span className="truncate">{item.name}</span>
                </span>
                <span className="font-mono font-semibold tabular-nums whitespace-nowrap">
                  {formatRupiahCompact(item.value)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Row 3: Budget vs Actual Chart + Recent Payments Table */}
      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-6 dark:border-slate-800 dark:bg-[#0E1C33]">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Perbandingan Anggaran & Realisasi
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Realisasi pengeluaran aktual terhadap plafon anggaran
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActivePage('budgets')}
              className="text-xs font-semibold text-[#0B192E] hover:underline dark:text-[#E3CD9E]"
            >
              Detail Anggaran
            </button>
          </div>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={metrics.budgetVsActual.slice(0, 6)}
                layout="vertical"
                margin={{ left: 10 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
                <XAxis
                  type="number"
                  tickFormatter={(v) => formatRupiahCompact(Number(v))}
                  tick={{ fontSize: 11 }}
                />
                <YAxis
                  type="category"
                  dataKey="category"
                  width={120}
                  tick={{ fontSize: 11 }}
                />
                <Tooltip
                  formatter={(v) => formatRupiah(Number(v))}
                  contentStyle={{ borderRadius: '10px', fontSize: '12px' }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="anggaran" name="Anggaran" fill="#D4B77C" radius={[0, 4, 4, 0]} />
                <Bar dataKey="realisasi" name="Realisasi" fill="#059669" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-6 dark:border-slate-800 dark:bg-[#0E1C33]">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Pembayaran {settings.studentTerm} Terbaru
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Transaksi penerimaan SPP terverifikasi terakhir
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActivePage('receipts')}
              className="text-xs font-semibold text-[#0B192E] hover:underline dark:text-[#E3CD9E]"
            >
              Semua Kuitansi
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <th className="py-2 pr-3 font-semibold">{settings.studentTerm}</th>
                  <th className="py-2 pr-3 font-semibold">Periode</th>
                  <th className="py-2 pr-3 text-right font-semibold">Nominal</th>
                  <th className="py-2 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {recentPayments.map((pay) => {
                  const st = studentMap.get(pay.studentId);
                  return (
                    <tr key={pay.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-2.5 pr-3">
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {st?.fullName || pay.studentId}
                        </div>
                        <div className="font-mono text-[11px] text-slate-500">
                          {pay.receiptNumber} · {formatDateID(pay.paymentDate)}
                        </div>
                      </td>
                      <td className="py-2.5 pr-3 text-slate-600 dark:text-slate-300">
                        {pay.periodLabel}
                      </td>
                      <td className="py-2.5 pr-3 text-right font-mono font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                        {formatRupiah(pay.amount)}
                      </td>
                      <td className="py-2.5">
                        <StatusLabel status={pay.status} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
