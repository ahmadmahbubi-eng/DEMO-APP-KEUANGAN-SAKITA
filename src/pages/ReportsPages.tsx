import React, { useMemo, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { PageId } from '../types/finance';
import { computeArrearsSummary } from '../logic/financialEngine';
import {
  exportRowsToExcel,
  formatDateID,
  formatPeriodLabel,
  formatRupiah,
} from '../utils/formatters';
import { PageHeader, StatCard, StatusLabel } from '../components/ui/Primitives';

export const ReportsHubPage: React.FC<{ reportId: PageId }> = ({ reportId }) => {
  const { state, accountBalances, notify } = useFinance();
  const { settings } = state;

  const [periodMode, setPeriodMode] = useState<'HARIAN' | 'BULANAN' | 'TAHUNAN'>('BULANAN');
  const [selectedMonth, setSelectedMonth] = useState('2026-11');
  const [selectedDay, setSelectedDay] = useState('2026-11-28');
  const [unitFilter, setUnitFilter] = useState('ALL');

  const unitMap = useMemo(() => new Map(state.units.map((u) => [u.id, u.name])), [state.units]);
  const studentMap = useMemo(() => new Map(state.students.map((s) => [s.id, s])), [state.students]);
  const staffMap = useMemo(() => new Map(state.staff.map((s) => [s.id, s])), [state.staff]);
  const accMap = useMemo(() => new Map(state.accounts.map((a) => [a.id, a.name])), [state.accounts]);

  const dateMatches = (isoDate: string) => {
    if (periodMode === 'HARIAN') return isoDate === selectedDay;
    if (periodMode === 'BULANAN') return isoDate.startsWith(selectedMonth);
    return isoDate.startsWith('2026');
  };

  const verifiedCashTx = useMemo(
    () =>
      state.cashTransactions.filter((t) => {
        if (t.status !== 'TERVERIFIKASI') return false;
        if (!dateMatches(t.date)) return false;
        if (unitFilter !== 'ALL' && t.unitId && t.unitId !== unitFilter) return false;
        return true;
      }),
    [state.cashTransactions, periodMode, selectedMonth, selectedDay, unitFilter]
  );

  const totalInflow = verifiedCashTx
    .filter((t) => t.type === 'PEMASUKAN')
    .reduce((s, t) => s + t.amount, 0);
  const totalOutflow = verifiedCashTx
    .filter((t) => t.type === 'PENGELUARAN')
    .reduce((s, t) => s + t.amount, 0);
  const totalBalances = Object.values(accountBalances).reduce((s, v) => s + v, 0);

  // Recap per unit (cross-report executive view)
  const unitRecap = useMemo(() => {
    return state.units.map((u) => {
      const inflow = verifiedCashTx
        .filter((t) => t.type === 'PEMASUKAN' && t.unitId === u.id)
        .reduce((s, t) => s + t.amount, 0);
      const outflow = verifiedCashTx
        .filter((t) => t.type === 'PENGELUARAN' && t.unitId === u.id)
        .reduce((s, t) => s + t.amount, 0);
      const invs = state.invoices.filter(
        (i) =>
          i.status !== 'DIBATALKAN' &&
          i.unitId === u.id &&
          (periodMode === 'TAHUNAN' ? i.period.startsWith('2026') : i.period === selectedMonth)
      );
      const sppNet = invs.reduce((s, i) => s + i.netAmount, 0);
      const sppPaid = invs.reduce((s, i) => s + i.paidAmount, 0);
      const relief = invs.reduce((s, i) => s + i.discountAmount, 0);
      return { unit: u, inflow, outflow, sppNet, sppPaid, relief };
    });
  }, [state.units, verifiedCashTx, state.invoices, periodMode, selectedMonth]);

  const titleMap: Record<string, { title: string; subtitle: string }> = {
    'report-cashflow': {
      title: 'Laporan Arus Kas & Ringkasan Pimpinan',
      subtitle: 'Laporan arus kas harian, bulanan, dan tahunan bersumber dari buku kas tunggal.',
    },
    'report-spp': {
      title: 'Laporan Pembayaran SPP & Beasiswa',
      subtitle: 'Rekapitulasi tagihan, keringanan/beasiswa, dan penerimaan SPP per unit.',
    },
    'report-arrears': {
      title: 'Laporan Tunggakan Pendidikan',
      subtitle: 'Daftar tunggakan aktif lintas periode dan keterlambatan pembayaran.',
    },
    'report-incomes': {
      title: 'Laporan Pemasukan Lembaga',
      subtitle: 'Rincian seluruh penerimaan SPP, donasi, infak, BOS, dan unit usaha.',
    },
    'report-expenses': {
      title: 'Laporan Pengeluaran Lembaga',
      subtitle: 'Rincian seluruh pengeluaran disetujui dan dibukukan per kategori & unit.',
    },
    'report-payroll': {
      title: `Laporan ${settings.payrollTerm} Guru & Karyawan`,
      subtitle: `Rekap kewajiban, realisasi kas keluar ${settings.payrollTerm.toLowerCase()}, dan sisa kewajiban.`,
    },
    'report-budgets': {
      title: 'Laporan Realisasi Anggaran',
      subtitle: 'Perbandingan plafon anggaran terhadap realisasi pengeluaran aktual.',
    },
  };

  const meta = titleMap[reportId] || titleMap['report-cashflow'];

  const sppInvoices = useMemo(
    () =>
      state.invoices.filter((inv) => {
        if (inv.status === 'DIBATALKAN') return false;
        if (unitFilter !== 'ALL' && inv.unitId !== unitFilter) return false;
        if (periodMode === 'TAHUNAN') return inv.period.startsWith('2026');
        return inv.period === selectedMonth;
      }),
    [state.invoices, unitFilter, periodMode, selectedMonth]
  );

  const arrears = useMemo(
    () =>
      computeArrearsSummary(state).filter(
        (a) => unitFilter === 'ALL' || a.student.unitId === unitFilter
      ),
    [state, unitFilter]
  );

  const payrollRows = useMemo(
    () =>
      state.payrolls.filter((p) => {
        if (unitFilter !== 'ALL' && p.unitId !== unitFilter) return false;
        if (periodMode === 'TAHUNAN') return p.period.startsWith('2026');
        return p.period === selectedMonth;
      }),
    [state.payrolls, unitFilter, periodMode, selectedMonth]
  );

  const budgetRows = useMemo(() => {
    const plans = state.budgets.filter(
      (b) =>
        (periodMode === 'TAHUNAN' ? b.period.startsWith('2026') : b.period === selectedMonth) &&
        (unitFilter === 'ALL' || b.unitId === 'ALL' || b.unitId === unitFilter)
    );
    const grouped = new Map<string, { planned: number; actual: number }>();
    for (const p of plans) {
      const cur = grouped.get(p.category) || { planned: 0, actual: 0 };
      cur.planned += p.plannedAmount;
      grouped.set(p.category, cur);
    }
    for (const tx of verifiedCashTx) {
      if (tx.type !== 'PENGELUARAN') continue;
      if (grouped.has(tx.category)) {
        const cur = grouped.get(tx.category)!;
        cur.actual += tx.amount;
        grouped.set(tx.category, cur);
      }
    }
    return Array.from(grouped.entries()).map(([category, v]) => ({
      category,
      planned: v.planned,
      actual: v.actual,
      diff: v.planned - v.actual,
      pct: v.planned > 0 ? Math.round((v.actual / v.planned) * 100) : 0,
    }));
  }, [state.budgets, verifiedCashTx, periodMode, selectedMonth, unitFilter]);

  const handleExportExcel = () => {
    let rows: Record<string, string | number>[] = [];
    if (reportId === 'report-arrears') {
      rows = arrears.map((a) => ({
        NIS: a.student.nis,
        Nama: a.student.fullName,
        Unit: a.unitName,
        Kelas: a.className,
        Periode_Belum_Bayar: a.unpaidPeriods.join(', '),
        Total_Tagihan: a.totalBilled,
        Sudah_Bayar: a.totalPaid,
        Sisa_Tunggakan: a.totalArrear,
      }));
    } else if (reportId === 'report-payroll') {
      rows = payrollRows.map((p) => ({
        Periode: p.periodLabel,
        Pegawai: staffMap.get(p.staffId)?.fullName || p.staffId,
        Kewajiban: p.netSalary,
        Dibayarkan: p.paidAmount,
        Sisa: Math.max(0, p.netSalary - p.paidAmount),
        Status: p.status,
      }));
    } else if (reportId === 'report-budgets') {
      rows = budgetRows.map((b) => ({
        Kategori: b.category,
        Plafon_Anggaran: b.planned,
        Realisasi: b.actual,
        Sisa: b.diff,
        Persentase: `${b.pct}%`,
      }));
    } else if (reportId === 'report-spp') {
      rows = sppInvoices.map((i) => ({
        No_Tagihan: i.invoiceNumber,
        Periode: i.periodLabel,
        Siswa: studentMap.get(i.studentId)?.fullName || i.studentId,
        Tarif_Normal: i.grossAmount,
        Keringanan: i.discountAmount,
        Tagihan_Netto: i.netAmount,
        Terbayar: i.paidAmount,
        Status: i.status,
      }));
    } else {
      const subset =
        reportId === 'report-incomes'
          ? verifiedCashTx.filter((t) => t.type === 'PEMASUKAN')
          : reportId === 'report-expenses'
          ? verifiedCashTx.filter((t) => t.type === 'PENGELUARAN')
          : verifiedCashTx.filter((t) => t.type === 'PEMASUKAN' || t.type === 'PENGELUARAN');
      rows = subset.map((t) => ({
        Tanggal: t.date,
        Referensi: t.referenceNumber,
        Jenis: t.type,
        Kategori: t.category,
        Keterangan: t.description,
        Akun: accMap.get(t.accountId) || t.accountId,
        Nominal: t.amount,
      }));
    }

    exportRowsToExcel(rows, reportId, `SAKITA-${reportId}-${selectedMonth}.xlsx`);
    notify('success', 'Laporan Excel Diekspor', `${rows.length} baris berhasil diunduh.`);
  };

  return (
    <div className="print-area">
      <PageHeader
        title={meta.title}
        subtitle={meta.subtitle}
        actions={
          <>
            <button
              type="button"
              onClick={handleExportExcel}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-[#0E1C33]"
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
              Cetak / Simpan PDF
            </button>
          </>
        }
      />

      {/* Print-only Institutional Letterhead */}
      <div className="hidden print-only mb-6 border-b border-slate-300 pb-4">
        <div className="text-lg font-bold">{settings.name}</div>
        <div className="text-xs text-slate-600">{settings.address}</div>
        <div className="mt-2 text-sm font-bold">{meta.title} (MODE DEMO)</div>
      </div>

      {/* Filters */}
      <div className="mb-5 flex flex-wrap items-center gap-2.5 rounded-xl border border-slate-200 bg-white p-3.5 no-print dark:border-slate-800 dark:bg-[#0E1C33]">
        <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-[#0B192E]">
          {(['HARIAN', 'BULANAN', 'TAHUNAN'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setPeriodMode(m)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
                periodMode === m
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-[#1D3559] dark:text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {m === 'HARIAN' ? 'Harian' : m === 'BULANAN' ? 'Bulanan' : 'Tahunan (2026)'}
            </button>
          ))}
        </div>

        {periodMode === 'HARIAN' && (
          <input
            type="date"
            value={selectedDay}
            onChange={(e) => setSelectedDay(e.target.value)}
            className="h-9 rounded-lg border border-slate-200 px-3 text-xs dark:border-slate-700 dark:bg-[#0B192E]"
          />
        )}
        {periodMode === 'BULANAN' && (
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="h-9 rounded-lg border border-slate-200 px-3 text-xs dark:border-slate-700 dark:bg-[#0B192E]"
          />
        )}

        <select
          value={unitFilter}
          onChange={(e) => setUnitFilter(e.target.value)}
          className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs dark:border-slate-700 dark:bg-[#0B192E]"
        >
          <option value="ALL">Seluruh Unit Pendidikan</option>
          {state.units.map((u) => (
            <option key={u.id} value={u.id}>
              {u.name}
            </option>
          ))}
        </select>
      </div>

      {/* Mandatory Internal Cash-Basis Disclaimer */}
      <div className="mb-5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600 dark:border-slate-800 dark:bg-[#0B192E] dark:text-slate-300">
        <strong>Catatan Metodologi Laporan:</strong> Seluruh angka bersumber dari satu basis data
        transaksi kas terverifikasi tanpa pencatatan ganda. Laporan ini merupakan{' '}
        <strong>laporan pengelolaan keuangan internal berbasis kas</strong>, bukan laporan akuntansi
        formal yang telah diaudit oleh akuntan publik.
      </div>

      {/* Executive KPI Strip */}
      <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-4">
        <StatCard label="Total Pemasukan Periode" value={formatRupiah(totalInflow)} tone="emerald" />
        <StatCard label="Total Pengeluaran Periode" value={formatRupiah(totalOutflow)} tone="crimson" />
        <StatCard
          label="Arus Kas Bersih"
          value={formatRupiah(totalInflow - totalOutflow)}
          tone={totalInflow >= totalOutflow ? 'emerald' : 'crimson'}
        />
        <StatCard label="Total Saldo Kas & Bank Kini" value={formatRupiah(totalBalances)} tone="gold" />
      </div>

      {/* Report Specific Content */}
      {reportId === 'report-cashflow' && (
        <div className="space-y-5">
          {/* Unit Recap */}
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0E1C33]">
            <div className="border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
              <h2 className="text-sm font-bold">Ringkasan untuk Pimpinan — Rekap per Unit Pendidikan</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#0B192E]">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Unit Pendidikan</th>
                    <th className="px-4 py-3 text-right font-semibold">Tagihan SPP Netto</th>
                    <th className="px-4 py-3 text-right font-semibold">Keringanan / Beasiswa</th>
                    <th className="px-4 py-3 text-right font-semibold">Pemasukan Kas Unit</th>
                    <th className="px-4 py-3 text-right font-semibold">Pengeluaran Kas Unit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {unitRecap.map((r) => (
                    <tr key={r.unit.id}>
                      <td className="px-4 py-3 font-semibold">{r.unit.name}</td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">{formatRupiah(r.sppNet)}</td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-amber-700 dark:text-[#E3CD9E]">
                        {formatRupiah(r.relief)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                        {formatRupiah(r.inflow)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums text-rose-700 dark:text-rose-400">
                        {formatRupiah(r.outflow)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Account Balance Summary */}
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0E1C33]">
            <div className="border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
              <h2 className="text-sm font-bold">Posisi Saldo Kas & Rekening Bank</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#0B192E]">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Kode & Nama Akun</th>
                    <th className="px-4 py-3 text-right font-semibold">Saldo Awal</th>
                    <th className="px-4 py-3 text-right font-semibold">Saldo Terkini</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {state.accounts.map((a) => (
                    <tr key={a.id}>
                      <td className="px-4 py-3 font-semibold">{a.code} — {a.name}</td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">{formatRupiah(a.openingBalance)}</td>
                      <td className="px-4 py-3 text-right font-mono font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                        {formatRupiah(accountBalances[a.id] || 0)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {reportId === 'report-spp' && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0E1C33]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#0B192E]">
                <tr>
                  <th className="px-4 py-3 font-semibold">No. Tagihan</th>
                  <th className="px-4 py-3 font-semibold">{settings.studentTerm} & Unit</th>
                  <th className="px-4 py-3 text-right font-semibold">Normal</th>
                  <th className="px-4 py-3 text-right font-semibold">Keringanan</th>
                  <th className="px-4 py-3 text-right font-semibold">Netto</th>
                  <th className="px-4 py-3 text-right font-semibold">Terbayar</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {sppInvoices.slice(0, 80).map((inv) => (
                  <tr key={inv.id}>
                    <td className="px-4 py-2.5 font-mono text-[11px]">{inv.invoiceNumber}</td>
                    <td className="px-4 py-2.5">
                      <div className="font-semibold">{studentMap.get(inv.studentId)?.fullName}</div>
                      <div className="text-[11px] text-slate-500">{unitMap.get(inv.unitId)} · {inv.periodLabel}</div>
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums">{formatRupiah(inv.grossAmount)}</td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-amber-700 dark:text-[#E3CD9E]">
                      {formatRupiah(inv.discountAmount)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono font-semibold tabular-nums">{formatRupiah(inv.netAmount)}</td>
                    <td className="px-4 py-2.5 text-right font-mono font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                      {formatRupiah(inv.paidAmount)}
                    </td>
                    <td className="px-4 py-2.5"><StatusLabel status={inv.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {reportId === 'report-arrears' && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0E1C33]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#0B192E]">
                <tr>
                  <th className="px-4 py-3 font-semibold">{settings.studentTerm}</th>
                  <th className="px-4 py-3 font-semibold">Unit & Kelas</th>
                  <th className="px-4 py-3 font-semibold">Periode Belum Lunas</th>
                  <th className="px-4 py-3 text-right font-semibold">Sisa Tunggakan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {arrears.map((a) => (
                  <tr key={a.student.id}>
                    <td className="px-4 py-2.5 font-semibold">{a.student.fullName} ({a.student.nis})</td>
                    <td className="px-4 py-2.5">{a.unitName} · {a.className}</td>
                    <td className="px-4 py-2.5">{a.unpaidPeriods.join(', ')}</td>
                    <td className="px-4 py-2.5 text-right font-mono font-bold tabular-nums text-rose-700 dark:text-rose-400">
                      {formatRupiah(a.totalArrear)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {(reportId === 'report-incomes' || reportId === 'report-expenses') && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0E1C33]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#0B192E]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Tanggal & Ref</th>
                  <th className="px-4 py-3 font-semibold">Kategori</th>
                  <th className="px-4 py-3 font-semibold">Keterangan</th>
                  <th className="px-4 py-3 font-semibold">Akun Kas/Bank</th>
                  <th className="px-4 py-3 text-right font-semibold">Nominal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {verifiedCashTx
                  .filter((t) =>
                    reportId === 'report-incomes'
                      ? t.type === 'PEMASUKAN'
                      : t.type === 'PENGELUARAN'
                  )
                  .slice(0, 100)
                  .map((t) => (
                    <tr key={t.id}>
                      <td className="px-4 py-2.5 font-mono text-[11px]">
                        {formatDateID(t.date)} · {t.referenceNumber}
                      </td>
                      <td className="px-4 py-2.5 font-semibold">{t.category}</td>
                      <td className="px-4 py-2.5 max-w-sm truncate">{t.description}</td>
                      <td className="px-4 py-2.5">{accMap.get(t.accountId)}</td>
                      <td
                        className={`px-4 py-2.5 text-right font-mono font-bold tabular-nums ${
                          reportId === 'report-incomes'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-rose-700 dark:text-rose-400'
                        }`}
                      >
                        {formatRupiah(t.amount)}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {reportId === 'report-payroll' && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0E1C33]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#0B192E]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Periode</th>
                  <th className="px-4 py-3 font-semibold">Nama Pegawai</th>
                  <th className="px-4 py-3 text-right font-semibold">Kewajiban</th>
                  <th className="px-4 py-3 text-right font-semibold">Sudah Dibayar</th>
                  <th className="px-4 py-3 text-right font-semibold">Sisa</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {payrollRows.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-2.5">{p.periodLabel}</td>
                    <td className="px-4 py-2.5 font-semibold">{staffMap.get(p.staffId)?.fullName}</td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums">{formatRupiah(p.netSalary)}</td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                      {formatRupiah(p.paidAmount)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono font-bold tabular-nums">
                      {formatRupiah(Math.max(0, p.netSalary - p.paidAmount))}
                    </td>
                    <td className="px-4 py-2.5"><StatusLabel status={p.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {reportId === 'report-budgets' && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0E1C33]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#0B192E]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Kategori</th>
                  <th className="px-4 py-3 text-right font-semibold">Plafon Anggaran</th>
                  <th className="px-4 py-3 text-right font-semibold">Realisasi</th>
                  <th className="px-4 py-3 text-right font-semibold">Sisa</th>
                  <th className="px-4 py-3 text-right font-semibold">% Serapan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {budgetRows.map((b) => (
                  <tr key={b.category}>
                    <td className="px-4 py-3 font-semibold">{b.category}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">{formatRupiah(b.planned)}</td>
                    <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums">{formatRupiah(b.actual)}</td>
                    <td className={`px-4 py-3 text-right font-mono font-bold tabular-nums ${b.diff < 0 ? 'text-rose-600' : 'text-emerald-700'}`}>
                      {formatRupiah(b.diff)}
                    </td>
                    <td className={`px-4 py-3 text-right font-mono font-semibold tabular-nums ${b.pct > 100 ? 'text-rose-600' : ''}`}>
                      {b.pct}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Signature block for print */}
      <div className="mt-8 grid grid-cols-2 gap-8 border-t border-slate-200 pt-6 text-xs dark:border-slate-800">
        <div>
          <div className="text-slate-500">Mengetahui,</div>
          <div className="mt-10 font-bold">{settings.leaderName}</div>
          <div className="text-slate-500">{settings.leaderTitle}</div>
        </div>
        <div className="text-right">
          <div className="text-slate-500">Disusun oleh ({formatPeriodLabel(selectedMonth)}),</div>
          <div className="mt-10 font-bold">{settings.treasurerName}</div>
          <div className="text-slate-500">{settings.treasurerTitle}</div>
        </div>
      </div>
    </div>
  );
};
