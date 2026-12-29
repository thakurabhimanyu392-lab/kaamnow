import type {
  LocationPoint,
  MatchedShift,
  PeerWorker,
  ProfileValidationErrors,
  RankedDispatchWorker,
  ReadinessItem,
  Shift,
  WorkerProfile,
} from '../types/kaamnow';
import {
  canEmployerDiscoverWorker,
  DEFAULT_PRIVACY_SETTINGS,
  formatWorkerDisplayName,
} from './privacy.ts';

const EARTH_RADIUS_KM = 6371;

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

/**
 * Great-circle Haversine distance in kilometers, rounded to 1 decimal place.
 */
export function calculateDistanceKm(a: LocationPoint, b: LocationPoint): number {
  const dLat = toRadians(b.lat - a.lat);
  const dLng = toRadians(b.lng - a.lng);
  const lat1 = toRadians(a.lat);
  const lat2 = toRadians(b.lat);

  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h = sinLat * sinLat + Math.cos(lat1) * Math.cos(lat2) * sinLng * sinLng;
  const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  return Math.round(EARTH_RADIUS_KM * c * 10) / 10;
}

export function formatRupees(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `₹${safe.toLocaleString('en-IN')}`;
}

export function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'KN';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function isValidIndianPhone(raw: string): boolean {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 10) {
    return /^[6-9]\d{9}$/.test(digits);
  }
  if (digits.length === 12 && digits.startsWith('91')) {
    return /^[6-9]\d{9}$/.test(digits.slice(2));
  }
  return false;
}

export function isValidUpiId(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  return /^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}$/.test(trimmed);
}

export function isValidEmail(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return true; // optional field
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
}

export function validateProfile(profile: WorkerProfile): ProfileValidationErrors {
  const errors: ProfileValidationErrors = {};

  if (profile.fullName.trim().length < 2) {
    errors.fullName = 'Please enter your full name (at least 2 characters).';
  }
  if (!isValidIndianPhone(profile.phone)) {
    errors.phone = 'Enter a valid 10-digit Indian mobile number.';
  }
  if (!isValidEmail(profile.email)) {
    errors.email = 'Enter a valid email address or leave this blank.';
  }
  if (profile.bio.trim().length > 240) {
    errors.bio = 'Keep your introduction under 240 characters.';
  }
  if (profile.upiId.trim() && !isValidUpiId(profile.upiId)) {
    errors.upiId = 'Enter a valid UPI ID (for example, name@okhdfcbank).';
  }
  if (profile.emergencyPhone.trim() && !isValidIndianPhone(profile.emergencyPhone)) {
    errors.emergencyPhone = 'Enter a valid 10-digit emergency contact number.';
  }
  if (!Number.isFinite(profile.minDailyPay) || profile.minDailyPay < 200 || profile.minDailyPay > 5000) {
    errors.minDailyPay = 'Minimum daily pay should be between ₹200 and ₹5,000.';
  }
  if (profile.preferredDays.length === 0) {
    errors.preferredDays = 'Select at least one day you are usually free to work.';
  }
  if (profile.skills.length === 0) {
    errors.skills = 'Add at least one skill so employers can match you to shifts.';
  }

  return errors;
}

export function getProfileReadiness(profile: WorkerProfile): {
  items: ReadinessItem[];
  completed: number;
  total: number;
  isReadyForDispatch: boolean;
} {
  const items: ReadinessItem[] = [
    {
      id: 'name-phone',
      label: 'Name & verified mobile number',
      complete: profile.fullName.trim().length >= 2 && isValidIndianPhone(profile.phone),
      section: 'basics',
    },
    {
      id: 'availability',
      label: 'Work days & time slots set',
      complete: profile.preferredDays.length > 0 && profile.preferredSlots.length > 0,
      section: 'basics',
    },
    {
      id: 'skills',
      label: 'At least 1 skill added',
      complete: profile.skills.length > 0,
      section: 'skills',
    },
    {
      id: 'location',
      label: 'Work locality & radius pinned',
      complete:
        profile.location.locality.trim().length > 0 &&
        profile.location.radiusKm >= 1 &&
        profile.location.radiusKm <= 15,
      section: 'location',
    },
    {
      id: 'upi',
      label: 'Same-day UPI payout ID added',
      complete: isValidUpiId(profile.upiId),
      section: 'payout',
    },
    {
      id: 'emergency',
      label: 'Emergency contact listed',
      complete: profile.emergencyName.trim().length >= 2 && isValidIndianPhone(profile.emergencyPhone),
      section: 'basics',
    },
  ];

  const completed = items.filter((item) => item.complete).length;
  const criticalReady =
    items[0].complete && items[1].complete && items[2].complete && items[3].complete;

  return {
    items,
    completed,
    total: items.length,
    isReadyForDispatch: criticalReady,
  };
}

function normalizeText(value: string): string {
  return value.trim().toLowerCase();
}

export function matchAndRankShifts(shifts: Shift[], profile: WorkerProfile): MatchedShift[] {
  const workerSkills = profile.skills.map((s) => normalizeText(s.name));

  return shifts
    .map((shift): MatchedShift => {
      const distanceKm = calculateDistanceKm(profile.location, shift);
      const inRadius = distanceKm <= profile.location.radiusKm;
      const matchedSkills = shift.requiredSkills.filter((req) =>
        workerSkills.some((ws) => ws === normalizeText(req) || ws.includes(normalizeText(req)))
      );
      const meetsPay = shift.pay >= profile.minDailyPay;

      // Dispatch affinity: proximity + skill overlap + pay fit + urgency
      const proximityPoints = Math.max(0, 45 - distanceKm * 3.5);
      const skillPoints =
        shift.requiredSkills.length > 0
          ? (matchedSkills.length / shift.requiredSkills.length) * 35
          : 15;
      const payPoints = meetsPay ? 12 : 0;
      const radiusPoints = inRadius ? 15 : 0;
      const urgencyPoints = shift.urgent ? 5 : 0;

      const matchScore = Math.round(
        proximityPoints + skillPoints + payPoints + radiusPoints + urgencyPoints
      );

      return {
        ...shift,
        distanceKm,
        inRadius,
        matchedSkills,
        meetsPay,
        matchScore,
      };
    })
    .sort((a, b) => {
      if (a.inRadius !== b.inRadius) return a.inRadius ? -1 : 1;
      return b.matchScore - a.matchScore;
    });
}

export function rankWorkersForShift(
  shift: Pick<Shift, 'lat' | 'lng' | 'requiredSkills'>,
  currentWorker: WorkerProfile,
  peers: PeerWorker[],
  searchRadiusKm = 10,
  options?: { hasAppliedToShift?: boolean; isConfirmed?: boolean; maskForEmployer?: boolean }
): RankedDispatchWorker[] {
  const privacy = currentWorker.privacy ?? DEFAULT_PRIVACY_SETTINGS;
  const hasApplied = options?.hasAppliedToShift ?? false;
  const isConfirmed = options?.isConfirmed ?? false;
  const maskForEmployer = options?.maskForEmployer ?? false;
  const canDiscover = canEmployerDiscoverWorker(privacy, hasApplied);

  const combined: Array<{
    id: string;
    name: string;
    rating: number;
    lat: number;
    lng: number;
    locality: string;
    skills: string[];
    availableNow: boolean;
    isCurrentUser: boolean;
    avatarUrl?: string;
    maxRadiusKm?: number;
  }> = [
    ...(canDiscover || !maskForEmployer
      ? [
          {
            id: 'current-user',
            name: maskForEmployer
              ? formatWorkerDisplayName(currentWorker.fullName, privacy, isConfirmed)
              : `${currentWorker.fullName.trim() || 'You'} (You)`,
            rating: currentWorker.rating,
            lat: currentWorker.location.lat,
            lng: currentWorker.location.lng,
            locality: currentWorker.location.locality,
            skills: currentWorker.skills.map((s) => s.name),
            availableNow: currentWorker.availableNow,
            isCurrentUser: true,
            avatarUrl: currentWorker.avatarUrl,
            maxRadiusKm: currentWorker.location.radiusKm,
          },
        ]
      : []),
    ...peers.map((p) => ({
      id: p.id,
      name: p.name,
      rating: p.rating,
      lat: p.lat,
      lng: p.lng,
      locality: p.locality,
      skills: p.skills,
      availableNow: p.availableNow,
      isCurrentUser: false,
      avatarUrl: p.avatarUrl,
    })),
  ];

  return combined
    .map((worker): RankedDispatchWorker => {
      const distanceKm = calculateDistanceKm(shift, worker);
      const workerSkillNorm = worker.skills.map(normalizeText);
      const matchedSkills = shift.requiredSkills.filter((req) =>
        workerSkillNorm.some((ws) => ws === normalizeText(req) || ws.includes(normalizeText(req)))
      );
      const inRadius =
        distanceKm <= searchRadiusKm &&
        (worker.maxRadiusKm === undefined || distanceKm <= worker.maxRadiusKm);

      const availabilityPoints = worker.availableNow ? 30 : -40;
      const skillPoints =
        shift.requiredSkills.length > 0
          ? (matchedSkills.length / shift.requiredSkills.length) * 35
          : 15;
      const proximityPoints = Math.max(0, 40 - distanceKm * 4);
      const ratingPoints = (worker.rating - 4) * 10;

      const score = Math.round(availabilityPoints + skillPoints + proximityPoints + ratingPoints);

      return {
        id: worker.id,
        name: worker.name,
        rating: worker.rating,
        distanceKm,
        locality: worker.locality,
        skills: worker.skills,
        matchedSkills,
        availableNow: worker.availableNow,
        inRadius,
        isCurrentUser: worker.isCurrentUser,
        avatarUrl: worker.avatarUrl,
        score,
      };
    })
    .sort((a, b) => {
      if (a.availableNow !== b.availableNow) return a.availableNow ? -1 : 1;
      if (a.inRadius !== b.inRadius) return a.inRadius ? -1 : 1;
      return b.score - a.score;
    });
}
