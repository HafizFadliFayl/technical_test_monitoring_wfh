import { useEffect, useState, type FormEvent } from 'react';
import {
  API_URL,
  api,
  clearAuthSession,
  getStoredUser,
  getToken,
  setAuthSession,
  type AttendanceItem,
  type AuthUser,
  type EmployeeItem,
} from './services/api';

function formatDateTime(value: string | Date) {
  const date = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return '-';
  return date.toLocaleString('id-ID', {
    dateStyle: 'full',
    timeStyle: 'medium',
  });
}

function formatTimeOnly(value?: string | null) {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return date.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function formatWorkDuration(startValue?: string | null, endValue?: string | null) {
  if (!startValue || !endValue) return 'Sedang berjalan';
  const start = new Date(startValue).getTime();
  const end = new Date(endValue).getTime();
  if (Number.isNaN(start) || Number.isNaN(end) || end < start) return '-';

  const totalMinutes = Math.floor((end - start) / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${hours} jam ${minutes} menit`;
}

export function App() {
  const [user, setUser] = useState<AuthUser | null>(() => {
    return getToken() ? getStoredUser() : null;
  });

  // --- Login State ---
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  // --- Navigation Tabs ---
  const [activeTab, setActiveTab] = useState<'wfh' | 'monitoring' | 'employees'>('wfh');

  // --- WFH Attendance State (Employee) ---
  const [now, setNow] = useState<Date>(() => new Date());
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string>('');
  const [notes, setNotes] = useState('');
  const [submittingWfh, setSubmittingWfh] = useState(false);
  const [completingId, setCompletingId] = useState<number | null>(null);
  const [myAttendances, setMyAttendances] = useState<AttendanceItem[]>([]);

  // --- HRD Monitoring (View-Only) State ---
  const [monitoringList, setMonitoringList] = useState<AttendanceItem[]>([]);
  const [selectedPhotoUrl, setSelectedPhotoUrl] = useState<string>('');
  const [monitoringSearch, setMonitoringSearch] = useState('');

  // --- HRD Master Employees State ---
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

  // --- Shared Feedback ---
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null,
  );

  // Jam berjalan real-time untuk capture absensi WFH
  useEffect(() => {
    const timer = setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Bersihkan object URL preview foto
  useEffect(() => {
    if (!photoFile) {
      setPhotoPreview('');
      return;
    }
    const url = URL.createObjectURL(photoFile);
    setPhotoPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photoFile]);

  // Atur tab default sesuai role setelah login
  useEffect(() => {
    if (!user) return;
    if (user.role === 'HRD') {
      setActiveTab('monitoring');
    } else {
      setActiveTab('wfh');
    }
  }, [user]);

  async function loadMyAttendances() {
    try {
      const data = await api.getMyAttendances();
      setMyAttendances(data);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal memuat riwayat absensi',
      });
    }
  }

  async function loadMonitoring() {
    try {
      const data = await api.getMonitoringAttendances();
      setMonitoringList(data);
    } catch (err) {
      setFeedback({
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
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal memuat data karyawan',
      });
    }
  }

  useEffect(() => {
    if (!user) return;
    setFeedback(null);
    if (user.role === 'EMPLOYEE') {
      loadMyAttendances();
    } else if (user.role === 'HRD') {
      loadMonitoring();
      loadEmployees();
    }
  }, [user]);

  const todayDateStr = now.toLocaleDateString('id-ID');
  const hasAttendedToday = myAttendances.some(
    (item) => new Date(item.attendanceTime).toLocaleDateString('id-ID') === todayDateStr,
  );

  const filteredMonitoringList = monitoringList.filter((row) => {
    const q = monitoringSearch.trim().toLowerCase();
    if (!q) return true;
    const name = (row.employee?.fullName ?? '').toLowerCase();
    const nip = (row.employee?.nip ?? '').toLowerCase();
    const dept = (row.employee?.department ?? '').toLowerCase();
    return name.includes(q) || nip.includes(q) || dept.includes(q);
  });

  const filteredEmployees = employees.filter((emp) => {
    if (statusFilter === 'ACTIVE' && !emp.isActive) return false;
    if (statusFilter === 'INACTIVE' && emp.isActive) return false;

    const q = employeeSearch.trim().toLowerCase();
    if (!q) return true;
    return emp.fullName.toLowerCase().includes(q) || emp.nip.toLowerCase().includes(q);
  });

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

    // BOM \uFEFF agar Excel membaca UTF-8 & delimiter titik koma dengan rapi
    const blob = new Blob(['\uFEFF' + csvContent], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const today = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = `rekap-absensi-wfh-${today}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);
    try {
      const res = await api.login(email, password);
      setAuthSession(res.accessToken, res.user);
      setUser(res.user);
      setEmail('');
      setPassword('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Login gagal');
    } finally {
      setAuthLoading(false);
    }
  }

  function handleLogout() {
    clearAuthSession();
    setUser(null);
    setMyAttendances([]);
    setMonitoringList([]);
    setEmployees([]);
    setFeedback(null);
  }

  async function handleWfhSubmit(e: FormEvent) {
    e.preventDefault();
    setFeedback(null);

    if (hasAttendedToday) {
      setFeedback({
        type: 'error',
        text: 'Anda sudah melakukan absensi WFH hari ini. Maksimal 1x absensi per hari.',
      });
      return;
    }

    if (!photoFile) {
      setFeedback({ type: 'error', text: 'Silakan pilih foto bukti WFH terlebih dahulu.' });
      return;
    }

    setSubmittingWfh(true);
    try {
      const captured = new Date();
      const formData = new FormData();
      formData.append('attendanceTime', captured.toISOString());
      formData.append('photo', photoFile);
      if (notes.trim()) {
        formData.append('notes', notes.trim());
      }

      await api.submitWfhAttendance(formData);
      setPhotoFile(null);
      setNotes('');
      setFeedback({
        type: 'success',
        text: `Absensi WFH berhasil dicatat pada ${formatDateTime(captured)}.`,
      });
      await loadMyAttendances();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal mengirim absensi WFH',
      });
    } finally {
      setSubmittingWfh(false);
    }
  }

  async function handleCompleteWork(attendanceId: number) {
    setFeedback(null);
    setCompletingId(attendanceId);
    try {
      const updated = await api.completeWfhAttendance(attendanceId);
      setFeedback({
        type: 'success',
        text: `Pekerjaan diselesaikan pada ${formatDateTime(updated.checkOutTime ?? new Date())}.`,
      });
      await loadMyAttendances();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal menyelesaikan pekerjaan',
      });
    } finally {
      setCompletingId(null);
    }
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
    setFeedback(null);
  }

  async function handleDeleteEmployee(emp: EmployeeItem) {
    if (emp.isActive) return;
    const confirmed = window.confirm(
      `Yakin ingin menghapus data karyawan nonaktif "${emp.fullName}" (${emp.nip})?`,
    );
    if (!confirmed) return;

    setFeedback(null);
    try {
      await api.deleteEmployee(emp.id);
      if (editingEmployeeId === emp.id) {
        resetEmployeeForm();
      }
      setFeedback({ type: 'success', text: `Karyawan "${emp.fullName}" berhasil dihapus.` });
      await loadEmployees();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal menghapus data karyawan',
      });
    }
  }

  async function handleSaveEmployee(e: FormEvent) {
    e.preventDefault();
    setFeedback(null);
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
        setFeedback({ type: 'success', text: 'Data karyawan berhasil diperbarui.' });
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
        setFeedback({ type: 'success', text: 'Karyawan baru berhasil ditambahkan.' });
      }
      resetEmployeeForm();
      await loadEmployees();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal menyimpan data karyawan',
      });
    } finally {
      setSavingEmployee(false);
    }
  }

  // --- Halaman Login ---
  if (!user) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-sm border border-slate-200 p-6 sm:p-8">
          <div className="mb-6">
            <span className="inline-block text-xs font-semibold uppercase tracking-wider px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 mb-2">
              WFH & Employee Monitoring
            </span>
            <h1 className="text-2xl font-bold text-slate-900">Masuk ke Sistem</h1>
            <p className="text-sm text-slate-500 mt-1">
              Gunakan akun karyawan untuk absensi WFH atau akun HRD untuk monitoring.
            </p>
          </div>

          {authError && (
            <div className="mb-4 rounded-lg bg-red-50 border border-red-200 px-3.5 py-2.5 text-sm text-red-700">
              {authError}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@dexa.test"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <button
              type="submit"
              disabled={authLoading}
              className="w-full rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-medium py-2.5 mt-5 text-sm transition cursor-pointer"
            >
              {authLoading ? 'Memproses...' : 'Login'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // --- Halaman Utama Setelah Login ---
  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      {/* Topbar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="font-bold text-base sm:text-lg text-blue-700 truncate">
              WFH Attendance & Monitoring
            </span>
            <span className="hidden sm:inline-block text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
              {user.role}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right hidden md:block">
              <div className="text-sm font-medium text-slate-800">{user.fullName}</div>
              <div className="text-xs text-slate-500">
                {user.nip} · {user.department}
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-lg border border-slate-300 hover:bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition cursor-pointer"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Navigasi sesuai Role */}
        {user.role === 'HRD' && (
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
        )}

        {/* Alert Feedback */}
        {feedback && (
          <div
            className={`rounded-xl px-4 py-3 text-sm border flex items-center justify-between ${
              feedback.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-red-50 border-red-200 text-red-800'
            }`}
          >
            <span>{feedback.text}</span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="text-xs font-semibold underline ml-4 cursor-pointer"
            >
              Tutup
            </button>
          </div>
        )}

        {/* --- KONTEN KARYAWAN: ABSENSI WFH --- */}
        {user.role === 'EMPLOYEE' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Form Absensi WFH */}
            <section className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm h-fit">
              <h2 className="text-lg font-bold text-slate-900 mb-1">Absensi WFH</h2>
              <p className="text-xs text-slate-500 mb-4">
                Tanggal & waktu otomatis ditangkap saat submit, lalu upload foto bukti bekerja di rumah.
              </p>

              <div className="rounded-xl bg-blue-50 border border-blue-100 p-3.5 mb-4">
                <div className="text-xs font-medium text-blue-700">Waktu Tercapture Saat Ini</div>
                <div className="text-sm font-bold text-blue-950 mt-0.5">{formatDateTime(now)}</div>
              </div>

              {hasAttendedToday && (
                <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 mb-4 text-xs text-amber-800">
                  Anda sudah melakukan absensi WFH hari ini (maksimal 1x per hari). Silakan tekan
                  tombol <strong>Selesaikan Pekerjaan</strong> di panel riwayat saat jam kerja
                  selesai.
                </div>
              )}

              <form onSubmit={handleWfhSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Foto Bukti WFH (JPG, PNG, WEBP · Maks 5MB)
                  </label>
                  <input
                    type="file"
                    disabled={hasAttendedToday}
                    accept="image/jpeg,image/jpg,image/png,image/webp"
                    onChange={(e) => {
                      const file = e.target.files?.[0] ?? null;
                      setPhotoFile(file);
                    }}
                    className="block w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 disabled:opacity-50 cursor-pointer"
                  />
                </div>

                {photoPreview && (
                  <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-50">
                    <img
                      src={photoPreview}
                      alt="Preview bukti WFH"
                      className="w-full h-48 object-cover"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Catatan Pekerjaan (Opsional)
                  </label>
                  <textarea
                    rows={2}
                    disabled={hasAttendedToday}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Contoh: Mengerjakan laporan / development modul..."
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submittingWfh || hasAttendedToday}
                  className="w-full rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-medium py-2.5 text-sm transition cursor-pointer"
                >
                  {hasAttendedToday
                    ? 'Sudah Absen Hari Ini'
                    : submittingWfh
                      ? 'Mengirim Absensi...'
                      : 'Submit Absensi WFH'}
                </button>
              </form>
            </section>

            {/* Riwayat Absensi Saya */}
            <section className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold text-slate-900">Riwayat Absensi Saya</h2>
                <button
                  type="button"
                  onClick={loadMyAttendances}
                  className="text-xs font-medium text-blue-600 hover:underline cursor-pointer"
                >
                  Refresh
                </button>
              </div>

              {myAttendances.length === 0 ? (
                <p className="text-sm text-slate-500 py-8 text-center">
                  Belum ada catatan absensi WFH.
                </p>
              ) : (
                <div className="space-y-3">
                  {myAttendances.map((item) => {
                    const isCompleted = Boolean(item.checkOutTime);
                    return (
                      <div
                        key={item.id}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-3 rounded-xl border border-slate-200 hover:bg-slate-50"
                      >
                        <div className="flex items-center gap-4 min-w-0">
                          <img
                            src={`${API_URL}${item.photoUrl}`}
                            alt="Bukti WFH"
                            className="w-16 h-16 rounded-lg object-cover border border-slate-200 shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-slate-800">
                              {formatDateTime(item.attendanceTime)}
                            </div>
                            <div className="text-xs text-slate-600 mt-0.5">
                              Masuk:{' '}
                              <span className="font-medium">
                                {formatTimeOnly(item.attendanceTime)}
                              </span>{' '}
                              · Keluar:{' '}
                              <span className="font-medium">
                                {isCompleted ? formatTimeOnly(item.checkOutTime) : 'Belum selesai'}
                              </span>
                              {isCompleted && (
                                <span className="text-emerald-700 font-medium">
                                  {' '}
                                  ({formatWorkDuration(item.attendanceTime, item.checkOutTime)})
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-slate-500 truncate mt-0.5">
                              {item.notes || 'Tanpa catatan'}
                            </div>
                          </div>
                        </div>

                        <div className="shrink-0 self-end sm:self-center">
                          {isCompleted ? (
                            <span className="inline-block px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700">
                              Selesai
                            </span>
                          ) : (
                            <button
                              type="button"
                              disabled={completingId === item.id}
                              onClick={() => handleCompleteWork(item.id)}
                              className="rounded-lg bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white px-3 py-1.5 text-xs font-medium transition cursor-pointer"
                            >
                              {completingId === item.id ? 'Menyimpan...' : 'Selesaikan Pekerjaan'}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}

        {/* --- KONTEN HRD: MONITORING ABSENSI (VIEW-ONLY) --- */}
        {user.role === 'HRD' && activeTab === 'monitoring' && (
          <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Monitoring Absensi Karyawan</h2>
                <p className="text-xs text-slate-500">
                  Mode view-only: memantau jam masuk, jam keluar, total jam kerja, dan foto bukti WFH.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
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
                  {filteredMonitoringList.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-500">
                        Belum ada data absensi masuk.
                      </td>
                    </tr>
                  ) : (
                    filteredMonitoringList.map((row) => {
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
                              onClick={() => setSelectedPhotoUrl(fullImageUrl)}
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
          </section>
        )}

        {/* --- KONTEN HRD: DATA MASTER KARYAWAN (TAMBAH, UPDATE & HAPUS NONAKTIF) --- */}
        {user.role === 'HRD' && activeTab === 'employees' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Form Tambah / Update Karyawan */}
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

            {/* Tabel Data Master Karyawan */}
            <section className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                <h2 className="text-lg font-bold text-slate-900">Daftar Karyawan</h2>

                <div className="flex flex-wrap items-center gap-2">
                  {/* Filter Dropdown 3 Pilihan: Semua, Aktif, Tidak Aktif */}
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

                  {/* Search Bar Nama & NIP/NPM */}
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
                    {filteredEmployees.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="py-8 text-center text-sm text-slate-500">
                          Tidak ada data karyawan yang cocok
                        </td>
                      </tr>
                    ) : (
                      filteredEmployees.map((emp) => (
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
            </section>
          </div>
        )}
      </main>

      {/* Modal Preview Foto Bukti WFH */}
      {selectedPhotoUrl && (
        <div
          onClick={() => setSelectedPhotoUrl('')}
          className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-2xl w-full overflow-hidden shadow-xl"
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200">
              <span className="text-sm font-semibold text-slate-800">Foto Bukti WFH</span>
              <button
                type="button"
                onClick={() => setSelectedPhotoUrl('')}
                className="text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                Tutup
              </button>
            </div>
            <img
              src={selectedPhotoUrl}
              alt="Detail bukti WFH"
              className="w-full max-h-[75vh] object-contain bg-slate-950"
            />
          </div>
        </div>
      )}
    </div>
  );
}

