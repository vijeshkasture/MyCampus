import {
  CampusEvent,
  PrepTask,
  PendingDeadline,
  UserProfile,
  CampusNotification,
  RegistrationStatus,
  AIParseResult,
  AIStatusResponse,
  DemoUser,
  DemoLoginResponse,
  AIChatMessage,
  AIChatResponse,
} from '../types';
import { isLocalDemoToken, localDemoStore } from './localDemoStore';

const configuredApiBase = import.meta.env.VITE_API_BASE_URL?.trim().replace(/\/+$/, '');
const pointsToLocalhost =
  Boolean(configuredApiBase) &&
  /^https?:\/\/(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?(?:\/|$)/i.test(configuredApiBase!);

if (import.meta.env.PROD && pointsToLocalhost) {
  console.warn('Ignoring VITE_API_BASE_URL pointing to localhost in production; using same-origin API routing.');
}

// In Vite dev, prefer same-origin /api (proxied to 127.0.0.1:8000 in vite.config.ts) when configuredApiBase is localhost
// so localhost, 127.0.0.1, LAN hosts, and dynamic ports work without CORS issues.
const API_BASE = pointsToLocalhost ? '' : configuredApiBase || '';
const TOKEN_KEY = 'mycampus_demo_token';

class BackendUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'BackendUnavailableError';
  }
}

export function getAuthToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function setAuthToken(token: string | null) {
  if (typeof window === 'undefined') return;
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = getAuthToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const url = `${API_BASE}${endpoint}`;
  let response: Response;
  try {
    response = await fetch(url, {
      ...options,
      headers,
    });
  } catch (networkErr) {
    throw new BackendUnavailableError(
      networkErr instanceof Error ? networkErr.message : 'Unable to reach backend API.'
    );
  }

  const contentType = response.headers.get('content-type') || '';
  const isJson = contentType.includes('application/json');

  if (
    response.status === 502 ||
    response.status === 503 ||
    response.status === 504 ||
    (response.status === 500 && !isJson) ||
    (response.status === 404 && (!isJson || endpoint.startsWith('/api/auth/')))
  ) {
    throw new BackendUnavailableError(`Backend endpoint unavailable (${response.status}).`);
  }

  if (!response.ok) {
    let errorDetail = response.statusText;
    try {
      const errJson = await response.json();
      errorDetail = errJson.detail || errJson.message || JSON.stringify(errJson);
    } catch {
      // Non-JSON error response
    }
    throw new Error(errorDetail || `Request failed with status ${response.status}`);
  }

  if (response.status === 204) {
    return {} as T;
  }

  if (!isJson) {
    throw new BackendUnavailableError('Expected JSON from backend API.');
  }

  return response.json() as Promise<T>;
}

async function withDemoFallback<T>(
  remoteCall: () => Promise<T>,
  localCall: (token: string | null) => T
): Promise<T> {
  const token = getAuthToken();
  if (isLocalDemoToken(token)) {
    return localCall(token);
  }
  try {
    return await remoteCall();
  } catch (err) {
    if (err instanceof BackendUnavailableError) {
      return localCall(token);
    }
    throw err;
  }
}

export const api = {
  auth: {
    demoLogin: async (email: string, password: string): Promise<DemoLoginResponse> => {
      try {
        const res = await request<DemoLoginResponse>('/api/auth/demo-login', {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        });
        setAuthToken(res.token);
        return res;
      } catch (err) {
        if (err instanceof BackendUnavailableError) {
          console.info('Backend API unreachable; signing into local demo sandbox mode.');
          const localRes = localDemoStore.demoLogin(email, password);
          setAuthToken(localRes.token);
          return localRes;
        }
        throw err;
      }
    },

    getMe: (): Promise<DemoUser> => {
      return withDemoFallback(
        () => request<DemoUser>('/api/auth/me'),
        (token) => localDemoStore.getMe(token)
      );
    },

    resetDemoData: (): Promise<{ status: string; message: string }> => {
      return withDemoFallback(
        () =>
          request<{ status: string; message: string }>('/api/auth/reset-demo-data', {
            method: 'POST',
          }),
        (token) => localDemoStore.resetDemoData(token)
      );
    },
  },

  events: {
    getAll: (params?: { category?: string; status?: string; search?: string }): Promise<CampusEvent[]> => {
      const query = new URLSearchParams();
      if (params?.category) query.append('category', params.category);
      if (params?.status) query.append('status', params.status);
      if (params?.search) query.append('search', params.search);
      const qs = query.toString() ? `?${query.toString()}` : '';
      return withDemoFallback(
        () => request<CampusEvent[]>(`/api/events${qs}`),
        (token) => localDemoStore.getEvents(token, params)
      );
    },

    getById: (id: string): Promise<CampusEvent> => {
      return withDemoFallback(
        () => request<CampusEvent>(`/api/events/${id}`),
        (token) => localDemoStore.getEventById(token, id)
      );
    },

    create: (eventData: Omit<CampusEvent, 'id'>): Promise<CampusEvent> => {
      return withDemoFallback(
        () =>
          request<CampusEvent>('/api/events', {
            method: 'POST',
            body: JSON.stringify(eventData),
          }),
        (token) => localDemoStore.createEvent(token, eventData)
      );
    },

    update: (id: string, updates: Partial<CampusEvent>): Promise<CampusEvent> => {
      return withDemoFallback(
        () =>
          request<CampusEvent>(`/api/events/${id}`, {
            method: 'PUT',
            body: JSON.stringify(updates),
          }),
        (token) => localDemoStore.updateEvent(token, id, updates)
      );
    },

    updateStatus: (id: string, status: RegistrationStatus): Promise<CampusEvent> => {
      return withDemoFallback(
        () =>
          request<CampusEvent>(`/api/events/${id}/status`, {
            method: 'PATCH',
            body: JSON.stringify({ registrationStatus: status }),
          }),
        (token) => localDemoStore.updateEventStatus(token, id, status)
      );
    },

    delete: (id: string): Promise<void> => {
      return withDemoFallback(
        () =>
          request<void>(`/api/events/${id}`, {
            method: 'DELETE',
          }),
        (token) => localDemoStore.deleteEvent(token, id)
      );
    },
  },

  tasks: {
    getAll: (params?: { eventId?: string; completed?: boolean }): Promise<PrepTask[]> => {
      const query = new URLSearchParams();
      if (params?.eventId) query.append('event_id', params.eventId);
      if (params?.completed !== undefined) query.append('completed', String(params.completed));
      const qs = query.toString() ? `?${query.toString()}` : '';
      return withDemoFallback(
        () => request<PrepTask[]>(`/api/tasks${qs}`),
        (token) => localDemoStore.getTasks(token, params)
      );
    },

    getById: (id: string): Promise<PrepTask> => {
      return withDemoFallback(
        () => request<PrepTask>(`/api/tasks/${id}`),
        (token) => localDemoStore.getTaskById(token, id)
      );
    },

    create: (taskData: Omit<PrepTask, 'id'>): Promise<PrepTask> => {
      return withDemoFallback(
        () =>
          request<PrepTask>('/api/tasks', {
            method: 'POST',
            body: JSON.stringify(taskData),
          }),
        (token) => localDemoStore.createTask(token, taskData)
      );
    },

    update: (id: string, updates: Partial<PrepTask>): Promise<PrepTask> => {
      return withDemoFallback(
        () =>
          request<PrepTask>(`/api/tasks/${id}`, {
            method: 'PUT',
            body: JSON.stringify(updates),
          }),
        (token) => localDemoStore.updateTask(token, id, updates)
      );
    },

    toggle: (id: string): Promise<PrepTask> => {
      return withDemoFallback(
        () =>
          request<PrepTask>(`/api/tasks/${id}/toggle`, {
            method: 'POST',
          }),
        (token) => localDemoStore.toggleTask(token, id)
      );
    },

    delete: (id: string): Promise<void> => {
      return withDemoFallback(
        () =>
          request<void>(`/api/tasks/${id}`, {
            method: 'DELETE',
          }),
        (token) => localDemoStore.deleteTask(token, id)
      );
    },
  },

  deadlines: {
    getAll: (): Promise<PendingDeadline[]> => {
      return withDemoFallback(
        () => request<PendingDeadline[]>('/api/deadlines'),
        (token) => localDemoStore.getDeadlines(token)
      );
    },
  },

  user: {
    getProfile: (): Promise<UserProfile> => {
      return withDemoFallback(
        () => request<UserProfile>('/api/user/profile'),
        (token) => localDemoStore.getProfile(token)
      );
    },

    updateProfile: (updates: Partial<UserProfile>): Promise<UserProfile> => {
      return withDemoFallback(
        () =>
          request<UserProfile>('/api/user/profile', {
            method: 'PATCH',
            body: JSON.stringify(updates),
          }),
        (token) => localDemoStore.updateProfile(token, updates)
      );
    },
  },

  preferences: {
    get: (): Promise<any> => {
      return withDemoFallback(
        () => request<any>('/api/preferences'),
        (token) => localDemoStore.getPreferences(token)
      );
    },

    update: (updates: any): Promise<any> => {
      return withDemoFallback(
        () =>
          request<any>('/api/preferences', {
            method: 'PUT',
            body: JSON.stringify(updates),
          }),
        (token) => localDemoStore.updatePreferences(token, updates)
      );
    },
  },

  notifications: {
    getAll: (): Promise<CampusNotification[]> => {
      return withDemoFallback(
        () => request<CampusNotification[]>('/api/notifications'),
        (token) => localDemoStore.getNotifications(token)
      );
    },

    markAsRead: (id: string): Promise<void> => {
      return withDemoFallback(
        () =>
          request<void>(`/api/notifications/${id}/read`, {
            method: 'POST',
          }),
        (token) => localDemoStore.markNotificationAsRead(token, id)
      );
    },

    markAllAsRead: (): Promise<void> => {
      return withDemoFallback(
        () =>
          request<void>('/api/notifications/read-all', {
            method: 'POST',
          }),
        (token) => localDemoStore.markAllNotificationsAsRead(token)
      );
    },
  },

  ai: {
    getStatus: (): Promise<AIStatusResponse> => {
      return request<AIStatusResponse>('/api/ai/status');
    },

    parseAnnouncement: (text: string): Promise<AIParseResult> => {
      return request<AIParseResult>('/api/ai/parse-event', {
        method: 'POST',
        body: JSON.stringify({ announcementText: text }),
      });
    },

    parseImage: (imageUrl: string, imageName?: string): Promise<AIParseResult> => {
      return request<AIParseResult>('/api/ai/parse-image', {
        method: 'POST',
        body: JSON.stringify({ imageUrl, imageName }),
      });
    },

    chatAssistant: (messages: AIChatMessage[], context?: Record<string, any>): Promise<AIChatResponse> => {
      return request<AIChatResponse>('/api/ai/assistant-chat', {
        method: 'POST',
        body: JSON.stringify({ messages, context }),
      });
    },
  },
};
