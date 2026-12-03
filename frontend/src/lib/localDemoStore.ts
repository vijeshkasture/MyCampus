import {
  CampusEvent,
  CampusNotification,
  DemoLoginResponse,
  DemoUser,
  PendingDeadline,
  PrepTask,
  RegistrationStatus,
  UserProfile,
} from '../types';
import {
  mockEvents,
  mockNotifications,
  mockPendingDeadlines,
  mockPrepTasks,
} from '../data/mockData';

const LOCAL_TOKEN_PREFIX = 'local_demo_v1.';
const STORAGE_PREFIX = 'mycampus_local_sandbox_';

interface DemoAccountRecord extends DemoUser {
  password: string;
}

const DEMO_ACCOUNTS: Record<string, DemoAccountRecord> = {
  'demo1@mycampus.demo': {
    id: 'demo_user_1',
    email: 'demo1@mycampus.demo',
    password: 'demo123',
    name: 'Jordan Lee',
    role: 'explorer',
    role_title: 'Campus Explorer',
    department: 'Computer Science & Interactive Media',
    student_id: 'EXP-2026-1042',
    year_of_study: '2nd Year (Sophomore)',
    avatar_url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200',
    is_admin: false,
  },
  'demo2@mycampus.demo': {
    id: 'demo_user_2',
    email: 'demo2@mycampus.demo',
    password: 'demo123',
    name: 'Maya Patel',
    role: 'organizer',
    role_title: 'Event Organizer (ACM Vice Chair)',
    department: 'Software Systems & Management',
    student_id: 'ORG-2026-4481',
    year_of_study: '3rd Year (Junior)',
    avatar_url: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=200',
    is_admin: false,
  },
  'demo3@mycampus.demo': {
    id: 'demo_user_3',
    email: 'demo3@mycampus.demo',
    password: 'demo123',
    name: 'Devon Brooks',
    role: 'ai_tester',
    role_title: 'AI Feature Tester',
    department: 'Artificial Intelligence & Data Systems',
    student_id: 'AI-2026-9901',
    year_of_study: '4th Year (Senior)',
    avatar_url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=200',
    is_admin: false,
  },
};

interface SandboxState {
  events: CampusEvent[];
  tasks: PrepTask[];
  notifications: CampusNotification[];
  profile: UserProfile;
  theme: string;
  customAccent: string | null;
}

function buildInitialState(account: DemoUser): SandboxState {
  const baseEvents = mockEvents.map((e) => ({ ...e }));
  const baseTasks = mockPrepTasks.map((t) => ({ ...t }));
  const baseNotifs = mockNotifications.map((n) => ({ ...n }));

  if (account.role === 'organizer') {
    baseEvents[0] = {
      ...baseEvents[0],
      title: 'DevSprint Collegiate Builder Summit 2026',
      organizer: 'ACM Student Chapter (Organizer View)',
      registrationStatus: 'registered',
    };
  } else if (account.role === 'ai_tester') {
    baseEvents[0] = {
      ...baseEvents[0],
      title: 'Autonomous Robotics & AI Expo 2026 (OCR Imported)',
      organizer: 'Robotics Engineering Society',
      registrationStatus: 'registered',
    };
  }

  return {
    events: baseEvents,
    tasks: baseTasks,
    notifications: baseNotifs,
    profile: {
      id: account.id,
      name: account.name,
      email: account.email,
      studentId: account.student_id,
      department: account.department,
      yearOfStudy: account.year_of_study,
      avatarUrl: account.avatar_url,
      campusName: 'Stanford Center for Technology & Arts',
      interests: ['Hackathon', 'Tech Talk', 'Workshop', 'Career'],
      notificationSettings: {
        emailReminders: true,
        deadlineAlerts: true,
        aiRecommendations: true,
        weeklyDigest: false,
        browserPush: true,
      },
      calendarSync: {
        google: true,
        apple: false,
        outlook: false,
      },
    },
    theme: 'midnight-pulse',
    customAccent: null,
  };
}

function getAccountFromToken(token: string | null): DemoUser | null {
  if (!token || !token.startsWith(LOCAL_TOKEN_PREFIX)) return null;
  const userId = token.slice(LOCAL_TOKEN_PREFIX.length);
  const found = Object.values(DEMO_ACCOUNTS).find((acc) => acc.id === userId);
  if (!found) return null;
  const { password: _password, ...publicUser } = found;
  return publicUser;
}

function loadState(user: DemoUser): SandboxState {
  const key = `${STORAGE_PREFIX}${user.id}`;
  if (typeof window !== 'undefined') {
    const raw = localStorage.getItem(key);
    if (raw) {
      try {
        return JSON.parse(raw) as SandboxState;
      } catch {
        // Fall through to re-seed corrupted local state
      }
    }
  }
  const initial = buildInitialState(user);
  saveState(user.id, initial);
  return initial;
}

function saveState(userId: string, state: SandboxState): void {
  if (typeof window !== 'undefined') {
    localStorage.setItem(`${STORAGE_PREFIX}${userId}`, JSON.stringify(state));
  }
}

function requireActiveUser(token: string | null): DemoUser {
  const user = getAccountFromToken(token);
  if (!user) {
    throw new Error('Authentication required. Please sign in via demo login.');
  }
  return user;
}

export function isLocalDemoToken(token: string | null): boolean {
  return Boolean(token && token.startsWith(LOCAL_TOKEN_PREFIX));
}

export const localDemoStore = {
  demoLogin(email: string, password: string): DemoLoginResponse {
    const emailClean = email.trim().toLowerCase();
    const account = DEMO_ACCOUNTS[emailClean];
    if (!account || account.password !== password.trim()) {
      throw new Error('Invalid demo credentials. Please select one of the three demo accounts.');
    }
    const { password: _password, ...publicUser } = account;
    loadState(publicUser);
    return {
      token: `${LOCAL_TOKEN_PREFIX}${publicUser.id}`,
      token_type: 'bearer',
      expires_in: 24 * 60 * 60,
      user: publicUser,
    };
  },

  getMe(token: string | null): DemoUser {
    return requireActiveUser(token);
  },

  resetDemoData(token: string | null): { status: string; message: string } {
    const active = requireActiveUser(token);
    Object.values(DEMO_ACCOUNTS).forEach((acc) => {
      const { password: _password, ...publicUser } = acc;
      saveState(publicUser.id, buildInitialState(publicUser));
    });
    return {
      status: 'success',
      message: `Demo data restored to initial state (${active.email}).`,
    };
  },

  getEvents(token: string | null, params?: { category?: string; status?: string; search?: string }): CampusEvent[] {
    const user = requireActiveUser(token);
    let items = loadState(user).events;
    if (params?.category && params.category.toLowerCase() !== 'all') {
      items = items.filter((e) => e.category === params.category);
    }
    if (params?.status && params.status.toLowerCase() !== 'all') {
      items = items.filter((e) => e.registrationStatus === params.status);
    }
    if (params?.search) {
      const q = params.search.trim().toLowerCase();
      items = items.filter(
        (e) =>
          e.title.toLowerCase().includes(q) ||
          e.organizer.toLowerCase().includes(q) ||
          e.venue.toLowerCase().includes(q) ||
          e.shortDescription.toLowerCase().includes(q)
      );
    }
    return items.sort((a, b) => a.startDate.localeCompare(b.startDate));
  },

  getEventById(token: string | null, id: string): CampusEvent {
    const user = requireActiveUser(token);
    const found = loadState(user).events.find((e) => e.id === id);
    if (!found) throw new Error(`Event with ID '${id}' not found.`);
    return found;
  },

  createEvent(token: string | null, eventData: Omit<CampusEvent, 'id'>): CampusEvent {
    const user = requireActiveUser(token);
    const state = loadState(user);
    const created: CampusEvent = { ...eventData, id: `evt_${Date.now()}` };
    state.events = [created, ...state.events];
    saveState(user.id, state);
    return created;
  },

  updateEvent(token: string | null, id: string, updates: Partial<CampusEvent>): CampusEvent {
    const user = requireActiveUser(token);
    const state = loadState(user);
    const idx = state.events.findIndex((e) => e.id === id);
    if (idx === -1) throw new Error(`Event with ID '${id}' not found.`);
    state.events[idx] = { ...state.events[idx], ...updates, id };
    saveState(user.id, state);
    return state.events[idx];
  },

  updateEventStatus(token: string | null, id: string, status: RegistrationStatus): CampusEvent {
    return localDemoStore.updateEvent(token, id, { registrationStatus: status });
  },

  deleteEvent(token: string | null, id: string): void {
    const user = requireActiveUser(token);
    const state = loadState(user);
    state.events = state.events.filter((e) => e.id !== id);
    saveState(user.id, state);
  },

  getTasks(token: string | null, params?: { eventId?: string; completed?: boolean }): PrepTask[] {
    const user = requireActiveUser(token);
    let items = loadState(user).tasks;
    if (params?.eventId) {
      items = items.filter((t) => t.eventId === params.eventId);
    }
    if (params?.completed !== undefined) {
      items = items.filter((t) => t.isCompleted === params.completed);
    }
    return items;
  },

  getTaskById(token: string | null, id: string): PrepTask {
    const user = requireActiveUser(token);
    const found = loadState(user).tasks.find((t) => t.id === id);
    if (!found) throw new Error(`Task with ID '${id}' not found.`);
    return found;
  },

  createTask(token: string | null, taskData: Omit<PrepTask, 'id'>): PrepTask {
    const user = requireActiveUser(token);
    const state = loadState(user);
    const created: PrepTask = { ...taskData, id: `tsk_${Date.now()}` };
    state.tasks = [created, ...state.tasks];
    saveState(user.id, state);
    return created;
  },

  updateTask(token: string | null, id: string, updates: Partial<PrepTask>): PrepTask {
    const user = requireActiveUser(token);
    const state = loadState(user);
    const idx = state.tasks.findIndex((t) => t.id === id);
    if (idx === -1) throw new Error(`Task with ID '${id}' not found.`);
    state.tasks[idx] = { ...state.tasks[idx], ...updates, id };
    saveState(user.id, state);
    return state.tasks[idx];
  },

  toggleTask(token: string | null, id: string): PrepTask {
    const user = requireActiveUser(token);
    const state = loadState(user);
    const idx = state.tasks.findIndex((t) => t.id === id);
    if (idx === -1) throw new Error(`Task with ID '${id}' not found.`);
    state.tasks[idx] = { ...state.tasks[idx], isCompleted: !state.tasks[idx].isCompleted };
    saveState(user.id, state);
    return state.tasks[idx];
  },

  deleteTask(token: string | null, id: string): void {
    const user = requireActiveUser(token);
    const state = loadState(user);
    state.tasks = state.tasks.filter((t) => t.id !== id);
    saveState(user.id, state);
  },

  getDeadlines(token: string | null): PendingDeadline[] {
    const user = requireActiveUser(token);
    const state = loadState(user);
    if (state.events.length === 0) return mockPendingDeadlines;
    return state.events
      .filter((e) => Boolean(e.registrationDeadline))
      .map((e) => ({
        id: `dl_${e.id}`,
        eventId: e.id,
        eventTitle: e.title,
        category: e.category,
        title: `Registration closes for ${e.title}`,
        deadlineDate: e.registrationDeadline,
        deadlineTime: '11:59 PM',
        isUrgent: e.registrationStatus !== 'registered',
        actionUrl: e.externalUrl,
      }))
      .sort((a, b) => a.deadlineDate.localeCompare(b.deadlineDate));
  },

  getProfile(token: string | null): UserProfile {
    const user = requireActiveUser(token);
    return loadState(user).profile;
  },

  updateProfile(token: string | null, updates: Partial<UserProfile>): UserProfile {
    const user = requireActiveUser(token);
    const state = loadState(user);
    state.profile = { ...state.profile, ...updates, id: user.id };
    saveState(user.id, state);
    return state.profile;
  },

  getPreferences(token: string | null): { theme: string; custom_accent: string | null; profile: UserProfile } {
    const user = requireActiveUser(token);
    const state = loadState(user);
    return {
      theme: state.theme,
      custom_accent: state.customAccent,
      profile: state.profile,
    };
  },

  updatePreferences(token: string | null, updates: any): { theme: string; custom_accent: string | null; profile: UserProfile } {
    const user = requireActiveUser(token);
    const state = loadState(user);
    if (updates?.theme !== undefined) state.theme = updates.theme;
    if (updates?.custom_accent !== undefined) state.customAccent = updates.custom_accent;
    if (updates?.profile) state.profile = { ...state.profile, ...updates.profile, id: user.id };
    saveState(user.id, state);
    return {
      theme: state.theme,
      custom_accent: state.customAccent,
      profile: state.profile,
    };
  },

  getNotifications(token: string | null): CampusNotification[] {
    const user = requireActiveUser(token);
    return loadState(user).notifications;
  },

  markNotificationAsRead(token: string | null, id: string): void {
    const user = requireActiveUser(token);
    const state = loadState(user);
    state.notifications = state.notifications.map((n) => (n.id === id ? { ...n, read: true } : n));
    saveState(user.id, state);
  },

  markAllNotificationsAsRead(token: string | null): void {
    const user = requireActiveUser(token);
    const state = loadState(user);
    state.notifications = state.notifications.map((n) => ({ ...n, read: true }));
    saveState(user.id, state);
  },
};
