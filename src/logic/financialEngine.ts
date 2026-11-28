import {
  CashAccount,
  CashTransaction,
  FinanceState,
  Invoice,
  InvoiceStatus,
  ScholarshipRecord,
  Student,
} from '../types/finance';
import { daysLateFromDueDate, formatPeriodLabel, todayISO } from '../utils/formatters';

export interface DashboardFilter {
  preset: 'TODAY' | 'THIS_MONTH' | 'THIS_YEAR' | 'CUSTOM';
  startDate: string;
  endDate: string;
  unitId: string; // 'ALL' or unitId
  classId: string; // 'ALL' or classId
}

export function getDateRangeFromPreset(
  preset: DashboardFilter['preset'],
  customStart?: string,
  customEnd?: string
): { startDate: string; endDate: string } {
  const today = todayISO(); // 2026-11-28
  if (preset === 'TODAY') {
    return { startDate: today, endDate: today };
  }
  if (preset === 'THIS_MONTH') {
    return { startDate: '2026-11-01', endDate: '2026-11-30' };
  }
  if (preset === 'THIS_YEAR') {
    return { startDate: '2026-01-01', endDate: '2026-12-31' };
  }
  return {
    startDate: customStart || '2026-07-01',
    endDate: customEnd || '2026-11-30',
  };
}

export function computeAccountBalance(
  account: CashAccount,
  transactions: CashTransaction[],
  asOfDate?: string
): number {
  let balance = Math.round(account.openingBalance);
  for (const tx of transactions) {
    if (tx.status !== 'TERVERIFIKASI') continue;
    if (tx.accountId !== account.id) continue;
    if (asOfDate && tx.date > asOfDate) continue;
    if (tx.type === 'PEMASUKAN' || tx.type === 'TRANSFER_MASUK') {
      balance += Math.round(tx.amount);
    } else if (tx.type === 'PENGELUARAN' || tx.type === 'TRANSFER_KELUAR') {
      balance -= Math.round(tx.amount);
    }
  }
  return balance;
}

export function computeAllAccountBalances(state: FinanceState): Record<string, number> {
  const map: Record<string, number> = {};
  for (const acc of state.accounts) {
    map[acc.id] = computeAccountBalance(acc, state.cashTransactions);
  }
  return map;
}

export function computeInvoiceDiscount(
  grossAmount: number,
  studentId: string,
  period: string,
  scholarships: ScholarshipRecord[]
): { discountAmount: number; subsidyAmount: number; appliedTitles: string[] } {
  const activeForStudent = scholarships.filter(
    (s) =>
      s.isActive &&
      s.studentId === studentId &&
      period >= s.validFrom &&
      period <= s.validTo
  );

  let discountAmount = 0;
  let subsidyAmount = 0;
  const appliedTitles: string[] = [];

  for (const sc of activeForStudent) {
    let raw = 0;
    if (sc.type === 'BEASISWA_PENUH' || sc.type === 'PEMBEBASAN_BIAYA') {
      raw = grossAmount;
    } else if (sc.discountMode === 'PERSEN') {
      raw = Math.round((grossAmount * Math.min(100, Math.max(0, sc.value))) / 100);
    } else {
      raw = Math.round(Math.max(0, sc.value));
    }

    const capped = Math.min(raw, Math.max(0, grossAmount - discountAmount));
    if (capped > 0) {
      discountAmount += capped;
      if (sc.fundingSource === 'SUBSIDI_YAYASAN' || sc.fundingSource === 'SUBSIDI_DONATUR') {
        subsidyAmount += capped;
      }
      appliedTitles.push(sc.title);
    }
  }

  return { discountAmount, subsidyAmount, appliedTitles };
}

export function deriveInvoiceStatus(
  netAmount: number,
  paidAmount: number,
  dueDate: string,
  previousStatus?: InvoiceStatus
): InvoiceStatus {
  if (previousStatus === 'DIBATALKAN') return 'DIBATALKAN';
  if (netAmount <= 0) return 'DIBEBASKAN';
  if (paidAmount >= netAmount) return 'LUNAS';
  if (paidAmount > 0) return 'BAYAR_SEBAGIAN';
  if (daysLateFromDueDate(dueDate) > 0) return 'JATUH_TEMPO';
  return 'BELUM_BAYAR';
}

export function computeInvoiceRemaining(invoice: Invoice): number {
  if (invoice.status === 'DIBATALKAN' || invoice.status === 'DIBEBASKAN') return 0;
  return Math.max(0, Math.round(invoice.netAmount) - Math.round(invoice.paidAmount));
}

export interface DashboardMetrics {
  activeStudentsCount: number;
  totalIncomePeriod: number;
  totalExpensePeriod: number;
  cashBalance: number;
  bankBalance: number;
  totalSppBilled: number;
  totalSppPaid: number;
  totalArrears: number;
  paymentCollectionRate: number;
  totalPayrollObligation: number;
  totalPayrollPaid: number;
  totalScholarshipRelief: number;
  monthlySeries: {
    period: string;
    label: string;
    pemasukan: number;
    pengeluaran: number;
    sppTagihan: number;
    sppTerbayar: number;
  }[];
  paymentStatusBreakdown: {
    name: string;
    status: InvoiceStatus;
    count: number;
    amount: number;
    color: string;
  }[];
  incomeByCategory: { name: string; value: number }[];
  expenseByCategory: { name: string; value: number }[];
  budgetVsActual: {
    category: string;
    anggaran: number;
    realisasi: number;
    persentase: number;
  }[];
}

export function computeDashboardMetrics(
  state: FinanceState,
  filter: DashboardFilter
): DashboardMetrics {
  const { startDate, endDate } = getDateRangeFromPreset(
    filter.preset,
    filter.startDate,
    filter.endDate
  );

  // Filter students by unit/class
  const filteredStudents = state.students.filter((s) => {
    if (filter.unitId !== 'ALL' && s.unitId !== filter.unitId) return false;
    if (filter.classId !== 'ALL' && s.classId !== filter.classId) return false;
    return true;
  });
  const activeStudentsCount = filteredStudents.filter((s) => s.status === 'AKTIF').length;
  const studentIdSet = new Set(filteredStudents.map((s) => s.id));

  // Verified external cash transactions in date range (excluding internal transfers!)
  const verifiedTx = state.cashTransactions.filter((t) => {
    if (t.status !== 'TERVERIFIKASI') return false;
    if (t.date < startDate || t.date > endDate) return false;
    if (filter.unitId !== 'ALL' && t.unitId && t.unitId !== filter.unitId) return false;
    return true;
  });

  const totalIncomePeriod = verifiedTx
    .filter((t) => t.type === 'PEMASUKAN')
    .reduce((sum, t) => sum + Math.round(t.amount), 0);

  const totalExpensePeriod = verifiedTx
    .filter((t) => t.type === 'PENGELUARAN')
    .reduce((sum, t) => sum + Math.round(t.amount), 0);

  // Account balances (as of now across all verified ledger entries)
  const balances = computeAllAccountBalances(state);
  let cashBalance = 0;
  let bankBalance = 0;
  for (const acc of state.accounts) {
    const bal = balances[acc.id] || 0;
    if (acc.accountType === 'KAS_TUNAI') {
      cashBalance += bal;
    } else {
      bankBalance += bal;
    }
  }

  // Invoices matching unit/class and date period
  const startMonth = startDate.slice(0, 7);
  const endMonth = endDate.slice(0, 7);

  const filteredInvoices = state.invoices.filter((inv) => {
    if (inv.status === 'DIBATALKAN') return false;
    if (!studentIdSet.has(inv.studentId)) return false;
    if (inv.period < startMonth || inv.period > endMonth) return false;
    return true;
  });

  const totalSppBilled = filteredInvoices.reduce((sum, inv) => sum + inv.netAmount, 0);
  const totalSppPaid = filteredInvoices.reduce((sum, inv) => sum + inv.paidAmount, 0);
  const totalScholarshipRelief = filteredInvoices.reduce((sum, inv) => sum + inv.discountAmount, 0);

  // Total Arrears (all unpaid/overdue invoices for filtered students up to endMonth)
  const totalArrears = state.invoices
    .filter(
      (inv) =>
        inv.status !== 'DIBATALKAN' &&
        inv.status !== 'DIBEBASKAN' &&
        studentIdSet.has(inv.studentId) &&
        inv.period <= endMonth
    )
    .reduce((sum, inv) => sum + computeInvoiceRemaining(inv), 0);

  const paymentCollectionRate =
    totalSppBilled > 0 ? Math.round((totalSppPaid / totalSppBilled) * 1000) / 10 : 0;

  // Payroll summary for period
  const filteredPayrolls = state.payrolls.filter((p) => {
    if (filter.unitId !== 'ALL' && p.unitId !== filter.unitId) return false;
    return p.period >= startMonth && p.period <= endMonth;
  });
  const totalPayrollObligation = filteredPayrolls.reduce((sum, p) => sum + p.netSalary, 0);
  const totalPayrollPaid = filteredPayrolls.reduce((sum, p) => sum + p.paidAmount, 0);

  // Monthly time series (always shows the 5-6 academic months 2026-07..2026-11 + any later period present)
  const periodsSet = new Set<string>(['2026-07', '2026-08', '2026-09', '2026-10', '2026-11']);
  for (const inv of state.invoices) {
    if (inv.period) periodsSet.add(inv.period);
  }
  const sortedPeriods = Array.from(periodsSet).sort().slice(-6);

  const monthlySeries = sortedPeriods.map((period) => {
    const pemasukan = state.cashTransactions
      .filter(
        (t) =>
          t.status === 'TERVERIFIKASI' &&
          t.type === 'PEMASUKAN' &&
          t.date.startsWith(period) &&
          (filter.unitId === 'ALL' || !t.unitId || t.unitId === filter.unitId)
      )
      .reduce((s, t) => s + t.amount, 0);

    const pengeluaran = state.cashTransactions
      .filter(
        (t) =>
          t.status === 'TERVERIFIKASI' &&
          t.type === 'PENGELUARAN' &&
          t.date.startsWith(period) &&
          (filter.unitId === 'ALL' || !t.unitId || t.unitId === filter.unitId)
      )
      .reduce((s, t) => s + t.amount, 0);

    const periodInvs = state.invoices.filter(
      (inv) =>
        inv.status !== 'DIBATALKAN' &&
        inv.period === period &&
        studentIdSet.has(inv.studentId)
    );

    const sppTagihan = periodInvs.reduce((s, inv) => s + inv.netAmount, 0);
    const sppTerbayar = periodInvs.reduce((s, inv) => s + inv.paidAmount, 0);

    const labelParts = formatPeriodLabel(period).split(' ');
    return {
      period,
      label: `${labelParts[0].slice(0, 3)} ${labelParts[1]?.slice(2) || ''}`,
      pemasukan,
      pengeluaran,
      sppTagihan,
      sppTerbayar,
    };
  });

  // Payment status breakdown
  const statusSpec: { status: InvoiceStatus; name: string; color: string }[] = [
    { status: 'LUNAS', name: 'Lunas', color: '#059669' },
    { status: 'BAYAR_SEBAGIAN', name: 'Bayar Sebagian', color: '#D4B77C' },
    { status: 'JATUH_TEMPO', name: 'Jatuh Tempo', color: '#DC2626' },
    { status: 'BELUM_BAYAR', name: 'Belum Bayar', color: '#64748B' },
    { status: 'DIBEBASKAN', name: 'Dibebaskan', color: '#0284C7' },
  ];

  const paymentStatusBreakdown = statusSpec.map((spec) => {
    const rows = filteredInvoices.filter((inv) => inv.status === spec.status);
    return {
      ...spec,
      count: rows.length,
      amount: rows.reduce((s, inv) => s + (inv.status === 'DIBEBASKAN' ? inv.grossAmount : inv.netAmount), 0),
    };
  });

  // Income by category
  const incomeMap = new Map<string, number>();
  for (const tx of verifiedTx) {
    if (tx.type !== 'PEMASUKAN') continue;
    incomeMap.set(tx.category, (incomeMap.get(tx.category) || 0) + tx.amount);
  }
  const incomeByCategory = Array.from(incomeMap.entries())
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);

  // Expense by category
  const expenseMap = new Map<string, number>();
  for (const tx of verifiedTx) {
    if (tx.type !== 'PENGELUARAN') continue;
    expenseMap.set(tx.category, (expenseMap.get(tx.category) || 0) + tx.amount);
  }
  const expenseByCategory = Array.from(expenseMap.entries())
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);

  // Budget vs Actual (expense budgets in current active period or annual)
  const relevantBudgets = state.budgets.filter((b) => {
    if (b.budgetType !== 'PENGELUARAN') return false;
    if (filter.unitId !== 'ALL' && b.unitId !== 'ALL' && b.unitId !== filter.unitId) return false;
    if (filter.preset === 'THIS_MONTH') {
      return b.periodType === 'BULANAN' && b.period === '2026-11';
    }
    return b.periodType === 'BULANAN' && b.period >= startMonth && b.period <= endMonth;
  });

  const budgetGroup = new Map<string, { anggaran: number; realisasi: number }>();
  for (const b of relevantBudgets) {
    const existing = budgetGroup.get(b.category) || { anggaran: 0, realisasi: 0 };
    existing.anggaran += b.plannedAmount;
    budgetGroup.set(b.category, existing);
  }
  for (const tx of verifiedTx) {
    if (tx.type !== 'PENGELUARAN') continue;
    if (budgetGroup.has(tx.category)) {
      const existing = budgetGroup.get(tx.category)!;
      existing.realisasi += tx.amount;
      budgetGroup.set(tx.category, existing);
    }
  }
  const budgetVsActual = Array.from(budgetGroup.entries()).map(([category, vals]) => ({
    category,
    anggaran: vals.anggaran,
    realisasi: vals.realisasi,
    persentase: vals.anggaran > 0 ? Math.round((vals.realisasi / vals.anggaran) * 100) : 0,
  }));

  return {
    activeStudentsCount,
    totalIncomePeriod,
    totalExpensePeriod,
    cashBalance,
    bankBalance,
    totalSppBilled,
    totalSppPaid,
    totalArrears,
    paymentCollectionRate,
    totalPayrollObligation,
    totalPayrollPaid,
    totalScholarshipRelief,
    monthlySeries,
    paymentStatusBreakdown,
    incomeByCategory,
    expenseByCategory,
    budgetVsActual,
  };
}

export interface StudentArrearSummary {
  student: Student;
  unitName: string;
  className: string;
  unpaidPeriods: string[];
  unpaidCount: number;
  totalBilled: number;
  totalPaid: number;
  totalArrear: number;
  maxDaysLate: number;
  invoices: Invoice[];
}

export function computeArrearsSummary(state: FinanceState): StudentArrearSummary[] {
  const unitMap = new Map(state.units.map((u) => [u.id, u.name]));
  const classMap = new Map(state.classes.map((c) => [c.id, c.name]));

  const byStudent = new Map<string, Invoice[]>();
  for (const inv of state.invoices) {
    if (inv.status === 'DIBATALKAN' || inv.status === 'DIBEBASKAN' || inv.status === 'LUNAS') {
      continue;
    }
    const rem = computeInvoiceRemaining(inv);
    if (rem <= 0) continue;
    const list = byStudent.get(inv.studentId) || [];
    list.push(inv);
    byStudent.set(inv.studentId, list);
  }

  const summaries: StudentArrearSummary[] = [];
  for (const student of state.students) {
    const invs = byStudent.get(student.id);
    if (!invs || invs.length === 0) continue;
    invs.sort((a, b) => a.period.localeCompare(b.period));

    const totalBilled = invs.reduce((s, i) => s + i.netAmount, 0);
    const totalPaid = invs.reduce((s, i) => s + i.paidAmount, 0);
    const totalArrear = invs.reduce((s, i) => s + computeInvoiceRemaining(i), 0);
    const maxDaysLate = invs.reduce((m, i) => Math.max(m, daysLateFromDueDate(i.dueDate)), 0);

    summaries.push({
      student,
      unitName: unitMap.get(student.unitId) || '-',
      className: classMap.get(student.classId) || '-',
      unpaidPeriods: invs.map((i) => i.periodLabel),
      unpaidCount: invs.length,
      totalBilled,
      totalPaid,
      totalArrear,
      maxDaysLate,
      invoices: invs,
    });
  }

  return summaries.sort((a, b) => b.totalArrear - a.totalArrear);
}
