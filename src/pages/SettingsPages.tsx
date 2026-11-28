import React, { useMemo, useRef, useState } from 'react';
import {
  Check,
  Code2,
  Download,
  MessageCircle,
  Plus,
  RotateCcw,
  Save,
  Search,
  ShieldAlert,
  Upload,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { POSTGRES_SUPABASE_SCHEMA_SQL } from '../architecture/supabaseSchema';
import {
  AppUser,
  PayrollTerm,
  RoleType,
  StudentTerm,
  WhatsAppTemplate,
} from '../types/finance';
import {
  buildWhatsappUrl,
  formatDateTimeID,
  formatRupiah,
  interpolateTemplate,
  ROLE_MATRIX,
} from '../utils/formatters';
import {
  Modal,
  PageHeader,
  StatusLabel,
} from '../components/ui/Primitives';

/* ===================== 26. NOTIFIKASI WHATSAPP ===================== */
export const WhatsAppSettingsPage: React.FC = () => {
  const { state, updateWaTemplate, logWaReminder } = useFinance();
  const [selectedId, setSelectedId] = useState(state.waTemplates[0]?.id || '');
  const current =
    state.waTemplates.find((t) => t.id === selectedId) || state.waTemplates[0];
  const [draftBody, setDraftBody] = useState(current?.body || '');
  const [sampleStudentId, setSampleStudentId] = useState(state.students[0]?.id || '');

  const selectTemplate = (tpl: WhatsAppTemplate) => {
    setSelectedId(tpl.id);
    setDraftBody(tpl.body);
  };

  const sampleStudent = state.students.find((s) => s.id === sampleStudentId) || state.students[0];
  const sampleClass = state.classes.find((c) => c.id === sampleStudent?.classId);

  const renderedPreview = interpolateTemplate(draftBody, {
    nama_wali: sampleStudent?.guardianName || 'Bapak/Ibu Wali',
    nama_siswa: sampleStudent?.fullName || 'Siswa',
    kelas: sampleClass?.name || '-',
    jenis_tagihan: 'SPP Bulanan',
    periode: 'November 2026',
    nominal_tagihan: formatRupiah(sampleStudent?.monthlySppAmount || 950000),
    nominal_bayar: formatRupiah(500000),
    sisa_tagihan: formatRupiah(450000),
    jatuh_tempo: '10 November 2026',
    no_kuitansi: `${state.settings.receiptPrefix}/202611/0001`,
    tanggal_bayar: '8 November 2026',
    petugas: state.settings.treasurerName,
    tahun_pelajaran: state.settings.activeAcademicYear,
    rekening_pembayaran: state.settings.paymentBankInfo,
    nama_lembaga: state.settings.name,
  });

  return (
    <div>
      <PageHeader
        title="Notifikasi & Template WhatsApp"
        subtitle="Atur redaksi pesan pengingat tagihan dan konfirmasi pembayaran yang sopan dan profesional."
      />

      <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-900 dark:border-[#D4B77C]/30 dark:bg-[#D4B77C]/10 dark:text-[#E3CD9E]">
        <strong>Transparansi Mode Demo:</strong> Pengiriman pesan menggunakan preview dan tautan
        WhatsApp dengan konfirmasi manual pengguna. Sistem tidak mengklaim pesan otomatis terkirim
        tanpa integrasi WhatsApp Business API aktif.
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="space-y-2 lg:col-span-4">
          {state.waTemplates.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() => selectTemplate(tpl)}
              className={`w-full rounded-xl border p-3.5 text-left text-xs transition ${
                tpl.id === current?.id
                  ? 'border-[#0B192E] bg-[#0B192E] text-white dark:border-[#D4B77C] dark:bg-[#132542]'
                  : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-800 dark:bg-[#0E1C33]'
              }`}
            >
              <div className="font-bold">{tpl.title}</div>
              <div className={`mt-1 text-[11px] ${tpl.id === current?.id ? 'text-slate-300' : 'text-slate-500'}`}>
                Variabel: {'{{nama_wali}}'}, {'{{nama_siswa}}'}, {'{{sisa_tagihan}}'}
              </div>
            </button>
          ))}
        </div>

        <div className="space-y-4 lg:col-span-8">
          {current && (
            <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0E1C33]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-bold">{current.title}</h2>
                <button
                  type="button"
                  onClick={() => updateWaTemplate({ ...current, body: draftBody })}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B192E] px-3.5 py-1.5 text-xs font-semibold text-white dark:bg-[#D4B77C] dark:text-[#0B192E]"
                >
                  <Save className="h-3.5 w-3.5" />
                  Simpan Template
                </button>
              </div>
              <textarea
                rows={6}
                value={draftBody}
                onChange={(e) => setDraftBody(e.target.value)}
                className="mt-3 w-full rounded-lg border border-slate-200 p-3 text-xs leading-relaxed dark:border-slate-700 dark:bg-[#0B192E]"
              />

              <div className="mt-4 border-t border-slate-200 pt-4 dark:border-slate-800">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold">Preview Pesan Langsung</span>
                  <select
                    value={sampleStudentId}
                    onChange={(e) => setSampleStudentId(e.target.value)}
                    className="h-8 rounded-lg border border-slate-200 px-2.5 text-xs dark:border-slate-700 dark:bg-[#0B192E]"
                  >
                    {state.students.slice(0, 15).map((s) => (
                      <option key={s.id} value={s.id}>
                        Contoh: {s.fullName} ({s.guardianName})
                      </option>
                    ))}
                  </select>
                </div>
                <pre className="mt-2.5 whitespace-pre-wrap rounded-xl border border-emerald-200/70 bg-emerald-50/40 p-4 font-sans text-xs leading-relaxed text-slate-800 dark:border-emerald-900/50 dark:bg-emerald-950/20 dark:text-slate-200">
                  {renderedPreview}
                </pre>
                <div className="mt-3 flex justify-end">
                  <a
                    href={buildWhatsappUrl(sampleStudent?.guardianWhatsapp || '0812', renderedPreview)}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => {
                      if (sampleStudent) {
                        logWaReminder({
                          studentId: sampleStudent.id,
                          templateKey: current.key,
                          messagePreview: renderedPreview,
                        });
                      }
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    Uji Kirim via WhatsApp (Konfirmasi Manual)
                  </a>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/* ===================== 27. MANAJEMEN PENGGUNA & RBAC ===================== */
export const UsersRbacPage: React.FC = () => {
  const { state, currentUser, switchDemoRole, saveUser, notify } = useFinance();
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState<Omit<AppUser, 'id'>>({
    name: '',
    email: '',
    role: 'KASIR',
    title: 'Petugas Kasir',
    isActive: true,
  });

  return (
    <div>
      <PageHeader
        title="Manajemen Pengguna & Hak Akses (RBAC)"
        subtitle="Kelola peran pengguna dan uji batasan kewenangan setiap jabatan di lembaga."
        actions={
          <button
            type="button"
            onClick={() => setShowAdd(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B192E] px-3.5 py-2 text-xs font-semibold text-white dark:bg-[#D4B77C] dark:text-[#0B192E]"
          >
            <Plus className="h-3.5 w-3.5" />
            Tambah Pengguna Demo
          </button>
        }
      />

      <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-900 dark:border-[#D4B77C]/30 dark:bg-[#D4B77C]/10 dark:text-[#E3CD9E]">
        <strong>Catatan Keamanan Demo:</strong> Pergantian peran di bawah ini hanya berfungsi
        sebagai simulasi antarmuka dan pengujian RBAC pada mode demo, <strong>bukan</strong> sistem
        autentikasi keamanan produksi. Produksi menggunakan Supabase Auth + Row Level Security.
      </div>

      {/* Role Permissions Matrix */}
      <div className="mb-6 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
        {(Object.keys(ROLE_MATRIX) as RoleType[]).map((roleKey) => {
          const r = ROLE_MATRIX[roleKey];
          const isCurrent = currentUser.role === roleKey;
          return (
            <div
              key={roleKey}
              className={`rounded-xl border p-4 text-xs ${
                isCurrent
                  ? 'border-[#0B192E] bg-[#0B192E] text-white dark:border-[#D4B77C] dark:bg-[#132542]'
                  : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0E1C33]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="font-bold">{r.label}</div>
                {isCurrent ? (
                  <span className="text-[11px] font-semibold text-[#E3CD9E]">Sedang Aktif</span>
                ) : (
                  <button
                    type="button"
                    onClick={() => switchDemoRole(roleKey)}
                    className="rounded-md border border-slate-300 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    Simulasikan
                  </button>
                )}
              </div>
              <p className={`mt-1.5 leading-relaxed ${isCurrent ? 'text-slate-300' : 'text-slate-500'}`}>
                {r.description}
              </p>
              <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[11px] opacity-85">
                <span>Setujui Pengeluaran: {r.canApproveExpense ? 'Ya' : 'Tidak'}</span>
                <span>·</span>
                <span>Akses Gaji: {r.canViewPayroll ? 'Ya' : 'Tidak'}</span>
                <span>·</span>
                <span>Koreksi Transaksi: {r.canVoidTransaction ? 'Ya' : 'Tidak'}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* User Directory Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0E1C33]">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#0B192E]">
            <tr>
              <th className="px-4 py-3 font-semibold">Nama Pengguna</th>
              <th className="px-4 py-3 font-semibold">Email</th>
              <th className="px-4 py-3 font-semibold">Peran & Jabatan</th>
              <th className="px-4 py-3 font-semibold">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
            {state.users.map((u) => (
              <tr key={u.id}>
                <td className="px-4 py-3 font-semibold">{u.name}</td>
                <td className="px-4 py-3 font-mono text-[11px]">{u.email}</td>
                <td className="px-4 py-3">
                  <div>{ROLE_MATRIX[u.role].label}</div>
                  <div className="text-[11px] text-slate-500">{u.title}</div>
                </td>
                <td className="px-4 py-3">
                  <StatusLabel status={u.isActive ? 'AKTIF' : 'NONAKTIF'} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={showAdd} title="Tambah Pengguna Demo" onClose={() => setShowAdd(false)}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const res = saveUser(form);
            if (!res.ok) notify('error', 'Gagal', res.message);
            else setShowAdd(false);
          }}
          className="space-y-3 text-xs"
        >
          <div>
            <label className="mb-1 block font-semibold">Nama Lengkap *</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
            />
          </div>
          <div>
            <label className="mb-1 block font-semibold">Email *</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block font-semibold">Peran RBAC</label>
              <select
                value={form.role}
                onChange={(e) => setForm((f) => ({ ...f, role: e.target.value as RoleType }))}
                className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
              >
                {(Object.keys(ROLE_MATRIX) as RoleType[]).map((rk) => (
                  <option key={rk} value={rk}>
                    {ROLE_MATRIX[rk].label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block font-semibold">Jabatan</label>
              <input
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-3">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 font-semibold dark:border-slate-700"
            >
              Batal
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#0B192E] px-4 py-2 font-semibold text-white dark:bg-[#D4B77C] dark:text-[#0B192E]"
            >
              Simpan Pengguna
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

/* ===================== 28. PENGATURAN LEMBAGA (WHITE-LABEL) ===================== */
export const InstitutionSettingsPage: React.FC = () => {
  const { state, updateSettings, notify } = useFinance();
  const [form, setForm] = useState({ ...state.settings });

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 512_000) {
      notify('error', 'Ukuran Logo Terlalu Besar', 'Maksimal 500 KB untuk penyimpanan lokal.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setForm((f) => ({ ...f, logoUrl: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div>
      <PageHeader
        title="Pengaturan Lembaga & White-Label"
        subtitle="Seluruh perubahan nama, logo, warna utama, rekening, dan istilah langsung berlaku di dashboard, portal wali, kuitansi, dan laporan."
      />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          updateSettings(form);
        }}
        className="space-y-5 rounded-xl border border-slate-200 bg-white p-6 text-xs dark:border-slate-800 dark:bg-[#0E1C33]"
      >
        <div className="flex flex-wrap items-center gap-4 border-b border-slate-200 pb-5 dark:border-slate-800">
          <img
            src={form.logoUrl}
            alt={form.name}
            referrerPolicy="no-referrer"
            className="h-16 w-16 rounded-xl border border-slate-200 object-cover dark:border-slate-700"
          />
          <div>
            <div className="font-bold text-sm text-slate-900 dark:text-white">{form.name}</div>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <label className="cursor-pointer rounded-lg border border-slate-200 px-3 py-1.5 font-semibold hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800">
                Unggah Logo Lembaga
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleLogoUpload}
                  className="hidden"
                />
              </label>
              <span className="text-slate-500">PNG/JPG maksimal 500 KB</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block font-semibold">Nama Lembaga *</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
            />
          </div>
          <div>
            <label className="mb-1 block font-semibold">Email Resmi</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block font-semibold">Alamat Lengkap</label>
            <input
              value={form.address}
              onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
              className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
            />
          </div>
          <div>
            <label className="mb-1 block font-semibold">Nomor WhatsApp Bendahara</label>
            <input
              value={form.whatsapp}
              onChange={(e) => setForm((f) => ({ ...f, whatsapp: e.target.value }))}
              className="h-9 w-full rounded-lg border border-slate-200 px-3 font-mono dark:border-slate-700 dark:bg-[#0B192E]"
            />
          </div>
          <div>
            <label className="mb-1 block font-semibold">Prefix Nomor Kuitansi</label>
            <input
              value={form.receiptPrefix}
              onChange={(e) => setForm((f) => ({ ...f, receiptPrefix: e.target.value.toUpperCase() }))}
              className="h-9 w-full rounded-lg border border-slate-200 px-3 font-mono dark:border-slate-700 dark:bg-[#0B192E]"
            />
          </div>
          <div>
            <label className="mb-1 block font-semibold">Istilah Peserta Didik</label>
            <select
              value={form.studentTerm}
              onChange={(e) => setForm((f) => ({ ...f, studentTerm: e.target.value as StudentTerm }))}
              className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
            >
              <option value="Siswa">Siswa (Sekolah / Madrasah)</option>
              <option value="Santri">Santri (Pondok Pesantren)</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block font-semibold">Istilah Penggajian</label>
            <select
              value={form.payrollTerm}
              onChange={(e) => setForm((f) => ({ ...f, payrollTerm: e.target.value as PayrollTerm }))}
              className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
            >
              <option value="Gaji">Gaji</option>
              <option value="Ujrah">Ujrah</option>
              <option value="Mukafaah">Mukafaah</option>
              <option value="Honorarium">Honorarium</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block font-semibold">Nama Pimpinan</label>
            <input
              value={form.leaderName}
              onChange={(e) => setForm((f) => ({ ...f, leaderName: e.target.value }))}
              className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
            />
          </div>
          <div>
            <label className="mb-1 block font-semibold">Nama Bendahara</label>
            <input
              value={form.treasurerName}
              onChange={(e) => setForm((f) => ({ ...f, treasurerName: e.target.value }))}
              className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
            />
          </div>
          <div>
            <label className="mb-1 block font-semibold">Warna Utama Sidebar (White-Label)</label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={form.primaryColor}
                onChange={(e) => setForm((f) => ({ ...f, primaryColor: e.target.value }))}
                className="h-9 w-12 cursor-pointer rounded border border-slate-200 bg-transparent"
              />
              <input
                value={form.primaryColor}
                onChange={(e) => setForm((f) => ({ ...f, primaryColor: e.target.value }))}
                className="h-9 flex-1 rounded-lg border border-slate-200 px-3 font-mono dark:border-slate-700 dark:bg-[#0B192E]"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block font-semibold">Simbol Mata Uang</label>
            <input
              value={form.currencySymbol}
              onChange={(e) => setForm((f) => ({ ...f, currencySymbol: e.target.value }))}
              className="h-9 w-full rounded-lg border border-slate-200 px-3 font-mono dark:border-slate-700 dark:bg-[#0B192E]"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block font-semibold">Informasi Rekening Pembayaran Resmi</label>
            <textarea
              rows={2}
              value={form.paymentBankInfo}
              onChange={(e) => setForm((f) => ({ ...f, paymentBankInfo: e.target.value }))}
              className="w-full rounded-lg border border-slate-200 p-2.5 dark:border-slate-700 dark:bg-[#0B192E]"
            />
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-lg bg-[#0B192E] px-5 py-2.5 font-semibold text-white hover:bg-[#132542] dark:bg-[#D4B77C] dark:text-[#0B192E]"
          >
            <Check className="h-4 w-4" />
            Terapkan Identitas White-Label
          </button>
        </div>
      </form>
    </div>
  );
};

/* ===================== 29. AUDIT LOG ===================== */
export const AuditLogPage: React.FC = () => {
  const { state } = useFinance();
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('ALL');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.auditLogs.filter((log) => {
      if (actionFilter !== 'ALL' && log.action !== actionFilter) return false;
      if (
        q &&
        !log.summary.toLowerCase().includes(q) &&
        !log.actorName.toLowerCase().includes(q) &&
        !log.module.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [state.auditLogs, search, actionFilter]);

  return (
    <div>
      <PageHeader
        title="Audit Log Aktivitas Keuangan"
        subtitle="Jejak catatan setiap pembuatan transaksi, verifikasi pembayaran, pembatalan, persetujuan pengeluaran, dan perubahan pengaturan."
      />

      <div className="mb-4 flex flex-wrap gap-2.5">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari ringkasan, aktor, atau modul..."
            className="h-9 w-full rounded-lg border border-slate-200 bg-white pr-3 pl-9 text-xs dark:border-slate-700 dark:bg-[#0E1C33]"
          />
        </div>
        <select
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
          className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs dark:border-slate-700 dark:bg-[#0E1C33]"
        >
          <option value="ALL">Semua Jenis Aksi</option>
          <option value="VERIFIKASI_PEMBAYARAN">Verifikasi Pembayaran</option>
          <option value="BATALKAN_TRANSAKSI">Pembatalan / Koreksi</option>
          <option value="GENERATE_TAGIHAN">Generate Tagihan</option>
          <option value="PERSETUJUAN_PENGELUARAN">Persetujuan Pengeluaran</option>
          <option value="PEMBAYARAN_GAJI">Pembayaran Gaji/Ujrah</option>
          <option value="BUAT_TRANSAKSI">Pembuatan Transaksi</option>
          <option value="UBAH_PENGATURAN">Perubahan Pengaturan</option>
        </select>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0E1C33]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#0B192E]">
              <tr>
                <th className="px-4 py-3 font-semibold">Waktu</th>
                <th className="px-4 py-3 font-semibold">Pengguna & Peran</th>
                <th className="px-4 py-3 font-semibold">Modul & Aksi</th>
                <th className="px-4 py-3 font-semibold">Ringkasan Aktivitas</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {filtered.map((log) => (
                <tr key={log.id}>
                  <td className="px-4 py-3 font-mono text-[11px] whitespace-nowrap text-slate-500">
                    {formatDateTimeID(log.timestamp)}
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-semibold">{log.actorName}</div>
                    <div className="text-[11px] text-slate-500">
                      {ROLE_MATRIX[log.actorRole]?.label || log.actorRole}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-semibold">{log.module}</div>
                    <div className="font-mono text-[11px] text-amber-700 dark:text-[#E3CD9E]">
                      {log.action}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-slate-700 dark:text-slate-300">
                    {log.summary}
                    {log.referenceId && (
                      <span className="ml-2 font-mono text-[11px] text-slate-400">
                        ({log.referenceId})
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

/* ===================== 30. BACKUP, RESTORE & ARSITEKTUR SQL ===================== */
export const BackupRestorePage: React.FC = () => {
  const { state, restoreFromBackup, resetDemoData, requestConfirm, notify } = useFinance();
  const fileRef = useRef<HTMLInputElement>(null);
  const [showSql, setShowSql] = useState(false);

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `SAKITA-FINANCE-Backup-${state.settings.name.replace(/\s+/g, '_')}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('success', 'Backup JSON Diunduh', 'Simpan berkas ini untuk pemulihan data demo.');
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      restoreFromBackup(parsed);
    } catch {
      notify('error', 'Format JSON Tidak Valid', 'Pastikan berkas berasal dari ekspor SAKITA FINANCE.');
    }
    e.target.value = '';
  };

  const handleDownloadSql = () => {
    const blob = new Blob([POSTGRES_SUPABASE_SCHEMA_SQL], {
      type: 'text/sql;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sakita-finance-postgresql-supabase-schema.sql';
    a.click();
    URL.revokeObjectURL(url);
    notify('success', 'Skema PostgreSQL Diunduh');
  };

  return (
    <div>
      <PageHeader
        title="Backup, Restore & Arsitektur Database"
        subtitle="Ekspor dan pulihkan data demo dengan validasi skema, serta tinjau rancangan database PostgreSQL / Supabase untuk tahap produksi."
      />

      <div className="mb-5 flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50/70 p-4 text-xs text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-200">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
        <div>
          <strong>Pernyataan Keamanan Transparan:</strong> Versi demonstrasi ini menyimpan data di{' '}
          <code>localStorage</code> browser agar dapat diuji langsung tanpa server. Sistem{' '}
          <strong>belum diperuntukkan bagi data produksi sungguhan</strong> sebelum dihubungkan ke
          database terenkripsi server (Supabase PostgreSQL + Auth + RLS) tanpa menyimpan secret key
          di sisi frontend.
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0E1C33]">
          <h3 className="text-sm font-bold">Ekspor Backup JSON</h3>
          <p className="mt-1.5 text-xs text-slate-500">
            Unduh seluruh data master, tagihan, buku kas, penggajian, anggaran, dan audit log dalam format JSON terstruktur.
          </p>
          <button
            type="button"
            onClick={handleExportJson}
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#0B192E] px-4 py-2 text-xs font-semibold text-white dark:bg-[#D4B77C] dark:text-[#0B192E]"
          >
            <Download className="h-3.5 w-3.5" />
            Unduh Backup JSON
          </button>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0E1C33]">
          <h3 className="text-sm font-bold">Impor & Validasi Restore</h3>
          <p className="mt-1.5 text-xs text-slate-500">
            Pulihkan data dari berkas backup JSON. Sistem akan memvalidasi kelengkapan skema & nominal positif sebelum menimpa data.
          </p>
          <input
            ref={fileRef}
            type="file"
            accept=".json"
            onChange={handleImportJson}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
          >
            <Upload className="h-3.5 w-3.5" />
            Pilih Berkas Backup
          </button>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0E1C33]">
          <h3 className="text-sm font-bold text-rose-700 dark:text-rose-400">Reset Data Demo</h3>
          <p className="mt-1.5 text-xs text-slate-500">
            Kembalikan seluruh data ke kondisi awal simulasi Yayasan Pendidikan Al-Falah Nusantara (200 siswa, 40 pegawai).
          </p>
          <button
            type="button"
            onClick={() =>
              requestConfirm({
                title: 'Konfirmasi Reset Data Demo',
                description:
                  'Tindakan ini akan menghapus perubahan lokal Anda dan membangun ulang data demo awal. Lanjutkan?',
                confirmLabel: 'Ya, Reset Sekarang',
                danger: true,
                onConfirm: resetDemoData,
              })
            }
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Data Demo
          </button>
        </div>
      </div>

      {/* PostgreSQL / Supabase Production Schema Blueprint */}
      <div className="mt-6 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0E1C33]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold">
              Rancangan Skema PostgreSQL & Supabase RLS (Tahap Produksi)
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Menggunakan tipe BIGINT Rupiah penuh, unique index anti tagihan ganda, dan Row Level Security per akun wali & peran staf.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowSql((s) => !s)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold dark:border-slate-700"
            >
              <Code2 className="h-3.5 w-3.5" />
              {showSql ? 'Sembunyikan SQL' : 'Lihat Skema SQL'}
            </button>
            <button
              type="button"
              onClick={handleDownloadSql}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B192E] px-3 py-1.5 text-xs font-semibold text-white dark:bg-[#D4B77C] dark:text-[#0B192E]"
            >
              <Download className="h-3.5 w-3.5" />
              Unduh .SQL
            </button>
          </div>
        </div>
        {showSql && (
          <pre className="mt-4 max-h-[420px] overflow-auto rounded-xl bg-slate-950 p-4 font-mono text-[11px] leading-relaxed text-emerald-300">
            {POSTGRES_SUPABASE_SCHEMA_SQL}
          </pre>
        )}
      </div>
    </div>
  );
};
