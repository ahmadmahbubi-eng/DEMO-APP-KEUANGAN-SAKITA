// Rancangan Skema Database PostgreSQL & Kebijakan RLS (Row Level Security)
// Disiapkan untuk migrasi tahap berikutnya ke Supabase Database + Auth + Storage.
// Seluruh nominal uang menggunakan BIGINT (satuan Rupiah penuh tanpa pecahan float)
// untuk mencegah kesalahan pembulatan floating-point.

export const POSTGRES_SUPABASE_SCHEMA_SQL = `-- =====================================================================
-- SAKITA FINANCE — Rancangan Skema PostgreSQL (Siap Migrasi Supabase)
-- Developed by SEKOLAH AI KITA (SAKITA)
-- Catatan: Nominal mata uang menggunakan BIGINT (Rupiah penuh)
-- =====================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Lembaga / Tenant (White-Label Multi-Tenant Ready)
CREATE TABLE institutions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  tagline TEXT,
  logo_url TEXT,
  address TEXT,
  whatsapp TEXT,
  email TEXT,
  primary_color TEXT DEFAULT '#0B192E',
  accent_color TEXT DEFAULT '#D4B77C',
  student_term TEXT DEFAULT 'Siswa' CHECK (student_term IN ('Siswa', 'Santri')),
  payroll_term TEXT DEFAULT 'Gaji' CHECK (payroll_term IN ('Gaji', 'Ujrah', 'Mukafaah', 'Honorarium')),
  receipt_prefix TEXT DEFAULT 'KWT',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Profil Pengguna & RBAC (Terhubung dengan auth.users Supabase)
CREATE TABLE user_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  institution_id UUID NOT NULL REFERENCES institutions(id),
  full_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (
    role IN ('SUPER_ADMIN','PIMPINAN','ADMINISTRATOR','BENDAHARA','KASIR','WALI_SISWA','AUDITOR')
  ),
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Unit Pendidikan & Kelas
CREATE TABLE education_units (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id UUID NOT NULL REFERENCES institutions(id),
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  level TEXT NOT NULL,
  default_spp_amount BIGINT NOT NULL CHECK (default_spp_amount >= 0),
  is_active BOOLEAN NOT NULL DEFAULT true
);

CREATE TABLE classrooms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  unit_id UUID NOT NULL REFERENCES education_units(id),
  name TEXT NOT NULL,
  grade_level INT NOT NULL,
  homeroom_teacher TEXT,
  custom_spp_amount BIGINT CHECK (custom_spp_amount >= 0),
  is_active BOOLEAN NOT NULL DEFAULT true
);

-- 4. Data Siswa / Santri & Relasi Akun Wali
CREATE TABLE students (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id UUID NOT NULL REFERENCES institutions(id),
  unit_id UUID NOT NULL REFERENCES education_units(id),
  class_id UUID NOT NULL REFERENCES classrooms(id),
  guardian_user_id UUID REFERENCES user_profiles(id),
  nis TEXT NOT NULL,
  nisn TEXT,
  full_name TEXT NOT NULL,
  gender CHAR(1) CHECK (gender IN ('L','P')),
  guardian_name TEXT NOT NULL,
  guardian_whatsapp TEXT NOT NULL,
  monthly_spp_amount BIGINT NOT NULL CHECK (monthly_spp_amount >= 0),
  status TEXT NOT NULL DEFAULT 'AKTIF',
  UNIQUE (institution_id, nis)
);

-- 5. Tagihan SPP & Biaya Pendidikan (Cegah Tagihan Ganda via UNIQUE INDEX)
CREATE TABLE invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id UUID NOT NULL REFERENCES institutions(id),
  invoice_number TEXT NOT NULL UNIQUE,
  student_id UUID NOT NULL REFERENCES students(id),
  fee_type_code TEXT NOT NULL,
  period CHAR(7) NOT NULL, -- YYYY-MM
  due_date DATE NOT NULL,
  gross_amount BIGINT NOT NULL CHECK (gross_amount >= 0),
  discount_amount BIGINT NOT NULL DEFAULT 0 CHECK (discount_amount >= 0),
  subsidy_amount BIGINT NOT NULL DEFAULT 0 CHECK (subsidy_amount >= 0),
  net_amount BIGINT GENERATED ALWAYS AS (GREATEST(0, gross_amount - discount_amount)) STORED,
  paid_amount BIGINT NOT NULL DEFAULT 0 CHECK (paid_amount >= 0),
  status TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX uq_active_student_invoice
  ON invoices (student_id, period, fee_type_code)
  WHERE status <> 'DIBATALKAN';

-- 6. Akun Kas & Bank + Buku Kas Tunggal (Single Source of Truth)
CREATE TABLE cash_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id UUID NOT NULL REFERENCES institutions(id),
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  account_type TEXT NOT NULL,
  opening_balance BIGINT NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true
);

CREATE TABLE cash_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id UUID NOT NULL REFERENCES institutions(id),
  reference_number TEXT NOT NULL UNIQUE,
  tx_date DATE NOT NULL,
  tx_type TEXT NOT NULL CHECK (tx_type IN ('PEMASUKAN','PENGELUARAN','TRANSFER_MASUK','TRANSFER_KELUAR')),
  source_type TEXT NOT NULL,
  source_id TEXT NOT NULL,
  account_id UUID NOT NULL REFERENCES cash_accounts(id),
  category TEXT NOT NULL,
  amount BIGINT NOT NULL CHECK (amount > 0),
  description TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'TERVERIFIKASI' CHECK (status IN ('TERVERIFIKASI','DIBATALKAN')),
  void_reason TEXT,
  created_by UUID REFERENCES user_profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 7. Audit Log Immutable (Hanya INSERT & SELECT)
CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id UUID NOT NULL REFERENCES institutions(id),
  actor_id UUID REFERENCES user_profiles(id),
  actor_role TEXT NOT NULL,
  action TEXT NOT NULL,
  module TEXT NOT NULL,
  summary TEXT NOT NULL,
  reference_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- =====================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES CONTOH PRODUKSI
-- =====================================================================
ALTER TABLE students ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE cash_transactions ENABLE ROW LEVEL SECURITY;

-- Wali siswa HANYA boleh membaca data anak yang terhubung dengan auth.uid()
CREATE POLICY "wali_only_own_students" ON students
  FOR SELECT USING (
    guardian_user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM user_profiles p
      WHERE p.id = auth.uid()
        AND p.institution_id = students.institution_id
        AND p.role IN ('SUPER_ADMIN','PIMPINAN','ADMINISTRATOR','BENDAHARA','KASIR','AUDITOR')
    )
  );

-- Data transaksi kas tidak dapat diakses oleh Wali Siswa
CREATE POLICY "finance_staff_only_cash_ledger" ON cash_transactions
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM user_profiles p
      WHERE p.id = auth.uid()
        AND p.institution_id = cash_transactions.institution_id
        AND p.role IN ('SUPER_ADMIN','PIMPINAN','BENDAHARA','AUDITOR')
    )
  );
`;
