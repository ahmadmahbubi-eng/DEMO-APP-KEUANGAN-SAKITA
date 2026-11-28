import { FinanceState } from '../types/finance';
import { generateDemoData, SCHEMA_VERSION } from './seedDemoData';

const STORAGE_KEY = 'sakita_finance_demo_state_v1';

export function loadFinanceState(): FinanceState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const fresh = generateDemoData();
      saveFinanceState(fresh);
      return fresh;
    }
    const parsed = JSON.parse(raw) as FinanceState;
    if (
      !parsed ||
      parsed.schemaVersion !== SCHEMA_VERSION ||
      !Array.isArray(parsed.students) ||
      !Array.isArray(parsed.accounts) ||
      !parsed.settings
    ) {
      const fresh = generateDemoData();
      saveFinanceState(fresh);
      return fresh;
    }
    return parsed;
  } catch {
    const fresh = generateDemoData();
    saveFinanceState(fresh);
    return fresh;
  }
}

export function saveFinanceState(state: FinanceState): { ok: boolean; error?: string } {
  try {
    const payload = JSON.stringify({
      ...state,
      lastUpdated: new Date().toISOString(),
    });
    window.localStorage.setItem(STORAGE_KEY, payload);
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : 'Gagal menyimpan data ke penyimpanan lokal browser.',
    };
  }
}

export function resetFinanceState(): FinanceState {
  const fresh = generateDemoData();
  saveFinanceState(fresh);
  return fresh;
}

export function validateBackupPayload(raw: unknown): {
  valid: boolean;
  data?: FinanceState;
  errors: string[];
} {
  const errors: string[] = [];
  if (!raw || typeof raw !== 'object') {
    return { valid: false, errors: ['Format berkas JSON tidak valid.'] };
  }
  const obj = raw as Partial<FinanceState>;
  if (typeof obj.schemaVersion !== 'number') {
    errors.push('Field schemaVersion tidak ditemukan.');
  }
  if (!obj.settings || typeof obj.settings.name !== 'string') {
    errors.push('Konfigurasi identitas lembaga (settings) tidak lengkap.');
  }
  const requiredArrays: (keyof FinanceState)[] = [
    'units',
    'classes',
    'students',
    'staff',
    'invoices',
    'studentPayments',
    'accounts',
    'cashTransactions',
    'expenses',
    'payrolls',
    'auditLogs',
  ];
  for (const key of requiredArrays) {
    if (!Array.isArray(obj[key])) {
      errors.push(`Struktur data '${String(key)}' harus berupa daftar (array).`);
    }
  }

  // Validate monetary values are non-negative integers where required
  if (Array.isArray(obj.cashTransactions)) {
    const badTx = obj.cashTransactions.find(
      (t) => typeof t.amount !== 'number' || !Number.isFinite(t.amount) || t.amount < 0
    );
    if (badTx) {
      errors.push('Ditemukan nominal transaksi kas negatif atau tidak valid.');
    }
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  return { valid: true, data: obj as FinanceState, errors: [] };
}
