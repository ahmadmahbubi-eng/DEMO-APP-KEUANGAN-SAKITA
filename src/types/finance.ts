export type RoleType =
  | 'SUPER_ADMIN'
  | 'PIMPINAN'
  | 'ADMINISTRATOR'
  | 'BENDAHARA'
  | 'KASIR'
  | 'WALI_SISWA'
  | 'AUDITOR';

export type PageId =
  | 'dashboard'
  | 'students'
  | 'staff'
  | 'units'
  | 'classes'
  | 'academic-years'
  | 'fee-settings'
  | 'spp-invoices'
  | 'student-payments'
  | 'arrears'
  | 'scholarships'
  | 'receipts'
  | 'incomes'
  | 'expenses'
  | 'cash-accounts'
  | 'transfers'
  | 'payroll'
  | 'budgets'
  | 'report-cashflow'
  | 'report-spp'
  | 'report-arrears'
  | 'report-incomes'
  | 'report-expenses'
  | 'report-payroll'
  | 'report-budgets'
  | 'whatsapp-notifications'
  | 'users'
  | 'institution-settings'
  | 'audit-log'
  | 'backup-restore';

export type StudentStatus = 'AKTIF' | 'CUTI' | 'LULUS' | 'NONAKTIF';

export type FeeCategory =
  | 'REGULER'
  | 'ASRAMA'
  | 'YATIM_DHUAFA'
  | 'PRESTASI'
  | 'ANAK_GURU';

export type InvoiceStatus =
  | 'BELUM_BAYAR'
  | 'BAYAR_SEBAGIAN'
  | 'LUNAS'
  | 'JATUH_TEMPO'
  | 'DIBEBASKAN'
  | 'DIBATALKAN';

export type PaymentMethod = 'TUNAI' | 'TRANSFER_BANK' | 'QRIS' | 'LAINNYA';

export type ScholarshipType =
  | 'BEASISWA_PENUH'
  | 'BEASISWA_SEBAGIAN'
  | 'POTONGAN_NOMINAL'
  | 'POTONGAN_PERSEN'
  | 'SUBSIDI_YAYASAN'
  | 'SUBSIDI_DONATUR'
  | 'PEMBEBASAN_BIAYA'
  | 'KERINGANAN_SEMENTARA';

export type ExpenseApprovalStatus =
  | 'MENUNGGU_PERSETUJUAN'
  | 'DISETUJUI'
  | 'DITOLAK'
  | 'DIBAYAR';

export type CashTransactionType =
  | 'PEMASUKAN'
  | 'PENGELUARAN'
  | 'TRANSFER_MASUK'
  | 'TRANSFER_KELUAR';

export type CashTransactionSource =
  | 'SPP_PAYMENT'
  | 'MANUAL_INCOME'
  | 'EXPENSE'
  | 'PAYROLL_PAYMENT'
  | 'INTERNAL_TRANSFER';

export type PayrollTerm = 'Gaji' | 'Ujrah' | 'Mukafaah' | 'Honorarium';
export type StudentTerm = 'Siswa' | 'Santri';

export interface AcademicYear {
  id: string;
  name: string; // e.g., "2026/2027"
  startDate: string; // YYYY-MM-DD
  endDate: string;
  isActive: boolean;
}

export interface EducationUnit {
  id: string;
  code: string;
  name: string;
  level: 'TK' | 'SD' | 'SMP' | 'SMA' | 'MADRASAH' | 'PESANTREN' | 'KURSUS';
  headName: string;
  defaultSppAmount: number; // integer Rupiah
  isActive: boolean;
}

export interface ClassRoom {
  id: string;
  unitId: string;
  name: string; // e.g. "7A", "10 IPA 1"
  gradeLevel: number;
  homeroomTeacher: string;
  customSppAmount?: number;
  capacity: number;
  isActive: boolean;
}

export interface Student {
  id: string;
  nis: string;
  nisn?: string;
  fullName: string;
  gender: 'L' | 'P';
  unitId: string;
  classId: string;
  entryYear: number;
  guardianName: string;
  guardianWhatsapp: string;
  guardianAccountId: string; // links to parent portal user
  status: StudentStatus;
  feeCategory: FeeCategory;
  monthlySppAmount: number; // integer Rupiah (tarif normal siswa)
  hasScholarship: boolean;
  photoUrl?: string;
}

export interface StaffMember {
  id: string;
  nip: string;
  fullName: string;
  position: string;
  unitId: string;
  baseSalary: number;
  allowance: number;
  defaultBonus: number;
  defaultDeduction: number;
  bankName: string;
  bankAccountNumber: string;
  whatsapp: string;
  status: 'AKTIF' | 'NONAKTIF';
}

export interface FeeType {
  id: string;
  code: string;
  name: string; // e.g., "SPP Bulanan", "Daftar Ulang", "Uang Gedung", "Seragam", "Kegiatan"
  frequency: 'BULANAN' | 'TAHUNAN' | 'SEKALI';
  defaultAmount: number;
  dueDayOfMonth: number; // e.g. 10
  unitOverrides: Record<string, number>;
  isActive: boolean;
}

export interface ScholarshipRecord {
  id: string;
  studentId: string;
  type: ScholarshipType;
  title: string;
  discountMode: 'NOMINAL' | 'PERSEN';
  value: number; // nominal Rp or percentage 0-100
  fundingSource: 'POTONGAN_LEMBAGA' | 'SUBSIDI_YAYASAN' | 'SUBSIDI_DONATUR';
  donorName?: string;
  validFrom: string; // YYYY-MM
  validTo: string; // YYYY-MM
  isActive: boolean;
  notes?: string;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  studentId: string;
  unitId: string;
  classId: string;
  feeTypeId: string;
  feeTypeName: string;
  period: string; // YYYY-MM (e.g. "2026-11")
  periodLabel: string; // e.g. "November 2026"
  issueDate: string; // YYYY-MM-DD
  dueDate: string; // YYYY-MM-DD
  grossAmount: number; // tarif normal sebelum potongan
  discountAmount: number; // keringanan/beasiswa yang mengurangi kewajiban bayar siswa (BUKAN uang masuk)
  subsidyAmount: number; // porsi subsidi donatur/yayasan terpisah (bukan uang masuk hingga diterima kas)
  netAmount: number; // kewajiban bayar siswa = grossAmount - discountAmount
  paidAmount: number; // total pembayaran terverifikasi
  status: InvoiceStatus;
  notes?: string;
  cancelledReason?: string;
}

export interface StudentPayment {
  id: string;
  referenceNumber: string;
  receiptNumber: string;
  studentId: string;
  invoiceId: string;
  invoiceNumber: string;
  feeTypeName: string;
  periodLabel: string;
  paymentDate: string; // YYYY-MM-DD
  amount: number; // integer Rupiah
  remainingAfterPayment: number;
  method: PaymentMethod;
  accountId: string;
  officerName: string;
  notes?: string;
  status: 'TERVERIFIKASI' | 'DIBATALKAN';
  voidReason?: string;
  voidedAt?: string;
  voidedBy?: string;
}

export interface TransferProofSubmission {
  id: string;
  studentId: string;
  invoiceId: string;
  guardianName: string;
  amount: number;
  transferDate: string;
  bankName: string;
  proofFileName: string;
  notes?: string;
  status: 'MENUNGGU_VERIFIKASI' | 'DIVERIFIKASI' | 'DITOLAK';
  submittedAt: string;
}

export interface CashAccount {
  id: string;
  code: string;
  name: string;
  accountType: 'KAS_TUNAI' | 'BANK_OPERASIONAL' | 'BANK_PEMBANGUNAN' | 'BANK_DONASI' | 'LAINNYA';
  bankName?: string;
  accountNumber?: string;
  accountHolder?: string;
  openingBalance: number;
  lastReconciledDate?: string;
  lastReconciledBalance?: number;
  isActive: boolean;
}

export interface CashTransaction {
  id: string;
  referenceNumber: string;
  date: string; // YYYY-MM-DD
  type: CashTransactionType;
  sourceType: CashTransactionSource;
  sourceId: string;
  accountId: string;
  category: string;
  unitId?: string;
  amount: number; // always positive integer Rupiah
  description: string;
  counterparty?: string;
  evidenceNote?: string;
  createdBy: string;
  status: 'TERVERIFIKASI' | 'DIBATALKAN';
  voidReason?: string;
}

export interface ExpenseRecord {
  id: string;
  referenceNumber: string;
  date: string;
  category: string;
  unitId: string;
  accountId: string;
  amount: number;
  description: string;
  vendorName?: string;
  evidenceNote?: string;
  requestedBy: string;
  approvedBy?: string;
  approvedAt?: string;
  rejectionReason?: string;
  status: ExpenseApprovalStatus;
}

export interface InternalTransfer {
  id: string;
  referenceNumber: string;
  date: string;
  fromAccountId: string;
  toAccountId: string;
  amount: number;
  description: string;
  createdBy: string;
  status: 'TERVERIFIKASI' | 'DIBATALKAN';
}

export interface PayrollRecord {
  id: string;
  period: string; // YYYY-MM
  periodLabel: string;
  staffId: string;
  unitId: string;
  baseSalary: number;
  allowance: number;
  bonus: number;
  deduction: number;
  netSalary: number;
  paidAmount: number;
  status: 'BELUM_DIBAYAR' | 'DIBAYAR_SEBAGIAN' | 'LUNAS';
  generatedAt: string;
}

export interface PayrollPayment {
  id: string;
  referenceNumber: string;
  payrollId: string;
  staffId: string;
  periodLabel: string;
  paymentDate: string;
  amount: number;
  accountId: string;
  method: PaymentMethod;
  officerName: string;
  notes?: string;
  status: 'TERVERIFIKASI' | 'DIBATALKAN';
}

export interface BudgetPlan {
  id: string;
  academicYearId: string;
  periodType: 'BULANAN' | 'TAHUNAN';
  period: string; // YYYY-MM or YYYY
  unitId: string; // 'ALL' or unitId
  category: string;
  budgetType: 'PENGELUARAN' | 'PEMASUKAN';
  plannedAmount: number;
  notes?: string;
}

export interface WhatsAppTemplate {
  id: string;
  key:
    | 'TAGIHAN_BARU'
    | 'PENGINGAT_JATUH_TEMPO'
    | 'PENGINGAT_TUNGGAKAN'
    | 'KONFIRMASI_PEMBAYARAN'
    | 'KIRIM_KUITANSI'
    | 'DAFTAR_ULANG';
  title: string;
  body: string;
}

export interface WhatsAppReminderLog {
  id: string;
  studentId: string;
  studentName: string;
  guardianName: string;
  guardianWhatsapp: string;
  templateKey: string;
  messagePreview: string;
  sentAt: string;
  sentBy: string;
  mode: 'SIMULASI_DEMO_LINK';
}

export interface AppUser {
  id: string;
  name: string;
  email: string;
  role: RoleType;
  title: string;
  isActive: boolean;
  linkedStudentIds?: string[]; // only for WALI_SISWA
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actorName: string;
  actorRole: RoleType;
  action:
    | 'BUAT_TRANSAKSI'
    | 'UBAH_DATA'
    | 'VERIFIKASI_PEMBAYARAN'
    | 'BATALKAN_TRANSAKSI'
    | 'UBAH_TAGIHAN'
    | 'PERSETUJUAN_PENGELUARAN'
    | 'UBAH_PENGATURAN'
    | 'GENERATE_TAGIHAN'
    | 'PEMBAYARAN_GAJI'
    | 'BACKUP_RESTORE';
  module: string;
  summary: string;
  referenceId?: string;
}

export interface InstitutionSettings {
  name: string;
  tagline: string;
  logoUrl: string;
  address: string;
  whatsapp: string;
  email: string;
  website: string;
  primaryColor: string; // e.g. #0B192E
  accentColor: string; // e.g. #D4B77C
  successColor: string; // e.g. #059669
  activeAcademicYear: string;
  currencySymbol: string;
  receiptPrefix: string;
  leaderName: string;
  leaderTitle: string;
  treasurerName: string;
  treasurerTitle: string;
  paymentBankInfo: string;
  studentTerm: StudentTerm;
  payrollTerm: PayrollTerm;
  incomeCategories: string[];
  expenseCategories: string[];
}

export interface FinanceState {
  schemaVersion: number;
  lastUpdated: string;
  settings: InstitutionSettings;
  academicYears: AcademicYear[];
  units: EducationUnit[];
  classes: ClassRoom[];
  students: Student[];
  staff: StaffMember[];
  feeTypes: FeeType[];
  scholarships: ScholarshipRecord[];
  invoices: Invoice[];
  studentPayments: StudentPayment[];
  transferProofs: TransferProofSubmission[];
  accounts: CashAccount[];
  cashTransactions: CashTransaction[];
  expenses: ExpenseRecord[];
  transfers: InternalTransfer[];
  payrolls: PayrollRecord[];
  payrollPayments: PayrollPayment[];
  budgets: BudgetPlan[];
  waTemplates: WhatsAppTemplate[];
  waLogs: WhatsAppReminderLog[];
  users: AppUser[];
  auditLogs: AuditLogEntry[];
}

export interface RoleMeta {
  role: RoleType;
  label: string;
  description: string;
  allowedPages: PageId[];
  canApproveExpense: boolean;
  canVoidTransaction: boolean;
  canManagePayroll: boolean;
  canViewPayroll: boolean;
  canManageSettings: boolean;
  canInputPayment: boolean;
  canManageMasterData: boolean;
}
