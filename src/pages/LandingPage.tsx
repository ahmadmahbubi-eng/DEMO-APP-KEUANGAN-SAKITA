import React from 'react';
import {
  ArrowRight,
  Building2,
  Check,
  CreditCard,
  FileBarChart2,
  Landmark,
  Moon,
  ShieldCheck,
  Sun,
  Users,
  Wallet,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { computeDashboardMetrics } from '../logic/financialEngine';
import { formatRupiahCompact } from '../utils/formatters';
import { SakitaFooter } from '../components/ui/Primitives';

export const LandingPage: React.FC = () => {
  const { state, enterAppAsRole, darkMode, toggleDarkMode } = useFinance();

  const previewMetrics = computeDashboardMetrics(state, {
    preset: 'THIS_MONTH',
    startDate: '2026-11-01',
    endDate: '2026-11-30',
    unitId: 'ALL',
    classId: 'ALL',
  });

  const institutionTypes = [
    'Taman Kanak-Kanak (TK)',
    'Sekolah Dasar (SD)',
    'SMP & MTs',
    'SMA, SMK & MA',
    'Pondok Pesantren',
    'Yayasan Pendidikan',
    'Madrasah Terpadu',
    'Lembaga Kursus & Bimbel',
  ];

  const coreModules = [
    {
      num: '01',
      title: 'Penagihan SPP & Kasir Cicilan',
      desc: 'Terbitkan tagihan bulanan massal dengan proteksi anti-ganda, terima pembayaran penuh atau cicilan sebagian, alokasi kelebihan bayar, dan cetak kuitansi digital resmi.',
      icon: CreditCard,
    },
    {
      num: '02',
      title: 'Beasiswa, Keringanan & Monitoring Tunggakan',
      desc: 'Pisahkan pencatatan diskon lembaga, subsidi donatur, dan pembayaran siswa secara akurat. Kirim pengingat tunggakan via WhatsApp dengan bahasa yang sopan.',
      icon: Users,
    },
    {
      num: '03',
      title: 'Buku Kas, Bank & Persetujuan Pengeluaran',
      desc: 'Pantau saldo kas tunai dan rekening bank secara terpisah, lakukan transfer antar kas tanpa pencatatan ganda, serta terapkan alur persetujuan pengeluaran oleh pimpinan.',
      icon: Landmark,
    },
    {
      num: '04',
      title: 'Penggajian / Ujrah & Anggaran Lembaga',
      desc: 'Atur istilah Gaji, Ujrah, Mukafaah, atau Honorarium. Dukung pembayaran sebagian dengan pencatatan kas berbasis nominal yang benar-benar dibayarkan.',
      icon: Wallet,
    },
    {
      num: '05',
      title: 'Laporan Keuangan Terpadu & White-Label',
      desc: 'Seluruh laporan arus kas, SPP, tunggakan, penggajian, dan realisasi anggaran bersumber dari satu buku kas tunggal. Ubah identitas, logo, dan warna sesuai lembaga Anda.',
      icon: FileBarChart2,
    },
    {
      num: '06',
      title: 'Portal Wali Siswa & Audit Log',
      desc: 'Wali siswa memantau tagihan anak, riwayat bayar, mengunduh kuitansi, dan mengunggah bukti transfer. Setiap perubahan transaksi tercatat dalam jejak audit.',
      icon: ShieldCheck,
    },
  ];

  return (
    <div className="min-h-screen bg-white text-slate-900 dark:bg-[#07101E] dark:text-slate-100">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-xs dark:border-slate-800 dark:bg-[#07101E]/95">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-4 py-4 sm:px-6 lg:px-8">
          <a
            href="#top"
            className="text-lg font-extrabold tracking-tight text-[#0B192E] whitespace-nowrap shrink-0 dark:text-white"
          >
            SAKITA FINANCE
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a
              href="#akses-peran"
              className="transition hover:text-[#0B192E] whitespace-nowrap shrink-0 dark:hover:text-[#E3CD9E]"
            >
              Akses Demo
            </a>
            <a
              href="#fitur"
              className="transition hover:text-[#0B192E] whitespace-nowrap shrink-0 dark:hover:text-[#E3CD9E]"
            >
              Modul Utama
            </a>
            <a
              href="#lembaga"
              className="transition hover:text-[#0B192E] whitespace-nowrap shrink-0 dark:hover:text-[#E3CD9E]"
            >
              Segmen Lembaga
            </a>
            <a
              href="#manfaat"
              className="transition hover:text-[#0B192E] whitespace-nowrap shrink-0 dark:hover:text-[#E3CD9E]"
            >
              Arsitektur
            </a>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={toggleDarkMode}
              aria-label="Ubah tema warna"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-[#E3CD9E] dark:hover:bg-slate-800"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => enterAppAsRole('SUPER_ADMIN')}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0B192E] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#132542] whitespace-nowrap shrink-0 dark:bg-[#D4B77C] dark:text-[#0B192E] dark:hover:bg-[#E3CD9E]"
            >
              Jelajahi Demo Aplikasi
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section id="top" className="mx-auto max-w-7xl px-4 pt-12 pb-14 sm:px-6 lg:px-8 lg:pt-16">
        <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12">
          <div className="flex flex-col justify-center lg:col-span-6">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-500 dark:text-[#E3CD9E]">
              <span>Smart School Financial Management System</span>
              <span aria-hidden="true">·</span>
              <span>SEKOLAH AI KITA (SAKITA)</span>
            </div>

            <h1
              className="mt-4 text-3xl font-extrabold tracking-tight text-[#0B192E] sm:text-4xl lg:text-[44px] lg:leading-[1.12] dark:text-white"
              style={{ textWrap: 'balance' }}
            >
              Keuangan Lembaga Lebih Tertib, Transparan, dan Terkendali.
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 dark:text-slate-300">
              Kelola SPP, pembayaran, pengeluaran, penggajian, dan laporan keuangan sekolah atau
              pesantren dalam satu sistem digital.
            </p>

            <p className="mt-3 text-sm font-medium text-emerald-700 dark:text-emerald-400">
              Kelola Keuangan Lebih Mudah, Transparan, dan Terintegrasi.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => enterAppAsRole('SUPER_ADMIN')}
                className="inline-flex items-center gap-2 rounded-lg bg-[#0B192E] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#132542] whitespace-nowrap dark:bg-[#D4B77C] dark:text-[#0B192E] dark:hover:bg-[#E3CD9E]"
              >
                Jelajahi Demo Aplikasi
                <ArrowRight className="h-4 w-4" />
              </button>
              <a
                href="#akses-peran"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-800 transition hover:bg-slate-50 whitespace-nowrap dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Pilih Peran Simulasi
              </a>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
              <span>Mode Demo Interaktif</span>
              <span aria-hidden="true">·</span>
              <span>Data Fiktif {state.settings.name}</span>
              <span aria-hidden="true">·</span>
              <span>Siap White-Label</span>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-full min-h-[320px] overflow-hidden rounded-2xl border border-slate-200 bg-[#0B192E] dark:border-slate-800">
              <img
                src="/src/assets/images/hero_campus_editorial_1795859616421.jpg"
                alt="Lingkungan pendidikan modern Yayasan Pendidikan Al-Falah Nusantara"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0B192E]/90 via-[#0B192E]/35 to-transparent" />
              <div className="absolute right-0 bottom-0 left-0 p-6 text-white">
                <div className="flex items-center gap-3">
                  <img
                    src={state.settings.logoUrl}
                    alt={state.settings.name}
                    referrerPolicy="no-referrer"
                    className="h-11 w-11 rounded-lg border border-white/20 object-cover"
                  />
                  <div>
                    <div className="text-xs font-semibold text-[#E3CD9E]">
                      Simulasi Lembaga Demo Aktif
                    </div>
                    <div className="text-base font-bold">{state.settings.name}</div>
                  </div>
                </div>
                <div className="mt-4 grid grid-cols-3 gap-3 border-t border-white/15 pt-4 text-xs">
                  <div>
                    <div className="text-slate-300">Siswa / Santri</div>
                    <div className="mt-0.5 font-mono text-base font-bold tabular-nums">
                      {state.students.length}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-300">Saldo Kas & Bank</div>
                    <div className="mt-0.5 font-mono text-base font-bold tabular-nums text-[#E3CD9E]">
                      {formatRupiahCompact(previewMetrics.cashBalance + previewMetrics.bankBalance)}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-300">Kolektibilitas Nov</div>
                    <div className="mt-0.5 font-mono text-base font-bold tabular-nums text-emerald-400">
                      {previewMetrics.paymentCollectionRate}%
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Full-Width Role Entry Selector Strip */}
        <div
          id="akses-peran"
          className="mt-14 rounded-2xl border border-slate-200 bg-slate-50/80 p-6 sm:p-8 dark:border-slate-800 dark:bg-[#0E1C33]"
        >
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-xl font-bold tracking-tight text-[#0B192E] dark:text-white">
                Masuk ke Simulasi Berdasarkan Peran
              </h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Uji langsung alur kerja dan batasan hak akses setiap peran tanpa perlu membuat akun.
              </p>
            </div>
            <span className="text-xs font-medium text-amber-700 dark:text-[#E3CD9E]">
              Simulasi RBAC Mode Demo · Data tersimpan di browser
            </span>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <button
              type="button"
              onClick={() => enterAppAsRole('PIMPINAN')}
              className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 text-left transition hover:border-[#0B192E] dark:border-slate-700 dark:bg-[#0B192E] dark:hover:border-[#D4B77C]"
            >
              <div>
                <div className="text-sm font-bold text-slate-900 dark:text-white">
                  Masuk sebagai Pimpinan
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  Ringkasan eksekutif, laporan terpadu, dan persetujuan pengeluaran lembaga.
                </p>
              </div>
              <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B192E] group-hover:translate-x-0.5 transition-transform dark:text-[#E3CD9E]">
                Buka Dasbor Pimpinan <ArrowRight className="h-3.5 w-3.5" />
              </div>
            </button>

            <button
              type="button"
              onClick={() => enterAppAsRole('BENDAHARA')}
              className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 text-left transition hover:border-[#0B192E] dark:border-slate-700 dark:bg-[#0B192E] dark:hover:border-[#D4B77C]"
            >
              <div>
                <div className="text-sm font-bold text-slate-900 dark:text-white">
                  Masuk sebagai Bendahara
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  Kasir SPP & cicilan, buku kas & bank, transfer kas, dan penggajian/ujrah.
                </p>
              </div>
              <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 group-hover:translate-x-0.5 transition-transform dark:text-emerald-400">
                Buka Ruang Bendahara <ArrowRight className="h-3.5 w-3.5" />
              </div>
            </button>

            <button
              type="button"
              onClick={() => enterAppAsRole('ADMINISTRATOR')}
              className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 text-left transition hover:border-[#0B192E] dark:border-slate-700 dark:bg-[#0B192E] dark:hover:border-[#D4B77C]"
            >
              <div>
                <div className="text-sm font-bold text-slate-900 dark:text-white">
                  Masuk sebagai Administrator
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  Master data siswa, guru, unit, kelas, template WhatsApp, dan white-label.
                </p>
              </div>
              <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B192E] group-hover:translate-x-0.5 transition-transform dark:text-[#E3CD9E]">
                Buka Panel Admin <ArrowRight className="h-3.5 w-3.5" />
              </div>
            </button>

            <button
              type="button"
              onClick={() => enterAppAsRole('WALI_SISWA')}
              className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 text-left transition hover:border-[#0B192E] dark:border-slate-700 dark:bg-[#0B192E] dark:hover:border-[#D4B77C]"
            >
              <div>
                <div className="text-sm font-bold text-slate-900 dark:text-white">
                  Masuk sebagai Wali Siswa/Santri
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  Portal mobile wali untuk cek tagihan anak, kuitansi, dan unggah bukti transfer.
                </p>
              </div>
              <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 group-hover:translate-x-0.5 transition-transform dark:text-emerald-400">
                Buka Portal Wali <ArrowRight className="h-3.5 w-3.5" />
              </div>
            </button>

            <button
              type="button"
              onClick={() => enterAppAsRole('SUPER_ADMIN')}
              className="group flex flex-col justify-between rounded-xl border border-[#0B192E] bg-[#0B192E] p-4 text-left text-white transition hover:bg-[#132542] dark:border-[#D4B77C] dark:bg-[#D4B77C] dark:text-[#0B192E]"
            >
              <div>
                <div className="text-sm font-bold">Jelajahi Demo Aplikasi</div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300 dark:text-[#0B192E]/80">
                  Akses penuh seluruh 30 menu sebagai Super Admin dengan data lengkap 200 siswa.
                </p>
              </div>
              <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#E3CD9E] group-hover:translate-x-0.5 transition-transform dark:text-[#0B192E]">
                Akses Penuh 30 Menu <ArrowRight className="h-3.5 w-3.5" />
              </div>
            </button>
          </div>
        </div>
      </section>

      {/* Core Modules Section */}
      <section
        id="fitur"
        className="border-t border-slate-200/80 bg-slate-50/50 py-16 dark:border-slate-800 dark:bg-[#0B192E]/40"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-bold tracking-tight text-[#0B192E] sm:text-3xl dark:text-white">
              Dirancang Khusus untuk Ketertiban Administrasi Keuangan Pendidikan
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Setiap transaksi SPP, beasiswa, pengeluaran operasional, transfer antar kas, hingga
              ujrah guru terhubung ke satu buku kas yang konsisten dan mudah diaudit.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {coreModules.map((mod) => {
              const Icon = mod.icon;
              return (
                <div
                  key={mod.num}
                  className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0E1C33]"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold text-amber-700 dark:text-[#D4B77C]">
                      {mod.num}.
                    </span>
                    <Icon className="h-4 w-4 text-slate-400 dark:text-slate-500" />
                  </div>
                  <h3 className="mt-3 text-base font-bold text-slate-900 dark:text-white">
                    {mod.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    {mod.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Supported Institution Segments + Architectural Guarantees */}
      <section id="lembaga" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              <Building2 className="h-4 w-4" />
              Fleksibel Multi-Unit & White-Label
            </div>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#0B192E] dark:text-white">
              Satu Sistem untuk Seluruh Jenjang Lembaga Pendidikan
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Mulai dari satu sekolah hingga yayasan terpadu lintas jenjang, SAKITA FINANCE
              menyesuaikan istilah (Siswa atau Santri, Gaji atau Ujrah/Mukafaah), logo, format
              kuitansi, hingga tarif SPP per unit dan kelas.
            </p>
            <div className="mt-6 grid grid-cols-2 gap-2.5 text-sm">
              {institutionTypes.map((item) => (
                <div
                  key={item}
                  className="flex items-center gap-2 rounded-lg border border-slate-200/80 px-3.5 py-2.5 text-xs font-medium text-slate-800 dark:border-slate-800 dark:text-slate-200"
                >
                  <Check className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>

          <div
            id="manfaat"
            className="rounded-2xl border border-slate-200 bg-[#0B192E] p-7 text-white lg:col-span-6 dark:border-slate-800"
          >
            <h3 className="text-lg font-bold text-[#E3CD9E]">
              Prinsip Integritas Keuangan SAKITA FINANCE
            </h3>
            <ul className="mt-4 space-y-3 text-sm text-slate-200">
              <li className="flex items-start gap-2.5">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                <span>
                  <strong>Anti Pencatatan Ganda:</strong> Pembayaran SPP otomatis masuk buku kas
                  satu kali; transfer antar kas bersifat netral terhadap pemasukan/pengeluaran.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                <span>
                  <strong>Pemisahan Diskon & Kas Masuk:</strong> Potongan beasiswa mengurangi
                  tagihan siswa dan tidak dihitung sebagai uang masuk sebelum subsidi cair.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                <span>
                  <strong>Penggajian Berbasis Kas Dibayarkan:</strong> Hanya nominal ujrah yang
                  benar-benar dibayarkan yang mengurangi saldo kas, sementara sisa kewajiban
                  terpantau rapi.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                <span>
                  <strong>Siap Migrasi Produksi:</strong> Skema PostgreSQL (BIGINT Rupiah presisi)
                  dan kebijakan Row Level Security (RLS) Supabase tersedia di menu Pengaturan.
                </span>
              </li>
            </ul>
          </div>
        </div>

        <SakitaFooter />
      </section>
    </div>
  );
};
