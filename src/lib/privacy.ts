import type {
  AppView,
  EscrowTransaction,
  Shift,
  UserRole,
  WorkerLocation,
  WorkerPrivacySettings,
} from '../types/kaamnow';

export const DEFAULT_PRIVACY_SETTINGS: WorkerPrivacySettings = {
  profileVisibility: 'verified_employers',
  showFullName: false,
  showPhoneAfterConfirmOnly: true,
  showExactLocation: false,
  showEarningsPublicly: false,
  allowDirectInvites: true,
};

export function normalizeOrgKey(name: string): string {
  return name.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
}

/**
 * Formats a worker's display name for employer views according to privacy settings.
 * Before booking confirmation, hides surname when showFullName is false.
 */
export function formatWorkerDisplayName(
  fullName: string,
  privacy: WorkerPrivacySettings,
  isConfirmed = false
): string {
  const clean = fullName.trim() || 'Worker';
  if (isConfirmed || privacy.showFullName) {
    return clean;
  }
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length <= 1) return parts[0];
  return `${parts[0]} ${parts[parts.length - 1][0].toUpperCase()}.`;
}

/**
 * Formats worker phone number: masked until shift confirmation & escrow funding.
 */
export function formatWorkerPhone(
  phone: string,
  privacy: WorkerPrivacySettings,
  isConfirmed = false
): string {
  const clean = phone.trim();
  if (!clean) return 'Not provided';
  if (isConfirmed || !privacy.showPhoneAfterConfirmOnly) {
    return clean;
  }
  const digits = clean.replace(/\D/g, '');
  const tail = digits.slice(-3) || '•••';
  return `+91 ••••• ••${tail}`;
}

/**
 * Formats worker locality for employers: hides exact landmark unless allowed or confirmed.
 */
export function formatWorkerLocation(
  location: Pick<WorkerLocation, 'locality' | 'landmark'>,
  privacy: WorkerPrivacySettings,
  isConfirmed = false
): string {
  if (isConfirmed || privacy.showExactLocation) {
    return location.landmark.trim()
      ? `${location.locality} (${location.landmark.trim()})`
      : location.locality;
  }
  return location.locality;
}

/**
 * Determines whether an employer can discover a worker in the live dispatch queue.
 */
export function canEmployerDiscoverWorker(
  privacy: WorkerPrivacySettings,
  hasAppliedToEmployerShift: boolean
): boolean {
  if (privacy.profileVisibility === 'hidden') return false;
  if (privacy.profileVisibility === 'applied_only') return hasAppliedToEmployerShift;
  return true;
}

/**
 * Checks whether a shift belongs to the signed-in employer business.
 * Ensures one hiring party cannot see another business's postings.
 */
export function isEmployerOwnShift(shift: Shift, employerBusinessName: string): boolean {
  if (shift.isUserPosted) return true;
  const bizKey = normalizeOrgKey(employerBusinessName);
  const shiftKey = normalizeOrgKey(shift.ownerBusinessName ?? shift.biz);
  if (!bizKey || !shiftKey) return false;
  return bizKey.includes(shiftKey) || shiftKey.includes(bizKey);
}

/**
 * Checks whether an escrow transaction belongs to the signed-in employer business.
 */
export function isEmployerOwnTransaction(
  tx: EscrowTransaction,
  employerBusinessName: string
): boolean {
  const bizKey = normalizeOrgKey(employerBusinessName);
  const txKey = normalizeOrgKey(tx.employerName);
  if (!bizKey || !txKey) return false;
  return bizKey.includes(txKey) || txKey.includes(bizKey);
}

/**
 * Checks whether an escrow transaction belongs to the signed-in worker.
 */
export function isWorkerOwnTransaction(tx: EscrowTransaction, workerFullName: string): boolean {
  const workerKey = normalizeOrgKey(workerFullName);
  const txKey = normalizeOrgKey(tx.workerName);
  if (!workerKey || !txKey) return false;
  return workerKey === txKey || workerKey.includes(txKey) || txKey.includes(workerKey);
}

export function getAllowedViewsForRole(role: UserRole): AppView[] {
  if (role === 'employer') {
    return ['overview', 'employer', 'payments'];
  }
  return ['overview', 'shifts', 'profile', 'payments', 'courses'];
}

export function resolveRoleSafeView(view: AppView, role: UserRole): AppView {
  const allowed = getAllowedViewsForRole(role);
  if (allowed.includes(view)) return view;
  return role === 'employer' ? 'employer' : 'shifts';
}

export function getPrivacyProtectionSummary(privacy: WorkerPrivacySettings): {
  protectedCount: number;
  totalCount: number;
  label: string;
} {
  let protectedCount = 0;
  const totalCount = 5;

  if (privacy.profileVisibility !== 'verified_employers') protectedCount += 1;
  if (!privacy.showFullName) protectedCount += 1;
  if (privacy.showPhoneAfterConfirmOnly) protectedCount += 1;
  if (!privacy.showExactLocation) protectedCount += 1;
  if (!privacy.showEarningsPublicly) protectedCount += 1;

  const label =
    protectedCount >= 4 ? 'Strong' : protectedCount >= 2 ? 'Balanced' : 'Open';
  return { protectedCount, totalCount, label };
}
