import React from 'react';
import { FinanceProvider, useFinance } from './context/FinanceContext';
import { AppShell } from './components/layout/AppShell';
import { ConfirmDialog, ToastContainer } from './components/ui/Primitives';
import { LandingPage } from './pages/LandingPage';
import { DashboardPage } from './pages/DashboardPage';
import {
  AcademicYearsPage,
  ClassesPage,
  StaffPage,
  StudentsPage,
  UnitsPage,
} from './pages/MasterDataPages';
import {
  ArrearsPage,
  FeeSettingsPage,
  ReceiptsPage,
  ScholarshipsPage,
  SppInvoicesPage,
  StudentPaymentsPage,
} from './pages/BillingPages';
import {
  BudgetsPage,
  CashAccountsPage,
  ExpensesPage,
  IncomesPage,
  PayrollPage,
  TransfersPage,
} from './pages/TreasuryPages';
import { ReportsHubPage } from './pages/ReportsPages';
import {
  AuditLogPage,
  BackupRestorePage,
  InstitutionSettingsPage,
  UsersRbacPage,
  WhatsAppSettingsPage,
} from './pages/SettingsPages';
import { ParentPortalPage } from './pages/ParentPortalPage';

const AppRouter: React.FC = () => {
  const { showLanding, currentUser, activePage } = useFinance();

  if (showLanding) {
    return <LandingPage />;
  }

  if (currentUser.role === 'WALI_SISWA') {
    return <ParentPortalPage />;
  }

  const renderPage = () => {
    switch (activePage) {
      case 'dashboard':
        return <DashboardPage />;
      case 'students':
        return <StudentsPage />;
      case 'staff':
        return <StaffPage />;
      case 'units':
        return <UnitsPage />;
      case 'classes':
        return <ClassesPage />;
      case 'academic-years':
        return <AcademicYearsPage />;
      case 'fee-settings':
        return <FeeSettingsPage />;
      case 'spp-invoices':
        return <SppInvoicesPage />;
      case 'student-payments':
        return <StudentPaymentsPage />;
      case 'arrears':
        return <ArrearsPage />;
      case 'scholarships':
        return <ScholarshipsPage />;
      case 'receipts':
        return <ReceiptsPage />;
      case 'incomes':
        return <IncomesPage />;
      case 'expenses':
        return <ExpensesPage />;
      case 'cash-accounts':
        return <CashAccountsPage />;
      case 'transfers':
        return <TransfersPage />;
      case 'payroll':
        return <PayrollPage />;
      case 'budgets':
        return <BudgetsPage />;
      case 'report-cashflow':
      case 'report-spp':
      case 'report-arrears':
      case 'report-incomes':
      case 'report-expenses':
      case 'report-payroll':
      case 'report-budgets':
        return <ReportsHubPage reportId={activePage} />;
      case 'whatsapp-notifications':
        return <WhatsAppSettingsPage />;
      case 'users':
        return <UsersRbacPage />;
      case 'institution-settings':
        return <InstitutionSettingsPage />;
      case 'audit-log':
        return <AuditLogPage />;
      case 'backup-restore':
        return <BackupRestorePage />;
      default:
        return <DashboardPage />;
    }
  };

  return <AppShell>{renderPage()}</AppShell>;
};

export default function App() {
  return (
    <FinanceProvider>
      <AppRouter />
      <ConfirmDialog />
      <ToastContainer />
    </FinanceProvider>
  );
}
