import React, { useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  ArrowUpRight,
  Download,
  Edit3,
  Eye,
  FileSpreadsheet,
  Plus,
  Search,
  Upload,
  UserX,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import {
  AcademicYear,
  ClassRoom,
  EducationUnit,
  FeeCategory,
  StaffMember,
  Student,
  StudentStatus,
} from '../types/finance';
import {
  exportRowsToExcel,
  formatDateID,
  formatRupiah,
} from '../utils/formatters';
import {
  EmptyState,
  Modal,
  PageHeader,
  Pagination,
  ReceiptPreviewModal,
  StatusLabel,
} from '../components/ui/Primitives';
import { StudentPayment } from '../types/finance';

/* ===================== 2. DATA SISWA / SANTRI ===================== */
export const StudentsPage: React.FC = () => {
  const {
    state,
    saveStudent,
    deactivateStudent,
    importStudentsBatch,
    promoteStudentsClass,
    notify,
    requestConfirm,
  } = useFinance();
  const { settings } = state;
  const term = settings.studentTerm;

  const [search, setSearch] = useState('');
  const [unitFilter, setUnitFilter] = useState('ALL');
  const [classFilter, setClassFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const pageSize = 15;

  const [editing, setEditing] = useState<Student | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [profileStudent, setProfileStudent] = useState<Student | null>(null);
  const [previewReceipt, setPreviewReceipt] = useState<StudentPayment | null>(null);
  const [showPromote, setShowPromote] = useState(false);
  const [fromClassId, setFromClassId] = useState('');
  const [toClassId, setToClassId] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);

  const unitMap = useMemo(() => new Map(state.units.map((u) => [u.id, u])), [state.units]);
  const classMap = useMemo(() => new Map(state.classes.map((c) => [c.id, c])), [state.classes]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.students.filter((s) => {
      if (unitFilter !== 'ALL' && s.unitId !== unitFilter) return false;
      if (classFilter !== 'ALL' && s.classId !== classFilter) return false;
      if (statusFilter !== 'ALL' && s.status !== statusFilter) return false;
      if (
        q &&
        !s.fullName.toLowerCase().includes(q) &&
        !s.nis.toLowerCase().includes(q) &&
        !(s.nisn || '').toLowerCase().includes(q) &&
        !s.guardianName.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [state.students, search, unitFilter, classFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  const [formState, setFormState] = useState<Omit<Student, 'id'>>({
    nis: '',
    nisn: '',
    fullName: '',
    gender: 'L',
    unitId: state.units[0]?.id || '',
    classId: state.classes[0]?.id || '',
    entryYear: 2026,
    guardianName: '',
    guardianWhatsapp: '',
    guardianAccountId: 'USER-WALI-NEW',
    status: 'AKTIF',
    feeCategory: 'REGULER',
    monthlySppAmount: state.units[0]?.defaultSppAmount || 500000,
    hasScholarship: false,
  });

  const openAdd = () => {
    const u = state.units[0];
    const c = state.classes.find((x) => x.unitId === u?.id);
    setEditing(null);
    setFormState({
      nis: `2026${String(state.students.length + 1).padStart(4, '0')}`,
      nisn: '',
      fullName: '',
      gender: 'L',
      unitId: u?.id || '',
      classId: c?.id || '',
      entryYear: 2026,
      guardianName: '',
      guardianWhatsapp: '0812',
      guardianAccountId: `USER-WALI-${Date.now()}`,
      status: 'AKTIF',
      feeCategory: 'REGULER',
      monthlySppAmount: u?.defaultSppAmount || 500000,
      hasScholarship: false,
    });
    setShowForm(true);
  };

  const openEdit = (s: Student) => {
    setEditing(s);
    const { id: _id, ...rest } = s;
    setFormState(rest);
    setShowForm(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = saveStudent(editing ? { ...formState, id: editing.id } : formState);
    if (!res.ok) {
      notify('error', 'Validasi Gagal', res.message);
      return;
    }
    setShowForm(false);
  };

  const handleExportExcel = () => {
    const rows = filtered.map((s) => ({
      NIS: s.nis,
      NISN: s.nisn || '-',
      Nama_Lengkap: s.fullName,
      JK: s.gender,
      Unit: unitMap.get(s.unitId)?.name || '-',
      Kelas: classMap.get(s.classId)?.name || '-',
      Tahun_Masuk: s.entryYear,
      Nama_Wali: s.guardianName,
      WhatsApp_Wali: s.guardianWhatsapp,
      Status: s.status,
      Kategori_Biaya: s.feeCategory,
      Nominal_SPP: s.monthlySppAmount,
      Beasiswa: s.hasScholarship ? 'Ya' : 'Tidak',
    }));
    exportRowsToExcel(rows, `Data_${term}`, `Data-${term}-${settings.name.replace(/\s+/g, '_')}.xlsx`);
    notify('success', 'Ekspor Excel Berhasil', `${rows.length} baris diekspor.`);
  };

  const handleDownloadTemplate = () => {
    const sample = [
      {
        NIS: '20260901',
        NISN: '0119988771',
        Nama_Lengkap: 'Ahmad Zaki Pratama',
        JK: 'L',
        Kode_Unit: 'SMP',
        Nama_Kelas: '7A Reguler',
        Tahun_Masuk: 2026,
        Nama_Wali: 'Bapak Agus Pratama',
        WhatsApp_Wali: '081234567899',
        Kategori_Biaya: 'REGULER',
        Nominal_SPP: 750000,
      },
    ];
    exportRowsToExcel(sample, 'Template_Impor', `Template-Impor-${term}-SAKITA.xlsx`);
    notify('info', 'Template Excel Diunduh', 'Isi baris sesuai kolom template lalu klik Impor Excel.');
  };

  const handleFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(buf);
      const sheet = wb.Sheets[wb.SheetNames[0]];
      const json = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet);
      const mapped: Omit<Student, 'id'>[] = json.map((row) => {
        const unitCode = String(row.Kode_Unit || 'SD').toUpperCase();
        const unit =
          state.units.find((u) => u.code.toUpperCase() === unitCode) || state.units[0];
        const clsName = String(row.Nama_Kelas || '');
        const cls =
          state.classes.find(
            (c) => c.unitId === unit.id && c.name.toLowerCase() === clsName.toLowerCase()
          ) || state.classes.find((c) => c.unitId === unit.id) || state.classes[0];

        return {
          nis: String(row.NIS || '').trim(),
          nisn: row.NISN ? String(row.NISN).trim() : undefined,
          fullName: String(row.Nama_Lengkap || '').trim(),
          gender: String(row.JK || 'L').toUpperCase() === 'P' ? 'P' : 'L',
          unitId: unit.id,
          classId: cls.id,
          entryYear: Number(row.Tahun_Masuk) || 2026,
          guardianName: String(row.Nama_Wali || 'Wali Siswa').trim(),
          guardianWhatsapp: String(row.WhatsApp_Wali || '081200000000').trim(),
          guardianAccountId: `USER-WALI-IMP-${Math.random().toString(36).slice(2, 6)}`,
          status: 'AKTIF',
          feeCategory: (String(row.Kategori_Biaya || 'REGULER') as FeeCategory),
          monthlySppAmount: Number(row.Nominal_SPP) || unit.defaultSppAmount,
          hasScholarship: false,
        };
      });
      const res = importStudentsBatch(mapped);
      if (!res.ok) notify('error', 'Impor Gagal', res.message);
    } catch {
      notify('error', 'Gagal Membaca Berkas Excel', 'Pastikan format berkas .xlsx atau .xls valid.');
    }
    e.target.value = '';
  };

  const profileInvoices = useMemo(
    () =>
      profileStudent
        ? state.invoices.filter((i) => i.studentId === profileStudent.id)
        : [],
    [profileStudent, state.invoices]
  );

  const profilePayments = useMemo(
    () =>
      profileStudent
        ? state.studentPayments.filter((p) => p.studentId === profileStudent.id)
        : [],
    [profileStudent, state.studentPayments]
  );

  return (
    <div>
      <PageHeader
        title={`Data ${term}`}
        subtitle={`Kelola profil ${term.toLowerCase()}, tarif SPP individu, impor/ekspor Excel, dan kenaikan kelas massal.`}
        actions={
          <>
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls"
              onChange={handleFileImport}
              className="hidden"
            />
            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#0E1C33] dark:text-slate-200"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              Template Excel
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#0E1C33] dark:text-slate-200"
            >
              <Upload className="h-3.5 w-3.5" />
              Impor Excel
            </button>
            <button
              type="button"
              onClick={handleExportExcel}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#0E1C33] dark:text-slate-200"
            >
              <Download className="h-3.5 w-3.5" />
              Ekspor Excel
            </button>
            <button
              type="button"
              onClick={() => setShowPromote(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#0E1C33] dark:text-slate-200"
            >
              <ArrowUpRight className="h-3.5 w-3.5" />
              Kenaikan Kelas
            </button>
            <button
              type="button"
              onClick={openAdd}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B192E] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#132542] dark:bg-[#D4B77C] dark:text-[#0B192E]"
            >
              <Plus className="h-3.5 w-3.5" />
              Tambah {term}
            </button>
          </>
        }
      />

      {/* Search & Filters */}
      <div className="mb-4 flex flex-wrap items-center gap-2.5 rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-[#0E1C33]">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder={`Cari nama ${term.toLowerCase()}, NIS, NISN, atau wali...`}
            className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pr-3 pl-9 text-xs focus:border-[#0B192E] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#0B192E] dark:text-white"
          />
        </div>
        <select
          value={unitFilter}
          onChange={(e) => {
            setUnitFilter(e.target.value);
            setClassFilter('ALL');
            setPage(1);
          }}
          className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs dark:border-slate-700 dark:bg-[#0B192E]"
        >
          <option value="ALL">Semua Unit</option>
          {state.units.map((u) => (
            <option key={u.id} value={u.id}>
              {u.name}
            </option>
          ))}
        </select>
        <select
          value={classFilter}
          onChange={(e) => {
            setClassFilter(e.target.value);
            setPage(1);
          }}
          className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs dark:border-slate-700 dark:bg-[#0B192E]"
        >
          <option value="ALL">Semua Kelas</option>
          {state.classes
            .filter((c) => unitFilter === 'ALL' || c.unitId === unitFilter)
            .map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs dark:border-slate-700 dark:bg-[#0B192E]"
        >
          <option value="ALL">Semua Status</option>
          <option value="AKTIF">Aktif</option>
          <option value="CUTI">Cuti</option>
          <option value="LULUS">Lulus</option>
          <option value="NONAKTIF">Nonaktif</option>
        </select>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0E1C33]">
        {paginated.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title={`Tidak ada data ${term.toLowerCase()} ditemukan`}
              description="Ubah kata kunci pencarian atau filter, atau tambahkan data baru."
            />
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-[#0B192E] dark:text-slate-300">
                  <tr>
                    <th className="px-4 py-3 font-semibold">NIS / NISN</th>
                    <th className="px-4 py-3 font-semibold">Nama Lengkap</th>
                    <th className="px-4 py-3 font-semibold">Unit & Kelas</th>
                    <th className="px-4 py-3 font-semibold">Wali & WhatsApp</th>
                    <th className="px-4 py-3 text-right font-semibold">SPP / Bulan</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 text-right font-semibold">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {paginated.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-3 font-mono text-[11px] tabular-nums">
                        <div className="font-semibold text-slate-900 dark:text-white">{s.nis}</div>
                        <div className="text-slate-500">{s.nisn || '-'}</div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {s.fullName}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {s.gender === 'L' ? 'Laki-laki' : 'Perempuan'} · {s.feeCategory.replace('_', ' ')}
                          {s.hasScholarship ? ' · Penerima Beasiswa' : ''}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-800 dark:text-slate-200">
                          {unitMap.get(s.unitId)?.code || '-'} — {classMap.get(s.classId)?.name || '-'}
                        </div>
                        <div className="text-[11px] text-slate-500">Masuk {s.entryYear}</div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-slate-800 dark:text-slate-200">{s.guardianName}</div>
                        <div className="font-mono text-[11px] text-slate-500">
                          {s.guardianWhatsapp}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums">
                        {formatRupiah(s.monthlySppAmount)}
                      </td>
                      <td className="px-4 py-3">
                        <StatusLabel status={s.status} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setProfileStudent(s)}
                            title="Profil & Riwayat Pembayaran"
                            className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEdit(s)}
                            title="Edit Data"
                            className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              requestConfirm({
                                title:
                                  s.status === 'NONAKTIF'
                                    ? `Aktifkan kembali ${s.fullName}?`
                                    : `Nonaktifkan ${s.fullName}?`,
                                description:
                                  'Siswa nonaktif tidak akan diikutsertakan dalam penerbitan tagihan SPP bulanan berikutnya, namun riwayat transaksi tetap terjaga.',
                                confirmLabel: s.status === 'NONAKTIF' ? 'Aktifkan' : 'Nonaktifkan',
                                danger: s.status !== 'NONAKTIF',
                                onConfirm: () => deactivateStudent(s.id),
                              })
                            }
                            title="Aktif/Nonaktifkan"
                            className="rounded-md p-1.5 text-slate-600 hover:bg-rose-50 hover:text-rose-600 dark:text-slate-300 dark:hover:bg-rose-950/40"
                          >
                            <UserX className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination
              page={page}
              totalPages={totalPages}
              totalItems={filtered.length}
              pageSize={pageSize}
              onPageChange={setPage}
            />
          </>
        )}
      </div>

      {/* Add/Edit Student Modal */}
      <Modal
        open={showForm}
        title={editing ? `Edit Data ${term}` : `Tambah ${term} Baru`}
        onClose={() => setShowForm(false)}
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-semibold">Nomor Induk (NIS) *</label>
              <input
                required
                value={formState.nis}
                onChange={(e) => setFormState((f) => ({ ...f, nis: e.target.value }))}
                className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold">NISN (Opsional)</label>
              <input
                value={formState.nisn || ''}
                onChange={(e) => setFormState((f) => ({ ...f, nisn: e.target.value }))}
                className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block font-semibold">Nama Lengkap *</label>
              <input
                required
                value={formState.fullName}
                onChange={(e) => setFormState((f) => ({ ...f, fullName: e.target.value }))}
                className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold">Jenis Kelamin</label>
              <select
                value={formState.gender}
                onChange={(e) =>
                  setFormState((f) => ({ ...f, gender: e.target.value as 'L' | 'P' }))
                }
                className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
              >
                <option value="L">Laki-laki</option>
                <option value="P">Perempuan</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block font-semibold">Tahun Masuk</label>
              <input
                type="number"
                value={formState.entryYear}
                onChange={(e) =>
                  setFormState((f) => ({ ...f, entryYear: Number(e.target.value) || 2026 }))
                }
                className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold">Unit Pendidikan</label>
              <select
                value={formState.unitId}
                onChange={(e) => {
                  const nextUnitId = e.target.value;
                  const unit = state.units.find((u) => u.id === nextUnitId);
                  const firstCls = state.classes.find((c) => c.unitId === nextUnitId);
                  setFormState((f) => ({
                    ...f,
                    unitId: nextUnitId,
                    classId: firstCls?.id || '',
                    monthlySppAmount: unit?.defaultSppAmount ?? f.monthlySppAmount,
                  }));
                }}
                className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
              >
                {state.units.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block font-semibold">Kelas / Rombel</label>
              <select
                value={formState.classId}
                onChange={(e) => setFormState((f) => ({ ...f, classId: e.target.value }))}
                className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
              >
                {state.classes
                  .filter((c) => c.unitId === formState.unitId)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block font-semibold">Nama Orang Tua / Wali *</label>
              <input
                required
                value={formState.guardianName}
                onChange={(e) => setFormState((f) => ({ ...f, guardianName: e.target.value }))}
                className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold">Nomor WhatsApp Wali *</label>
              <input
                required
                value={formState.guardianWhatsapp}
                onChange={(e) =>
                  setFormState((f) => ({ ...f, guardianWhatsapp: e.target.value }))
                }
                className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold">Kategori Biaya</label>
              <select
                value={formState.feeCategory}
                onChange={(e) =>
                  setFormState((f) => ({ ...f, feeCategory: e.target.value as FeeCategory }))
                }
                className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
              >
                <option value="REGULER">Reguler</option>
                <option value="ASRAMA">Asrama / Pesantren</option>
                <option value="PRESTASI">Prestasi</option>
                <option value="YATIM_DHUAFA">Yatim / Dhuafa</option>
                <option value="ANAK_GURU">Anak Guru / Karyawan</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block font-semibold">Nominal SPP Bulanan (Rp)</label>
              <input
                type="number"
                min={0}
                step={5000}
                value={formState.monthlySppAmount}
                onChange={(e) =>
                  setFormState((f) => ({ ...f, monthlySppAmount: Number(e.target.value) || 0 }))
                }
                className="h-9 w-full rounded-lg border border-slate-200 px-3 font-mono dark:border-slate-700 dark:bg-[#0B192E]"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold">Status</label>
              <select
                value={formState.status}
                onChange={(e) =>
                  setFormState((f) => ({ ...f, status: e.target.value as StudentStatus }))
                }
                className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
              >
                <option value="AKTIF">Aktif</option>
                <option value="CUTI">Cuti</option>
                <option value="LULUS">Lulus</option>
                <option value="NONAKTIF">Nonaktif</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-3">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 font-semibold dark:border-slate-700"
            >
              Batal
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#0B192E] px-4 py-2 font-semibold text-white dark:bg-[#D4B77C] dark:text-[#0B192E]"
            >
              Simpan Data
            </button>
          </div>
        </form>
      </Modal>

      {/* Mass Class Promotion Modal */}
      <Modal
        open={showPromote}
        title="Kenaikan Kelas Massal"
        subtitle={`Pindahkan seluruh ${term.toLowerCase()} aktif dari satu kelas ke kelas tujuan sekaligus.`}
        onClose={() => setShowPromote(false)}
      >
        <div className="space-y-4 text-xs">
          <div>
            <label className="mb-1 block font-semibold">Kelas Asal</label>
            <select
              value={fromClassId}
              onChange={(e) => setFromClassId(e.target.value)}
              className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
            >
              <option value="">-- Pilih Kelas Asal --</option>
              {state.classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {unitMap.get(c.unitId)?.code} · {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block font-semibold">Kelas Tujuan</label>
            <select
              value={toClassId}
              onChange={(e) => setToClassId(e.target.value)}
              className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
            >
              <option value="">-- Pilih Kelas Tujuan --</option>
              {state.classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {unitMap.get(c.unitId)?.code} · {c.name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowPromote(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 font-semibold dark:border-slate-700"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={() => {
                const res = promoteStudentsClass(fromClassId, toClassId);
                if (!res.ok) {
                  notify('error', 'Gagal Memindahkan', res.message);
                } else {
                  setShowPromote(false);
                }
              }}
              className="rounded-lg bg-[#0B192E] px-4 py-2 font-semibold text-white dark:bg-[#D4B77C] dark:text-[#0B192E]"
            >
              Proses Kenaikan Kelas
            </button>
          </div>
        </div>
      </Modal>

      {/* Student Profile & Payment History Modal */}
      <Modal
        open={Boolean(profileStudent)}
        title={profileStudent ? `Profil ${term}: ${profileStudent.fullName}` : ''}
        subtitle={
          profileStudent
            ? `NIS ${profileStudent.nis} · ${unitMap.get(profileStudent.unitId)?.name || ''} · ${classMap.get(profileStudent.classId)?.name || ''}`
            : ''
        }
        onClose={() => setProfileStudent(null)}
        size="xl"
      >
        {profileStudent && (
          <div className="space-y-5 text-xs">
            <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-4 dark:border-slate-800 dark:bg-[#0B192E]">
              <div>
                <div className="text-slate-500">Wali {term}</div>
                <div className="mt-0.5 font-semibold">{profileStudent.guardianName}</div>
                <div className="font-mono text-[11px] text-slate-500">
                  {profileStudent.guardianWhatsapp}
                </div>
              </div>
              <div>
                <div className="text-slate-500">SPP Bulanan Normal</div>
                <div className="mt-0.5 font-mono font-bold">
                  {formatRupiah(profileStudent.monthlySppAmount)}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Total Tagihan</div>
                <div className="mt-0.5 font-mono font-bold">
                  {formatRupiah(profileInvoices.reduce((s, i) => s + i.netAmount, 0))}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Total Terbayar</div>
                <div className="mt-0.5 font-mono font-bold text-emerald-700 dark:text-emerald-400">
                  {formatRupiah(profileInvoices.reduce((s, i) => s + i.paidAmount, 0))}
                </div>
              </div>
            </div>

            <div>
              <h3 className="mb-2 font-bold text-slate-900 dark:text-white">Riwayat Tagihan</h3>
              <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
                <table className="w-full text-left">
                  <thead className="bg-slate-50 dark:bg-[#0B192E]">
                    <tr>
                      <th className="px-3 py-2">Periode</th>
                      <th className="px-3 py-2">Jenis</th>
                      <th className="px-3 py-2 text-right">Normal</th>
                      <th className="px-3 py-2 text-right">Keringanan</th>
                      <th className="px-3 py-2 text-right">Tagihan</th>
                      <th className="px-3 py-2 text-right">Terbayar</th>
                      <th className="px-3 py-2">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {profileInvoices.map((inv) => (
                      <tr key={inv.id}>
                        <td className="px-3 py-2">{inv.periodLabel}</td>
                        <td className="px-3 py-2">{inv.feeTypeName}</td>
                        <td className="px-3 py-2 text-right font-mono tabular-nums">
                          {formatRupiah(inv.grossAmount)}
                        </td>
                        <td className="px-3 py-2 text-right font-mono tabular-nums text-amber-700 dark:text-[#E3CD9E]">
                          {formatRupiah(inv.discountAmount)}
                        </td>
                        <td className="px-3 py-2 text-right font-mono tabular-nums font-semibold">
                          {formatRupiah(inv.netAmount)}
                        </td>
                        <td className="px-3 py-2 text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                          {formatRupiah(inv.paidAmount)}
                        </td>
                        <td className="px-3 py-2">
                          <StatusLabel status={inv.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div>
              <h3 className="mb-2 font-bold text-slate-900 dark:text-white">Riwayat Pembayaran</h3>
              {profilePayments.length === 0 ? (
                <p className="text-slate-500">Belum ada pembayaran tercatat.</p>
              ) : (
                <div className="space-y-1.5">
                  {profilePayments.map((pay) => (
                    <div
                      key={pay.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 px-3 py-2 dark:border-slate-800"
                    >
                      <div>
                        <span className="font-mono font-semibold">{pay.receiptNumber}</span> ·{' '}
                        {pay.feeTypeName} ({pay.periodLabel}) · {formatDateID(pay.paymentDate)}
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400">
                          {formatRupiah(pay.amount)}
                        </span>
                        <button
                          type="button"
                          onClick={() => setPreviewReceipt(pay)}
                          className="font-semibold text-[#0B192E] underline dark:text-[#E3CD9E]"
                        >
                          Kuitansi
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      <ReceiptPreviewModal payment={previewReceipt} onClose={() => setPreviewReceipt(null)} />
    </div>
  );
};

/* ===================== 3. DATA GURU & KARYAWAN ===================== */
export const StaffPage: React.FC = () => {
  const { state, saveStaff, notify } = useFinance();
  const { settings } = state;
  const [search, setSearch] = useState('');
  const [unitFilter, setUnitFilter] = useState('ALL');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<StaffMember | null>(null);

  const unitMap = useMemo(() => new Map(state.units.map((u) => [u.id, u.name])), [state.units]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.staff.filter((st) => {
      if (unitFilter !== 'ALL' && st.unitId !== unitFilter) return false;
      if (
        q &&
        !st.fullName.toLowerCase().includes(q) &&
        !st.position.toLowerCase().includes(q) &&
        !st.nip.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [state.staff, search, unitFilter]);

  const [form, setForm] = useState<Omit<StaffMember, 'id'>>({
    nip: '',
    fullName: '',
    position: 'Guru Tetap Yayasan',
    unitId: state.units[0]?.id || '',
    baseSalary: 2500000,
    allowance: 500000,
    defaultBonus: 0,
    defaultDeduction: 0,
    bankName: 'BSI',
    bankAccountNumber: '',
    whatsapp: '0813',
    status: 'AKTIF',
  });

  const openAdd = () => {
    setEditing(null);
    setForm({
      nip: `AFN-2026-${String(state.staff.length + 1).padStart(3, '0')}`,
      fullName: '',
      position: 'Guru Tetap Yayasan',
      unitId: state.units[0]?.id || '',
      baseSalary: 2500000,
      allowance: 500000,
      defaultBonus: 0,
      defaultDeduction: 0,
      bankName: 'BSI',
      bankAccountNumber: '',
      whatsapp: '0813',
      status: 'AKTIF',
    });
    setShowForm(true);
  };

  const openEdit = (st: StaffMember) => {
    setEditing(st);
    const { id: _id, ...rest } = st;
    setForm(rest);
    setShowForm(true);
  };

  return (
    <div>
      <PageHeader
        title="Data Guru & Karyawan"
        subtitle={`Total ${state.staff.length} pegawai terdaftar · Komponen ${settings.payrollTerm.toLowerCase()} pokok, tunjangan, dan rekening pembayaran.`}
        actions={
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B192E] px-3.5 py-2 text-xs font-semibold text-white dark:bg-[#D4B77C] dark:text-[#0B192E]"
          >
            <Plus className="h-3.5 w-3.5" />
            Tambah Pegawai
          </button>
        }
      />

      <div className="mb-4 flex flex-wrap gap-2.5 rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-[#0E1C33]">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama guru, jabatan, atau NIP..."
            className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pr-3 pl-9 text-xs dark:border-slate-700 dark:bg-[#0B192E]"
          />
        </div>
        <select
          value={unitFilter}
          onChange={(e) => setUnitFilter(e.target.value)}
          className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs dark:border-slate-700 dark:bg-[#0B192E]"
        >
          <option value="ALL">Semua Unit Kerja</option>
          {state.units.map((u) => (
            <option key={u.id} value={u.id}>
              {u.name}
            </option>
          ))}
        </select>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0E1C33]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#0B192E]">
              <tr>
                <th className="px-4 py-3 font-semibold">NIP & Nama</th>
                <th className="px-4 py-3 font-semibold">Jabatan & Unit</th>
                <th className="px-4 py-3 text-right font-semibold">{settings.payrollTerm} Pokok</th>
                <th className="px-4 py-3 text-right font-semibold">Tunjangan</th>
                <th className="px-4 py-3 font-semibold">Rekening</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 text-right font-semibold">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {filtered.map((st) => (
                <tr key={st.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <td className="px-4 py-3">
                    <div className="font-semibold text-slate-900 dark:text-white">
                      {st.fullName}
                    </div>
                    <div className="font-mono text-[11px] text-slate-500">{st.nip}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div>{st.position}</div>
                    <div className="text-[11px] text-slate-500">{unitMap.get(st.unitId)}</div>
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">
                    {formatRupiah(st.baseSalary)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">
                    {formatRupiah(st.allowance)}
                  </td>
                  <td className="px-4 py-3 font-mono text-[11px]">
                    {st.bankName} · {st.bankAccountNumber}
                  </td>
                  <td className="px-4 py-3">
                    <StatusLabel status={st.status} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => openEdit(st)}
                      className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={showForm}
        title={editing ? 'Edit Data Pegawai' : 'Tambah Pegawai Baru'}
        onClose={() => setShowForm(false)}
        size="lg"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const res = saveStaff(editing ? { ...form, id: editing.id } : form);
            if (!res.ok) {
              notify('error', 'Validasi Gagal', res.message);
            } else {
              setShowForm(false);
            }
          }}
          className="space-y-3 text-xs"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-semibold">NIP / NIY *</label>
              <input
                required
                value={form.nip}
                onChange={(e) => setForm((f) => ({ ...f, nip: e.target.value }))}
                className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold">Nama Lengkap *</label>
              <input
                required
                value={form.fullName}
                onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))}
                className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold">Jabatan *</label>
              <input
                required
                value={form.position}
                onChange={(e) => setForm((f) => ({ ...f, position: e.target.value }))}
                className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold">Unit Kerja</label>
              <select
                value={form.unitId}
                onChange={(e) => setForm((f) => ({ ...f, unitId: e.target.value }))}
                className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
              >
                {state.units.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block font-semibold">{settings.payrollTerm} Pokok (Rp)</label>
              <input
                type="number"
                min={0}
                value={form.baseSalary}
                onChange={(e) => setForm((f) => ({ ...f, baseSalary: Number(e.target.value) || 0 }))}
                className="h-9 w-full rounded-lg border border-slate-200 px-3 font-mono dark:border-slate-700 dark:bg-[#0B192E]"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold">Tunjangan (Rp)</label>
              <input
                type="number"
                min={0}
                value={form.allowance}
                onChange={(e) => setForm((f) => ({ ...f, allowance: Number(e.target.value) || 0 }))}
                className="h-9 w-full rounded-lg border border-slate-200 px-3 font-mono dark:border-slate-700 dark:bg-[#0B192E]"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold">Nama Bank</label>
              <input
                value={form.bankName}
                onChange={(e) => setForm((f) => ({ ...f, bankName: e.target.value }))}
                className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold">Nomor Rekening</label>
              <input
                value={form.bankAccountNumber}
                onChange={(e) => setForm((f) => ({ ...f, bankAccountNumber: e.target.value }))}
                className="h-9 w-full rounded-lg border border-slate-200 px-3 font-mono dark:border-slate-700 dark:bg-[#0B192E]"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-3">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 font-semibold dark:border-slate-700"
            >
              Batal
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#0B192E] px-4 py-2 font-semibold text-white dark:bg-[#D4B77C] dark:text-[#0B192E]"
            >
              Simpan Pegawai
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

/* ===================== 4. UNIT PENDIDIKAN ===================== */
export const UnitsPage: React.FC = () => {
  const { state, saveUnit, notify } = useFinance();
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<EducationUnit | null>(null);
  const [form, setForm] = useState<Omit<EducationUnit, 'id'>>({
    code: '',
    name: '',
    level: 'SD',
    headName: '',
    defaultSppAmount: 500000,
    isActive: true,
  });

  const openEdit = (u: EducationUnit) => {
    setEditing(u);
    const { id: _id, ...rest } = u;
    setForm(rest);
    setShowForm(true);
  };

  return (
    <div>
      <PageHeader
        title="Unit Pendidikan"
        subtitle="Kelola jenjang pendidikan dan tarif SPP standar masing-masing unit."
        actions={
          <button
            type="button"
            onClick={() => {
              setEditing(null);
              setForm({
                code: '',
                name: '',
                level: 'MADRASAH',
                headName: '',
                defaultSppAmount: 600000,
                isActive: true,
              });
              setShowForm(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B192E] px-3.5 py-2 text-xs font-semibold text-white dark:bg-[#D4B77C] dark:text-[#0B192E]"
          >
            <Plus className="h-3.5 w-3.5" />
            Tambah Unit
          </button>
        }
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {state.units.map((u) => {
          const count = state.students.filter((s) => s.unitId === u.id && s.status === 'AKTIF').length;
          const clsCount = state.classes.filter((c) => c.unitId === u.id).length;
          return (
            <div
              key={u.id}
              className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0E1C33]"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-amber-700 dark:text-[#E3CD9E]">
                    {u.code} · {u.level}
                  </div>
                  <h3 className="mt-1 text-base font-bold text-slate-900 dark:text-white">
                    {u.name}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => openEdit(u)}
                  className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="mt-3 text-xs text-slate-600 dark:text-slate-400">
                Kepala Unit: <span className="font-medium text-slate-800 dark:text-slate-200">{u.headName}</span>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
                <div>
                  <span className="text-slate-500">SPP Standar</span>
                  <div className="font-mono text-sm font-bold text-emerald-700 dark:text-emerald-400">
                    {formatRupiah(u.defaultSppAmount)}
                  </div>
                </div>
                <div className="text-right text-slate-500">
                  <div>{count} {state.settings.studentTerm.toLowerCase()} aktif</div>
                  <div>{clsCount} kelas / rombel</div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <Modal
        open={showForm}
        title={editing ? 'Edit Unit Pendidikan' : 'Tambah Unit Pendidikan'}
        onClose={() => setShowForm(false)}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const res = saveUnit(editing ? { ...form, id: editing.id } : form);
            if (!res.ok) notify('error', 'Validasi Gagal', res.message);
            else setShowForm(false);
          }}
          className="space-y-3 text-xs"
        >
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block font-semibold">Kode Unit *</label>
              <input
                required
                value={form.code}
                onChange={(e) => setForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))}
                className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold">Jenjang</label>
              <select
                value={form.level}
                onChange={(e) =>
                  setForm((f) => ({ ...f, level: e.target.value as EducationUnit['level'] }))
                }
                className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
              >
                {(['TK', 'SD', 'SMP', 'SMA', 'MADRASAH', 'PESANTREN', 'KURSUS'] as const).map((lv) => (
                  <option key={lv} value={lv}>
                    {lv}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1 block font-semibold">Nama Unit *</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
            />
          </div>
          <div>
            <label className="mb-1 block font-semibold">Nama Kepala Unit</label>
            <input
              value={form.headName}
              onChange={(e) => setForm((f) => ({ ...f, headName: e.target.value }))}
              className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
            />
          </div>
          <div>
            <label className="mb-1 block font-semibold">Nominal SPP Standar (Rp)</label>
            <input
              type="number"
              min={0}
              value={form.defaultSppAmount}
              onChange={(e) =>
                setForm((f) => ({ ...f, defaultSppAmount: Number(e.target.value) || 0 }))
              }
              className="h-9 w-full rounded-lg border border-slate-200 px-3 font-mono dark:border-slate-700 dark:bg-[#0B192E]"
            />
          </div>
          <div className="flex justify-end gap-2 pt-3">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 font-semibold dark:border-slate-700"
            >
              Batal
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#0B192E] px-4 py-2 font-semibold text-white dark:bg-[#D4B77C] dark:text-[#0B192E]"
            >
              Simpan
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

/* ===================== 5. KELAS & ROMBEL ===================== */
export const ClassesPage: React.FC = () => {
  const { state, saveClassRoom, notify } = useFinance();
  const [unitFilter, setUnitFilter] = useState('ALL');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<ClassRoom | null>(null);
  const [form, setForm] = useState<Omit<ClassRoom, 'id'>>({
    unitId: state.units[0]?.id || '',
    name: '',
    gradeLevel: 1,
    homeroomTeacher: '',
    capacity: 25,
    isActive: true,
  });

  const unitMap = useMemo(() => new Map(state.units.map((u) => [u.id, u])), [state.units]);
  const rows = state.classes.filter((c) => unitFilter === 'ALL' || c.unitId === unitFilter);

  return (
    <div>
      <PageHeader
        title="Kelas & Rombel"
        subtitle="Atur rombongan belajar, wali kelas, serta nominal SPP khusus per kelas bila diperlukan."
        actions={
          <button
            type="button"
            onClick={() => {
              setEditing(null);
              setForm({
                unitId: state.units[0]?.id || '',
                name: '',
                gradeLevel: 1,
                homeroomTeacher: '',
                capacity: 25,
                isActive: true,
              });
              setShowForm(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B192E] px-3.5 py-2 text-xs font-semibold text-white dark:bg-[#D4B77C] dark:text-[#0B192E]"
          >
            <Plus className="h-3.5 w-3.5" />
            Tambah Kelas
          </button>
        }
      />

      <div className="mb-4">
        <select
          value={unitFilter}
          onChange={(e) => setUnitFilter(e.target.value)}
          className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs dark:border-slate-700 dark:bg-[#0E1C33]"
        >
          <option value="ALL">Semua Unit Pendidikan</option>
          {state.units.map((u) => (
            <option key={u.id} value={u.id}>
              {u.name}
            </option>
          ))}
        </select>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0E1C33]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#0B192E]">
              <tr>
                <th className="px-4 py-3 font-semibold">Nama Kelas</th>
                <th className="px-4 py-3 font-semibold">Unit Pendidikan</th>
                <th className="px-4 py-3 font-semibold">Wali Kelas</th>
                <th className="px-4 py-3 text-right font-semibold">Jumlah {state.settings.studentTerm}</th>
                <th className="px-4 py-3 text-right font-semibold">SPP Berlaku</th>
                <th className="px-4 py-3 text-right font-semibold">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {rows.map((c) => {
                const unit = unitMap.get(c.unitId);
                const count = state.students.filter((s) => s.classId === c.id && s.status === 'AKTIF').length;
                return (
                  <tr key={c.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">
                      {c.name}
                    </td>
                    <td className="px-4 py-3">{unit?.name || '-'}</td>
                    <td className="px-4 py-3">{c.homeroomTeacher}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">
                      {count} / {c.capacity}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">
                      {formatRupiah(c.customSppAmount ?? unit?.defaultSppAmount ?? 0)}
                      {c.customSppAmount ? ' (Khusus)' : ''}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setEditing(c);
                          const { id: _id, ...rest } = c;
                          setForm(rest);
                          setShowForm(true);
                        }}
                        className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={showForm}
        title={editing ? 'Edit Kelas' : 'Tambah Kelas Baru'}
        onClose={() => setShowForm(false)}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const res = saveClassRoom(editing ? { ...form, id: editing.id } : form);
            if (!res.ok) notify('error', 'Validasi Gagal', res.message);
            else setShowForm(false);
          }}
          className="space-y-3 text-xs"
        >
          <div>
            <label className="mb-1 block font-semibold">Unit Pendidikan</label>
            <select
              value={form.unitId}
              onChange={(e) => setForm((f) => ({ ...f, unitId: e.target.value }))}
              className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
            >
              {state.units.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block font-semibold">Nama Kelas / Rombel *</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
            />
          </div>
          <div>
            <label className="mb-1 block font-semibold">Wali Kelas</label>
            <input
              value={form.homeroomTeacher}
              onChange={(e) => setForm((f) => ({ ...f, homeroomTeacher: e.target.value }))}
              className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block font-semibold">Kapasitas</label>
              <input
                type="number"
                value={form.capacity}
                onChange={(e) => setForm((f) => ({ ...f, capacity: Number(e.target.value) || 25 }))}
                className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold">SPP Khusus Kelas (Opsional)</label>
              <input
                type="number"
                min={0}
                value={form.customSppAmount || ''}
                placeholder="Ikut standar unit"
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    customSppAmount: e.target.value ? Number(e.target.value) : undefined,
                  }))
                }
                className="h-9 w-full rounded-lg border border-slate-200 px-3 font-mono dark:border-slate-700 dark:bg-[#0B192E]"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-3">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 font-semibold dark:border-slate-700"
            >
              Batal
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#0B192E] px-4 py-2 font-semibold text-white dark:bg-[#D4B77C] dark:text-[#0B192E]"
            >
              Simpan
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

/* ===================== 6. TAHUN PELAJARAN ===================== */
export const AcademicYearsPage: React.FC = () => {
  const { state, saveAcademicYear, setActiveAcademicYear, notify } = useFinance();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<Omit<AcademicYear, 'id'>>({
    name: '2027/2028',
    startDate: '2027-07-12',
    endDate: '2028-06-18',
    isActive: false,
  });

  return (
    <div>
      <PageHeader
        title="Tahun Pelajaran"
        subtitle="Kelola periode tahun ajaran aktif yang menjadi acuan tagihan, anggaran, dan laporan."
        actions={
          <button
            type="button"
            onClick={() => setShowForm(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B192E] px-3.5 py-2 text-xs font-semibold text-white dark:bg-[#D4B77C] dark:text-[#0B192E]"
          >
            <Plus className="h-3.5 w-3.5" />
            Tambah Tahun Pelajaran
          </button>
        }
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {state.academicYears.map((ay) => (
          <div
            key={ay.id}
            className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0E1C33]"
          >
            <div>
              <div className="text-base font-bold text-slate-900 dark:text-white">
                Tahun Pelajaran {ay.name}
              </div>
              <div className="mt-1 text-xs text-slate-500">
                {formatDateID(ay.startDate)} s/d {formatDateID(ay.endDate)}
              </div>
            </div>
            <div>
              {ay.isActive ? (
                <StatusLabel status="AKTIF" />
              ) : (
                <button
                  type="button"
                  onClick={() => setActiveAcademicYear(ay.id)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                >
                  Aktifkan
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      <Modal
        open={showForm}
        title="Tambah Tahun Pelajaran"
        onClose={() => setShowForm(false)}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const res = saveAcademicYear(form);
            if (!res.ok) notify('error', 'Gagal', res.message);
            else setShowForm(false);
          }}
          className="space-y-3 text-xs"
        >
          <div>
            <label className="mb-1 block font-semibold">Nama Tahun Pelajaran *</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="2027/2028"
              className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block font-semibold">Tanggal Mulai</label>
              <input
                type="date"
                value={form.startDate}
                onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value }))}
                className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold">Tanggal Selesai</label>
              <input
                type="date"
                value={form.endDate}
                onChange={(e) => setForm((f) => ({ ...f, endDate: e.target.value }))}
                className="h-9 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B192E]"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-3">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 font-semibold dark:border-slate-700"
            >
              Batal
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#0B192E] px-4 py-2 font-semibold text-white dark:bg-[#D4B77C] dark:text-[#0B192E]"
            >
              Simpan
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
