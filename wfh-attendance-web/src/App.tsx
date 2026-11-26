import { useState, type FormEvent } from 'react';
import { EmployeeView } from './components/EmployeeView';
import { HrdView } from './components/HrdView';
import {
api,
clearAuthSession,
getStoredUser,
getToken,
setAuthSession,
type AuthUser,
} from './services/api';

export function App() {
const [user, setUser] = useState<AuthUser | null>(() => {
return getToken() ? getStoredUser() : null;
});

// --- Login State ---
const [email, setEmail] = useState('');
const [password, setPassword] = useState('');
const [authLoading, setAuthLoading] = useState(false);
const [authError, setAuthError] = useState('');

// --- Shared UI State ---
const [selectedPhotoUrl, setSelectedPhotoUrl] = useState<string>('');
const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
null,
);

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
    setFeedback(null);
} catch (err) {
    setAuthError(err instanceof Error ? err.message : 'Login gagal');
} finally {
    setAuthLoading(false);
}
}

function handleLogout() {
clearAuthSession();
setUser(null);
setSelectedPhotoUrl('');
setFeedback(null);
}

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

return (
<div className="min-h-screen bg-slate-100 text-slate-900">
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

    {user.role === 'EMPLOYEE' ? (
        <EmployeeView onFeedback={setFeedback} />
    ) : (
        <HrdView onFeedback={setFeedback} onPreviewPhoto={setSelectedPhotoUrl} />
    )}
    </main>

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

export default App;