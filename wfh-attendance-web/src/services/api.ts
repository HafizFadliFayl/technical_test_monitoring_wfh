export const API_URL = 'http://localhost:3000';

export interface AuthUser {
  id: number;
  nip: string;
  fullName: string;
  email: string;
  position: string;
  department: string;
  role: 'EMPLOYEE' | 'HRD';
  isActive: boolean;
}

export interface EmployeeItem {
  id: number;
  nip: string;
  fullName: string;
  email: string;
  position: string;
  department: string;
  role: 'EMPLOYEE' | 'HRD';
  isActive: boolean;
}

export interface AttendanceItem {
  id: number;
  employeeId: number;
  attendanceTime: string;
  checkOutTime?: string | null;
  photoUrl: string;
  notes?: string | null;
  createdAt: string;
  employee?: {
    id: number;
    nip: string;
    fullName: string;
    email: string;
    position: string;
    department: string;
  };
}

export function getToken(): string | null {
  return localStorage.getItem('wfh_token');
}

export function setAuthSession(token: string, user: AuthUser) {
  localStorage.setItem('wfh_token', token);
  localStorage.setItem('wfh_user', JSON.stringify(user));
}

export function getStoredUser(): AuthUser | null {
  const raw = localStorage.getItem('wfh_user');
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
}

export function clearAuthSession() {
  localStorage.removeItem('wfh_token');
  localStorage.removeItem('wfh_user');
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers = new Headers(options.headers);

  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  // Jangan set Content-Type manual jika body berupa FormData (upload foto)
  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = Array.isArray(data?.message)
      ? data.message.join(', ')
      : data?.message || 'Terjadi kesalahan pada server';
    throw new Error(message);
  }

  return data as T;
}

export const api = {
  login: (email: string, password: string) =>
    request<{ accessToken: string; user: AuthUser }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  getEmployees: () => request<EmployeeItem[]>('/employees'),

  createEmployee: (payload: {
    nip: string;
    fullName: string;
    email: string;
    password: string;
    position: string;
    department: string;
    role: 'EMPLOYEE' | 'HRD';
    isActive: boolean;
  }) =>
    request<EmployeeItem>('/employees', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateEmployee: (
    id: number,
    payload: Partial<{
      nip: string;
      fullName: string;
      email: string;
      password: string;
      position: string;
      department: string;
      role: 'EMPLOYEE' | 'HRD';
      isActive: boolean;
    }>,
  ) =>
    request<EmployeeItem>(`/employees/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

    deleteEmployee: (id: number) =>
    request<{ message: string; id: number }>(`/employees/${id}`, {
      method: 'DELETE',
    }),

  submitWfhAttendance: (formData: FormData) =>
    request<AttendanceItem>('/attendances/wfh', {
      method: 'POST',
      body: formData,
    }),

    completeWfhAttendance: (id: number) =>
    request<AttendanceItem>(`/attendances/${id}/complete`, {
      method: 'PATCH',
    }),

  getMyAttendances: () => request<AttendanceItem[]>('/attendances/my'),

  getMonitoringAttendances: () =>
    request<AttendanceItem[]>('/attendances/monitoring'),
};