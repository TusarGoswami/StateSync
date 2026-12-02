import { create } from 'zustand';
import { apiRequest } from '../lib/api';
import { idbDelete, idbGet, idbSet } from '../lib/idb';
import type { User, UserRole } from '../types';

interface AuthState {
  token: string | null;
  user: User | null;
  deviceId: string;
  deviceName: string;
  hydrated: boolean;
  loading: boolean;
  error: string | null;
  hydrate: () => Promise<void>;
  login: (email: string, password: string, deviceName?: string) => Promise<void>;
  register: (
    email: string,
    password: string,
    name: string,
    deviceName?: string,
    role?: UserRole
  ) => Promise<void>;
  switchRole: (role: UserRole) => Promise<void>;
  logout: () => Promise<void>;
  clearError: () => void;
}

function detectDeviceName(): string {
  const ua = navigator.userAgent;
  if (ua.includes('Windows')) return 'Windows Desktop';
  if (ua.includes('Mac')) return 'MacBook';
  if (ua.includes('iPad') || ua.includes('Tablet')) return 'Tablet';
  if (ua.includes('Android') || ua.includes('iPhone')) return 'Mobile Device';
  return 'Web Browser';
}

export const useAuthStore = create<AuthState>((set, get) => ({
  token: null,
  user: null,
  deviceId: '',
  deviceName: detectDeviceName(),
  hydrated: false,
  loading: false,
  error: null,

  hydrate: async () => {
    try {
      let deviceId = await idbGet<string>('deviceId');
      if (!deviceId) {
        deviceId = crypto.randomUUID();
        await idbSet('deviceId', deviceId);
      }
      const savedDeviceName = (await idbGet<string>('deviceName')) ?? detectDeviceName();
      const token = (await idbGet<string>('token')) ?? null;
      const cachedUser = (await idbGet<User>('user')) ?? null;

      set({
        deviceId,
        deviceName: savedDeviceName,
        token,
        user: cachedUser,
        hydrated: true,
      });

      if (token) {
        try {
          const res = await apiRequest<{ user: User }>('/api/auth/me', { token });
          await idbSet('user', res.user);
          set({ user: res.user });
        } catch {
          // Offline or token invalid; keep cachedUser if offline, clear only on 401
        }
      }
    } catch {
      set({ hydrated: true });
    }
  },

  login: async (email, password, customDeviceName) => {
    set({ loading: true, error: null });
    try {
      const deviceId = get().deviceId || crypto.randomUUID();
      const deviceName = customDeviceName?.trim() || get().deviceName || detectDeviceName();
      const res = await apiRequest<{
        token: string;
        user: User;
        device: { deviceId: string; name: string };
      }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password, deviceId, deviceName }),
      });

      await idbSet('token', res.token);
      await idbSet('user', res.user);
      await idbSet('deviceId', res.device.deviceId);
      await idbSet('deviceName', res.device.name);

      set({
        token: res.token,
        user: res.user,
        deviceId: res.device.deviceId,
        deviceName: res.device.name,
        loading: false,
      });
    } catch (err) {
      set({ loading: false, error: (err as Error).message });
      throw err;
    }
  },

  register: async (email, password, name, customDeviceName, role) => {
    set({ loading: true, error: null });
    try {
      const deviceId = get().deviceId || crypto.randomUUID();
      const deviceName = customDeviceName?.trim() || get().deviceName || detectDeviceName();
      const res = await apiRequest<{
        token: string;
        user: User;
        device: { deviceId: string; name: string };
      }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ email, password, name, deviceId, deviceName, role }),
      });

      await idbSet('token', res.token);
      await idbSet('user', res.user);
      await idbSet('deviceId', res.device.deviceId);
      await idbSet('deviceName', res.device.name);

      set({
        token: res.token,
        user: res.user,
        deviceId: res.device.deviceId,
        deviceName: res.device.name,
        loading: false,
      });
    } catch (err) {
      set({ loading: false, error: (err as Error).message });
      throw err;
    }
  },

  logout: async () => {
    await idbDelete('token');
    await idbDelete('user');
    set({ token: null, user: null, error: null });
  },

  switchRole: async (role) => {
    const token = get().token;
    if (!token) return;
    const res = await apiRequest<{ token: string; user: User }>('/api/auth/role', {
      method: 'PATCH',
      token,
      body: JSON.stringify({ role }),
    });
    await idbSet('token', res.token);
    await idbSet('user', res.user);
    set({ token: res.token, user: res.user });
  },

  clearError: () => set({ error: null }),
}));
