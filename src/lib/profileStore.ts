import { DEFAULT_WORKER_PROFILE, INITIAL_COURSES, INITIAL_SHIFTS } from '../data/seed';
import { DEFAULT_PRIVACY_SETTINGS } from './privacy';
import type {
  AppNotification,
  AuthSession,
  Course,
  EscrowTransaction,
  Shift,
  WorkerProfile,
} from '../types/kaamnow';

const STORAGE_KEY = 'kaamnow_marketplace_v2';

export interface PersistedAppState {
  profile: WorkerProfile;
  shifts: Shift[];
  appliedShiftIds: number[];
  enrolledCourseIds: string[];
  checkedInShiftIds: number[];
  auth: AuthSession;
  transactions: EscrowTransaction[];
  notifications: AppNotification[];
}

export function getDefaultAuth(): AuthSession {
  const workerAccount = {
    id: 'usr-worker-aarav',
    role: 'worker' as const,
    fullName: DEFAULT_WORKER_PROFILE.fullName,
    phone: DEFAULT_WORKER_PROFILE.phone,
    email: DEFAULT_WORKER_PROFILE.email,
    verifiedPhone: true,
    verifiedIdentity: true,
    signedInAt: new Date(Date.now() - 1000 * 60 * 40).toISOString(),
    authProvider: 'demo' as const,
  };

  const employerAccount = {
    id: 'usr-emp-sunita',
    role: 'employer' as const,
    fullName: 'Sunita Nair',
    businessName: 'Café Aroma Indiranagar',
    phone: '+91 98450 88210',
    email: 'sunita@cafearoma.example.com',
    verifiedPhone: true,
    verifiedIdentity: true,
    signedInAt: new Date(Date.now() - 1000 * 60 * 40).toISOString(),
    authProvider: 'demo' as const,
  };

  return {
    user: workerAccount,
    accounts: {
      worker: workerAccount,
      employer: employerAccount,
    },
  };
}

export function getDefaultTransactions(): EscrowTransaction[] {
  const twoDaysAgo = new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString();
  const yesterday = new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString();
  const hourAgo = new Date(Date.now() - 1000 * 60 * 60).toISOString();

  return [
    {
      id: 'esc-1-seed',
      shiftId: 1,
      shiftTitle: 'Waiter — weekend rush',
      employerName: 'Café Aroma',
      workerName: 'Aarav Sharma',
      workerUpiId: DEFAULT_WORKER_PROFILE.upiId,
      shiftPay: 850,
      employerFee: 43,
      workerFee: 0,
      totalCharged: 893,
      netWorkerPayout: 850,
      method: 'upi',
      status: 'escrow_held',
      createdAt: hourAgo,
      updatedAt: hourAgo,
      referenceCode: 'TXN-KN-482190',
    },
    {
      id: 'esc-902-seed',
      shiftId: 902,
      shiftTitle: 'Event crew — corporate mixer',
      employerName: 'Skyline Banquets',
      workerName: 'Aarav Sharma',
      workerUpiId: DEFAULT_WORKER_PROFILE.upiId,
      shiftPay: 1000,
      employerFee: 50,
      workerFee: 0,
      totalCharged: 1050,
      netWorkerPayout: 1000,
      method: 'card',
      status: 'released',
      createdAt: twoDaysAgo,
      updatedAt: yesterday,
      releasedAt: yesterday,
      workerRatingGiven: 5,
      employerRatingGiven: 5,
      referenceCode: 'TXN-KN-410822',
    },
  ];
}

export function getDefaultNotifications(): AppNotification[] {
  const minAgo = (m: number) => new Date(Date.now() - 1000 * 60 * m).toISOString();
  return [
    {
      id: 'ntf-w-1',
      role: 'worker',
      category: 'escrow',
      title: 'Payment locked in escrow',
      message: 'Café Aroma funded ₹850 for Waiter — weekend rush (TXN-KN-482190). Check in with code 4821 on arrival.',
      createdAt: minAgo(18),
      read: false,
      targetView: 'payments',
    },
    {
      id: 'ntf-w-2',
      role: 'worker',
      category: 'shift',
      title: 'Urgent shift 0.5 km away',
      message: 'Spice Route posted Waiter — dinner service (₹700). Matches your Waiting tables skill.',
      createdAt: minAgo(45),
      read: false,
      targetView: 'shifts',
    },
    {
      id: 'ntf-w-3',
      role: 'worker',
      category: 'payout',
      title: 'Same-day UPI payout settled',
      message: '₹1,000 from Skyline Banquets was credited to aarav.sharma@okhdfcbank.',
      createdAt: minAgo(1440),
      read: true,
      targetView: 'payments',
    },
    {
      id: 'ntf-e-1',
      role: 'employer',
      category: 'shift',
      title: 'Shift confirmed with Aarav Sharma',
      message: 'Aarav Sharma (4.9 ★, 0.4 km) is confirmed for Waiter — weekend rush. Share code 4821 on arrival.',
      createdAt: minAgo(22),
      read: false,
      targetView: 'employer',
    },
    {
      id: 'ntf-e-2',
      role: 'employer',
      category: 'escrow',
      title: 'Escrow funded · TXN-KN-482190',
      message: '₹893 (₹850 shift pay + ₹43 protection fee) is held safely until shift completion.',
      createdAt: minAgo(60),
      read: false,
      targetView: 'payments',
    },
  ];
}

export function getDefaultState(): PersistedAppState {
  return {
    profile: DEFAULT_WORKER_PROFILE,
    shifts: INITIAL_SHIFTS,
    appliedShiftIds: [1],
    enrolledCourseIds: [INITIAL_COURSES[0].id],
    checkedInShiftIds: [],
    auth: getDefaultAuth(),
    transactions: getDefaultTransactions(),
    notifications: getDefaultNotifications(),
  };
}

export function loadAppState(): PersistedAppState {
  if (typeof window === 'undefined') {
    return getDefaultState();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultState();
    const parsed = JSON.parse(raw) as Partial<PersistedAppState>;
    const defaults = getDefaultState();
    return {
      profile: {
        ...defaults.profile,
        ...(parsed.profile ?? {}),
        location: {
          ...defaults.profile.location,
          ...(parsed.profile?.location ?? {}),
        },
        privacy: {
          ...DEFAULT_PRIVACY_SETTINGS,
          ...(parsed.profile?.privacy ?? {}),
        },
        skills: Array.isArray(parsed.profile?.skills)
          ? parsed.profile.skills
          : defaults.profile.skills,
        tools: Array.isArray(parsed.profile?.tools)
          ? parsed.profile.tools
          : defaults.profile.tools,
      },
      shifts:
        Array.isArray(parsed.shifts) && parsed.shifts.length > 0 ? parsed.shifts : defaults.shifts,
      appliedShiftIds: Array.isArray(parsed.appliedShiftIds)
        ? parsed.appliedShiftIds
        : defaults.appliedShiftIds,
      enrolledCourseIds: Array.isArray(parsed.enrolledCourseIds)
        ? parsed.enrolledCourseIds
        : defaults.enrolledCourseIds,
      checkedInShiftIds: Array.isArray(parsed.checkedInShiftIds)
        ? parsed.checkedInShiftIds
        : defaults.checkedInShiftIds,
      auth: parsed.auth?.accounts ? parsed.auth : defaults.auth,
      transactions: Array.isArray(parsed.transactions)
        ? parsed.transactions
        : defaults.transactions,
      notifications: Array.isArray(parsed.notifications)
        ? parsed.notifications
        : defaults.notifications,
    };
  } catch {
    return getDefaultState();
  }
}

export function saveAppState(state: PersistedAppState): boolean {
  if (typeof window === 'undefined') return false;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function resetAppState(): PersistedAppState {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
  }
  return getDefaultState();
}

export function computeEnrolledCourses(courses: Course[], enrolledIds: string[]): Course[] {
  return courses.map((course) => {
    const enrolled = enrolledIds.includes(course.id);
    if (!enrolled) return course;
    if (course.completedDays > 0) return course;
    return {
      ...course,
      completedDays: 1,
      progressPct: Math.round((1 / course.totalDays) * 100),
    };
  });
}
