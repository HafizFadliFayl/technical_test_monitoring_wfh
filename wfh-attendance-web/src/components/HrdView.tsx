    import { useEffect, useState, type FormEvent } from 'react';
    import { API_URL, api, type AttendanceItem, type EmployeeItem } from '../services/api';
    import {
    formatTimeOnly,
    formatWorkDuration,
    } from '../utils/attendanceFormat';

    interface HrdViewProps {
    onFeedback: (feedback: { type: 'success' | 'error'; text: string } | null) => void;
    onPreviewPhoto: (url: string) => void;
    }

    export function HrdView({ onFeedback, onPreviewPhoto }: HrdViewProps) {
    const [activeTab, setActiveTab] = useState<'monitoring' | 'employees'>('monitoring');

    // --- Monitoring State ---
    const [monitoringList, setMonitoringList] = useState<AttendanceItem[]>([]);
    const [monitoringSearch, setMonitoringSearch] = useState('');
    const [dateFilterMode, setDateFilterMode] = useState<'ALL' | 'TODAY' | 'RANGE'>('ALL');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const pageSize = 10;

    // --- Master Employees State ---
    const [employees, setEmployees] = useState<EmployeeItem[]>([]);
    const [editingEmployeeId, setEditingEmployeeId] = useState<number | null>(null);
    const [empNip, setEmpNip] = useState('');
    const [empFullName, setEmpFullName] = useState('');
    const [empEmail, setEmpEmail] = useState('');
    const [empPassword, setEmpPassword] = useState('');
    const [empPosition, setEmpPosition] = useState('');
    const [empDepartment, setEmpDepartment] = useState('');
    const [empRole, setEmpRole] = useState<'EMPLOYEE' | 'HRD'>('EMPLOYEE');
    const [empIsActive, setEmpIsActive] = useState(true);
    const [savingEmployee, setSavingEmployee] = useState(false);
    const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
    const [employeeSearch, setEmployeeSearch] = useState('');
    const [employeeCurrentPage, setEmployeeCurrentPage] = useState(1);
    const employeePageSize = 10;

    async function loadMonitoring() {
        try {
        const data = await api.getMonitoringAttendances();
        setMonitoringList(data);
        } catch (err) {
        onFeedback({
            type: 'error',
            text: err instanceof Error ? err.message : 'Gagal memuat data monitoring',
        });
        }
    }

    async function loadEmployees() {
        try {
        const data = await api.getEmployees();
        setEmployees(data);
        } catch (err) {
        onFeedback({
            type: 'error',
            text: err instanceof Error ? err.message : 'Gagal memuat data karyawan',
        });
        }
    }

    useEffect(() => {
        loadMonitoring();
        loadEmployees();
    }, []);

    useEffect(() => {
        setCurrentPage(1);
    }, [monitoringSearch, dateFilterMode, startDate, endDate]);

    useEffect(() => {
        setEmployeeCurrentPage(1);
    }, [statusFilter, employeeSearch]);

    const filteredMonitoringList = monitoringList.filter((row) => {
        const attendanceDate = new Date(row.attendanceTime);

        if (dateFilterMode === 'TODAY') {
        const todayStr = new Date().toLocaleDateString('id-ID');
        if (attendanceDate.toLocaleDateString('id-ID') !== todayStr) return false;
        }

        if (dateFilterMode === 'RANGE') {
        if (startDate) {
            const start = new Date(`${startDate}T00:00:00`);
            if (attendanceDate < start) return false;
        }
        if (endDate) {
            const end = new Date(`${endDate}T23:59:59.999`);
            if (attendanceDate > end) return false;
        }
        }

        const q = monitoringSearch.trim().toLowerCase();
        if (!q) return true;
        const name = (row.employee?.fullName ?? '').toLowerCase();
        const nip = (row.employee?.nip ?? '').toLowerCase();
        const dept = (row.employee?.department ?? '').toLowerCase();
        return name.includes(q) || nip.includes(q) || dept.includes(q);
    });

    const totalPages = Math.max(1, Math.ceil(filteredMonitoringList.length / pageSize));
    const safePage = Math.min(currentPage, totalPages);
    const paginatedMonitoringList = filteredMonitoringList.slice(
        (safePage - 1) * pageSize,
        safePage * pageSize,
    );

    const filteredEmployees = employees.filter((emp) => {
        if (statusFilter === 'ACTIVE' && !emp.isActive) return false;
        if (statusFilter === 'INACTIVE' && emp.isActive) return false;

        const q = employeeSearch.trim().toLowerCase();
        if (!q) return true;
        return emp.fullName.toLowerCase().includes(q) || emp.nip.toLowerCase().includes(q);
    });

    const employeeTotalPages = Math.max(1, Math.ceil(filteredEmployees.length / employeePageSize));
    const safeEmployeePage = Math.min(employeeCurrentPage, employeeTotalPages);
    const paginatedEmployees = filteredEmployees.slice(
        (safeEmployeePage - 1) * employeePageSize,
        safeEmployeePage * employeePageSize,
    );

    function handleDownloadMonitoringExcel() {
        const headers = [
        'No',
        'NIP',
        'Nama Karyawan',
        'Departemen',
        'Jabatan',
        'Tanggal',
        'Jam Masuk',
        'Jam Keluar',
        'Total Jam Kerja',
        'Catatan',
        'URL Foto',
        ];
        const rows = filteredMonitoringList.map((row, index) => [
        String(index + 1),
        row.employee?.nip ?? '-',
        row.employee?.fullName ?? `Karyawan #${row.employeeId}`,
        row.employee?.department ?? '-',
        row.employee?.position ?? '-',
        new Date(row.attendanceTime).toLocaleDateString('id-ID'),
        formatTimeOnly(row.attendanceTime),
        row.checkOutTime ? formatTimeOnly(row.checkOutTime) : '-',
        row.checkOutTime
            ? formatWorkDuration(row.attendanceTime, row.checkOutTime)
            : 'Sedang bekerja',
        row.notes ?? '-',
        `${API_URL}${row.photoUrl}`,
        ]);

        const escapeCsv = (val: string) => `"${val.replace(/"/g, '""')}"`;
        const csvContent = [headers, ...rows]
        .map((line) => line.map(escapeCsv).join(';'))
        .join('\r\n');

        const blob = new Blob(['\uFEFF' + csvContent], {
        type: 'text/csv;charset=utf-8;',
        });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        const today = new Date().toISOString().slice(0, 10);
        const suffix =
        dateFilterMode === 'TODAY'
            ? '-hari-ini'
            : dateFilterMode === 'RANGE' && (startDate || endDate)
            ? `-${startDate || 'awal'}-sd-${endDate || 'akhir'}`
            : '';
        link.href = url;
        link.download = `rekap-absensi-wfh${suffix}-${today}.csv`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    }

    function resetEmployeeForm() {
        setEditingEmployeeId(null);
        setEmpNip('');
        setEmpFullName('');
        setEmpEmail('');
        setEmpPassword('');
        setEmpPosition('');
        setEmpDepartment('');
        setEmpRole('EMPLOYEE');
        setEmpIsActive(true);
    }

    function startEditEmployee(emp: EmployeeItem) {
        setEditingEmployeeId(emp.id);
        setEmpNip(emp.nip);
        setEmpFullName(emp.fullName);
        setEmpEmail(emp.email);
        setEmpPassword('');
        setEmpPosition(emp.position);
        setEmpDepartment(emp.department);
        setEmpRole(emp.role);
        setEmpIsActive(emp.isActive);
        onFeedback(null);
    }

    async function handleDeleteEmployee(emp: EmployeeItem) {
        if (emp.isActive) return;
        const confirmed = window.confirm(
        `Yakin ingin menghapus data karyawan nonaktif "${emp.fullName}" (${emp.nip})?`,
        );
        if (!confirmed) return;

        onFeedback(null);
        try {
        await api.deleteEmployee(emp.id);
        if (editingEmployeeId === emp.id) {
            resetEmployeeForm();
        }
        onFeedback({ type: 'success', text: `Karyawan "${emp.fullName}" berhasil dihapus.` });
        await loadEmployees();
        } catch (err) {
        onFeedback({
            type: 'error',
            text: err instanceof Error ? err.message : 'Gagal menghapus data karyawan',
        });
        }
    }

    async function handleSaveEmployee(e: FormEvent) {
        e.preventDefault();
        onFeedback(null);
        setSavingEmployee(true);

        try {
        if (editingEmployeeId !== null) {
            const payload: Parameters<typeof api.updateEmployee>[1] = {
            nip: empNip,
            fullName: empFullName,
            email: empEmail,
            position: empPosition,
            department: empDepartment,
            role: empRole,
            isActive: empIsActive,
            };
            if (empPassword.trim()) {
            payload.password = empPassword.trim();
            }
            await api.updateEmployee(editingEmployeeId, payload);
            onFeedback({ type: 'success', text: 'Data karyawan berhasil diperbarui.' });
        } else {
            await api.createEmployee({
            nip: empNip,
            fullName: empFullName,
            email: empEmail,
            password: empPassword,
            position: empPosition,
            department: empDepartment,
            role: empRole,
            isActive: empIsActive,
            });
            onFeedback({ type: 'success', text: 'Karyawan baru berhasil ditambahkan.' });
        }
        resetEmployeeForm();
        await loadEmployees();
        } catch (err) {
        onFeedback({
            type: 'error',
            text: err instanceof Error ? err.message : 'Gagal menyimpan data karyawan',
        });
        } finally {
        setSavingEmployee(false);
        }
    }

    return (
        <div className="space-y-6">
        <div className="flex flex-wrap gap-2">
            <button
            type="button"
            onClick={() => setActiveTab('monitoring')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition cursor-pointer ${
                activeTab === 'monitoring'
                ? 'bg-blue-600 text-white'
                : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
            }`}
            >
            Monitoring Absensi (View-Only)
            </button>
            <button
            type="button"
            onClick={() => setActiveTab('employees')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition cursor-pointer ${
                activeTab === 'employees'
                ? 'bg-blue-600 text-white'
                : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
            }`}
            >
            Data Master Karyawan
            </button>
        </div>

        {/* --- MONITORING ABSENSI (VIEW-ONLY) --- */}
        {activeTab === 'monitoring' && (
            <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <div className="flex flex-col gap-3.5 mb-4">
                <div>
                <h2 className="text-lg font-bold text-slate-900">Monitoring Absensi Karyawan</h2>
                <p className="text-xs text-slate-500">
                    Mode view-only: memantau jam masuk, jam keluar, total jam kerja, dan foto bukti WFH.
                </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                <select
                    value={dateFilterMode}
                    onChange={(e) =>
                    setDateFilterMode(e.target.value as 'ALL' | 'TODAY' | 'RANGE')
                    }
                    aria-label="Filter periode rekap"
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 cursor-pointer"
                >
                    <option value="ALL">Semua Tanggal</option>
                    <option value="TODAY">Hari Ini</option>
                    <option value="RANGE">Rentang Tanggal</option>
                </select>

                {dateFilterMode === 'RANGE' && (
                    <>
                    <input
                        type="date"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        aria-label="Tanggal mulai"
                        className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                    />
                    <input
                        type="date"
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                        aria-label="Tanggal akhir"
                        className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                    />
                    </>
                )}
                <input
                    type="text"
                    value={monitoringSearch}
                    onChange={(e) => setMonitoringSearch(e.target.value)}
                    placeholder="Cari nama / NIP..."
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                    type="button"
                    onClick={handleDownloadMonitoringExcel}
                    className="rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 text-xs font-medium transition cursor-pointer"
                >
                    Download Excel
                </button>
                <button
                    type="button"
                    onClick={loadMonitoring}
                    className="rounded-lg border border-slate-300 hover:bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 cursor-pointer"
                >
                    Refresh Data
                </button>
                </div>
            </div>

            <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                <thead>
                    <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                    <th className="py-3 pr-4">Karyawan</th>
                    <th className="py-3 px-4">Divisi / Jabatan</th>
                    <th className="py-3 px-4">Jam Masuk & Keluar</th>
                    <th className="py-3 px-4">Total Jam Kerja</th>
                    <th className="py-3 px-4">Catatan</th>
                    <th className="py-3 pl-4">Foto Bukti</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                    {paginatedMonitoringList.length === 0 ? (
                    <tr>
                        <td colSpan={6} className="py-8 text-center text-slate-500">
                        Belum ada data absensi yang sesuai dengan filter.
                        </td>
                    </tr>
                    ) : (
                    paginatedMonitoringList.map((row) => {
                        const fullImageUrl = `${API_URL}${row.photoUrl}`;
                        return (
                        <tr key={row.id} className="hover:bg-slate-50">
                            <td className="py-3 pr-4">
                            <div className="font-semibold text-slate-800">
                                {row.employee?.fullName ?? `Karyawan #${row.employeeId}`}
                            </div>
                            <div className="text-xs text-slate-500">{row.employee?.nip ?? '-'}</div>
                            </td>
                            <td className="py-3 px-4 text-xs text-slate-600">
                            <div>{row.employee?.department ?? '-'}</div>
                            <div className="text-slate-400">{row.employee?.position ?? '-'}</div>
                            </td>
                            <td className="py-3 px-4 text-xs text-slate-700 whitespace-nowrap">
                            <div>
                                <span className="text-slate-400">Masuk:</span>{' '}
                                <span className="font-semibold">
                                {formatTimeOnly(row.attendanceTime)}
                                </span>
                            </div>
                            <div>
                                <span className="text-slate-400">Keluar:</span>{' '}
                                <span className="font-semibold">
                                {row.checkOutTime ? formatTimeOnly(row.checkOutTime) : '-'}
                                </span>
                            </div>
                            <div className="text-[11px] text-slate-400">
                                {new Date(row.attendanceTime).toLocaleDateString('id-ID')}
                            </div>
                            </td>
                            <td className="py-3 px-4 text-xs font-medium whitespace-nowrap">
                            {row.checkOutTime ? (
                                <span className="text-emerald-700">
                                {formatWorkDuration(row.attendanceTime, row.checkOutTime)}
                                </span>
                            ) : (
                                <span className="text-amber-600">Sedang bekerja</span>
                            )}
                            </td>
                            <td className="py-3 px-4 text-xs text-slate-600 max-w-xs">
                            {row.notes || '-'}
                            </td>
                            <td className="py-3 pl-4">
                            <button
                                type="button"
                                onClick={() => onPreviewPhoto(fullImageUrl)}
                                className="group relative inline-block cursor-pointer"
                                title="Klik untuk memperbesar foto"
                            >
                                <img
                                src={fullImageUrl}
                                alt={`Bukti WFH ${row.employee?.fullName ?? ''}`}
                                className="w-14 h-14 rounded-lg object-cover border border-slate-200 group-hover:opacity-90"
                                />
                            </button>
                            </td>
                        </tr>
                        );
                    })
                    )}
                </tbody>
                </table>
            </div>

            {filteredMonitoringList.length > 0 && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
                <div>
                    Menampilkan {(safePage - 1) * pageSize + 1}–
                    {Math.min(safePage * pageSize, filteredMonitoringList.length)} dari{' '}
                    {filteredMonitoringList.length} data
                </div>
                <div className="flex items-center gap-2">
                    <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    className="rounded-lg border border-slate-300 px-3 py-1 font-medium disabled:opacity-40 hover:bg-slate-50 cursor-pointer"
                    >
                    Sebelumnya
                    </button>
                    <span className="font-semibold text-slate-800">
                    Halaman {safePage} / {totalPages}
                    </span>
                    <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    className="rounded-lg border border-slate-300 px-3 py-1 font-medium disabled:opacity-40 hover:bg-slate-50 cursor-pointer"
                    >
                    Berikutnya
                    </button>
                </div>
                </div>
            )}
            </section>
        )}

        {/* --- DATA MASTER KARYAWAN --- */}
        {activeTab === 'employees' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm h-fit">
                <h2 className="text-lg font-bold text-slate-900 mb-1">
                {editingEmployeeId !== null ? 'Update Data Karyawan' : 'Tambah Karyawan Baru'}
                </h2>
                <p className="text-xs text-slate-500 mb-4">
                Kelola data master karyawan untuk kebutuhan monitoring & akun login.
                </p>

                <form onSubmit={handleSaveEmployee} className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                    <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">NIP</label>
                    <input
                        type="text"
                        required
                        value={empNip}
                        onChange={(e) => setEmpNip(e.target.value)}
                        placeholder="EMP002"
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                    </div>
                    <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Role</label>
                    <select
                        value={empRole}
                        onChange={(e) => setEmpRole(e.target.value as 'EMPLOYEE' | 'HRD')}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                    >
                        <option value="EMPLOYEE">EMPLOYEE</option>
                        <option value="HRD">HRD</option>
                    </select>
                    </div>
                </div>

                <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                    Nama Lengkap
                    </label>
                    <input
                    type="text"
                    required
                    value={empFullName}
                    onChange={(e) => setEmpFullName(e.target.value)}
                    placeholder="Siti Rahmawati"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                </div>

                <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Email</label>
                    <input
                    type="email"
                    required
                    value={empEmail}
                    onChange={(e) => setEmpEmail(e.target.value)}
                    placeholder="siti@dexa.test"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                </div>

                <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                    Password{' '}
                    {editingEmployeeId !== null && (
                        <span className="text-slate-400 font-normal">
                        (kosongkan jika tidak diubah)
                        </span>
                    )}
                    </label>
                    <input
                    type="password"
                    required={editingEmployeeId === null}
                    minLength={6}
                    value={empPassword}
                    onChange={(e) => setEmpPassword(e.target.value)}
                    placeholder="Minimal 6 karakter"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                </div>

                <div className="grid grid-cols-2 gap-3">
                    <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                        Departemen
                    </label>
                    <input
                        type="text"
                        required
                        value={empDepartment}
                        onChange={(e) => setEmpDepartment(e.target.value)}
                        placeholder="Finance"
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                    </div>
                    <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Jabatan</label>
                    <input
                        type="text"
                        required
                        value={empPosition}
                        onChange={(e) => setEmpPosition(e.target.value)}
                        placeholder="Staff Finance"
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                    </div>
                </div>

                <label className="flex items-center gap-2 text-xs font-medium text-slate-700 pt-1">
                    <input
                    type="checkbox"
                    checked={empIsActive}
                    onChange={(e) => setEmpIsActive(e.target.checked)}
                    className="rounded border-slate-300"
                    />
                    Akun / Karyawan Aktif
                </label>

                <div className="flex gap-2 pt-2">
                    <button
                    type="submit"
                    disabled={savingEmployee}
                    className="flex-1 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-medium py-2 text-sm transition cursor-pointer"
                    >
                    {savingEmployee
                        ? 'Menyimpan...'
                        : editingEmployeeId !== null
                        ? 'Simpan Perubahan'
                        : 'Tambah Karyawan'}
                    </button>
                    {editingEmployeeId !== null && (
                    <button
                        type="button"
                        onClick={resetEmployeeForm}
                        className="rounded-lg border border-slate-300 hover:bg-slate-50 px-3 py-2 text-sm text-slate-700 cursor-pointer"
                    >
                        Batal
                    </button>
                    )}
                </div>
                </form>
            </section>

            <section className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                <h2 className="text-lg font-bold text-slate-900">Daftar Karyawan</h2>

                <div className="flex flex-wrap items-center gap-2">
                    <select
                    value={statusFilter}
                    onChange={(e) =>
                        setStatusFilter(e.target.value as 'ALL' | 'ACTIVE' | 'INACTIVE')
                    }
                    aria-label="Filter status karyawan"
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                    >
                    <option value="ALL">Semua</option>
                    <option value="ACTIVE">Aktif</option>
                    <option value="INACTIVE">Tidak Aktif</option>
                    </select>

                    <input
                    type="text"
                    value={employeeSearch}
                    onChange={(e) => setEmployeeSearch(e.target.value)}
                    placeholder="Cari nama / NIP..."
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                </div>
                </div>

                <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                    <thead>
                    <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                        <th className="py-2.5 pr-3">NIP & Nama</th>
                        <th className="py-2.5 px-3">Divisi & Jabatan</th>
                        <th className="py-2.5 px-3">Status</th>
                        <th className="py-2.5 pl-3 text-right">Aksi</th>
                    </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                    {paginatedEmployees.length === 0 ? (
                        <tr>
                        <td colSpan={4} className="py-8 text-center text-sm text-slate-500">
                            Tidak ada data karyawan yang cocok
                        </td>
                        </tr>
                    ) : (
                        paginatedEmployees.map((emp) => (
                        <tr key={emp.id} className="hover:bg-slate-50">
                            <td className="py-3 pr-3">
                            <div className="font-semibold text-slate-800">{emp.fullName}</div>
                            <div className="text-xs text-slate-500">
                                {emp.nip} · {emp.email}
                            </div>
                            </td>
                            <td className="py-3 px-3 text-xs text-slate-600">
                            <div>{emp.department}</div>
                            <div className="text-slate-400">{emp.position}</div>
                            </td>
                            <td className="py-3 px-3 text-xs">
                            <span
                                className={`inline-block px-2 py-0.5 rounded-full font-medium ${
                                emp.isActive
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : 'bg-slate-100 text-slate-500'
                                }`}
                            >
                                {emp.isActive ? 'Aktif' : 'Tidak Aktif'}
                            </span>
                            </td>
                            <td className="py-3 pl-3 text-right space-x-2 whitespace-nowrap">
                            <button
                                type="button"
                                onClick={() => startEditEmployee(emp)}
                                className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
                            >
                                Edit
                            </button>
                            {!emp.isActive && (
                                <button
                                type="button"
                                onClick={() => handleDeleteEmployee(emp)}
                                className="text-xs font-semibold text-red-600 hover:underline cursor-pointer"
                                >
                                Hapus
                                </button>
                            )}
                            </td>
                        </tr>
                        ))
                    )}
                    </tbody>
                </table>
                </div>

                {filteredEmployees.length > 0 && (
                <div className="mt-auto pt-50 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
                    <div>
                    Menampilkan {(safeEmployeePage - 1) * employeePageSize + 1}–
                    {Math.min(safeEmployeePage * employeePageSize, filteredEmployees.length)} dari{' '}
                    {filteredEmployees.length} data
                    </div>
                    <div className="flex items-center gap-2">
                    <button
                        type="button"
                        disabled={safeEmployeePage <= 1}
                        onClick={() => setEmployeeCurrentPage((p) => Math.max(1, p - 1))}
                        className="rounded-lg border border-slate-300 px-3 py-1 font-medium disabled:opacity-40 hover:bg-slate-50 cursor-pointer"
                    >
                        Sebelumnya
                    </button>
                    <span className="font-semibold text-slate-800">
                        Halaman {safeEmployeePage} / {employeeTotalPages}
                    </span>
                    <button
                        type="button"
                        disabled={safeEmployeePage >= employeeTotalPages}
                        onClick={() => setEmployeeCurrentPage((p) => Math.min(employeeTotalPages, p + 1))}
                        className="rounded-lg border border-slate-300 px-3 py-1 font-medium disabled:opacity-40 hover:bg-slate-50 cursor-pointer"
                    >
                        Berikutnya
                    </button>
                    </div>
                </div>
                )}
            </section>
            </div>
        )}
        </div>
    );
    }