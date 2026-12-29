import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateDistanceKm,
  formatRupees,
  getInitials,
  getProfileReadiness,
  isValidIndianPhone,
  isValidUpiId,
  matchAndRankShifts,
  rankWorkersForShift,
  validateProfile,
} from './matching';
import { DEFAULT_WORKER_PROFILE, INITIAL_SHIFTS, PEER_WORKERS } from '../data/seed';

test('calculateDistanceKm computes Haversine distance accurately', () => {
  const indiranagar = { lat: 12.9784, lng: 77.6408 };
  const koramangala = { lat: 12.9352, lng: 77.6245 };
  assert.equal(calculateDistanceKm(indiranagar, indiranagar), 0);
  const km = calculateDistanceKm(indiranagar, koramangala);
  assert.ok(km >= 4.5 && km <= 5.8, `Expected ~5.1km, got ${km}`);
});

test('formatRupees uses Indian numbering and rupee prefix', () => {
  assert.equal(formatRupees(850), '₹850');
  assert.equal(formatRupees(125000), '₹1,25,000');
});

test('getInitials handles single, multi-word, and empty names', () => {
  assert.equal(getInitials('Aarav Sharma'), 'AS');
  assert.equal(getInitials('Priya'), 'PR');
  assert.equal(getInitials('   '), 'KN');
});

test('isValidIndianPhone accepts 10-digit and +91 Indian numbers', () => {
  assert.equal(isValidIndianPhone('+91 98450 22190'), true);
  assert.equal(isValidIndianPhone('9845022190'), true);
  assert.equal(isValidIndianPhone('12345'), false);
  assert.equal(isValidIndianPhone('5123456789'), false);
});

test('isValidUpiId validates handle format', () => {
  assert.equal(isValidUpiId('aarav.sharma@okhdfcbank'), true);
  assert.equal(isValidUpiId('9845022190@ybl'), true);
  assert.equal(isValidUpiId('not-a-upi'), false);
  assert.equal(isValidUpiId(''), false);
});

test('validateProfile catches empty required fields and invalid inputs', () => {
  const cleanErrors = validateProfile(DEFAULT_WORKER_PROFILE);
  assert.deepEqual(cleanErrors, {});

  const badErrors = validateProfile({
    ...DEFAULT_WORKER_PROFILE,
    fullName: 'A',
    phone: '999',
    upiId: 'invalid',
    minDailyPay: 50,
    preferredDays: [],
    skills: [],
  });

  assert.ok(badErrors.fullName);
  assert.ok(badErrors.phone);
  assert.ok(badErrors.upiId);
  assert.ok(badErrors.minDailyPay);
  assert.ok(badErrors.preferredDays);
  assert.ok(badErrors.skills);
});

test('getProfileReadiness reports missing items accurately', () => {
  const ready = getProfileReadiness(DEFAULT_WORKER_PROFILE);
  assert.equal(ready.completed, 6);
  assert.equal(ready.isReadyForDispatch, true);

  const incomplete = getProfileReadiness({
    ...DEFAULT_WORKER_PROFILE,
    upiId: '',
    skills: [],
  });
  assert.equal(incomplete.completed, 4);
  assert.equal(incomplete.isReadyForDispatch, false);
});

test('matchAndRankShifts prioritizes shifts inside worker radius and matching skills', () => {
  const ranked = matchAndRankShifts(INITIAL_SHIFTS, {
    ...DEFAULT_WORKER_PROFILE,
    location: {
      ...DEFAULT_WORKER_PROFILE.location,
      lat: 12.9784,
      lng: 77.6408,
      radiusKm: 2,
    },
  });

  assert.ok(ranked.length > 0);
  // First shifts must be inside the 2km Indiranagar radius
  assert.equal(ranked[0].inRadius, true);
  assert.equal(ranked[0].loc, 'Indiranagar');
  // Peenya warehouse (>10km away) should be outside radius and ranked below in-radius shifts
  const peenya = ranked.find((s) => s.loc === 'Peenya');
  assert.ok(peenya);
  assert.equal(peenya.inRadius, false);
});

test('rankWorkersForShift moves unavailable user below available peers', () => {
  const shift = {
    lat: 12.9784,
    lng: 77.6408,
    requiredSkills: ['Waiting tables'],
  };

  const whenAvailable = rankWorkersForShift(shift, DEFAULT_WORKER_PROFILE, PEER_WORKERS, 10);
  assert.equal(whenAvailable[0].isCurrentUser, true);

  const whenHidden = rankWorkersForShift(
    shift,
    { ...DEFAULT_WORKER_PROFILE, availableNow: false },
    PEER_WORKERS,
    10
  );
  assert.equal(whenHidden[0].isCurrentUser, false);
  assert.equal(whenHidden[whenHidden.length - 1].isCurrentUser, true);
});
