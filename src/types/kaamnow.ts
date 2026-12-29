export type DayKey = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';

export type TimeSlotKey = 'morning' | 'afternoon' | 'evening' | 'night' | 'full_day';

export type SkillCategory =
  | 'Restaurant & Café'
  | 'Events'
  | 'Retail Shop'
  | 'Home Help'
  | 'Warehouse';

export type SkillLevel = 'beginner' | 'experienced' | 'verified';

export type ToolCategory =
  | 'Hand & Power Tools'
  | 'Ladders & Home Repair'
  | 'Events & Audio'
  | 'Transport & Delivery'
  | 'Photography & Tech'
  | 'Other';

export type ToolRateUnit = 'visit' | 'hour' | 'evening' | 'day';

export type ToolCondition = 'like_new' | 'good' | 'well_used';

export type UserRole = 'worker' | 'employer';

export type PaymentMethod = 'upi' | 'card' | 'netbanking';

export type EscrowStatus =
  | 'unfunded'
  | 'escrow_held'
  | 'in_progress'
  | 'released'
  | 'disputed';

export type NotificationCategory =
  | 'shift'
  | 'escrow'
  | 'checkin'
  | 'payout'
  | 'rating'
  | 'security';

export interface AuthUser {
  id: string;
  role: UserRole;
  fullName: string;
  businessName?: string;
  phone: string;
  email: string;
  verifiedPhone: boolean;
  verifiedIdentity: boolean;
  signedInAt: string;
  authProvider: 'otp' | 'email' | 'demo';
}

export interface AuthSession {
  user: AuthUser | null;
  accounts: {
    worker: AuthUser;
    employer: AuthUser;
  };
}

export interface EscrowTransaction {
  id: string;
  shiftId: number;
  shiftTitle: string;
  employerName: string;
  workerName: string;
  workerUpiId: string;
  shiftPay: number;
  employerFee: number;
  workerFee: number;
  totalCharged: number;
  netWorkerPayout: number;
  method: PaymentMethod;
  status: EscrowStatus;
  createdAt: string;
  updatedAt: string;
  releasedAt?: string;
  disputeReason?: string;
  workerRatingGiven?: number;
  employerRatingGiven?: number;
  referenceCode: string;
}

export interface AppNotification {
  id: string;
  role: UserRole;
  category: NotificationCategory;
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
  targetView: AppView;
}

export interface WorkerSkill {
  id: string;
  name: string;
  category: SkillCategory;
  level: SkillLevel;
  note?: string;
}

export interface WorkerTool {
  id: string;
  name: string;
  category: ToolCategory;
  rate: number;
  rateUnit: ToolRateUnit;
  condition: ToolCondition;
  notes: string;
  available: boolean;
}

export interface LocationPoint {
  lat: number;
  lng: number;
}

export interface WorkerLocation extends LocationPoint {
  locality: string;
  city: string;
  landmark: string;
  radiusKm: number;
  source: 'preset' | 'map_pin' | 'gps' | 'search';
}

export type ProfileVisibility = 'verified_employers' | 'applied_only' | 'hidden';

export interface WorkerPrivacySettings {
  profileVisibility: ProfileVisibility;
  showFullName: boolean;
  showPhoneAfterConfirmOnly: boolean;
  showExactLocation: boolean;
  showEarningsPublicly: boolean;
  allowDirectInvites: boolean;
}

export interface WorkerProfile {
  fullName: string;
  phone: string;
  email: string;
  occupation: string;
  bio: string;
  avatarUrl: string;
  languages: string[];
  availableNow: boolean;
  preferredDays: DayKey[];
  preferredSlots: TimeSlotKey[];
  minDailyPay: number;
  upiId: string;
  emergencyName: string;
  emergencyPhone: string;
  hasTwoWheeler: boolean;
  rating: number;
  completedShifts: number;
  weeklyEarned: number;
  skills: WorkerSkill[];
  tools: WorkerTool[];
  location: WorkerLocation;
  privacy: WorkerPrivacySettings;
  updatedAt: string;
}

export interface LocalityPreset {
  name: string;
  city: string;
  lat: number;
  lng: number;
  hint: string;
}

export interface SkillCatalogItem {
  name: string;
  category: SkillCategory;
}

export interface ToolPresetItem {
  name: string;
  category: ToolCategory;
  rate: number;
  rateUnit: ToolRateUnit;
  notes: string;
}

export interface Shift {
  id: number;
  title: string;
  biz: string;
  cat: SkillCategory;
  requiredSkills: string[];
  pay: number;
  when: string;
  loc: string;
  lat: number;
  lng: number;
  rating: number;
  urgent?: boolean;
  durationLabel: string;
  isUserPosted?: boolean;
  ownerBusinessName?: string;
}

export interface MatchedShift extends Shift {
  distanceKm: number;
  inRadius: boolean;
  matchedSkills: string[];
  meetsPay: boolean;
  matchScore: number;
}

export interface Course {
  id: string;
  title: string;
  schedule: string;
  price: number;
  outcome: string;
  badgeSkill: string;
  category: SkillCategory;
  progressPct: number;
  totalDays: number;
  completedDays: number;
}

export interface PeerWorker {
  id: string;
  name: string;
  rating: number;
  lat: number;
  lng: number;
  locality: string;
  skills: string[];
  tools: string[];
  availableNow: boolean;
  avatarUrl?: string;
}

export interface RankedDispatchWorker {
  id: string;
  name: string;
  rating: number;
  distanceKm: number;
  locality: string;
  skills: string[];
  matchedSkills: string[];
  availableNow: boolean;
  inRadius: boolean;
  isCurrentUser: boolean;
  avatarUrl?: string;
  score: number;
}

export type ProfileValidationErrors = Partial<{
  fullName: string;
  phone: string;
  email: string;
  bio: string;
  upiId: string;
  emergencyPhone: string;
  minDailyPay: string;
  preferredDays: string;
  skills: string;
}>;

export interface ReadinessItem {
  id: string;
  label: string;
  complete: boolean;
  section: 'basics' | 'skills' | 'location' | 'payout' | 'privacy';
}

export type AppView = 'overview' | 'shifts' | 'profile' | 'payments' | 'employer' | 'courses';
export type ProfileSubTab = 'basics' | 'skills' | 'location' | 'privacy';
