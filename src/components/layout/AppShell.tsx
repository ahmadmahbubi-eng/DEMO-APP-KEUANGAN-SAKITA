import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeftRight,
  Award,
  BarChart3,
  BookOpen,
  Building2,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  CreditCard,
  DatabaseBackup,
  FileBarChart2,
  FileSpreadsheet,
  FileText,
  GraduationCap,
  Home,
  Landmark,
  LayoutDashboard,
  Menu,
  MessageSquare,
  Moon,
  Palette,
  PieChart,
  Receipt,
  RotateCcw,
  ShieldCheck,
  Sliders,
  Sun,
  TrendingDown,
  TrendingUp,
  UserCheck,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { PageId, RoleType } from '../../types/finance';
import { ROLE_MATRIX } from '../../utils/formatters';
import { SakitaFooter } from '../ui/Primitives';

interface NavGroup {
  label: string;
  items: {
    id: PageId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[];
}

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    state,
    currentUser,
    activePage,
    darkMode,
    setActivePage,
    switchDemoRole,
    toggleDarkMode,
    exitToLanding,
    requestConfirm,
    resetDemoData,
  } = useFinance();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { settings } = state;
  const studentLabel = settings.studentTerm;
  const payrollLabel = settings.payrollTerm;

  const navGroups: NavGroup[] = [
    {
      label: 'Ringkasan',
      items: [{ id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard }],
    },
    {
      label: 'Master Data',
      items: [
        { id: 'students', label: `Data ${studentLabel}`, icon: GraduationCap },
        { id: 'staff', label: 'Data Guru & Karyawan', icon: Users },
        { id: 'units', label: 'Unit Pendidikan', icon: Building2 },
        { id: 'classes', label: 'Kelas & Rombel', icon: BookOpen },
        { id: 'academic-years', label: 'Tahun Pelajaran', icon: CalendarDays },
      ],
    },
    {
      label: 'Pembayaran Pendidikan',
      items: [
        { id: 'fee-settings', label: 'Pengaturan Biaya', icon: Sliders },
        { id: 'spp-invoices', label: 'Tagihan SPP', icon: FileText },
        { id: 'student-payments', label: `Pembayaran ${studentLabel}`, icon: CreditCard },
        { id: 'arrears', label: 'Tunggakan', icon: AlertCircle },
        { id: 'scholarships', label: 'Beasiswa & Keringanan', icon: Award },
        { id: 'receipts', label: 'Kuitansi Pembayaran', icon: Receipt },
      ],
    },
    {
      label: 'Keuangan',
      items: [
        { id: 'incomes', label: 'Pemasukan', icon: TrendingUp },
        { id: 'expenses', label: 'Pengeluaran', icon: TrendingDown },
        { id: 'cash-accounts', label: 'Kas & Bank', icon: Landmark },
        { id: 'transfers', label: 'Transfer Antar Kas', icon: ArrowLeftRight },
        { id: 'payroll', label: `Penggajian & ${payrollLabel}`, icon: Wallet },
        { id: 'budgets', label: 'Anggaran Lembaga', icon: PieChart },
      ],
    },
    {
      label: 'Laporan',
      items: [
        { id: 'report-cashflow', label: 'Laporan Arus Kas', icon: BarChart3 },
        { id: 'report-spp', label: 'Laporan Pembayaran SPP', icon: FileBarChart2 },
        { id: 'report-arrears', label: 'Laporan Tunggakan', icon: ClipboardList },
        { id: 'report-incomes', label: 'Laporan Pemasukan', icon: FileSpreadsheet },
        { id: 'report-expenses', label: 'Laporan Pengeluaran', icon: FileSpreadsheet },
        { id: 'report-payroll', label: `Laporan ${payrollLabel}`, icon: FileBarChart2 },
        { id: 'report-budgets', label: 'Laporan Anggaran', icon: PieChart },
      ],
    },
    {
      label: 'Pengaturan',
      items: [
        { id: 'whatsapp-notifications', label: 'Notifikasi WhatsApp', icon: MessageSquare },
        { id: 'users', label: 'Manajemen Pengguna', icon: UserCheck },
        { id: 'institution-settings', label: 'Pengaturan Lembaga', icon: Palette },
        { id: 'audit-log', label: 'Audit Log', icon: ShieldCheck },
        { id: 'backup-restore', label: 'Backup & Restore', icon: DatabaseBackup },
      ],
    },
  ];

  const allowedPages = ROLE_MATRIX[currentUser.role].allowedPages;

  const activeItemLabel =
    navGroups.flatMap((g) => g.items).find((i) => i.id === activePage)?.label || 'Dashboard';

  const handleSelectPage = (id: PageId) => {
    setActivePage(id);
    setMobileOpen(false);
  };

  const renderSidebarContent = (isMobile = false) => (
    <div
      className="flex h-full flex-col text-slate-200"
      style={{ backgroundColor: settings.primaryColor || '#0B192E' }}
    >
      {/* Brand header */}
      <div className="flex h-16 items-center justify-between gap-2 border-b border-white/10 px-4 shrink-0">
        <button
          type="button"
          onClick={() => handleSelectPage('dashboard')}
          className="flex min-w-0 items-center gap-3 text-left"
        >
          <img
            src={settings.logoUrl}
            alt={settings.name}
            referrerPolicy="no-referrer"
            className="h-9 w-9 shrink-0 rounded-lg border border-white/15 object-cover"
          />
          {(!collapsed || isMobile) && (
            <div className="min-w-0">
              <div className="truncate text-sm font-bold tracking-tight text-white">
                SAKITA FINANCE
              </div>
              <div className="truncate text-[11px] text-[#E3CD9E]">{settings.name}</div>
            </div>
          )}
        </button>
        {isMobile ? (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
            aria-label="Tutup menu"
          >
            <X className="h-4 w-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
            aria-label={collapsed ? 'Perluas sidebar' : 'Perkecil sidebar'}
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        )}
      </div>

      {/* Navigation groups */}
      <nav className="flex-1 overflow-y-auto px-2.5 py-4 space-y-5">
        {navGroups.map((group) => {
          const visibleItems = group.items.filter((item) =>
            allowedPages.includes(item.id)
          );
          if (visibleItems.length === 0) return null;

          return (
            <div key={group.label}>
              {(!collapsed || isMobile) && (
                <div className="mb-1.5 px-2.5 text-[11px] font-semibold tracking-wide text-slate-400">
                  {group.label}
                </div>
              )}
              <div className="space-y-0.5">
                {visibleItems.map((item) => {
                  const Icon = item.icon;
                  const active = activePage === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectPage(item.id)}
                      title={collapsed && !isMobile ? item.label : undefined}
                      className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium transition ${
                        active
                          ? 'bg-[#D4B77C] text-[#0B192E] font-semibold shadow-xs'
                          : 'text-slate-300 hover:bg-white/8 hover:text-white'
                      } ${collapsed && !isMobile ? 'justify-center' : ''}`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      {(!collapsed || isMobile) && (
                        <span className="truncate">{item.label}</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      {/* Bottom quick utility */}
      <div className="border-t border-white/10 p-3 shrink-0 space-y-1.5">
        <button
          type="button"
          onClick={exitToLanding}
          className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-300 transition hover:bg-white/8 hover:text-white ${
            collapsed && !isMobile ? 'justify-center' : ''
          }`}
          title="Kembali ke Halaman Utama"
        >
          <Home className="h-4 w-4 shrink-0" />
          {(!collapsed || isMobile) && <span className="truncate">Halaman Utama</span>}
        </button>
        <button
          type="button"
          onClick={() =>
            requestConfirm({
              title: 'Reset Data Demo ke Awal?',
              description:
                'Seluruh transaksi, tagihan, dan perubahan pengaturan pada penyimpanan lokal browser akan dikembalikan ke data awal Yayasan Pendidikan Al-Falah Nusantara.',
              confirmLabel: 'Ya, Reset Data Demo',
              danger: true,
              onConfirm: resetDemoData,
            })
          }
          className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-[#E3CD9E] transition hover:bg-white/8 ${
            collapsed && !isMobile ? 'justify-center' : ''
          }`}
          title="Reset Data Demo"
        >
          <RotateCcw className="h-4 w-4 shrink-0" />
          {(!collapsed || isMobile) && <span className="truncate">Reset Data Demo</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 dark:bg-[#07101E] dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 sticky top-0 h-screen transition-[width] duration-200 no-print ${
          collapsed ? 'w-[72px]' : 'w-[264px]'
        }`}
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden no-print">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 h-full w-72 max-w-[85vw] shadow-2xl">
            {renderSidebarContent(true)}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Header */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-xs sm:px-6 no-print dark:border-slate-800 dark:bg-[#0B192E]/95">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden dark:text-slate-300 dark:hover:bg-slate-800"
              aria-label="Buka navigasi"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex min-w-0 items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="hidden truncate font-medium sm:inline">{settings.name}</span>
              <span className="hidden sm:inline" aria-hidden="true">/</span>
              <span className="truncate font-semibold text-slate-900 dark:text-white">
                {activeItemLabel}
              </span>
              <span aria-hidden="true" className="hidden md:inline">·</span>
              <span className="hidden font-semibold text-amber-700 md:inline dark:text-[#E3CD9E] whitespace-nowrap">
                MODE DEMO
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {/* Demo Role Switcher */}
            <label className="sr-only" htmlFor="demo-role-switcher">
              Ganti Peran Demo
            </label>
            <select
              id="demo-role-switcher"
              value={currentUser.role}
              onChange={(e) => switchDemoRole(e.target.value as RoleType)}
              className="h-9 max-w-[180px] rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-semibold text-slate-800 focus:border-[#0B192E] focus:outline-none dark:border-slate-700 dark:bg-[#132542] dark:text-slate-100 sm:max-w-[220px]"
            >
              {(Object.keys(ROLE_MATRIX) as RoleType[]).map((role) => (
                <option key={role} value={role}>
                  Peran: {ROLE_MATRIX[role].label}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={toggleDarkMode}
              aria-label={darkMode ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-[#132542] dark:text-[#E3CD9E] dark:hover:bg-[#1D3559]"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </header>

        {/* Sub-banner notice for demo transparency */}
        <div className="border-b border-amber-200/70 bg-amber-50/70 px-4 py-1.5 text-[11px] text-amber-900 sm:px-6 no-print dark:border-[#D4B77C]/20 dark:bg-[#D4B77C]/10 dark:text-[#E3CD9E]">
          <span>
            Mode Demo Aktif — Data fiktif <strong>{settings.name}</strong> tersimpan lokal di browser Anda. Jangan memasukkan data pribadi atau data keuangan sungguhan.
          </span>
        </div>

        {/* Page Viewport */}
        <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
          <SakitaFooter />
        </main>
      </div>
    </div>
  );
};
