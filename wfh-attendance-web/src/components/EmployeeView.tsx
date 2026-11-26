    import { useEffect, useState, type FormEvent } from 'react';
    import { API_URL, api, type AttendanceItem } from '../services/api';
    import {
    formatDateTime,
    formatTimeOnly,
    formatWorkDuration,
    } from '../utils/attendanceFormat';

    interface EmployeeViewProps {
    onFeedback: (feedback: { type: 'success' | 'error'; text: string } | null) => void;
    }

    export function EmployeeView({ onFeedback }: EmployeeViewProps) {
    const [now, setNow] = useState<Date>(() => new Date());
    const [photoFile, setPhotoFile] = useState<File | null>(null);
    const [photoPreview, setPhotoPreview] = useState<string>('');
    const [notes, setNotes] = useState('');
    const [submittingWfh, setSubmittingWfh] = useState(false);
    const [completingId, setCompletingId] = useState<number | null>(null);
    const [myAttendances, setMyAttendances] = useState<AttendanceItem[]>([]);

    useEffect(() => {
        const timer = setInterval(() => {
        setNow(new Date());
        }, 1000);
        return () => clearInterval(timer);
    }, []);

    useEffect(() => {
        if (!photoFile) {
        setPhotoPreview('');
        return;
        }
        const url = URL.createObjectURL(photoFile);
        setPhotoPreview(url);
        return () => URL.revokeObjectURL(url);
    }, [photoFile]);

    async function loadMyAttendances() {
        try {
        const data = await api.getMyAttendances();
        setMyAttendances(data);
        } catch (err) {
        onFeedback({
            type: 'error',
            text: err instanceof Error ? err.message : 'Gagal memuat riwayat absensi',
        });
        }
    }

    useEffect(() => {
        loadMyAttendances();
    }, []);

    // Batasi maksimal 1x absen WFH pada tanggal yang sama
    const todayDateStr = now.toLocaleDateString('id-ID');
    const hasAttendedToday = myAttendances.some(
        (item) => new Date(item.attendanceTime).toLocaleDateString('id-ID') === todayDateStr,
    );

    async function handleWfhSubmit(e: FormEvent) {
        e.preventDefault();
        onFeedback(null);

        if (hasAttendedToday) {
        onFeedback({
            type: 'error',
            text: 'Anda sudah melakukan absensi WFH hari ini. Maksimal 1x absensi per hari.',
        });
        return;
        }

        if (!photoFile) {
        onFeedback({ type: 'error', text: 'Silakan pilih foto bukti WFH terlebih dahulu.' });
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
        onFeedback({
            type: 'success',
            text: `Absensi WFH berhasil dicatat pada ${formatDateTime(captured)}.`,
        });
        await loadMyAttendances();
        } catch (err) {
        onFeedback({
            type: 'error',
            text: err instanceof Error ? err.message : 'Gagal mengirim absensi WFH',
        });
        } finally {
        setSubmittingWfh(false);
        }
    }

    async function handleCompleteWork(attendanceId: number) {
        onFeedback(null);
        setCompletingId(attendanceId);
        try {
        const updated = await api.completeWfhAttendance(attendanceId);
        onFeedback({
            type: 'success',
            text: `Pekerjaan diselesaikan pada ${formatDateTime(updated.checkOutTime ?? new Date())}.`,
        });
        await loadMyAttendances();
        } catch (err) {
        onFeedback({
            type: 'error',
            text: err instanceof Error ? err.message : 'Gagal menyelesaikan pekerjaan',
        });
        } finally {
        setCompletingId(null);
        }
    }

    return (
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
                Anda sudah melakukan absensi WFH hari ini (maksimal 1x per hari). Silakan tekan tombol{' '}
                <strong>Selesaikan Pekerjaan</strong> di panel riwayat saat jam kerja selesai.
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
    );
    }