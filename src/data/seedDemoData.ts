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
  FeeCategory,
  FeeType,
  FinanceState,
  InstitutionSettings,
  InternalTransfer,
  Invoice,
  PaymentMethod,
  PayrollPayment,
  PayrollRecord,
  ScholarshipRecord,
  StaffMember,
  Student,
  StudentPayment,
  TransferProofSubmission,
  WhatsAppReminderLog,
  WhatsAppTemplate,
} from '../types/finance';
import { computeInvoiceDiscount, deriveInvoiceStatus } from '../logic/financialEngine';
import { formatPeriodLabel } from '../utils/formatters';

export const SCHEMA_VERSION = 1;

// Deterministic PRNG (Mulberry32) so demo data is rich, repeatable, and fast
function createRng(seed: number) {
  let a = seed;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const MALE_FIRST_NAMES = [
  'Muhammad', 'Ahmad', 'Rizky', 'Fajar', 'Farhan', 'Hafizh', 'Rayhan', 'Dimas',
  'Bagas', 'Ilham', 'Zaki', 'Naufal', 'Ibrahim', 'Yusuf', 'Rafi', 'Galih',
  'Arif', 'Fikri', 'Hendra', 'Bayu', 'Aditya', 'Daffa', 'Raka', 'Akbar',
  'Salman', 'Hamzah', 'Alif', 'Fauzan', 'iqbal', 'Taufik',
].map((n) => n.charAt(0).toUpperCase() + n.slice(1));

const FEMALE_FIRST_NAMES = [
  'Aisyah', 'Fatimah', 'Zahra', 'Nadia', 'Siti', 'Putri', 'Nabila', 'Khadijah',
  'Salma', 'Aulia', 'Hana', 'Rahma', 'Safira', 'Laila', 'Amira', 'Rania',
  'Kayla', 'Syifa', 'Dina', 'Anisa', 'Fadilah', 'Intan', 'Mutiara', 'Shafa',
  'Naila', 'Tasya', 'Hasna', 'Maryam', 'Rizka', 'Fitri',
];

const LAST_NAMES = [
  'Pratama', 'Rahmadani', 'Wijaya', 'Saputra', 'Kusuma', 'Hidayat', 'Nugroho', 'Maulana',
  'Fauzi', 'Ramadhan', 'Santoso', 'Wibowo', 'Setiawan', 'Hakim', 'Siregar', 'Nasution',
  'Al-Faruq', 'Azzahra', 'Permana', 'Utomo', 'Kurniawan', 'Susanto', 'Putra', 'Salsabila',
  'Lestari', 'Puspita', 'Hartono', 'Gunawan', 'Mubarok', 'Sholeh',
];

const GUARDIAN_PREFIXES = ['Bapak', 'Ibu'];

const STAFF_TITLES = [
  { pos: 'Kepala Unit', base: 4200000, allow: 1300000 },
  { pos: 'Wakil Kepala Bidang Kurikulum', base: 3400000, allow: 850000 },
  { pos: 'Guru Tetap Yayasan', base: 2700000, allow: 600000 },
  { pos: 'Ustadz / Pengampu Tahfidz', base: 2200000, allow: 500000 },
  { pos: 'Musyrif Asrama', base: 2000000, allow: 500000 },
  { pos: 'Staf Tata Usaha', base: 2100000, allow: 400000 },
  { pos: 'Bendahara Unit', base: 2600000, allow: 550000 },
  { pos: 'Petugas Kebersihan & Keamanan', base: 1800000, allow: 300000 },
];

export function generateDemoData(): FinanceState {
  const rng = createRng(20261128);
  const pick = <T,>(arr: T[]): T => arr[Math.floor(rng() * arr.length)];

  const settings: InstitutionSettings = {
    name: 'Yayasan Pendidikan Al-Falah Nusantara',
    tagline: 'Kelola Keuangan Lebih Mudah, Transparan, dan Terintegrasi.',
    logoUrl: '/src/assets/images/emblem_alfalah_foundation_1795859615889.jpg',
    address: 'Jl. Pendidikan Nusantara No. 48, Sleman, DI Yogyakarta 55581',
    whatsapp: '6281228459012',
    email: 'keuangan@alfalahnusantara.sch.id',
    website: 'www.alfalahnusantara.sch.id',
    primaryColor: '#0B192E',
    accentColor: '#D4B77C',
    successColor: '#059669',
    activeAcademicYear: '2026/2027',
    currencySymbol: 'Rp',
    receiptPrefix: 'KWT-AFN',
    leaderName: 'KH. Dr. Abdul Hakim, M.Pd.I',
    leaderTitle: 'Ketua Yayasan',
    treasurerName: 'Hj. Siti Rahmawati, S.E., Ak.',
    treasurerTitle: 'Bendahara Umum Yayasan',
    paymentBankInfo:
      'BSI 7184-2209-11 a.n. Yayasan Pendidikan Al-Falah Nusantara · Mandiri 137-00-2094812-4',
    studentTerm: 'Siswa',
    payrollTerm: 'Ujrah',
    incomeCategories: [
      'SPP',
      'Uang Pendaftaran',
      'Uang Pembangunan',
      'Daftar Ulang',
      'Donasi',
      'Infak',
      'Bantuan Pemerintah',
      'Pendapatan Unit Usaha',
      'Subsidi Donatur Diterima',
      'Pendapatan Lainnya',
    ],
    expenseCategories: [
      'Gaji / Ujrah Guru & Karyawan',
      'Konsumsi Santri',
      'Listrik',
      'Air',
      'Internet',
      'Operasional Pendidikan',
      'ATK',
      'Kesehatan',
      'Transportasi',
      'Pemeliharaan',
      'Pembangunan',
      'Pengeluaran Lainnya',
    ],
  };

  const academicYears: AcademicYear[] = [
    {
      id: 'AY-2025',
      name: '2025/2026',
      startDate: '2025-07-14',
      endDate: '2026-06-20',
      isActive: false,
    },
    {
      id: 'AY-2026',
      name: '2026/2027',
      startDate: '2026-07-13',
      endDate: '2027-06-19',
      isActive: true,
    },
  ];

  const units: EducationUnit[] = [
    {
      id: 'UNIT-TK',
      code: 'TK',
      name: 'TK Islam Al-Falah',
      level: 'TK',
      headName: 'Ustadzah Nurul Hidayah, S.Pd.AUD',
      defaultSppAmount: 350000,
      isActive: true,
    },
    {
      id: 'UNIT-SD',
      code: 'SD',
      name: 'SD Islam Al-Falah',
      level: 'SD',
      headName: 'Ahmad Fauzan, S.Pd.I',
      defaultSppAmount: 500000,
      isActive: true,
    },
    {
      id: 'UNIT-SMP',
      code: 'SMP',
      name: 'SMP Islam Al-Falah',
      level: 'SMP',
      headName: 'Drs. Bambang Sutrisno, M.Pd',
      defaultSppAmount: 750000,
      isActive: true,
    },
    {
      id: 'UNIT-SMA',
      code: 'SMA',
      name: 'SMA Islam Al-Falah',
      level: 'SMA',
      headName: 'Dra. Ratna Dewi Puspita, M.Si',
      defaultSppAmount: 850000,
      isActive: true,
    },
    {
      id: 'UNIT-PONPES',
      code: 'PONPES',
      name: 'Pondok Pesantren Al-Falah (Asrama)',
      level: 'PESANTREN',
      headName: 'Ustadz Muhammad Yusuf, Lc., M.A.',
      defaultSppAmount: 950000,
      isActive: true,
    },
  ];

  const classes: ClassRoom[] = [
    // TK (2 classes -> 24 students)
    { id: 'CLS-TK-A', unitId: 'UNIT-TK', name: 'TK A - Al-Ikhlas', gradeLevel: 1, homeroomTeacher: 'Nurul Aini, S.Pd', capacity: 20, isActive: true },
    { id: 'CLS-TK-B', unitId: 'UNIT-TK', name: 'TK B - Al-Falaq', gradeLevel: 2, homeroomTeacher: 'Fitriani, S.Pd', capacity: 20, isActive: true },
    // SD (4 classes -> 48 students)
    { id: 'CLS-SD-1', unitId: 'UNIT-SD', name: 'Kelas 1 Abu Bakar', gradeLevel: 1, homeroomTeacher: 'Dian Pertiwi, S.Pd', capacity: 25, isActive: true },
    { id: 'CLS-SD-3', unitId: 'UNIT-SD', name: 'Kelas 3 Umar', gradeLevel: 3, homeroomTeacher: 'Hendra Gunawan, S.Pd', capacity: 25, isActive: true },
    { id: 'CLS-SD-5', unitId: 'UNIT-SD', name: 'Kelas 5 Utsman', gradeLevel: 5, homeroomTeacher: 'Sri Wahyuni, S.Pd', capacity: 25, isActive: true },
    { id: 'CLS-SD-6', unitId: 'UNIT-SD', name: 'Kelas 6 Ali', gradeLevel: 6, homeroomTeacher: 'Ridwan Kamiluddin, S.Pd', capacity: 25, isActive: true },
    // SMP (4 classes -> 44 students)
    { id: 'CLS-SMP-7A', unitId: 'UNIT-SMP', name: '7A Reguler', gradeLevel: 7, homeroomTeacher: 'Arif Budiman, S.Pd', capacity: 24, isActive: true },
    { id: 'CLS-SMP-7B', unitId: 'UNIT-SMP', name: '7B Tahfidz', gradeLevel: 7, homeroomTeacher: 'Laila Sari, S.Pd.I', capacity: 24, isActive: true },
    { id: 'CLS-SMP-8A', unitId: 'UNIT-SMP', name: '8A Unggulan', gradeLevel: 8, homeroomTeacher: 'Fajar Nugroho, M.Pd', capacity: 24, isActive: true },
    { id: 'CLS-SMP-9A', unitId: 'UNIT-SMP', name: '9A Persiapan', gradeLevel: 9, homeroomTeacher: 'Rina Marlina, S.Pd', capacity: 24, isActive: true },
    // SMA (4 classes -> 44 students)
    { id: 'CLS-SMA-10A', unitId: 'UNIT-SMA', name: '10 IPA 1', gradeLevel: 10, homeroomTeacher: 'H. Eko Prasetyo, M.Si', capacity: 24, isActive: true },
    { id: 'CLS-SMA-10B', unitId: 'UNIT-SMA', name: '10 IPS 1', gradeLevel: 10, homeroomTeacher: 'Maya Kusuma, S.Pd', capacity: 24, isActive: true },
    { id: 'CLS-SMA-11A', unitId: 'UNIT-SMA', name: '11 IPA 1', gradeLevel: 11, homeroomTeacher: 'Agus Santoso, M.Pd', capacity: 24, isActive: true },
    { id: 'CLS-SMA-12A', unitId: 'UNIT-SMA', name: '12 IPA 1', gradeLevel: 12, homeroomTeacher: 'Siti Aminah, M.Pd', capacity: 24, isActive: true },
    // Ponpes (4 classes -> 40 students)
    { id: 'CLS-PP-1', unitId: 'UNIT-PONPES', name: 'Asrama Putra 1 (Ula)', gradeLevel: 1, homeroomTeacher: 'Ust. Salman Al-Farisi', capacity: 22, isActive: true },
    { id: 'CLS-PP-2', unitId: 'UNIT-PONPES', name: 'Asrama Putra 2 (Wustha)', gradeLevel: 2, homeroomTeacher: 'Ust. Zaki Mubarok', capacity: 22, isActive: true },
    { id: 'CLS-PP-3', unitId: 'UNIT-PONPES', name: 'Asrama Putri 1 (Ula)', gradeLevel: 1, homeroomTeacher: 'Ustadzah Khadijah', capacity: 22, isActive: true },
    { id: 'CLS-PP-4', unitId: 'UNIT-PONPES', name: 'Asrama Putri 2 (Ulya)', gradeLevel: 3, homeroomTeacher: 'Ustadzah Fatimah Az-Zahra', capacity: 22, isActive: true },
  ];

  const unitDistribution: { unitId: string; count: number; spp: number; classIds: string[] }[] = [
    { unitId: 'UNIT-TK', count: 24, spp: 350000, classIds: ['CLS-TK-A', 'CLS-TK-B'] },
    { unitId: 'UNIT-SD', count: 48, spp: 500000, classIds: ['CLS-SD-1', 'CLS-SD-3', 'CLS-SD-5', 'CLS-SD-6'] },
    { unitId: 'UNIT-SMP', count: 44, spp: 750000, classIds: ['CLS-SMP-7A', 'CLS-SMP-7B', 'CLS-SMP-8A', 'CLS-SMP-9A'] },
    { unitId: 'UNIT-SMA', count: 44, spp: 850000, classIds: ['CLS-SMA-10A', 'CLS-SMA-10B', 'CLS-SMA-11A', 'CLS-SMA-12A'] },
    { unitId: 'UNIT-PONPES', count: 40, spp: 950000, classIds: ['CLS-PP-1', 'CLS-PP-2', 'CLS-PP-3', 'CLS-PP-4'] },
  ];

  // Generate exactly 200 students
  const students: Student[] = [];
  let studentCounter = 1;

  // Featured Demo Student #1 (Pondok Pesantren — linked to Demo Wali Account USER-WALI-1)
  // Illustrates: SPP Rp950.000, partial payment Rp500.000 -> remaining Rp450.000!
  students.push({
    id: 'STD-001',
    nis: '20260001',
    nisn: '0098412201',
    fullName: 'Muhammad Farhan Wijaya',
    gender: 'L',
    unitId: 'UNIT-PONPES',
    classId: 'CLS-PP-1',
    entryYear: 2025,
    guardianName: 'Bapak Hendra Wijaya',
    guardianWhatsapp: '081234567801',
    guardianAccountId: 'USER-WALI-1',
    status: 'AKTIF',
    feeCategory: 'ASRAMA',
    monthlySppAmount: 950000,
    hasScholarship: false,
  });
  studentCounter++;

  // Featured Demo Student #2 (Pondok Pesantren — linked to Demo Wali Account USER-WALI-1)
  // Illustrates: SPP Normal Rp950.000, Keringanan Rp450.000 -> Tagihan Rp500.000!
  students.push({
    id: 'STD-002',
    nis: '20260002',
    nisn: '0115329802',
    fullName: 'Aisyah Rahmadani Wijaya',
    gender: 'P',
    unitId: 'UNIT-PONPES',
    classId: 'CLS-PP-3',
    entryYear: 2025,
    guardianName: 'Bapak Hendra Wijaya',
    guardianWhatsapp: '081234567801',
    guardianAccountId: 'USER-WALI-1',
    status: 'AKTIF',
    feeCategory: 'PRESTASI',
    monthlySppAmount: 950000,
    hasScholarship: true,
  });
  studentCounter++;

  for (const dist of unitDistribution) {
    const needed = dist.unitId === 'UNIT-PONPES' ? dist.count - 2 : dist.count;
    for (let i = 0; i < needed; i++) {
      const gender: 'L' | 'P' = rng() > 0.5 ? 'L' : 'P';
      const first = gender === 'L' ? pick(MALE_FIRST_NAMES) : pick(FEMALE_FIRST_NAMES);
      const last = pick(LAST_NAMES);
      const padded = String(studentCounter).padStart(3, '0');
      const nis = `2026${String(studentCounter).padStart(4, '0')}`;
      const nisn =
        dist.unitId === 'UNIT-TK'
          ? undefined
          : `010${String(4100000 + studentCounter * 137).slice(0, 7)}`;

      let classId = dist.classIds[i % dist.classIds.length];
      if (dist.unitId === 'UNIT-PONPES') {
        classId = gender === 'L' ? (i % 2 === 0 ? 'CLS-PP-1' : 'CLS-PP-2') : i % 2 === 0 ? 'CLS-PP-3' : 'CLS-PP-4';
      }

      const roll = rng();
      let feeCategory: FeeCategory = dist.unitId === 'UNIT-PONPES' ? 'ASRAMA' : 'REGULER';
      let hasScholarship = false;
      if (roll < 0.06) {
        feeCategory = 'YATIM_DHUAFA';
        hasScholarship = true;
      } else if (roll < 0.11) {
        feeCategory = 'PRESTASI';
        hasScholarship = true;
      } else if (roll < 0.14) {
        feeCategory = 'ANAK_GURU';
        hasScholarship = true;
      }

      const status = studentCounter > 196 ? 'CUTI' : 'AKTIF';
      const guardianFirst = pick(gender === 'L' ? MALE_FIRST_NAMES : FEMALE_FIRST_NAMES);

      students.push({
        id: `STD-${padded}`,
        nis,
        nisn,
        fullName: `${first} ${last}`,
        gender,
        unitId: dist.unitId,
        classId,
        entryYear: 2024 + (studentCounter % 3),
        guardianName: `${pick(GUARDIAN_PREFIXES)} ${guardianFirst} ${last}`,
        guardianWhatsapp: `0812${String(31000000 + studentCounter * 7919).slice(0, 8)}`,
        guardianAccountId: `USER-WALI-${studentCounter}`,
        status,
        feeCategory,
        monthlySppAmount: dist.spp,
        hasScholarship,
      });
      studentCounter++;
    }
  }

  // Generate 40 Staff Members (Guru & Karyawan)
  const staff: StaffMember[] = [];
  const banks = ['BSI', 'Bank Mandiri', 'BRI', 'BNI'];
  // Featured Staff #1 for prompt example: Ujrah Rp2.500.000, paid Rp1.500.000, remaining Rp1.000.000
  staff.push({
    id: 'STF-001',
    nip: 'AFN-2021-001',
    fullName: 'Ustadz Ahmad Fauzi, S.Pd.I',
    position: 'Guru Tahfidz & Fiqih',
    unitId: 'UNIT-PONPES',
    baseSalary: 2000000,
    allowance: 500000,
    defaultBonus: 0,
    defaultDeduction: 0,
    bankName: 'BSI',
    bankAccountNumber: '7192048192',
    whatsapp: '081328190001',
    status: 'AKTIF',
  });

  for (let i = 2; i <= 40; i++) {
    const gender: 'L' | 'P' = rng() > 0.45 ? 'L' : 'P';
    const first = gender === 'L' ? pick(MALE_FIRST_NAMES) : pick(FEMALE_FIRST_NAMES);
    const last = pick(LAST_NAMES);
    const roleSpec = STAFF_TITLES[(i - 2) % STAFF_TITLES.length];
    const unit = units[(i - 2) % units.length];
    const variation = Math.round((rng() - 0.5) * 4) * 100000;
    staff.push({
      id: `STF-${String(i).padStart(3, '0')}`,
      nip: `AFN-${2019 + (i % 7)}-${String(i).padStart(3, '0')}`,
      fullName: `${gender === 'L' && unit.id === 'UNIT-PONPES' ? 'Ust. ' : ''}${first} ${last}${i % 3 === 0 ? ', S.Pd' : i % 4 === 0 ? ', M.Pd' : ''}`,
      position: roleSpec.pos,
      unitId: unit.id,
      baseSalary: Math.max(1700000, roleSpec.base + variation),
      allowance: roleSpec.allow,
      defaultBonus: i % 5 === 0 ? 250000 : 0,
      defaultDeduction: i % 6 === 0 ? 100000 : 0,
      bankName: pick(banks),
      bankAccountNumber: `${7100000000 + i * 19483}`,
      whatsapp: `0813${String(28190000 + i * 53)}`,
      status: i === 40 ? 'NONAKTIF' : 'AKTIF',
    });
  }

  // Fee Types
  const feeTypes: FeeType[] = [
    {
      id: 'FEE-SPP',
      code: 'SPP',
      name: 'SPP Bulanan',
      frequency: 'BULANAN',
      defaultAmount: 500000,
      dueDayOfMonth: 10,
      unitOverrides: {
        'UNIT-TK': 350000,
        'UNIT-SD': 500000,
        'UNIT-SMP': 750000,
        'UNIT-SMA': 850000,
        'UNIT-PONPES': 950000,
      },
      isActive: true,
    },
    {
      id: 'FEE-DAFTAR-ULANG',
      code: 'DU',
      name: 'Daftar Ulang Tahunan',
      frequency: 'TAHUNAN',
      defaultAmount: 1200000,
      dueDayOfMonth: 20,
      unitOverrides: {
        'UNIT-TK': 800000,
        'UNIT-SD': 1100000,
        'UNIT-SMP': 1400000,
        'UNIT-SMA': 1600000,
        'UNIT-PONPES': 1850000,
      },
      isActive: true,
    },
    {
      id: 'FEE-GEDUNG',
      code: 'UG',
      name: 'Uang Gedung / Pembangunan',
      frequency: 'SEKALI',
      defaultAmount: 3500000,
      dueDayOfMonth: 25,
      unitOverrides: {
        'UNIT-TK': 2000000,
        'UNIT-SD': 3000000,
        'UNIT-SMP': 4000000,
        'UNIT-SMA': 4500000,
        'UNIT-PONPES': 5000000,
      },
      isActive: true,
    },
    {
      id: 'FEE-SERAGAM',
      code: 'SRG',
      name: 'Paket Seragam & Atribut',
      frequency: 'SEKALI',
      defaultAmount: 650000,
      dueDayOfMonth: 15,
      unitOverrides: {
        'UNIT-TK': 450000,
        'UNIT-SD': 550000,
        'UNIT-SMP': 700000,
        'UNIT-SMA': 750000,
        'UNIT-PONPES': 800000,
      },
      isActive: true,
    },
    {
      id: 'FEE-KEGIATAN',
      code: 'KGT',
      name: 'Biaya Kegiatan & Ekstrakurikuler',
      frequency: 'TAHUNAN',
      defaultAmount: 400000,
      dueDayOfMonth: 15,
      unitOverrides: {
        'UNIT-TK': 300000,
        'UNIT-SD': 350000,
        'UNIT-SMP': 450000,
        'UNIT-SMA': 500000,
        'UNIT-PONPES': 550000,
      },
      isActive: true,
    },
  ];

  // Scholarships & Waivers
  const scholarships: ScholarshipRecord[] = [];
  // Featured STD-002: SPP Normal Rp950.000, Keringanan Rp450.000 -> Tagihan Rp500.000
  scholarships.push({
    id: 'SCH-001',
    studentId: 'STD-002',
    type: 'POTONGAN_NOMINAL',
    title: 'Beasiswa Prestasi Tahfidz 5 Juz',
    discountMode: 'NOMINAL',
    value: 450000,
    fundingSource: 'SUBSIDI_YAYASAN',
    validFrom: '2026-07',
    validTo: '2027-06',
    isActive: true,
    notes: 'SPP normal Rp950.000 dikurangi keringanan Rp450.000 menjadi Rp500.000/bulan.',
  });

  let schIdx = 2;
  for (const s of students) {
    if (s.id === 'STD-002' || !s.hasScholarship) continue;
    if (s.feeCategory === 'YATIM_DHUAFA') {
      const isFull = schIdx % 2 === 0;
      scholarships.push({
        id: `SCH-${String(schIdx++).padStart(3, '0')}`,
        studentId: s.id,
        type: isFull ? 'BEASISWA_PENUH' : 'SUBSIDI_DONATUR',
        title: isFull ? 'Beasiswa Penuh Yatim & Dhuafa' : 'Subsidi Donatur Lazis Al-Falah 60%',
        discountMode: 'PERSEN',
        value: isFull ? 100 : 60,
        fundingSource: isFull ? 'SUBSIDI_YAYASAN' : 'SUBSIDI_DONATUR',
        donorName: isFull ? 'Yayasan Al-Falah' : 'Lazis Al-Falah Nusantara',
        validFrom: '2026-07',
        validTo: '2027-06',
        isActive: true,
        notes: 'Verifikasi surat keterangan yatim/dhuafa TA 2026/2027.',
      });
    } else if (s.feeCategory === 'PRESTASI') {
      scholarships.push({
        id: `SCH-${String(schIdx++).padStart(3, '0')}`,
        studentId: s.id,
        type: 'BEASISWA_SEBAGIAN',
        title: 'Beasiswa Prestasi Akademik 30%',
        discountMode: 'PERSEN',
        value: 30,
        fundingSource: 'POTONGAN_LEMBAGA',
        validFrom: '2026-07',
        validTo: '2027-06',
        isActive: true,
        notes: 'Peringkat 3 besar semester genap.',
      });
    } else if (s.feeCategory === 'ANAK_GURU') {
      scholarships.push({
        id: `SCH-${String(schIdx++).padStart(3, '0')}`,
        studentId: s.id,
        type: 'POTONGAN_PERSEN',
        title: 'Keringanan Putra/Putri Guru & Karyawan 50%',
        discountMode: 'PERSEN',
        value: 50,
        fundingSource: 'POTONGAN_LEMBAGA',
        validFrom: '2026-07',
        validTo: '2027-06',
        isActive: true,
      });
    }
  }

  // Cash & Bank Accounts
  const accounts: CashAccount[] = [
    {
      id: 'ACC-KAS',
      code: '1101',
      name: 'Kas Tunai Bendahara',
      accountType: 'KAS_TUNAI',
      openingBalance: 42500000,
      lastReconciledDate: '2026-11-25',
      lastReconciledBalance: 68400000,
      isActive: true,
    },
    {
      id: 'ACC-BSI',
      code: '1102',
      name: 'Bank Syariah Indonesia — Operasional',
      accountType: 'BANK_OPERASIONAL',
      bankName: 'Bank Syariah Indonesia (BSI)',
      accountNumber: '7184-2209-11',
      accountHolder: 'Yayasan Pendidikan Al-Falah Nusantara',
      openingBalance: 185000000,
      lastReconciledDate: '2026-11-25',
      lastReconciledBalance: 312500000,
      isActive: true,
    },
    {
      id: 'ACC-MANDIRI',
      code: '1103',
      name: 'Bank Mandiri — Rekening Pembangunan',
      accountType: 'BANK_PEMBANGUNAN',
      bankName: 'Bank Mandiri',
      accountNumber: '137-00-2094812-4',
      accountHolder: 'Yayasan Pendidikan Al-Falah Nusantara',
      openingBalance: 140000000,
      lastReconciledDate: '2026-11-20',
      lastReconciledBalance: 175000000,
      isActive: true,
    },
    {
      id: 'ACC-DONASI',
      code: '1104',
      name: 'Bank Muamalat — Dana Donasi & Beasiswa',
      accountType: 'BANK_DONASI',
      bankName: 'Bank Muamalat',
      accountNumber: '531-009281-7',
      accountHolder: 'Lazis & Beasiswa Al-Falah',
      openingBalance: 65000000,
      lastReconciledDate: '2026-11-20',
      lastReconciledBalance: 88500000,
      isActive: true,
    },
  ];

  // Billing periods: 5 months (Juli – November 2026) so Desember 2026 can be generated via simulation!
  const periods = ['2026-07', '2026-08', '2026-09', '2026-10', '2026-11'];

  const invoices: Invoice[] = [];
  const studentPayments: StudentPayment[] = [];
  const cashTransactions: CashTransaction[] = [];

  let invSeq = 1;
  let paySeq = 1;
  let txSeq = 1;

  const paymentMethods: PaymentMethod[] = ['TRANSFER_BANK', 'TUNAI', 'QRIS', 'TRANSFER_BANK'];

  for (const period of periods) {
    const periodLabel = formatPeriodLabel(period);
    const issueDate = `${period}-01`;
    const dueDate = `${period}-10`;

    for (const student of students) {
      if (student.status !== 'AKTIF') continue;

      const grossAmount = student.monthlySppAmount;
      const { discountAmount, subsidyAmount } = computeInvoiceDiscount(
        grossAmount,
        student.id,
        period,
        scholarships
      );
      const netAmount = Math.max(0, grossAmount - discountAmount);
      const invoiceId = `INV-${period.replace('-', '')}-${String(invSeq).padStart(4, '0')}`;
      const invoiceNumber = `TAG/${period.replace('-', '')}/${String(invSeq).padStart(4, '0')}`;
      invSeq++;

      let paidAmount = 0;

      // Featured STD-001 (Muhammad Farhan Wijaya) in November 2026:
      // SPP Rp950.000, partial payment Rp500.000 -> remaining Rp450.000!
      if (student.id === 'STD-001' && period === '2026-11') {
        paidAmount = 500000;
        const payId = `PAY-${String(paySeq).padStart(5, '0')}`;
        const refNo = `TRX-SPP-${period.replace('-', '')}-${String(paySeq).padStart(4, '0')}`;
        const receiptNo = `${settings.receiptPrefix}/${period.replace('-', '')}/${String(paySeq).padStart(4, '0')}`;
        paySeq++;

        studentPayments.push({
          id: payId,
          referenceNumber: refNo,
          receiptNumber: receiptNo,
          studentId: student.id,
          invoiceId,
          invoiceNumber,
          feeTypeName: 'SPP Bulanan',
          periodLabel,
          paymentDate: '2026-11-08',
          amount: 500000,
          remainingAfterPayment: 450000,
          method: 'TRANSFER_BANK',
          accountId: 'ACC-BSI',
          officerName: settings.treasurerName,
          notes: 'Pembayaran tahap pertama SPP November 2026 (sisa Rp450.000).',
          status: 'TERVERIFIKASI',
        });

        cashTransactions.push({
          id: `TX-${String(txSeq++).padStart(6, '0')}`,
          referenceNumber: refNo,
          date: '2026-11-08',
          type: 'PEMASUKAN',
          sourceType: 'SPP_PAYMENT',
          sourceId: payId,
          accountId: 'ACC-BSI',
          category: 'SPP',
          unitId: student.unitId,
          amount: 500000,
          description: `Pembayaran SPP Bulanan (${periodLabel}) - ${student.fullName}`,
          counterparty: student.guardianName,
          evidenceNote: receiptNo,
          createdBy: settings.treasurerName,
          status: 'TERVERIFIKASI',
        });
      } else if (student.id === 'STD-002' && period === '2026-11') {
        // STD-002: SPP normal Rp950.000, keringanan Rp450.000 -> net Rp500.000, paid full!
        paidAmount = netAmount;
        const payId = `PAY-${String(paySeq).padStart(5, '0')}`;
        const refNo = `TRX-SPP-${period.replace('-', '')}-${String(paySeq).padStart(4, '0')}`;
        const receiptNo = `${settings.receiptPrefix}/${period.replace('-', '')}/${String(paySeq).padStart(4, '0')}`;
        paySeq++;

        studentPayments.push({
          id: payId,
          referenceNumber: refNo,
          receiptNumber: receiptNo,
          studentId: student.id,
          invoiceId,
          invoiceNumber,
          feeTypeName: 'SPP Bulanan',
          periodLabel,
          paymentDate: '2026-11-06',
          amount: netAmount,
          remainingAfterPayment: 0,
          method: 'QRIS',
          accountId: 'ACC-BSI',
          officerName: 'Nadia Putri, S.E.',
          notes: 'Lunas setelah potongan Beasiswa Prestasi Tahfidz Rp450.000.',
          status: 'TERVERIFIKASI',
        });

        cashTransactions.push({
          id: `TX-${String(txSeq++).padStart(6, '0')}`,
          referenceNumber: refNo,
          date: '2026-11-06',
          type: 'PEMASUKAN',
          sourceType: 'SPP_PAYMENT',
          sourceId: payId,
          accountId: 'ACC-BSI',
          category: 'SPP',
          unitId: student.unitId,
          amount: netAmount,
          description: `Pembayaran SPP Bulanan (${periodLabel}) - ${student.fullName}`,
          counterparty: student.guardianName,
          evidenceNote: receiptNo,
          createdBy: 'Nadia Putri, S.E.',
          status: 'TERVERIFIKASI',
        });
      } else if (netAmount > 0) {
        // Realistic collection rate: older months ~92-95%, October ~86%, November ~74% full + ~8% partial
        const fullProb =
          period === '2026-07'
            ? 0.96
            : period === '2026-08'
            ? 0.94
            : period === '2026-09'
            ? 0.91
            : period === '2026-10'
            ? 0.85
            : 0.72;
        const partialProb = period === '2026-11' ? 0.1 : 0.04;
        const r = rng();

        if (r < fullProb) {
          paidAmount = netAmount;
          const day = String(Math.min(26, 2 + Math.floor(rng() * 14))).padStart(2, '0');
          const payDate = `${period}-${day}`;
          const method = pick(paymentMethods);
          const accountId = method === 'TUNAI' ? 'ACC-KAS' : 'ACC-BSI';
          const payId = `PAY-${String(paySeq).padStart(5, '0')}`;
          const refNo = `TRX-SPP-${period.replace('-', '')}-${String(paySeq).padStart(4, '0')}`;
          const receiptNo = `${settings.receiptPrefix}/${period.replace('-', '')}/${String(paySeq).padStart(4, '0')}`;
          paySeq++;

          studentPayments.push({
            id: payId,
            referenceNumber: refNo,
            receiptNumber: receiptNo,
            studentId: student.id,
            invoiceId,
            invoiceNumber,
            feeTypeName: 'SPP Bulanan',
            periodLabel,
            paymentDate: payDate,
            amount: paidAmount,
            remainingAfterPayment: 0,
            method,
            accountId,
            officerName: method === 'TUNAI' ? 'Nadia Putri, S.E.' : settings.treasurerName,
            status: 'TERVERIFIKASI',
          });

          cashTransactions.push({
            id: `TX-${String(txSeq++).padStart(6, '0')}`,
            referenceNumber: refNo,
            date: payDate,
            type: 'PEMASUKAN',
            sourceType: 'SPP_PAYMENT',
            sourceId: payId,
            accountId,
            category: 'SPP',
            unitId: student.unitId,
            amount: paidAmount,
            description: `Pembayaran SPP Bulanan (${periodLabel}) - ${student.fullName}`,
            counterparty: student.guardianName,
            evidenceNote: receiptNo,
            createdBy: method === 'TUNAI' ? 'Nadia Putri, S.E.' : settings.treasurerName,
            status: 'TERVERIFIKASI',
          });
        } else if (r < fullProb + partialProb) {
          paidAmount = Math.round((netAmount * 0.5) / 50000) * 50000;
          if (paidAmount <= 0) paidAmount = Math.round(netAmount / 2);
          if (paidAmount >= netAmount) paidAmount = netAmount - 50000;

          const day = String(Math.min(25, 5 + Math.floor(rng() * 16))).padStart(2, '0');
          const payDate = `${period}-${day}`;
          const method = pick(paymentMethods);
          const accountId = method === 'TUNAI' ? 'ACC-KAS' : 'ACC-BSI';
          const payId = `PAY-${String(paySeq).padStart(5, '0')}`;
          const refNo = `TRX-SPP-${period.replace('-', '')}-${String(paySeq).padStart(4, '0')}`;
          const receiptNo = `${settings.receiptPrefix}/${period.replace('-', '')}/${String(paySeq).padStart(4, '0')}`;
          paySeq++;

          studentPayments.push({
            id: payId,
            referenceNumber: refNo,
            receiptNumber: receiptNo,
            studentId: student.id,
            invoiceId,
            invoiceNumber,
            feeTypeName: 'SPP Bulanan',
            periodLabel,
            paymentDate: payDate,
            amount: paidAmount,
            remainingAfterPayment: netAmount - paidAmount,
            method,
            accountId,
            officerName: 'Nadia Putri, S.E.',
            notes: 'Pembayaran sebagian (angsuran 1).',
            status: 'TERVERIFIKASI',
          });

          cashTransactions.push({
            id: `TX-${String(txSeq++).padStart(6, '0')}`,
            referenceNumber: refNo,
            date: payDate,
            type: 'PEMASUKAN',
            sourceType: 'SPP_PAYMENT',
            sourceId: payId,
            accountId,
            category: 'SPP',
            unitId: student.unitId,
            amount: paidAmount,
            description: `Pembayaran Sebagian SPP (${periodLabel}) - ${student.fullName}`,
            counterparty: student.guardianName,
            evidenceNote: receiptNo,
            createdBy: 'Nadia Putri, S.E.',
            status: 'TERVERIFIKASI',
          });
        }
      }

      const status = deriveInvoiceStatus(netAmount, paidAmount, dueDate);

      invoices.push({
        id: invoiceId,
        invoiceNumber,
        studentId: student.id,
        unitId: student.unitId,
        classId: student.classId,
        feeTypeId: 'FEE-SPP',
        feeTypeName: 'SPP Bulanan',
        period,
        periodLabel,
        issueDate,
        dueDate,
        grossAmount,
        discountAmount,
        subsidyAmount,
        netAmount,
        paidAmount,
        status,
      });
    }
  }

  // Add a few Daftar Ulang / Kegiatan invoices in July & November for variety
  for (let i = 0; i < 18; i++) {
    const s = students[i * 5];
    if (!s || s.status !== 'AKTIF') continue;
    const isPaid = i < 14;
    const amount = 400000;
    const invId = `INV-KGT-${String(i + 1).padStart(3, '0')}`;
    const invNo = `TAG/KGT/2026/${String(i + 1).padStart(3, '0')}`;
    const paidAmount = isPaid ? amount : 0;
    invoices.push({
      id: invId,
      invoiceNumber: invNo,
      studentId: s.id,
      unitId: s.unitId,
      classId: s.classId,
      feeTypeId: 'FEE-KEGIATAN',
      feeTypeName: 'Biaya Kegiatan & Ekstrakurikuler',
      period: '2026-11',
      periodLabel: 'November 2026',
      issueDate: '2026-11-01',
      dueDate: '2026-11-20',
      grossAmount: amount,
      discountAmount: 0,
      subsidyAmount: 0,
      netAmount: amount,
      paidAmount,
      status: deriveInvoiceStatus(amount, paidAmount, '2026-11-20'),
    });

    if (isPaid) {
      const payId = `PAY-${String(paySeq).padStart(5, '0')}`;
      const refNo = `TRX-KGT-202611-${String(paySeq).padStart(4, '0')}`;
      const receiptNo = `${settings.receiptPrefix}/202611/${String(paySeq).padStart(4, '0')}`;
      paySeq++;
      studentPayments.push({
        id: payId,
        referenceNumber: refNo,
        receiptNumber: receiptNo,
        studentId: s.id,
        invoiceId: invId,
        invoiceNumber: invNo,
        feeTypeName: 'Biaya Kegiatan & Ekstrakurikuler',
        periodLabel: 'November 2026',
        paymentDate: '2026-11-12',
        amount,
        remainingAfterPayment: 0,
        method: 'TRANSFER_BANK',
        accountId: 'ACC-BSI',
        officerName: settings.treasurerName,
        status: 'TERVERIFIKASI',
      });
      cashTransactions.push({
        id: `TX-${String(txSeq++).padStart(6, '0')}`,
        referenceNumber: refNo,
        date: '2026-11-12',
        type: 'PEMASUKAN',
        sourceType: 'SPP_PAYMENT',
        sourceId: payId,
        accountId: 'ACC-BSI',
        category: 'Daftar Ulang',
        unitId: s.unitId,
        amount,
        description: `Pembayaran Biaya Kegiatan - ${s.fullName}`,
        counterparty: s.guardianName,
        evidenceNote: receiptNo,
        createdBy: settings.treasurerName,
        status: 'TERVERIFIKASI',
      });
    }
  }

  // Non-SPP Manual Incomes (Donasi, Infak, BOS, Unit Usaha, Subsidi Donatur Diterima)
  const manualIncomesSeed: {
    date: string;
    category: string;
    accountId: string;
    unitId?: string;
    amount: number;
    desc: string;
    source: string;
  }[] = [
    { date: '2026-07-18', category: 'Uang Pembangunan', accountId: 'ACC-MANDIRI', unitId: 'UNIT-SMP', amount: 32000000, desc: 'Penerimaan uang pembangunan siswa baru TA 2026/2027', source: 'Wali Siswa Baru' },
    { date: '2026-07-24', category: 'Bantuan Pemerintah', accountId: 'ACC-BSI', unitId: 'UNIT-SD', amount: 28500000, desc: 'Dana BOS Tahap II SD Islam Al-Falah', source: 'Dinas Pendidikan' },
    { date: '2026-08-14', category: 'Donasi', accountId: 'ACC-DONASI', amount: 18000000, desc: 'Donasi wakaf sarana perpustakaan & beasiswa santri', source: 'Donatur Tetap Yayasan' },
    { date: '2026-08-26', category: 'Pendapatan Unit Usaha', accountId: 'ACC-KAS', amount: 9400000, desc: 'Setoran surplus Koperasi & Kantin Sehat Agustus', source: 'Unit Usaha Koperasi' },
    { date: '2026-09-12', category: 'Bantuan Pemerintah', accountId: 'ACC-BSI', unitId: 'UNIT-SMP', amount: 26000000, desc: 'Dana BOS Reguler SMP Islam Al-Falah', source: 'Dinas Pendidikan' },
    { date: '2026-09-25', category: 'Infak', accountId: 'ACC-DONASI', amount: 11200000, desc: 'Infak Jumat & Majelis Wali Santri September', source: 'Komite & Wali Santri' },
    { date: '2026-10-15', category: 'Subsidi Donatur Diterima', accountId: 'ACC-DONASI', unitId: 'UNIT-PONPES', amount: 14500000, desc: 'Realisasi pencairan subsidi beasiswa yatim dari Lazis', source: 'Lazis Al-Falah Nusantara' },
    { date: '2026-10-28', category: 'Pendapatan Unit Usaha', accountId: 'ACC-KAS', amount: 10800000, desc: 'Surplus Koperasi, Laundry Asrama & Toko Buku', source: 'Unit Usaha Pesantren' },
    { date: '2026-11-05', category: 'Donasi', accountId: 'ACC-DONASI', amount: 22500000, desc: 'Donasi pembangunan asrama putri & dana beasiswa', source: 'H. Ahmad Darmawan' },
    { date: '2026-11-16', category: 'Infak', accountId: 'ACC-KAS', amount: 8750000, desc: 'Infak pengajian bulanan wali santri November', source: 'Komite Orang Tua' },
    { date: '2026-11-24', category: 'Pendapatan Unit Usaha', accountId: 'ACC-KAS', amount: 11500000, desc: 'Setoran Koperasi & Kantin Sehat November 2026', source: 'Unit Usaha Yayasan' },
    { date: '2026-11-28', category: 'Donasi', accountId: 'ACC-DONASI', amount: 5000000, desc: 'Donasi santunan yatim & konsumsi tahfidz hari ini', source: 'Komunitas Alumni Al-Falah' },
  ];

  manualIncomesSeed.forEach((inc, idx) => {
    const refNo = `IN-${inc.date.replace(/-/g, '')}-${String(idx + 1).padStart(3, '0')}`;
    cashTransactions.push({
      id: `TX-${String(txSeq++).padStart(6, '0')}`,
      referenceNumber: refNo,
      date: inc.date,
      type: 'PEMASUKAN',
      sourceType: 'MANUAL_INCOME',
      sourceId: refNo,
      accountId: inc.accountId,
      category: inc.category,
      unitId: inc.unitId,
      amount: inc.amount,
      description: inc.desc,
      counterparty: inc.source,
      evidenceNote: `Bukti setor #${refNo}`,
      createdBy: settings.treasurerName,
      status: 'TERVERIFIKASI',
    });
  });

  // Expenses (with realistic categories + pending approval items in November 2026!)
  const expenses: ExpenseRecord[] = [];
  let expSeq = 1;

  for (const period of periods) {
    const monthExpenses: {
      day: string;
      category: string;
      unitId: string;
      accountId: string;
      amount: number;
      desc: string;
      vendor: string;
    }[] = [
      { day: '05', category: 'Konsumsi Santri', unitId: 'UNIT-PONPES', accountId: 'ACC-BSI', amount: 24500000, desc: `Belanja bahan makanan & dapur asrama ${formatPeriodLabel(period)}`, vendor: 'CV Berkah Pangan' },
      { day: '10', category: 'Listrik', unitId: 'UNIT-PONPES', accountId: 'ACC-BSI', amount: 8900000, desc: `Tagihan listrik PLN seluruh gedung & asrama ${formatPeriodLabel(period)}`, vendor: 'PLN Persero' },
      { day: '11', category: 'Internet', unitId: 'UNIT-SMA', accountId: 'ACC-BSI', amount: 3200000, desc: `Layanan fiber optik kampus & lab komputer ${formatPeriodLabel(period)}`, vendor: 'Biznet Dedicated' },
      { day: '12', category: 'Air', unitId: 'UNIT-PONPES', accountId: 'ACC-KAS', amount: 2450000, desc: `PDAM & perawatan pompa air bersih ${formatPeriodLabel(period)}`, vendor: 'PDAM Sleman' },
      { day: '16', category: 'ATK', unitId: 'UNIT-SD', accountId: 'ACC-KAS', amount: 4600000, desc: `Pengadaan kertas ujian, spidol, dan modul pembelajaran`, vendor: 'Toko Gramedia Mitra' },
      { day: '19', category: 'Operasional Pendidikan', unitId: 'UNIT-SMP', accountId: 'ACC-BSI', amount: 7800000, desc: `Kegiatan praktikum IPA, tahfidz, dan ekstrakurikuler`, vendor: 'Panitia Akademik' },
      { day: '22', category: 'Pemeliharaan', unitId: 'UNIT-TK', accountId: 'ACC-KAS', amount: 4100000, desc: `Servis AC ruang kelas & perawatan taman sekolah`, vendor: 'CV Karya Mandiri Teknik' },
      { day: '24', category: 'Kesehatan', unitId: 'UNIT-PONPES', accountId: 'ACC-KAS', amount: 2350000, desc: `Obat-obatan UKS dan kunjungan dokter klinik pesantren`, vendor: 'Klinik Pratama Sehat' },
      { day: '26', category: 'Transportasi', unitId: 'UNIT-SMA', accountId: 'ACC-KAS', amount: 2900000, desc: `BBM armada antar-jemput & kegiatan lomba siswa`, vendor: 'Armada Yayasan' },
    ];

    for (const item of monthExpenses) {
      const id = `EXP-${String(expSeq).padStart(4, '0')}`;
      const refNo = `OUT-${period.replace('-', '')}-${String(expSeq).padStart(4, '0')}`;
      expSeq++;
      const date = `${period}-${item.day}`;
      expenses.push({
        id,
        referenceNumber: refNo,
        date,
        category: item.category,
        unitId: item.unitId,
        accountId: item.accountId,
        amount: item.amount,
        description: item.desc,
        vendorName: item.vendor,
        evidenceNote: `Nota-${refNo}.pdf`,
        requestedBy: settings.treasurerName,
        approvedBy: settings.leaderName,
        approvedAt: `${date}T10:15:00`,
        status: 'DIBAYAR',
      });

      cashTransactions.push({
        id: `TX-${String(txSeq++).padStart(6, '0')}`,
        referenceNumber: refNo,
        date,
        type: 'PENGELUARAN',
        sourceType: 'EXPENSE',
        sourceId: id,
        accountId: item.accountId,
        category: item.category,
        unitId: item.unitId,
        amount: item.amount,
        description: item.desc,
        counterparty: item.vendor,
        evidenceNote: `Nota-${refNo}.pdf`,
        createdBy: settings.treasurerName,
        status: 'TERVERIFIKASI',
      });
    }
  }

  // Add Pembangunan expense in October (paid) and 2 Pending Approval expenses in November 2026!
  const buildExpId = `EXP-${String(expSeq).padStart(4, '0')}`;
  const buildRef = `OUT-202610-${String(expSeq++).padStart(4, '0')}`;
  expenses.push({
    id: buildExpId,
    referenceNumber: buildRef,
    date: '2026-10-20',
    category: 'Pembangunan',
    unitId: 'UNIT-PONPES',
    accountId: 'ACC-MANDIRI',
    amount: 28000000,
    description: 'Renovasi ruang kelas lantai 2 dan perluasan ruang baca perpustakaan',
    vendorName: 'PT Graha Konstruksi Nusantara',
    evidenceNote: 'SPK-Renovasi-02.pdf',
    requestedBy: settings.treasurerName,
    approvedBy: settings.leaderName,
    approvedAt: '2026-10-19T14:00:00',
    status: 'DIBAYAR',
  });
  cashTransactions.push({
    id: `TX-${String(txSeq++).padStart(6, '0')}`,
    referenceNumber: buildRef,
    date: '2026-10-20',
    type: 'PENGELUARAN',
    sourceType: 'EXPENSE',
    sourceId: buildExpId,
    accountId: 'ACC-MANDIRI',
    category: 'Pembangunan',
    unitId: 'UNIT-PONPES',
    amount: 28000000,
    description: 'Renovasi ruang kelas lantai 2 dan perluasan ruang baca perpustakaan',
    counterparty: 'PT Graha Konstruksi Nusantara',
    evidenceNote: 'SPK-Renovasi-02.pdf',
    createdBy: settings.treasurerName,
    status: 'TERVERIFIKASI',
  });

  // Pending approval expenses (NOT yet posted to cashTransactions until approved!)
  expenses.push(
    {
      id: `EXP-${String(expSeq).padStart(4, '0')}`,
      referenceNumber: `OUT-202611-${String(expSeq++).padStart(4, '0')}`,
      date: '2026-11-27',
      category: 'Operasional Pendidikan',
      unitId: 'UNIT-SMA',
      accountId: 'ACC-BSI',
      amount: 12500000,
      description: 'Pengadaan 4 unit proyektor interaktif ruang kelas 12',
      vendorName: 'CV Nusantara EduTech',
      evidenceNote: 'Penawaran-Proyektor-1126.pdf',
      requestedBy: settings.treasurerName,
      status: 'MENUNGGU_PERSETUJUAN',
    },
    {
      id: `EXP-${String(expSeq).padStart(4, '0')}`,
      referenceNumber: `OUT-202611-${String(expSeq++).padStart(4, '0')}`,
      date: '2026-11-28',
      category: 'Pemeliharaan',
      unitId: 'UNIT-PONPES',
      accountId: 'ACC-MANDIRI',
      amount: 9800000,
      description: 'Perbaikan atap kanopi masjid dan pengecatan asrama putra',
      vendorName: 'CV Bangun Karya',
      evidenceNote: 'RAB-Kanopi-Masjid.pdf',
      requestedBy: settings.treasurerName,
      status: 'MENUNGGU_PERSETUJUAN',
    }
  );

  // Internal Cash Transfers (Neutral to external income/expense!)
  const transfers: InternalTransfer[] = [
    {
      id: 'TRF-001',
      referenceNumber: 'TRF-202609-001',
      date: '2026-09-28',
      fromAccountId: 'ACC-KAS',
      toAccountId: 'ACC-BSI',
      amount: 25000000,
      description: 'Setoran tunai penerimaan SPP ke rekening operasional BSI',
      createdBy: settings.treasurerName,
      status: 'TERVERIFIKASI',
    },
    {
      id: 'TRF-002',
      referenceNumber: 'TRF-202611-002',
      date: '2026-11-18',
      fromAccountId: 'ACC-BSI',
      toAccountId: 'ACC-KAS',
      amount: 15000000,
      description: 'Pengisian kas kecil operasional dan keperluan harian pesantren',
      createdBy: settings.treasurerName,
      status: 'TERVERIFIKASI',
    },
  ];

  for (const trf of transfers) {
    cashTransactions.push(
      {
        id: `TX-${String(txSeq++).padStart(6, '0')}`,
        referenceNumber: trf.referenceNumber,
        date: trf.date,
        type: 'TRANSFER_KELUAR',
        sourceType: 'INTERNAL_TRANSFER',
        sourceId: trf.id,
        accountId: trf.fromAccountId,
        category: 'Transfer Antar Kas',
        amount: trf.amount,
        description: `[Transfer Keluar] ${trf.description}`,
        createdBy: trf.createdBy,
        status: 'TERVERIFIKASI',
      },
      {
        id: `TX-${String(txSeq++).padStart(6, '0')}`,
        referenceNumber: trf.referenceNumber,
        date: trf.date,
        type: 'TRANSFER_MASUK',
        sourceType: 'INTERNAL_TRANSFER',
        sourceId: trf.id,
        accountId: trf.toAccountId,
        category: 'Transfer Antar Kas',
        amount: trf.amount,
        description: `[Transfer Masuk] ${trf.description}`,
        createdBy: trf.createdBy,
        status: 'TERVERIFIKASI',
      }
    );
  }

  // Payroll (Penggajian & Ujrah) for 5 months (2026-07..2026-11)
  // Note: Only ACTUALLY PAID amounts post to cashTransactions!
  const payrolls: PayrollRecord[] = [];
  const payrollPayments: PayrollPayment[] = [];
  let prPaySeq = 1;

  for (const period of periods) {
    const periodLabel = formatPeriodLabel(period);
    const activeStaff = staff.filter((st) => st.status === 'AKTIF');

    activeStaff.forEach((st, idx) => {
      const netSalary = st.baseSalary + st.allowance + st.defaultBonus - st.defaultDeduction;
      const payrollId = `PR-${period.replace('-', '')}-${st.id}`;
      let paidAmount = netSalary;

      if (period === '2026-11') {
        if (st.id === 'STF-001') {
          // Featured example from prompt: Ujrah Rp2.500.000, paid Rp1.500.000, remaining Rp1.000.000!
          paidAmount = 1500000;
        } else if (idx >= 31 && idx < 36) {
          // Partial payment for 5 staff in November
          paidAmount = Math.round((netSalary * 0.6) / 100000) * 100000;
        } else if (idx >= 36) {
          // Unpaid yet for last 3 staff in November
          paidAmount = 0;
        }
      }

      const status =
        paidAmount >= netSalary
          ? 'LUNAS'
          : paidAmount > 0
          ? 'DIBAYAR_SEBAGIAN'
          : 'BELUM_DIBAYAR';

      payrolls.push({
        id: payrollId,
        period,
        periodLabel,
        staffId: st.id,
        unitId: st.unitId,
        baseSalary: st.baseSalary,
        allowance: st.allowance,
        bonus: st.defaultBonus,
        deduction: st.defaultDeduction,
        netSalary,
        paidAmount,
        status,
        generatedAt: `${period}-25`,
      });

      if (paidAmount > 0) {
        const ppId = `PP-${String(prPaySeq).padStart(5, '0')}`;
        const refNo = `UJR-${period.replace('-', '')}-${String(prPaySeq).padStart(4, '0')}`;
        prPaySeq++;

        const payDate = period === '2026-11' ? '2026-11-26' : `${period}-27`;
        payrollPayments.push({
          id: ppId,
          referenceNumber: refNo,
          payrollId,
          staffId: st.id,
          periodLabel,
          paymentDate: payDate,
          amount: paidAmount,
          accountId: 'ACC-BSI',
          method: 'TRANSFER_BANK',
          officerName: settings.treasurerName,
          notes:
            paidAmount < netSalary
              ? `Pembayaran tahap 1 (sisa kewajiban Rp${(netSalary - paidAmount).toLocaleString('id-ID')})`
              : `Pembayaran penuh ${settings.payrollTerm} ${periodLabel}`,
          status: 'TERVERIFIKASI',
        });

        cashTransactions.push({
          id: `TX-${String(txSeq++).padStart(6, '0')}`,
          referenceNumber: refNo,
          date: payDate,
          type: 'PENGELUARAN',
          sourceType: 'PAYROLL_PAYMENT',
          sourceId: ppId,
          accountId: 'ACC-BSI',
          category: 'Gaji / Ujrah Guru & Karyawan',
          unitId: st.unitId,
          amount: paidAmount,
          description: `Pembayaran ${settings.payrollTerm} ${periodLabel} - ${st.fullName}`,
          counterparty: st.fullName,
          evidenceNote: `${st.bankName} ${st.bankAccountNumber}`,
          createdBy: settings.treasurerName,
          status: 'TERVERIFIKASI',
        });
      }
    });
  }

  // Budgets (Monthly for November 2026 + July-Oct + Annual overview)
  const budgets: BudgetPlan[] = [];
  const monthlyBudgetSpec: { category: string; planned: number; unitId: string }[] = [
    { category: 'Gaji / Ujrah Guru & Karyawan', planned: 125000000, unitId: 'ALL' },
    { category: 'Konsumsi Santri', planned: 25000000, unitId: 'UNIT-PONPES' },
    { category: 'Listrik', planned: 8500000, unitId: 'ALL' }, // slightly over budget to trigger alert!
    { category: 'Internet', planned: 3500000, unitId: 'ALL' },
    { category: 'Air', planned: 2800000, unitId: 'ALL' },
    { category: 'Operasional Pendidikan', planned: 9000000, unitId: 'ALL' },
    { category: 'ATK', planned: 4200000, unitId: 'ALL' }, // over budget!
    { category: 'Pemeliharaan', planned: 5000000, unitId: 'ALL' },
    { category: 'Kesehatan', planned: 2500000, unitId: 'UNIT-PONPES' },
    { category: 'Transportasi', planned: 3200000, unitId: 'ALL' },
  ];

  let bIdx = 1;
  for (const period of periods) {
    for (const item of monthlyBudgetSpec) {
      budgets.push({
        id: `BDG-${String(bIdx++).padStart(4, '0')}`,
        academicYearId: 'AY-2026',
        periodType: 'BULANAN',
        period,
        unitId: item.unitId,
        category: item.category,
        budgetType: 'PENGELUARAN',
        plannedAmount: item.planned,
        notes: `Plafon anggaran bulanan ${formatPeriodLabel(period)}`,
      });
    }
  }

  // Transfer proof submission sample for Parent Portal demo
  const std1NovInvoice = invoices.find((i) => i.studentId === 'STD-001' && i.period === '2026-11');
  const transferProofs: TransferProofSubmission[] = std1NovInvoice
    ? [
        {
          id: 'PRF-001',
          studentId: 'STD-001',
          invoiceId: std1NovInvoice.id,
          guardianName: 'Bapak Hendra Wijaya',
          amount: 450000,
          transferDate: '2026-11-27',
          bankName: 'BSI Mobile',
          proofFileName: 'bukti-transfer-pelunasan-nov2026.jpg',
          notes: 'Pelunasan sisa SPP November 2026 an. Muhammad Farhan Wijaya',
          status: 'MENUNGGU_VERIFIKASI',
          submittedAt: '2026-11-27T15:20:00',
        },
      ]
    : [];

  // WhatsApp Templates
  const waTemplates: WhatsAppTemplate[] = [
    {
      id: 'WA-TPL-1',
      key: 'TAGIHAN_BARU',
      title: 'Informasi Tagihan SPP Baru',
      body: "Assalamu'alaikum Bapak/Ibu {{nama_wali}}. Kami informasikan bahwa tagihan {{jenis_tagihan}} periode {{periode}} atas nama {{nama_siswa}} ({{kelas}}) sebesar {{nominal_tagihan}} telah diterbitkan dengan jatuh tempo {{jatuh_tempo}}. Terima kasih atas perhatian dan kerja sama Bapak/Ibu. Semoga Allah memberikan keberkahan dan kelancaran rezeki.\n\nHormat kami,\n{{nama_lembaga}}",
    },
    {
      id: 'WA-TPL-2',
      key: 'PENGINGAT_JATUH_TEMPO',
      title: 'Pengingat Jatuh Tempo',
      body: "Assalamu'alaikum Bapak/Ibu {{nama_wali}}. Dengan penuh hormat kami mengingatkan bahwa tagihan {{jenis_tagihan}} periode {{periode}} an. {{nama_siswa}} sebesar {{sisa_tagihan}} akan jatuh tempo pada {{jatuh_tempo}}. Pembayaran dapat dilakukan melalui {{rekening_pembayaran}}. Terima kasih atas dukungan Bapak/Ibu.\n\n{{nama_lembaga}}",
    },
    {
      id: 'WA-TPL-3',
      key: 'PENGINGAT_TUNGGAKAN',
      title: 'Pengingat Tunggakan (Sopan & Persuasif)',
      body: "Assalamu'alaikum Bapak/Ibu {{nama_wali}}. Semoga Bapak/Ibu sekeluarga senantiasa dalam keadaan sehat wal afiat. Melalui pesan ini, kami menyampaikan catatan administrasi pendidikan an. {{nama_siswa}} ({{kelas}}) yang masih memiliki sisa kewajiban sebesar {{sisa_tagihan}} untuk periode {{periode}}. Apabila terdapat kendala atau membutuhkan skema keringanan/cicilan, silakan menghubungi bagian keuangan kami dengan senang hati. Terima kasih.\n\nBagian Keuangan {{nama_lembaga}}",
    },
    {
      id: 'WA-TPL-4',
      key: 'KONFIRMASI_PEMBAYARAN',
      title: 'Konfirmasi Pembayaran Diterima',
      body: "Assalamu'alaikum Bapak/Ibu {{nama_wali}}. Alhamdulillah, pembayaran {{jenis_tagihan}} periode {{periode}} an. {{nama_siswa}} sebesar {{nominal_bayar}} telah kami terima dan diverifikasi (No. Kuitansi: {{no_kuitansi}}). Sisa tagihan saat ini: {{sisa_tagihan}}. Jazakumullahu khairan katsiran.\n\n{{nama_lembaga}}",
    },
    {
      id: 'WA-TPL-5',
      key: 'KIRIM_KUITANSI',
      title: 'Ringkasan Kuitansi Digital',
      body: "KUITANSI PEMBAYARAN DIGITAL (MODE DEMO)\n{{nama_lembaga}}\nNo: {{no_kuitansi}}\nNama: {{nama_siswa}} ({{kelas}})\nPembayaran: {{jenis_tagihan}} - {{periode}}\nNominal Diterima: {{nominal_bayar}}\nSisa Tagihan: {{sisa_tagihan}}\nTanggal: {{tanggal_bayar}}\nPetugas: {{petugas}}\n\nTerima kasih atas kepercayaan Bapak/Ibu.",
    },
    {
      id: 'WA-TPL-6',
      key: 'DAFTAR_ULANG',
      title: 'Informasi Daftar Ulang',
      body: "Assalamu'alaikum Bapak/Ibu {{nama_wali}}. Kami sampaikan informasi daftar ulang Tahun Pelajaran {{tahun_pelajaran}} an. {{nama_siswa}} dengan rincian biaya sebesar {{nominal_tagihan}}. Informasi lebih lanjut dapat menghubungi tata usaha atau melihat Portal Wali {{nama_lembaga}}.",
    },
  ];

  const waLogs: WhatsAppReminderLog[] = [
    {
      id: 'WALOG-001',
      studentId: 'STD-001',
      studentName: 'Muhammad Farhan Wijaya',
      guardianName: 'Bapak Hendra Wijaya',
      guardianWhatsapp: '081234567801',
      templateKey: 'KONFIRMASI_PEMBAYARAN',
      messagePreview: 'Konfirmasi pembayaran tahap 1 SPP November 2026 sebesar Rp500.000 (sisa Rp450.000).',
      sentAt: '2026-11-08T11:20:00',
      sentBy: settings.treasurerName,
      mode: 'SIMULASI_DEMO_LINK',
    },
    {
      id: 'WALOG-002',
      studentId: 'STD-008',
      studentName: students[7]?.fullName || 'Siswa Al-Falah',
      guardianName: students[7]?.guardianName || 'Wali Siswa',
      guardianWhatsapp: students[7]?.guardianWhatsapp || '081231000008',
      templateKey: 'PENGINGAT_TUNGGAKAN',
      messagePreview: 'Pengingat sopan administrasi SPP periode Oktober–November 2026.',
      sentAt: '2026-11-22T09:15:00',
      sentBy: 'Nadia Putri, S.E.',
      mode: 'SIMULASI_DEMO_LINK',
    },
  ];

  // Demo Users for RBAC & Role Switching
  const users: AppUser[] = [
    {
      id: 'USER-SUPER',
      name: 'Ir. Ahmad Mahbubi',
      email: 'superadmin@alfalahnusantara.sch.id',
      role: 'SUPER_ADMIN',
      title: 'Super Admin Sistem',
      isActive: true,
    },
    {
      id: 'USER-PIMPINAN',
      name: settings.leaderName,
      email: 'pimpinan@alfalahnusantara.sch.id',
      role: 'PIMPINAN',
      title: 'Ketua Yayasan',
      isActive: true,
    },
    {
      id: 'USER-BENDAHARA',
      name: settings.treasurerName,
      email: 'bendahara@alfalahnusantara.sch.id',
      role: 'BENDAHARA',
      title: 'Bendahara Umum Yayasan',
      isActive: true,
    },
    {
      id: 'USER-ADMIN',
      name: 'Fajar Setiawan, S.Kom',
      email: 'admin@alfalahnusantara.sch.id',
      role: 'ADMINISTRATOR',
      title: 'Administrator Data & TU',
      isActive: true,
    },
    {
      id: 'USER-KASIR',
      name: 'Nadia Putri, S.E.',
      email: 'kasir@alfalahnusantara.sch.id',
      role: 'KASIR',
      title: 'Petugas Kasir Harian',
      isActive: true,
    },
    {
      id: 'USER-AUDITOR',
      name: 'Drs. H. Sulaiman, Ak., CA',
      email: 'auditor@alfalahnusantara.sch.id',
      role: 'AUDITOR',
      title: 'Auditor Internal Yayasan',
      isActive: true,
    },
    {
      id: 'USER-WALI-1',
      name: 'Bapak Hendra Wijaya',
      email: 'hendra.wijaya@example.id',
      role: 'WALI_SISWA',
      title: 'Wali Santri (2 Anak Terhubung)',
      isActive: true,
      linkedStudentIds: ['STD-001', 'STD-002'],
    },
  ];

  const auditLogs: AuditLogEntry[] = [
    {
      id: 'AUD-001',
      timestamp: '2026-11-01T08:05:00',
      actorName: 'Fajar Setiawan, S.Kom',
      actorRole: 'ADMINISTRATOR',
      action: 'GENERATE_TAGIHAN',
      module: 'Tagihan SPP',
      summary: 'Menerbitkan tagihan SPP massal periode November 2026 untuk 196 siswa aktif.',
      referenceId: 'BATCH-2026-11',
    },
    {
      id: 'AUD-002',
      timestamp: '2026-11-06T10:12:00',
      actorName: 'Nadia Putri, S.E.',
      actorRole: 'KASIR',
      action: 'VERIFIKASI_PEMBAYARAN',
      module: 'Pembayaran Siswa',
      summary: 'Verifikasi pembayaran SPP November 2026 an. Aisyah Rahmadani Wijaya sebesar Rp500.000 (setelah keringanan Rp450.000).',
      referenceId: 'STD-002',
    },
    {
      id: 'AUD-003',
      timestamp: '2026-11-08T11:18:00',
      actorName: settings.treasurerName,
      actorRole: 'BENDAHARA',
      action: 'VERIFIKASI_PEMBAYARAN',
      module: 'Pembayaran Siswa',
      summary: 'Mencatat pembayaran sebagian SPP November 2026 an. Muhammad Farhan Wijaya sebesar Rp500.000 (sisa Rp450.000).',
      referenceId: 'STD-001',
    },
    {
      id: 'AUD-004',
      timestamp: '2026-11-18T13:45:00',
      actorName: settings.treasurerName,
      actorRole: 'BENDAHARA',
      action: 'BUAT_TRANSAKSI',
      module: 'Transfer Antar Kas',
      summary: 'Transfer internal Rp15.000.000 dari BSI Operasional ke Kas Tunai Bendahara.',
      referenceId: 'TRF-202611-002',
    },
    {
      id: 'AUD-005',
      timestamp: '2026-11-26T14:30:00',
      actorName: settings.treasurerName,
      actorRole: 'BENDAHARA',
      action: 'PEMBAYARAN_GAJI',
      module: 'Penggajian & Ujrah',
      summary: 'Membayar ujrah November 2026 (termasuk pembayaran sebagian Rp1.500.000 untuk Ust. Ahmad Fauzi dari kewajiban Rp2.500.000).',
      referenceId: 'PR-202611-STF-001',
    },
    {
      id: 'AUD-006',
      timestamp: '2026-11-27T09:05:00',
      actorName: settings.leaderName,
      actorRole: 'PIMPINAN',
      action: 'PERSETUJUAN_PENGELUARAN',
      module: 'Pengeluaran',
      summary: 'Menyetujui pengeluaran rutin operasional pendidikan & dapur asrama periode November 2026.',
      referenceId: 'EXP-NOV-2026',
    },
  ];

  return {
    schemaVersion: SCHEMA_VERSION,
    lastUpdated: '2026-11-28T08:00:00',
    settings,
    academicYears,
    units,
    classes,
    students,
    staff,
    feeTypes,
    scholarships,
    invoices,
    studentPayments,
    transferProofs,
    accounts,
    cashTransactions,
    expenses,
    transfers,
    payrolls,
    payrollPayments,
    budgets,
    waTemplates,
    waLogs,
    users,
    auditLogs,
  };
}
