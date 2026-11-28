import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  AcademicYear,
  AppUser,
  AuditLogEntry,
  BudgetPlan,
  CashAccount,
  CashTransaction,
  ClassRoom,
  EducationUnit,
  ExpenseRecord,
  FeeType,
  FinanceState,
  InstitutionSettings,
  InternalTransfer,
  Invoice,
  PageId,
  PaymentMethod,
  PayrollPayment,
  PayrollRecord,
  RoleType,
  ScholarshipRecord,
  StaffMember,
  Student,
  StudentPayment,
  TransferProofSubmission,
  WhatsAppTemplate,
} from '../types/finance';
import {
  loadFinanceState,
  resetFinanceState,
  saveFinanceState,
  validateBackupPayload,
} from '../data/repository';
import {
  computeAllAccountBalances,
  computeInvoiceDiscount,
  computeInvoiceRemaining,
  deriveInvoiceStatus,
} from '../logic/financialEngine';
import {
  formatPeriodLabel,
  formatRupiah,
  generateId,
  ROLE_MATRIX,
  todayISO,
} from '../utils/formatters';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  title: string;
  description?: string;
}

export interface ConfirmRequest {
  title: string;
  description: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
}

interface ActionResult {
  ok: boolean;
  message: string;
  data?: unknown;
}

interface FinanceContextValue {
  state: FinanceState;
  currentUser: AppUser;
  activePage: PageId;
  showLanding: boolean;
  darkMode: boolean;
  toasts: ToastMessage[];
  confirmRequest: ConfirmRequest | null;
  accountBalances: Record<string, number>;
  setActivePage: (page: PageId) => void;
  enterAppAsRole: (role: RoleType) => void;
  exitToLanding: () => void;
  switchDemoRole: (role: RoleType) => void;
  toggleDarkMode: () => void;
  notify: (type: ToastMessage['type'], title: string, description?: string) => void;
  dismissToast: (id: string) => void;
  requestConfirm: (req: ConfirmRequest) => void;
  closeConfirm: () => void;

  // Master Data Actions
  saveStudent: (student: Omit<Student, 'id'> & { id?: string }) => ActionResult;
  deactivateStudent: (studentId: string) => ActionResult;
  importStudentsBatch: (rows: Omit<Student, 'id'>[]) => ActionResult;
  promoteStudentsClass: (fromClassId: string, toClassId: string) => ActionResult;
  saveStaff: (staff: Omit<StaffMember, 'id'> & { id?: string }) => ActionResult;
  saveUnit: (unit: Omit<EducationUnit, 'id'> & { id?: string }) => ActionResult;
  saveClassRoom: (cls: Omit<ClassRoom, 'id'> & { id?: string }) => ActionResult;
  saveAcademicYear: (ay: Omit<AcademicYear, 'id'> & { id?: string }) => ActionResult;
  setActiveAcademicYear: (id: string) => ActionResult;

  // Billing & Payment Actions
  saveFeeType: (feeType: Omit<FeeType, 'id'> & { id?: string }) => ActionResult;
  generateInvoices: (params: {
    feeTypeId: string;
    period: string;
    dueDate: string;
    scope: 'ALL' | 'UNIT' | 'CLASS' | 'STUDENT';
    targetId?: string;
    customAmount?: number;
  }) => ActionResult;
  cancelInvoice: (invoiceId: string, reason: string) => ActionResult;
  recordStudentPayment: (params: {
    studentId: string;
    allocations: { invoiceId: string; amount: number }[];
    method: PaymentMethod;
    accountId: string;
    paymentDate: string;
    notes?: string;
  }) => ActionResult;
  voidStudentPayment: (paymentId: string, reason: string) => ActionResult;
  saveScholarship: (record: Omit<ScholarshipRecord, 'id'> & { id?: string }) => ActionResult;
  toggleScholarshipActive: (id: string) => ActionResult;
  submitTransferProof: (params: {
    studentId: string;
    invoiceId: string;
    amount: number;
    transferDate: string;
    bankName: string;
    proofFileName: string;
    notes?: string;
  }) => ActionResult;
  verifyTransferProof: (proofId: string, approve: boolean, accountId?: string) => ActionResult;

  // Treasury & Payroll & Budget Actions
  addManualIncome: (params: {
    date: string;
    category: string;
    accountId: string;
    unitId?: string;
    amount: number;
    description: string;
    counterparty: string;
    evidenceNote?: string;
  }) => ActionResult;
  addIncomeCategory: (category: string) => ActionResult;
  addExpense: (params: {
    date: string;
    category: string;
    unitId: string;
    accountId: string;
    amount: number;
    description: string;
    vendorName?: string;
    evidenceNote?: string;
  }) => ActionResult;
  approveOrRejectExpense: (
    expenseId: string,
    approve: boolean,
    rejectionReason?: string
  ) => ActionResult;
  saveCashAccount: (acc: Omit<CashAccount, 'id'> & { id?: string }) => ActionResult;
  reconcileAccount: (accountId: string, actualBalance: number) => ActionResult;
  createInternalTransfer: (params: {
    date: string;
    fromAccountId: string;
    toAccountId: string;
    amount: number;
    description: string;
  }) => ActionResult;
  generateMonthlyPayroll: (period: string) => ActionResult;
  payPayroll: (params: {
    payrollId: string;
    amount: number;
    accountId: string;
    method: PaymentMethod;
    paymentDate: string;
    notes?: string;
  }) => ActionResult;
  saveBudgetPlan: (plan: Omit<BudgetPlan, 'id'> & { id?: string }) => ActionResult;

  // Settings, WA, Backup & Reset
  updateWaTemplate: (template: WhatsAppTemplate) => ActionResult;
  logWaReminder: (params: {
    studentId: string;
    templateKey: string;
    messagePreview: string;
  }) => void;
  updateSettings: (partial: Partial<InstitutionSettings>) => ActionResult;
  saveUser: (user: Omit<AppUser, 'id'> & { id?: string }) => ActionResult;
  restoreFromBackup: (rawPayload: unknown) => ActionResult;
  resetDemoData: () => void;
}

const FinanceContext = createContext<FinanceContextValue | null>(null);

const THEME_KEY = 'sakita_finance_theme';

export const FinanceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<FinanceState>(() => loadFinanceState());
  const [showLanding, setShowLanding] = useState<boolean>(true);
  const [activePage, setActivePageState] = useState<PageId>('dashboard');
  const [currentRole, setCurrentRole] = useState<RoleType>('SUPER_ADMIN');
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(THEME_KEY) === 'dark';
    } catch {
      return false;
    }
  });
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [confirmRequest, setConfirmRequest] = useState<ConfirmRequest | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem(THEME_KEY, darkMode ? 'dark' : 'light');
    } catch {
      // ignore storage error
    }
  }, [darkMode]);

  const currentUser = useMemo<AppUser>(() => {
    return (
      state.users.find((u) => u.role === currentRole && u.isActive) ||
      state.users[0]
    );
  }, [state.users, currentRole]);

  const accountBalances = useMemo(() => computeAllAccountBalances(state), [state]);

  const notify = (
    type: ToastMessage['type'],
    title: string,
    description?: string
  ) => {
    const id = generateId('TST');
    setToasts((prev) => [...prev.slice(-3), { id, type, title, description }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const commitState = (
    updater: (prev: FinanceState) => FinanceState,
    audit?: Omit<AuditLogEntry, 'id' | 'timestamp' | 'actorName' | 'actorRole'>
  ) => {
    setState((prev) => {
      let next = updater(prev);
      if (audit) {
        const entry: AuditLogEntry = {
          id: generateId('AUD'),
          timestamp: new Date().toISOString(),
          actorName: currentUser.name,
          actorRole: currentUser.role,
          ...audit,
        };
        next = {
          ...next,
          auditLogs: [entry, ...next.auditLogs].slice(0, 500),
        };
      }
      saveFinanceState(next);
      return next;
    });
  };

  const setActivePage = (page: PageId) => {
    const allowed = ROLE_MATRIX[currentRole].allowedPages;
    if (currentRole !== 'WALI_SISWA' && !allowed.includes(page)) {
      notify(
        'warning',
        'Akses Terbatas',
        `Peran ${ROLE_MATRIX[currentRole].label} tidak memiliki hak akses ke modul ini.`
      );
      return;
    }
    setActivePageState(page);
  };

  const enterAppAsRole = (role: RoleType) => {
    setCurrentRole(role);
    setShowLanding(false);
    if (role !== 'WALI_SISWA') {
      const allowed = ROLE_MATRIX[role].allowedPages;
      setActivePageState(allowed.includes('dashboard') ? 'dashboard' : allowed[0] || 'dashboard');
    }
    notify(
      'info',
      `Mode Demo — ${ROLE_MATRIX[role].label}`,
      'Simulasi pergantian peran aktif. Tidak merepresentasikan autentikasi produksi.'
    );
  };

  const exitToLanding = () => {
    setShowLanding(true);
  };

  const switchDemoRole = (role: RoleType) => {
    setCurrentRole(role);
    if (role !== 'WALI_SISWA') {
      const allowed = ROLE_MATRIX[role].allowedPages;
      if (!allowed.includes(activePage)) {
        setActivePageState(allowed[0] || 'dashboard');
      }
    }
    notify('info', `Peran Diganti: ${ROLE_MATRIX[role].label}`);
  };

  const toggleDarkMode = () => setDarkMode((d) => !d);

  // ---------------- MASTER DATA ----------------
  const saveStudent: FinanceContextValue['saveStudent'] = (input) => {
    if (!input.fullName.trim() || !input.nis.trim()) {
      return { ok: false, message: 'Nama lengkap dan Nomor Induk wajib diisi.' };
    }
    if (input.monthlySppAmount < 0 || !Number.isFinite(input.monthlySppAmount)) {
      return { ok: false, message: 'Nominal SPP tidak boleh bernilai negatif.' };
    }
    const duplicateNis = state.students.find(
      (s) => s.nis === input.nis.trim() && s.id !== input.id
    );
    if (duplicateNis) {
      return { ok: false, message: `Nomor induk ${input.nis} sudah terdaftar.` };
    }

    const isEdit = Boolean(input.id);
    const id = input.id || generateId('STD');
    const clean: Student = {
      ...input,
      id,
      nis: input.nis.trim(),
      fullName: input.fullName.trim(),
      monthlySppAmount: Math.round(input.monthlySppAmount),
    };

    commitState(
      (prev) => ({
        ...prev,
        students: isEdit
          ? prev.students.map((s) => (s.id === id ? clean : s))
          : [clean, ...prev.students],
      }),
      {
        action: 'UBAH_DATA',
        module: 'Data Siswa/Santri',
        summary: `${isEdit ? 'Memperbarui' : 'Menambahkan'} data ${state.settings.studentTerm} ${clean.fullName} (NIS ${clean.nis}).`,
        referenceId: id,
      }
    );
    notify('success', isEdit ? 'Data diperbarui' : 'Data ditambahkan', clean.fullName);
    return { ok: true, message: 'Berhasil disimpan.', data: clean };
  };

  const deactivateStudent: FinanceContextValue['deactivateStudent'] = (studentId) => {
    const target = state.students.find((s) => s.id === studentId);
    if (!target) return { ok: false, message: 'Data tidak ditemukan.' };
    const nextStatus = target.status === 'NONAKTIF' ? 'AKTIF' : 'NONAKTIF';
    commitState(
      (prev) => ({
        ...prev,
        students: prev.students.map((s) =>
          s.id === studentId ? { ...s, status: nextStatus } : s
        ),
      }),
      {
        action: 'UBAH_DATA',
        module: 'Data Siswa/Santri',
        summary: `Mengubah status ${target.fullName} menjadi ${nextStatus}.`,
        referenceId: studentId,
      }
    );
    notify('success', `Status diubah menjadi ${nextStatus}`, target.fullName);
    return { ok: true, message: 'Status diperbarui.' };
  };

  const importStudentsBatch: FinanceContextValue['importStudentsBatch'] = (rows) => {
    if (rows.length === 0) return { ok: false, message: 'Tidak ada baris valid untuk diimpor.' };
    const existingNis = new Set(state.students.map((s) => s.nis));
    const accepted: Student[] = [];
    let skipped = 0;

    for (const r of rows) {
      if (!r.nis || !r.fullName || existingNis.has(r.nis)) {
        skipped++;
        continue;
      }
      existingNis.add(r.nis);
      accepted.push({
        ...r,
        id: generateId('STD'),
        monthlySppAmount: Math.max(0, Math.round(r.monthlySppAmount || 0)),
      });
    }

    if (accepted.length === 0) {
      return { ok: false, message: 'Seluruh baris dilewati karena duplikasi NIS atau data tidak lengkap.' };
    }

    commitState(
      (prev) => ({ ...prev, students: [...accepted, ...prev.students] }),
      {
        action: 'UBAH_DATA',
        module: 'Data Siswa/Santri',
        summary: `Impor Excel berhasil menambahkan ${accepted.length} data (${skipped} dilewati).`,
      }
    );
    notify('success', 'Impor Excel Selesai', `${accepted.length} data ditambahkan, ${skipped} dilewati.`);
    return { ok: true, message: `${accepted.length} data berhasil diimpor.` };
  };

  const promoteStudentsClass: FinanceContextValue['promoteStudentsClass'] = (
    fromClassId,
    toClassId
  ) => {
    if (!fromClassId || !toClassId || fromClassId === toClassId) {
      return { ok: false, message: 'Pilih kelas asal dan kelas tujuan yang berbeda.' };
    }
    const targetCls = state.classes.find((c) => c.id === toClassId);
    if (!targetCls) return { ok: false, message: 'Kelas tujuan tidak ditemukan.' };
    const targetUnit = state.units.find((u) => u.id === targetCls.unitId);

    const affected = state.students.filter(
      (s) => s.classId === fromClassId && s.status === 'AKTIF'
    );
    if (affected.length === 0) {
      return { ok: false, message: 'Tidak ada siswa aktif pada kelas asal tersebut.' };
    }

    commitState(
      (prev) => ({
        ...prev,
        students: prev.students.map((s) =>
          s.classId === fromClassId && s.status === 'AKTIF'
            ? {
                ...s,
                classId: toClassId,
                unitId: targetCls.unitId,
                monthlySppAmount:
                  targetCls.customSppAmount ?? targetUnit?.defaultSppAmount ?? s.monthlySppAmount,
              }
            : s
        ),
      }),
      {
        action: 'UBAH_DATA',
        module: 'Kenaikan Kelas Massal',
        summary: `Memindahkan ${affected.length} ${state.settings.studentTerm} aktif ke kelas ${targetCls.name}.`,
        referenceId: toClassId,
      }
    );
    notify('success', 'Kenaikan Kelas Berhasil', `${affected.length} data dipindahkan ke ${targetCls.name}.`);
    return { ok: true, message: `${affected.length} siswa dipindahkan.` };
  };

  const saveStaff: FinanceContextValue['saveStaff'] = (input) => {
    if (!input.fullName.trim() || !input.nip.trim()) {
      return { ok: false, message: 'Nama dan NIP/NIY wajib diisi.' };
    }
    if (input.baseSalary < 0 || input.allowance < 0) {
      return { ok: false, message: 'Nominal gaji/tunjangan tidak boleh negatif.' };
    }
    const isEdit = Boolean(input.id);
    const id = input.id || generateId('STF');
    const clean: StaffMember = {
      ...input,
      id,
      baseSalary: Math.round(input.baseSalary),
      allowance: Math.round(input.allowance),
      defaultBonus: Math.round(input.defaultBonus || 0),
      defaultDeduction: Math.round(input.defaultDeduction || 0),
    };
    commitState(
      (prev) => ({
        ...prev,
        staff: isEdit ? prev.staff.map((st) => (st.id === id ? clean : st)) : [clean, ...prev.staff],
      }),
      {
        action: 'UBAH_DATA',
        module: 'Data Guru & Karyawan',
        summary: `${isEdit ? 'Memperbarui' : 'Menambahkan'} pegawai ${clean.fullName} (${clean.position}).`,
        referenceId: id,
      }
    );
    notify('success', isEdit ? 'Data pegawai diperbarui' : 'Pegawai ditambahkan', clean.fullName);
    return { ok: true, message: 'Berhasil disimpan.' };
  };

  const saveUnit: FinanceContextValue['saveUnit'] = (input) => {
    if (!input.name.trim() || !input.code.trim()) {
      return { ok: false, message: 'Kode dan nama unit pendidikan wajib diisi.' };
    }
    if (input.defaultSppAmount < 0) {
      return { ok: false, message: 'Nominal SPP default tidak boleh negatif.' };
    }
    const isEdit = Boolean(input.id);
    const id = input.id || generateId('UNIT');
    const clean: EducationUnit = {
      ...input,
      id,
      defaultSppAmount: Math.round(input.defaultSppAmount),
    };
    commitState(
      (prev) => ({
        ...prev,
        units: isEdit ? prev.units.map((u) => (u.id === id ? clean : u)) : [...prev.units, clean],
      }),
      {
        action: 'UBAH_DATA',
        module: 'Unit Pendidikan',
        summary: `${isEdit ? 'Memperbarui' : 'Menambahkan'} unit ${clean.name} (SPP standar ${formatRupiah(clean.defaultSppAmount)}).`,
        referenceId: id,
      }
    );
    notify('success', 'Unit pendidikan disimpan', clean.name);
    return { ok: true, message: 'Berhasil.' };
  };

  const saveClassRoom: FinanceContextValue['saveClassRoom'] = (input) => {
    if (!input.name.trim() || !input.unitId) {
      return { ok: false, message: 'Nama kelas dan unit pendidikan wajib diisi.' };
    }
    const isEdit = Boolean(input.id);
    const id = input.id || generateId('CLS');
    const clean: ClassRoom = { ...input, id };
    commitState(
      (prev) => ({
        ...prev,
        classes: isEdit ? prev.classes.map((c) => (c.id === id ? clean : c)) : [...prev.classes, clean],
      }),
      {
        action: 'UBAH_DATA',
        module: 'Kelas & Rombel',
        summary: `${isEdit ? 'Memperbarui' : 'Menambahkan'} kelas ${clean.name}.`,
        referenceId: id,
      }
    );
    notify('success', 'Kelas disimpan', clean.name);
    return { ok: true, message: 'Berhasil.' };
  };

  const saveAcademicYear: FinanceContextValue['saveAcademicYear'] = (input) => {
    if (!input.name.trim()) return { ok: false, message: 'Nama tahun pelajaran wajib diisi.' };
    const isEdit = Boolean(input.id);
    const id = input.id || generateId('AY');
    const clean: AcademicYear = { ...input, id };
    commitState(
      (prev) => ({
        ...prev,
        academicYears: isEdit
          ? prev.academicYears.map((a) => (a.id === id ? clean : a))
          : [...prev.academicYears, clean],
      }),
      {
        action: 'UBAH_DATA',
        module: 'Tahun Pelajaran',
        summary: `${isEdit ? 'Memperbarui' : 'Menambahkan'} tahun pelajaran ${clean.name}.`,
        referenceId: id,
      }
    );
    notify('success', 'Tahun pelajaran disimpan', clean.name);
    return { ok: true, message: 'Berhasil.' };
  };

  const setActiveAcademicYear: FinanceContextValue['setActiveAcademicYear'] = (id) => {
    const target = state.academicYears.find((a) => a.id === id);
    if (!target) return { ok: false, message: 'Tahun pelajaran tidak ditemukan.' };
    commitState(
      (prev) => ({
        ...prev,
        academicYears: prev.academicYears.map((a) => ({ ...a, isActive: a.id === id })),
        settings: { ...prev.settings, activeAcademicYear: target.name },
      }),
      {
        action: 'UBAH_PENGATURAN',
        module: 'Tahun Pelajaran',
        summary: `Mengaktifkan Tahun Pelajaran ${target.name}.`,
        referenceId: id,
      }
    );
    notify('success', 'Tahun Pelajaran Aktif Diubah', target.name);
    return { ok: true, message: 'Berhasil.' };
  };

  // ---------------- BILLING & PAYMENTS ----------------
  const saveFeeType: FinanceContextValue['saveFeeType'] = (input) => {
    if (!input.name.trim() || !input.code.trim()) {
      return { ok: false, message: 'Kode dan nama jenis biaya wajib diisi.' };
    }
    if (input.defaultAmount < 0) {
      return { ok: false, message: 'Nominal biaya tidak boleh negatif.' };
    }
    const isEdit = Boolean(input.id);
    const id = input.id || generateId('FEE');
    const clean: FeeType = {
      ...input,
      id,
      defaultAmount: Math.round(input.defaultAmount),
    };
    commitState(
      (prev) => ({
        ...prev,
        feeTypes: isEdit ? prev.feeTypes.map((f) => (f.id === id ? clean : f)) : [...prev.feeTypes, clean],
      }),
      {
        action: 'UBAH_PENGATURAN',
        module: 'Pengaturan Biaya',
        summary: `${isEdit ? 'Memperbarui' : 'Menambahkan'} jenis biaya ${clean.name}.`,
        referenceId: id,
      }
    );
    notify('success', 'Pengaturan biaya disimpan', clean.name);
    return { ok: true, message: 'Berhasil.' };
  };

  const generateInvoices: FinanceContextValue['generateInvoices'] = ({
    feeTypeId,
    period,
    dueDate,
    scope,
    targetId,
    customAmount,
  }) => {
    const feeType = state.feeTypes.find((f) => f.id === feeTypeId);
    if (!feeType) return { ok: false, message: 'Jenis tagihan tidak ditemukan.' };
    if (!period || !dueDate) return { ok: false, message: 'Periode dan tanggal jatuh tempo wajib diisi.' };

    const targets = state.students.filter((s) => {
      if (s.status !== 'AKTIF') return false;
      if (scope === 'UNIT') return s.unitId === targetId;
      if (scope === 'CLASS') return s.classId === targetId;
      if (scope === 'STUDENT') return s.id === targetId;
      return true;
    });

    if (targets.length === 0) {
      return { ok: false, message: 'Tidak ada siswa aktif yang sesuai dengan target pilihan.' };
    }

    // Duplicate invoice guard: studentId::period::feeTypeId (non-cancelled)
    const existingKeys = new Set(
      state.invoices
        .filter((inv) => inv.status !== 'DIBATALKAN')
        .map((inv) => `${inv.studentId}::${inv.period}::${inv.feeTypeId}`)
    );

    const created: Invoice[] = [];
    let skipped = 0;
    const periodLabel = formatPeriodLabel(period);
    const baseSeq = state.invoices.length + 1;

    targets.forEach((student, idx) => {
      const key = `${student.id}::${period}::${feeTypeId}`;
      if (existingKeys.has(key)) {
        skipped++;
        return;
      }

      const cls = state.classes.find((c) => c.id === student.classId);
      let grossAmount = 0;
      if (customAmount !== undefined && customAmount > 0) {
        grossAmount = Math.round(customAmount);
      } else if (feeType.code === 'SPP') {
        grossAmount = cls?.customSppAmount ?? student.monthlySppAmount;
      } else {
        grossAmount = feeType.unitOverrides[student.unitId] ?? feeType.defaultAmount;
      }

      // Apply active scholarships/waivers ONLY for SPP or if specified
      const { discountAmount, subsidyAmount } =
        feeType.code === 'SPP'
          ? computeInvoiceDiscount(grossAmount, student.id, period, state.scholarships)
          : { discountAmount: 0, subsidyAmount: 0 };

      const netAmount = Math.max(0, grossAmount - discountAmount);
      const status = deriveInvoiceStatus(netAmount, 0, dueDate);
      const seqNum = baseSeq + idx;

      created.push({
        id: generateId('INV'),
        invoiceNumber: `TAG/${feeType.code}/${period.replace('-', '')}/${String(seqNum).padStart(4, '0')}`,
        studentId: student.id,
        unitId: student.unitId,
        classId: student.classId,
        feeTypeId: feeType.id,
        feeTypeName: feeType.name,
        period,
        periodLabel,
        issueDate: todayISO(),
        dueDate,
        grossAmount,
        discountAmount,
        subsidyAmount,
        netAmount,
        paidAmount: 0,
        status,
      });
    });

    if (created.length === 0) {
      notify(
        'warning',
        'Tidak Ada Tagihan Baru',
        `Seluruh ${skipped} tagihan ${feeType.name} periode ${periodLabel} sudah pernah diterbitkan (proteksi tagihan ganda aktif).`
      );
      return {
        ok: false,
        message: `Seluruh ${skipped} tagihan sudah ada (duplikasi dicegah).`,
      };
    }

    commitState(
      (prev) => ({
        ...prev,
        invoices: [...created, ...prev.invoices],
      }),
      {
        action: 'GENERATE_TAGIHAN',
        module: 'Tagihan SPP',
        summary: `Menerbitkan ${created.length} tagihan ${feeType.name} (${periodLabel}). ${skipped} duplikat dicegah.`,
        referenceId: `${feeType.code}-${period}`,
      }
    );

    notify(
      'success',
      'Generate Tagihan Berhasil',
      `${created.length} tagihan diterbitkan (${skipped} duplikat dicegah).`
    );
    return { ok: true, message: `${created.length} tagihan diterbitkan.` };
  };

  const cancelInvoice: FinanceContextValue['cancelInvoice'] = (invoiceId, reason) => {
    const inv = state.invoices.find((i) => i.id === invoiceId);
    if (!inv) return { ok: false, message: 'Tagihan tidak ditemukan.' };
    if (inv.paidAmount > 0) {
      return {
        ok: false,
        message: 'Tagihan yang sudah memiliki pembayaran tidak dapat dibatalkan langsung. Batalkan pembayaran terkait terlebih dahulu.',
      };
    }
    if (!reason.trim()) return { ok: false, message: 'Alasan pembatalan wajib diisi.' };

    commitState(
      (prev) => ({
        ...prev,
        invoices: prev.invoices.map((i) =>
          i.id === invoiceId ? { ...i, status: 'DIBATALKAN', cancelledReason: reason.trim() } : i
        ),
      }),
      {
        action: 'UBAH_TAGIHAN',
        module: 'Tagihan SPP',
        summary: `Membatalkan tagihan ${inv.invoiceNumber}. Alasan: ${reason.trim()}`,
        referenceId: invoiceId,
      }
    );
    notify('info', 'Tagihan Dibatalkan', inv.invoiceNumber);
    return { ok: true, message: 'Tagihan dibatalkan.' };
  };

  const recordStudentPayment: FinanceContextValue['recordStudentPayment'] = ({
    studentId,
    allocations,
    method,
    accountId,
    paymentDate,
    notes,
  }) => {
    const student = state.students.find((s) => s.id === studentId);
    if (!student) return { ok: false, message: 'Siswa tidak ditemukan.' };
    const validAllocations = allocations.filter((a) => a.amount > 0);
    if (validAllocations.length === 0) {
      return { ok: false, message: 'Masukkan nominal pembayaran lebih dari Rp0.' };
    }

    // Validate every allocation against remaining balance to prevent overpayment & double payment
    for (const alloc of validAllocations) {
      if (!Number.isFinite(alloc.amount) || alloc.amount <= 0) {
        return { ok: false, message: 'Nominal pembayaran harus bilangan positif.' };
      }
      const inv = state.invoices.find((i) => i.id === alloc.invoiceId && i.studentId === studentId);
      if (!inv) return { ok: false, message: 'Tagihan tidak valid.' };
      if (inv.status === 'DIBATALKAN' || inv.status === 'LUNAS' || inv.status === 'DIBEBASKAN') {
        return {
          ok: false,
          message: `Tagihan ${inv.invoiceNumber} berstatus ${inv.status} sehingga tidak dapat dibayar lagi.`,
        };
      }
      const remaining = computeInvoiceRemaining(inv);
      if (Math.round(alloc.amount) > remaining) {
        return {
          ok: false,
          message: `Nominal bayar (${formatRupiah(alloc.amount)}) melebihi sisa tagihan ${inv.invoiceNumber} (${formatRupiah(remaining)}). Alokasikan kelebihan ke tagihan lain.`,
        };
      }
    }

    const newPayments: StudentPayment[] = [];
    const newCashTxs: CashTransaction[] = [];
    const updatedInvoices = [...state.invoices];
    const seqBase = state.studentPayments.length + 1;

    validAllocations.forEach((alloc, idx) => {
      const invIdx = updatedInvoices.findIndex((i) => i.id === alloc.invoiceId);
      const inv = updatedInvoices[invIdx];
      const payAmt = Math.round(alloc.amount);
      const newPaid = inv.paidAmount + payAmt;
      const remainingAfter = Math.max(0, inv.netAmount - newPaid);
      const nextStatus = deriveInvoiceStatus(inv.netAmount, newPaid, inv.dueDate);

      updatedInvoices[invIdx] = {
        ...inv,
        paidAmount: newPaid,
        status: nextStatus,
      };

      const payId = generateId('PAY');
      const seqStr = String(seqBase + idx).padStart(4, '0');
      const refNo = `TRX-SPP-${paymentDate.replace(/-/g, '')}-${seqStr}`;
      const receiptNo = `${state.settings.receiptPrefix}/${paymentDate.slice(0, 7).replace('-', '')}/${seqStr}`;

      const payment: StudentPayment = {
        id: payId,
        referenceNumber: refNo,
        receiptNumber: receiptNo,
        studentId: student.id,
        invoiceId: inv.id,
        invoiceNumber: inv.invoiceNumber,
        feeTypeName: inv.feeTypeName,
        periodLabel: inv.periodLabel,
        paymentDate,
        amount: payAmt,
        remainingAfterPayment: remainingAfter,
        method,
        accountId,
        officerName: currentUser.name,
        notes: notes?.trim() || undefined,
        status: 'TERVERIFIKASI',
      };
      newPayments.push(payment);

      // Single linked cash ledger entry (NEVER double-counted!)
      const cashCategory = inv.feeTypeName.toLowerCase().includes('spp')
        ? 'SPP'
        : inv.feeTypeName.toLowerCase().includes('gedung')
        ? 'Uang Pembangunan'
        : 'Daftar Ulang';

      newCashTxs.push({
        id: generateId('TX'),
        referenceNumber: refNo,
        date: paymentDate,
        type: 'PEMASUKAN',
        sourceType: 'SPP_PAYMENT',
        sourceId: payId,
        accountId,
        category: cashCategory,
        unitId: student.unitId,
        amount: payAmt,
        description: `Pembayaran ${inv.feeTypeName} (${inv.periodLabel}) - ${student.fullName}`,
        counterparty: student.guardianName,
        evidenceNote: receiptNo,
        createdBy: currentUser.name,
        status: 'TERVERIFIKASI',
      });
    });

    const totalPaidNow = newPayments.reduce((s, p) => s + p.amount, 0);

    commitState(
      (prev) => ({
        ...prev,
        invoices: updatedInvoices,
        studentPayments: [...newPayments, ...prev.studentPayments],
        cashTransactions: [...newCashTxs, ...prev.cashTransactions],
      }),
      {
        action: 'VERIFIKASI_PEMBAYARAN',
        module: 'Pembayaran Siswa',
        summary: `Menerima pembayaran ${formatRupiah(totalPaidNow)} dari ${student.fullName} untuk ${newPayments.length} tagihan (${method}).`,
        referenceId: newPayments[0]?.receiptNumber,
      }
    );

    notify(
      'success',
      'Pembayaran Tercatat & Terverifikasi',
      `${student.fullName} — ${formatRupiah(totalPaidNow)} (${newPayments[0]?.receiptNumber})`
    );
    return { ok: true, message: 'Pembayaran berhasil dicatat.', data: newPayments };
  };

  const voidStudentPayment: FinanceContextValue['voidStudentPayment'] = (paymentId, reason) => {
    if (!ROLE_MATRIX[currentRole].canVoidTransaction) {
      return { ok: false, message: 'Peran Anda tidak berwenang membatalkan transaksi terverifikasi.' };
    }
    if (!reason.trim()) {
      return { ok: false, message: 'Alasan koreksi/pembatalan wajib diisi untuk jejak audit.' };
    }
    const payment = state.studentPayments.find((p) => p.id === paymentId);
    if (!payment || payment.status === 'DIBATALKAN') {
      return { ok: false, message: 'Transaksi tidak ditemukan atau sudah dibatalkan.' };
    }

    commitState(
      (prev) => {
        const nextPayments = prev.studentPayments.map((p) =>
          p.id === paymentId
            ? {
                ...p,
                status: 'DIBATALKAN' as const,
                voidReason: reason.trim(),
                voidedAt: new Date().toISOString(),
                voidedBy: currentUser.name,
              }
            : p
        );

        const nextCash = prev.cashTransactions.map((tx) =>
          tx.sourceType === 'SPP_PAYMENT' && tx.sourceId === paymentId
            ? { ...tx, status: 'DIBATALKAN' as const, voidReason: reason.trim() }
            : tx
        );

        const nextInvoices = prev.invoices.map((inv) => {
          if (inv.id !== payment.invoiceId) return inv;
          const updatedPaid = Math.max(0, inv.paidAmount - payment.amount);
          return {
            ...inv,
            paidAmount: updatedPaid,
            status: deriveInvoiceStatus(inv.netAmount, updatedPaid, inv.dueDate),
          };
        });

        return {
          ...prev,
          studentPayments: nextPayments,
          cashTransactions: nextCash,
          invoices: nextInvoices,
        };
      },
      {
        action: 'BATALKAN_TRANSAKSI',
        module: 'Pembayaran Siswa',
        summary: `Membatalkan kuitansi ${payment.receiptNumber} (${formatRupiah(payment.amount)}). Alasan: ${reason.trim()}`,
        referenceId: payment.receiptNumber,
      }
    );

    notify('warning', 'Transaksi Dibatalkan (Tercatat di Audit)', payment.receiptNumber);
    return { ok: true, message: 'Transaksi berhasil dibatalkan dan saldo dikoreksi.' };
  };

  const saveScholarship: FinanceContextValue['saveScholarship'] = (input) => {
    if (!input.studentId || !input.title.trim()) {
      return { ok: false, message: 'Siswa dan nama program keringanan wajib diisi.' };
    }
    if (input.value < 0 || (input.discountMode === 'PERSEN' && input.value > 100)) {
      return { ok: false, message: 'Nilai potongan tidak valid.' };
    }
    const isEdit = Boolean(input.id);
    const id = input.id || generateId('SCH');
    const clean: ScholarshipRecord = {
      ...input,
      id,
      value: Math.round(input.value),
    };

    const student = state.students.find((s) => s.id === clean.studentId);

    commitState(
      (prev) => {
        const nextScholarships = isEdit
          ? prev.scholarships.map((sc) => (sc.id === id ? clean : sc))
          : [clean, ...prev.scholarships];

        const nextStudents = prev.students.map((s) =>
          s.id === clean.studentId ? { ...s, hasScholarship: true } : s
        );

        // Also recalculate unpaid invoices in validity range so user immediately sees impact!
        const nextInvoices = prev.invoices.map((inv) => {
          if (
            inv.studentId !== clean.studentId ||
            inv.status === 'DIBATALKAN' ||
            inv.paidAmount > 0 ||
            !inv.feeTypeName.toLowerCase().includes('spp')
          ) {
            return inv;
          }
          const { discountAmount, subsidyAmount } = computeInvoiceDiscount(
            inv.grossAmount,
            inv.studentId,
            inv.period,
            nextScholarships
          );
          const netAmount = Math.max(0, inv.grossAmount - discountAmount);
          return {
            ...inv,
            discountAmount,
            subsidyAmount,
            netAmount,
            status: deriveInvoiceStatus(netAmount, inv.paidAmount, inv.dueDate),
          };
        });

        return {
          ...prev,
          scholarships: nextScholarships,
          students: nextStudents,
          invoices: nextInvoices,
        };
      },
      {
        action: 'UBAH_TAGIHAN',
        module: 'Beasiswa & Keringanan',
        summary: `${isEdit ? 'Memperbarui' : 'Menetapkan'} ${clean.title} untuk ${student?.fullName || clean.studentId} (${clean.discountMode === 'PERSEN' ? `${clean.value}%` : formatRupiah(clean.value)}).`,
        referenceId: id,
      }
    );

    notify('success', 'Beasiswa / Keringanan Disimpan', `${student?.fullName || ''} — ${clean.title}`);
    return { ok: true, message: 'Berhasil disimpan.' };
  };

  const toggleScholarshipActive: FinanceContextValue['toggleScholarshipActive'] = (id) => {
    const sc = state.scholarships.find((x) => x.id === id);
    if (!sc) return { ok: false, message: 'Data tidak ditemukan.' };
    commitState(
      (prev) => ({
        ...prev,
        scholarships: prev.scholarships.map((x) =>
          x.id === id ? { ...x, isActive: !x.isActive } : x
        ),
      }),
      {
        action: 'UBAH_DATA',
        module: 'Beasiswa & Keringanan',
        summary: `${sc.isActive ? 'Menonaktifkan' : 'Mengaktifkan'} program ${sc.title}.`,
        referenceId: id,
      }
    );
    notify('info', sc.isActive ? 'Keringanan Dinonaktifkan' : 'Keringanan Diaktifkan');
    return { ok: true, message: 'Status diperbarui.' };
  };

  const submitTransferProof: FinanceContextValue['submitTransferProof'] = (params) => {
    if (params.amount <= 0) return { ok: false, message: 'Nominal transfer tidak valid.' };
    const proof: TransferProofSubmission = {
      id: generateId('PRF'),
      ...params,
      guardianName: currentUser.name,
      amount: Math.round(params.amount),
      status: 'MENUNGGU_VERIFIKASI',
      submittedAt: new Date().toISOString(),
    };
    commitState(
      (prev) => ({ ...prev, transferProofs: [proof, ...prev.transferProofs] }),
      {
        action: 'BUAT_TRANSAKSI',
        module: 'Portal Wali Siswa',
        summary: `Wali ${currentUser.name} mengunggah bukti transfer ${formatRupiah(proof.amount)} (${proof.proofFileName}).`,
        referenceId: proof.id,
      }
    );
    notify(
      'success',
      'Bukti Transfer Terkirim',
      'Menunggu verifikasi bendahara. Saldo tagihan diperbarui setelah diverifikasi.'
    );
    return { ok: true, message: 'Bukti transfer berhasil dikirim.' };
  };

  const verifyTransferProof: FinanceContextValue['verifyTransferProof'] = (
    proofId,
    approve,
    accountId = 'ACC-BSI'
  ) => {
    const proof = state.transferProofs.find((p) => p.id === proofId);
    if (!proof || proof.status !== 'MENUNGGU_VERIFIKASI') {
      return { ok: false, message: 'Bukti transfer sudah diproses atau tidak ditemukan.' };
    }
    if (approve) {
      const res = recordStudentPayment({
        studentId: proof.studentId,
        allocations: [{ invoiceId: proof.invoiceId, amount: proof.amount }],
        method: 'TRANSFER_BANK',
        accountId,
        paymentDate: proof.transferDate,
        notes: `Verifikasi bukti transfer Portal Wali (${proof.proofFileName})`,
      });
      if (!res.ok) return res;
    }
    commitState(
      (prev) => ({
        ...prev,
        transferProofs: prev.transferProofs.map((p) =>
          p.id === proofId
            ? { ...p, status: approve ? 'DIVERIFIKASI' : 'DITOLAK' }
            : p
        ),
      }),
      {
        action: 'VERIFIKASI_PEMBAYARAN',
        module: 'Verifikasi Bukti Transfer',
        summary: `${approve ? 'Menyetujui' : 'Menolak'} bukti transfer ${proof.proofFileName} (${formatRupiah(proof.amount)}).`,
        referenceId: proofId,
      }
    );
    if (!approve) notify('info', 'Bukti Transfer Ditolak');
    return { ok: true, message: approve ? 'Diverifikasi & dibukukan.' : 'Ditolak.' };
  };

  // ---------------- TREASURY, PAYROLL, BUDGET ----------------
  const addManualIncome: FinanceContextValue['addManualIncome'] = (params) => {
    if (params.amount <= 0 || !Number.isFinite(params.amount)) {
      return { ok: false, message: 'Nominal pemasukan harus lebih dari Rp0.' };
    }
    if (!params.category.trim() || !params.description.trim()) {
      return { ok: false, message: 'Kategori dan keterangan pemasukan wajib diisi.' };
    }
    if (params.category === 'SPP') {
      return {
        ok: false,
        message: 'Pemasukan SPP dicatat otomatis melalui modul Pembayaran Siswa agar tidak terjadi pencatatan ganda.',
      };
    }

    const refNo = `IN-${params.date.replace(/-/g, '')}-${String(state.cashTransactions.length + 1).padStart(4, '0')}`;
    const tx: CashTransaction = {
      id: generateId('TX'),
      referenceNumber: refNo,
      date: params.date,
      type: 'PEMASUKAN',
      sourceType: 'MANUAL_INCOME',
      sourceId: refNo,
      accountId: params.accountId,
      category: params.category,
      unitId: params.unitId || undefined,
      amount: Math.round(params.amount),
      description: params.description.trim(),
      counterparty: params.counterparty.trim(),
      evidenceNote: params.evidenceNote?.trim() || undefined,
      createdBy: currentUser.name,
      status: 'TERVERIFIKASI',
    };

    commitState(
      (prev) => ({ ...prev, cashTransactions: [tx, ...prev.cashTransactions] }),
      {
        action: 'BUAT_TRANSAKSI',
        module: 'Pemasukan',
        summary: `Mencatat pemasukan ${tx.category} sebesar ${formatRupiah(tx.amount)} (${tx.description}).`,
        referenceId: refNo,
      }
    );
    notify('success', 'Pemasukan Dicatat', `${tx.category} — ${formatRupiah(tx.amount)}`);
    return { ok: true, message: 'Pemasukan berhasil dicatat.' };
  };

  const addIncomeCategory: FinanceContextValue['addIncomeCategory'] = (category) => {
    const clean = category.trim();
    if (!clean) return { ok: false, message: 'Nama kategori tidak boleh kosong.' };
    if (state.settings.incomeCategories.includes(clean)) {
      return { ok: false, message: 'Kategori sudah tersedia.' };
    }
    commitState(
      (prev) => ({
        ...prev,
        settings: {
          ...prev.settings,
          incomeCategories: [...prev.settings.incomeCategories, clean],
        },
      }),
      {
        action: 'UBAH_PENGATURAN',
        module: 'Pemasukan',
        summary: `Menambahkan kategori pemasukan baru: ${clean}.`,
      }
    );
    notify('success', 'Kategori Ditambahkan', clean);
    return { ok: true, message: 'Berhasil.' };
  };

  const addExpense: FinanceContextValue['addExpense'] = (params) => {
    if (params.amount <= 0 || !Number.isFinite(params.amount)) {
      return { ok: false, message: 'Nominal pengeluaran harus lebih dari Rp0.' };
    }
    if (!params.category.trim() || !params.description.trim()) {
      return { ok: false, message: 'Kategori dan keterangan pengeluaran wajib diisi.' };
    }
    const id = generateId('EXP');
    const refNo = `OUT-${params.date.replace(/-/g, '')}-${String(state.expenses.length + 1).padStart(4, '0')}`;
    const autoApprove = ROLE_MATRIX[currentRole].canApproveExpense;

    const expense: ExpenseRecord = {
      id,
      referenceNumber: refNo,
      date: params.date,
      category: params.category,
      unitId: params.unitId,
      accountId: params.accountId,
      amount: Math.round(params.amount),
      description: params.description.trim(),
      vendorName: params.vendorName?.trim(),
      evidenceNote: params.evidenceNote?.trim(),
      requestedBy: currentUser.name,
      approvedBy: autoApprove ? currentUser.name : undefined,
      approvedAt: autoApprove ? new Date().toISOString() : undefined,
      status: autoApprove ? 'DIBAYAR' : 'MENUNGGU_PERSETUJUAN',
    };

    const postedTx: CashTransaction | null = autoApprove
      ? {
          id: generateId('TX'),
          referenceNumber: refNo,
          date: params.date,
          type: 'PENGELUARAN',
          sourceType: 'EXPENSE',
          sourceId: id,
          accountId: params.accountId,
          category: params.category,
          unitId: params.unitId,
          amount: Math.round(params.amount),
          description: params.description.trim(),
          counterparty: params.vendorName?.trim(),
          evidenceNote: params.evidenceNote?.trim(),
          createdBy: currentUser.name,
          status: 'TERVERIFIKASI',
        }
      : null;

    commitState(
      (prev) => ({
        ...prev,
        expenses: [expense, ...prev.expenses],
        cashTransactions: postedTx ? [postedTx, ...prev.cashTransactions] : prev.cashTransactions,
      }),
      {
        action: 'BUAT_TRANSAKSI',
        module: 'Pengeluaran',
        summary: `${autoApprove ? 'Mencatat & menyetujui' : 'Mengajukan'} pengeluaran ${expense.category} sebesar ${formatRupiah(expense.amount)} (${expense.description}).`,
        referenceId: refNo,
      }
    );

    notify(
      'success',
      autoApprove ? 'Pengeluaran Disetujui & Dibukukan' : 'Pengajuan Pengeluaran Dikirim',
      autoApprove
        ? `${expense.category} — ${formatRupiah(expense.amount)}`
        : 'Menunggu persetujuan Pimpinan sebelum mengurangi saldo kas.'
    );
    return { ok: true, message: 'Pengeluaran tersimpan.' };
  };

  const approveOrRejectExpense: FinanceContextValue['approveOrRejectExpense'] = (
    expenseId,
    approve,
    rejectionReason
  ) => {
    if (!ROLE_MATRIX[currentRole].canApproveExpense) {
      return { ok: false, message: 'Hanya Pimpinan atau Super Admin yang dapat menyetujui pengeluaran.' };
    }
    const exp = state.expenses.find((e) => e.id === expenseId);
    if (!exp || exp.status !== 'MENUNGGU_PERSETUJUAN') {
      return { ok: false, message: 'Pengeluaran sudah diproses atau tidak ditemukan.' };
    }

    if (approve) {
      const avail = accountBalances[exp.accountId] || 0;
      if (exp.amount > avail) {
        return {
          ok: false,
          message: `Saldo akun sumber tidak mencukupi (tersedia ${formatRupiah(avail)}).`,
        };
      }
    }

    const postedTx: CashTransaction | null = approve
      ? {
          id: generateId('TX'),
          referenceNumber: exp.referenceNumber,
          date: exp.date,
          type: 'PENGELUARAN',
          sourceType: 'EXPENSE',
          sourceId: exp.id,
          accountId: exp.accountId,
          category: exp.category,
          unitId: exp.unitId,
          amount: exp.amount,
          description: exp.description,
          counterparty: exp.vendorName,
          evidenceNote: exp.evidenceNote,
          createdBy: exp.requestedBy,
          status: 'TERVERIFIKASI',
        }
      : null;

    commitState(
      (prev) => ({
        ...prev,
        expenses: prev.expenses.map((e) =>
          e.id === expenseId
            ? {
                ...e,
                status: approve ? 'DIBAYAR' : 'DITOLAK',
                approvedBy: currentUser.name,
                approvedAt: new Date().toISOString(),
                rejectionReason: approve ? undefined : rejectionReason?.trim() || 'Ditolak oleh pimpinan',
              }
            : e
        ),
        cashTransactions: postedTx ? [postedTx, ...prev.cashTransactions] : prev.cashTransactions,
      }),
      {
        action: 'PERSETUJUAN_PENGELUARAN',
        module: 'Pengeluaran',
        summary: `${approve ? 'Menyetujui & membukukan' : 'Menolak'} pengeluaran ${exp.referenceNumber} (${formatRupiah(exp.amount)}).`,
        referenceId: exp.referenceNumber,
      }
    );
    notify(
      approve ? 'success' : 'warning',
      approve ? 'Pengeluaran Disetujui' : 'Pengeluaran Ditolak',
      exp.referenceNumber
    );
    return { ok: true, message: approve ? 'Disetujui.' : 'Ditolak.' };
  };

  const saveCashAccount: FinanceContextValue['saveCashAccount'] = (input) => {
    if (!input.name.trim() || !input.code.trim()) {
      return { ok: false, message: 'Kode dan nama akun kas/bank wajib diisi.' };
    }
    if (input.openingBalance < 0) {
      return { ok: false, message: 'Saldo awal tidak boleh negatif.' };
    }
    const isEdit = Boolean(input.id);
    const id = input.id || generateId('ACC');
    const clean: CashAccount = {
      ...input,
      id,
      openingBalance: Math.round(input.openingBalance),
    };
    commitState(
      (prev) => ({
        ...prev,
        accounts: isEdit ? prev.accounts.map((a) => (a.id === id ? clean : a)) : [...prev.accounts, clean],
      }),
      {
        action: 'UBAH_DATA',
        module: 'Kas & Bank',
        summary: `${isEdit ? 'Memperbarui' : 'Menambahkan'} akun ${clean.name} (Saldo awal ${formatRupiah(clean.openingBalance)}).`,
        referenceId: id,
      }
    );
    notify('success', 'Akun Kas & Bank Disimpan', clean.name);
    return { ok: true, message: 'Berhasil.' };
  };

  const reconcileAccount: FinanceContextValue['reconcileAccount'] = (
    accountId,
    actualBalance
  ) => {
    const acc = state.accounts.find((a) => a.id === accountId);
    if (!acc) return { ok: false, message: 'Akun tidak ditemukan.' };
    const bookBalance = accountBalances[accountId] || 0;
    const diff = Math.round(actualBalance) - bookBalance;

    commitState(
      (prev) => ({
        ...prev,
        accounts: prev.accounts.map((a) =>
          a.id === accountId
            ? {
                ...a,
                lastReconciledDate: todayISO(),
                lastReconciledBalance: Math.round(actualBalance),
              }
            : a
        ),
      }),
      {
        action: 'UBAH_DATA',
        module: 'Rekonsiliasi Kas & Bank',
        summary: `Rekonsiliasi ${acc.name}: Buku ${formatRupiah(bookBalance)} vs Fisik/Bank ${formatRupiah(actualBalance)} (Selisih ${formatRupiah(diff)}).`,
        referenceId: accountId,
      }
    );

    notify(
      diff === 0 ? 'success' : 'warning',
      diff === 0 ? 'Rekonsiliasi Sesuai (Selisih Rp0)' : 'Rekonsiliasi Dicatat dengan Selisih',
      `${acc.name} — Selisih ${formatRupiah(diff)}`
    );
    return { ok: true, message: 'Rekonsiliasi dicatat.' };
  };

  const createInternalTransfer: FinanceContextValue['createInternalTransfer'] = ({
    date,
    fromAccountId,
    toAccountId,
    amount,
    description,
  }) => {
    if (fromAccountId === toAccountId) {
      return { ok: false, message: 'Akun asal dan akun tujuan harus berbeda.' };
    }
    const cleanAmt = Math.round(amount);
    if (cleanAmt <= 0 || !Number.isFinite(cleanAmt)) {
      return { ok: false, message: 'Nominal transfer harus lebih dari Rp0.' };
    }
    const avail = accountBalances[fromAccountId] || 0;
    if (cleanAmt > avail) {
      return {
        ok: false,
        message: `Saldo akun asal tidak mencukupi (tersedia ${formatRupiah(avail)}).`,
      };
    }

    const fromAcc = state.accounts.find((a) => a.id === fromAccountId);
    const toAcc = state.accounts.find((a) => a.id === toAccountId);
    const id = generateId('TRF');
    const refNo = `TRF-${date.replace(/-/g, '')}-${String(state.transfers.length + 1).padStart(3, '0')}`;

    const transfer: InternalTransfer = {
      id,
      referenceNumber: refNo,
      date,
      fromAccountId,
      toAccountId,
      amount: cleanAmt,
      description: description.trim() || `Transfer dari ${fromAcc?.name} ke ${toAcc?.name}`,
      createdBy: currentUser.name,
      status: 'TERVERIFIKASI',
    };

    const txOut: CashTransaction = {
      id: generateId('TX'),
      referenceNumber: refNo,
      date,
      type: 'TRANSFER_KELUAR',
      sourceType: 'INTERNAL_TRANSFER',
      sourceId: id,
      accountId: fromAccountId,
      category: 'Transfer Antar Kas',
      amount: cleanAmt,
      description: `[Transfer Keluar → ${toAcc?.name}] ${transfer.description}`,
      createdBy: currentUser.name,
      status: 'TERVERIFIKASI',
    };

    const txIn: CashTransaction = {
      id: generateId('TX'),
      referenceNumber: refNo,
      date,
      type: 'TRANSFER_MASUK',
      sourceType: 'INTERNAL_TRANSFER',
      sourceId: id,
      accountId: toAccountId,
      category: 'Transfer Antar Kas',
      amount: cleanAmt,
      description: `[Transfer Masuk ← ${fromAcc?.name}] ${transfer.description}`,
      createdBy: currentUser.name,
      status: 'TERVERIFIKASI',
    };

    commitState(
      (prev) => ({
        ...prev,
        transfers: [transfer, ...prev.transfers],
        cashTransactions: [txIn, txOut, ...prev.cashTransactions],
      }),
      {
        action: 'BUAT_TRANSAKSI',
        module: 'Transfer Antar Kas',
        summary: `Transfer internal ${formatRupiah(cleanAmt)} dari ${fromAcc?.name} ke ${toAcc?.name} (tidak dihitung sebagai pemasukan/pengeluaran eksternal).`,
        referenceId: refNo,
      }
    );

    notify(
      'success',
      'Transfer Antar Kas Berhasil',
      `${formatRupiah(cleanAmt)} dipindahkan dari ${fromAcc?.name} ke ${toAcc?.name}.`
    );
    return { ok: true, message: 'Transfer berhasil.' };
  };

  const generateMonthlyPayroll: FinanceContextValue['generateMonthlyPayroll'] = (period) => {
    if (!ROLE_MATRIX[currentRole].canManagePayroll) {
      return { ok: false, message: 'Anda tidak memiliki izin mengelola penggajian.' };
    }
    const existingKeys = new Set(state.payrolls.map((p) => `${p.period}::${p.staffId}`));
    const activeStaff = state.staff.filter((s) => s.status === 'AKTIF');
    const created: PayrollRecord[] = [];
    const periodLabel = formatPeriodLabel(period);

    for (const st of activeStaff) {
      if (existingKeys.has(`${period}::${st.id}`)) continue;
      const netSalary = Math.max(
        0,
        st.baseSalary + st.allowance + st.defaultBonus - st.defaultDeduction
      );
      created.push({
        id: `PR-${period.replace('-', '')}-${st.id}`,
        period,
        periodLabel,
        staffId: st.id,
        unitId: st.unitId,
        baseSalary: st.baseSalary,
        allowance: st.allowance,
        bonus: st.defaultBonus,
        deduction: st.defaultDeduction,
        netSalary,
        paidAmount: 0,
        status: 'BELUM_DIBAYAR',
        generatedAt: todayISO(),
      });
    }

    if (created.length === 0) {
      notify('warning', 'Daftar Sudah Tersedia', `Seluruh pegawai aktif sudah memiliki daftar ${state.settings.payrollTerm} untuk ${periodLabel}.`);
      return { ok: false, message: 'Daftar penggajian periode ini sudah diterbitkan.' };
    }

    commitState(
      (prev) => ({ ...prev, payrolls: [...created, ...prev.payrolls] }),
      {
        action: 'PEMBAYARAN_GAJI',
        module: 'Penggajian & Ujrah',
        summary: `Menerbitkan daftar ${state.settings.payrollTerm} ${periodLabel} untuk ${created.length} pegawai aktif.`,
        referenceId: period,
      }
    );
    notify(
      'success',
      `Daftar ${state.settings.payrollTerm} Diterbitkan`,
      `${created.length} pegawai periode ${periodLabel}.`
    );
    return { ok: true, message: `${created.length} daftar gaji diterbitkan.` };
  };

  const payPayroll: FinanceContextValue['payPayroll'] = ({
    payrollId,
    amount,
    accountId,
    method,
    paymentDate,
    notes,
  }) => {
    if (!ROLE_MATRIX[currentRole].canManagePayroll) {
      return { ok: false, message: 'Peran Anda tidak berwenang membayarkan gaji/ujrah.' };
    }
    const pr = state.payrolls.find((p) => p.id === payrollId);
    if (!pr) return { ok: false, message: 'Data penggajian tidak ditemukan.' };
    const staffMember = state.staff.find((s) => s.id === pr.staffId);
    const remaining = Math.max(0, pr.netSalary - pr.paidAmount);
    const payAmt = Math.round(amount);

    if (payAmt <= 0) return { ok: false, message: 'Nominal pembayaran harus lebih dari Rp0.' };
    if (payAmt > remaining) {
      return {
        ok: false,
        message: `Nominal melebihi sisa kewajiban (${formatRupiah(remaining)}).`,
      };
    }
    const avail = accountBalances[accountId] || 0;
    if (payAmt > avail) {
      return { ok: false, message: `Saldo akun sumber tidak mencukupi (${formatRupiah(avail)}).` };
    }

    const ppId = generateId('PP');
    const refNo = `UJR-${paymentDate.replace(/-/g, '')}-${String(state.payrollPayments.length + 1).padStart(4, '0')}`;
    const nextPaid = pr.paidAmount + payAmt;
    const nextStatus =
      nextPaid >= pr.netSalary ? 'LUNAS' : nextPaid > 0 ? 'DIBAYAR_SEBAGIAN' : 'BELUM_DIBAYAR';

    const payment: PayrollPayment = {
      id: ppId,
      referenceNumber: refNo,
      payrollId: pr.id,
      staffId: pr.staffId,
      periodLabel: pr.periodLabel,
      paymentDate,
      amount: payAmt,
      accountId,
      method,
      officerName: currentUser.name,
      notes: notes?.trim(),
      status: 'TERVERIFIKASI',
    };

    // ONLY the actually paid amount is recorded as cash outflow!
    const cashTx: CashTransaction = {
      id: generateId('TX'),
      referenceNumber: refNo,
      date: paymentDate,
      type: 'PENGELUARAN',
      sourceType: 'PAYROLL_PAYMENT',
      sourceId: ppId,
      accountId,
      category: 'Gaji / Ujrah Guru & Karyawan',
      unitId: pr.unitId,
      amount: payAmt,
      description: `Pembayaran ${state.settings.payrollTerm} ${pr.periodLabel} - ${staffMember?.fullName || pr.staffId}`,
      counterparty: staffMember?.fullName,
      evidenceNote: notes?.trim() || `${staffMember?.bankName || ''} ${staffMember?.bankAccountNumber || ''}`,
      createdBy: currentUser.name,
      status: 'TERVERIFIKASI',
    };

    commitState(
      (prev) => ({
        ...prev,
        payrolls: prev.payrolls.map((p) =>
          p.id === payrollId ? { ...p, paidAmount: nextPaid, status: nextStatus } : p
        ),
        payrollPayments: [payment, ...prev.payrollPayments],
        cashTransactions: [cashTx, ...prev.cashTransactions],
      }),
      {
        action: 'PEMBAYARAN_GAJI',
        module: 'Penggajian & Ujrah',
        summary: `Membayar ${state.settings.payrollTerm} ${staffMember?.fullName} (${pr.periodLabel}) sebesar ${formatRupiah(payAmt)} (sisa ${formatRupiah(pr.netSalary - nextPaid)}).`,
        referenceId: refNo,
      }
    );

    notify(
      'success',
      `Pembayaran ${state.settings.payrollTerm} Dicatat`,
      `${staffMember?.fullName} — ${formatRupiah(payAmt)} dicatat sebagai pengeluaran kas.`
    );
    return { ok: true, message: 'Pembayaran gaji dicatat.' };
  };

  const saveBudgetPlan: FinanceContextValue['saveBudgetPlan'] = (input) => {
    if (!input.category.trim() || input.plannedAmount < 0) {
      return { ok: false, message: 'Kategori dan plafon anggaran valid wajib diisi.' };
    }
    const isEdit = Boolean(input.id);
    const id = input.id || generateId('BDG');
    const clean: BudgetPlan = { ...input, id, plannedAmount: Math.round(input.plannedAmount) };
    commitState(
      (prev) => ({
        ...prev,
        budgets: isEdit ? prev.budgets.map((b) => (b.id === id ? clean : b)) : [clean, ...prev.budgets],
      }),
      {
        action: 'UBAH_DATA',
        module: 'Anggaran Lembaga',
        summary: `${isEdit ? 'Memperbarui' : 'Menetapkan'} anggaran ${clean.category} (${clean.period}) sebesar ${formatRupiah(clean.plannedAmount)}.`,
        referenceId: id,
      }
    );
    notify('success', 'Anggaran Disimpan', `${clean.category} — ${formatRupiah(clean.plannedAmount)}`);
    return { ok: true, message: 'Berhasil.' };
  };

  // ---------------- SETTINGS, WA, BACKUP ----------------
  const updateWaTemplate: FinanceContextValue['updateWaTemplate'] = (template) => {
    commitState(
      (prev) => ({
        ...prev,
        waTemplates: prev.waTemplates.map((t) => (t.id === template.id ? template : t)),
      }),
      {
        action: 'UBAH_PENGATURAN',
        module: 'Notifikasi WhatsApp',
        summary: `Memperbarui template pesan WhatsApp: ${template.title}.`,
        referenceId: template.id,
      }
    );
    notify('success', 'Template WhatsApp Disimpan', template.title);
    return { ok: true, message: 'Disimpan.' };
  };

  const logWaReminder: FinanceContextValue['logWaReminder'] = ({
    studentId,
    templateKey,
    messagePreview,
  }) => {
    const student = state.students.find((s) => s.id === studentId);
    if (!student) return;
    commitState((prev) => ({
      ...prev,
      waLogs: [
        {
          id: generateId('WALOG'),
          studentId: student.id,
          studentName: student.fullName,
          guardianName: student.guardianName,
          guardianWhatsapp: student.guardianWhatsapp,
          templateKey,
          messagePreview: messagePreview.slice(0, 180),
          sentAt: new Date().toISOString(),
          sentBy: currentUser.name,
          mode: 'SIMULASI_DEMO_LINK',
        },
        ...prev.waLogs,
      ],
    }));
    notify(
      'info',
      'Riwayat Pengingat Dicatat (Mode Demo)',
      'Tautan WhatsApp disiapkan untuk dikirim manual oleh petugas.'
    );
  };

  const updateSettings: FinanceContextValue['updateSettings'] = (partial) => {
    commitState(
      (prev) => ({
        ...prev,
        settings: { ...prev.settings, ...partial },
      }),
      {
        action: 'UBAH_PENGATURAN',
        module: 'Pengaturan White-Label',
        summary: `Memperbarui identitas & pengaturan lembaga (${partial.name || state.settings.name}).`,
      }
    );
    notify('success', 'Pengaturan Lembaga Disimpan', 'Perubahan langsung berlaku di dashboard, portal wali, kuitansi, dan laporan.');
    return { ok: true, message: 'Pengaturan disimpan.' };
  };

  const saveUser: FinanceContextValue['saveUser'] = (input) => {
    if (!input.name.trim() || !input.email.trim()) {
      return { ok: false, message: 'Nama dan email pengguna wajib diisi.' };
    }
    const isEdit = Boolean(input.id);
    const id = input.id || generateId('USER');
    const clean: AppUser = { ...input, id };
    commitState(
      (prev) => ({
        ...prev,
        users: isEdit ? prev.users.map((u) => (u.id === id ? clean : u)) : [...prev.users, clean],
      }),
      {
        action: 'UBAH_PENGATURAN',
        module: 'Manajemen Pengguna',
        summary: `${isEdit ? 'Memperbarui' : 'Menambahkan'} pengguna ${clean.name} (${ROLE_MATRIX[clean.role].label}).`,
        referenceId: id,
      }
    );
    notify('success', 'Pengguna Disimpan', clean.name);
    return { ok: true, message: 'Berhasil.' };
  };

  const restoreFromBackup: FinanceContextValue['restoreFromBackup'] = (rawPayload) => {
    const result = validateBackupPayload(rawPayload);
    if (!result.valid || !result.data) {
      notify('error', 'Backup Tidak Valid', result.errors[0]);
      return { ok: false, message: result.errors.join(' ') };
    }
    const restored = result.data;
    saveFinanceState(restored);
    setState(restored);
    notify('success', 'Restore Data Berhasil', `Data lembaga ${restored.settings.name} dipulihkan.`);
    return { ok: true, message: 'Restore berhasil.' };
  };

  const resetDemoData = () => {
    const fresh = resetFinanceState();
    setState(fresh);
    notify(
      'success',
      'Data Demo Direset',
      'Seluruh data Yayasan Pendidikan Al-Falah Nusantara telah dikembalikan ke kondisi awal.'
    );
  };

  return (
    <FinanceContext.Provider
      value={{
        state,
        currentUser,
        activePage,
        showLanding,
        darkMode,
        toasts,
        confirmRequest,
        accountBalances,
        setActivePage,
        enterAppAsRole,
        exitToLanding,
        switchDemoRole,
        toggleDarkMode,
        notify,
        dismissToast,
        requestConfirm: (req) => setConfirmRequest(req),
        closeConfirm: () => setConfirmRequest(null),
        saveStudent,
        deactivateStudent,
        importStudentsBatch,
        promoteStudentsClass,
        saveStaff,
        saveUnit,
        saveClassRoom,
        saveAcademicYear,
        setActiveAcademicYear,
        saveFeeType,
        generateInvoices,
        cancelInvoice,
        recordStudentPayment,
        voidStudentPayment,
        saveScholarship,
        toggleScholarshipActive,
        submitTransferProof,
        verifyTransferProof,
        addManualIncome,
        addIncomeCategory,
        addExpense,
        approveOrRejectExpense,
        saveCashAccount,
        reconcileAccount,
        createInternalTransfer,
        generateMonthlyPayroll,
        payPayroll,
        saveBudgetPlan,
        updateWaTemplate,
        logWaReminder,
        updateSettings,
        saveUser,
        restoreFromBackup,
        resetDemoData,
      }}
    >
      {children}
    </FinanceContext.Provider>
  );
};

export function useFinance(): FinanceContextValue {
  const ctx = useContext(FinanceContext);
  if (!ctx) throw new Error('useFinance must be used inside FinanceProvider');
  return ctx;
}
