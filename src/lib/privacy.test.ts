import assert from 'node:assert/strict';
import test from 'node:test';
import {
  canEmployerDiscoverWorker,
  DEFAULT_PRIVACY_SETTINGS,
  formatWorkerDisplayName,
  formatWorkerLocation,
  formatWorkerPhone,
  getAllowedViewsForRole,
  getPrivacyProtectionSummary,
  isEmployerOwnShift,
  isEmployerOwnTransaction,
  isWorkerOwnTransaction,
  resolveRoleSafeView,
} from './privacy.ts';
import type { EscrowTransaction, Shift } from '../types/kaamnow';

test('formatWorkerDisplayName masks surname before confirmation unless allowed', () => {
  assert.equal(formatWorkerDisplayName('Aarav Sharma', DEFAULT_PRIVACY_SETTINGS, false), 'Aarav S.');
  assert.equal(formatWorkerDisplayName('Aarav Sharma', DEFAULT_PRIVACY_SETTINGS, true), 'Aarav Sharma');
  assert.equal(
    formatWorkerDisplayName(
      'Aarav Sharma',
      { ...DEFAULT_PRIVACY_SETTINGS, showFullName: true },
      false
    ),
    'Aarav Sharma'
  );
});

test('formatWorkerPhone masks digits until booking confirmation', () => {
  assert.equal(
    formatWorkerPhone('+91 98450 22190', DEFAULT_PRIVACY_SETTINGS, false),
    '+91 ••••• ••190'
  );
  assert.equal(
    formatWorkerPhone('+91 98450 22190', DEFAULT_PRIVACY_SETTINGS, true),
    '+91 98450 22190'
  );
});

test('formatWorkerLocation hides exact landmark before confirmation', () => {
  const loc = { locality: 'Indiranagar', landmark: 'Near CMH Metro' };
  assert.equal(formatWorkerLocation(loc, DEFAULT_PRIVACY_SETTINGS, false), 'Indiranagar');
  assert.equal(
    formatWorkerLocation(loc, DEFAULT_PRIVACY_SETTINGS, true),
    'Indiranagar (Near CMH Metro)'
  );
});

test('canEmployerDiscoverWorker enforces visibility preferences', () => {
  assert.equal(
    canEmployerDiscoverWorker({ ...DEFAULT_PRIVACY_SETTINGS, profileVisibility: 'hidden' }, true),
    false
  );
  assert.equal(
    canEmployerDiscoverWorker(
      { ...DEFAULT_PRIVACY_SETTINGS, profileVisibility: 'applied_only' },
      false
    ),
    false
  );
  assert.equal(
    canEmployerDiscoverWorker(
      { ...DEFAULT_PRIVACY_SETTINGS, profileVisibility: 'applied_only' },
      true
    ),
    true
  );
  assert.equal(canEmployerDiscoverWorker(DEFAULT_PRIVACY_SETTINGS, false), true);
});

test('employer shift & transaction filters strictly isolate other businesses', () => {
  const ownShift: Shift = {
    id: 1,
    title: 'Waiter',
    biz: 'Café Aroma',
    ownerBusinessName: 'Café Aroma Indiranagar',
    cat: 'Restaurant & Café',
    requiredSkills: ['Waiting tables'],
    pay: 850,
    when: 'Today',
    loc: 'Indiranagar',
    lat: 12.97,
    lng: 77.64,
    rating: 4.8,
    durationLabel: '8 hrs',
  };
  const otherShift: Shift = {
    ...ownShift,
    id: 2,
    biz: 'Skyline Banquets',
    ownerBusinessName: 'Skyline Banquets',
  };

  assert.equal(isEmployerOwnShift(ownShift, 'Café Aroma Indiranagar'), true);
  assert.equal(isEmployerOwnShift(otherShift, 'Café Aroma Indiranagar'), false);

  const ownTx: EscrowTransaction = {
    id: 't1',
    shiftId: 1,
    shiftTitle: 'Waiter',
    employerName: 'Café Aroma',
    workerName: 'Aarav Sharma',
    workerUpiId: 'aarav@okhdfcbank',
    shiftPay: 850,
    employerFee: 43,
    workerFee: 0,
    totalCharged: 893,
    netWorkerPayout: 850,
    method: 'upi',
    status: 'escrow_held',
    createdAt: '',
    updatedAt: '',
    referenceCode: 'TXN-KN-1',
  };
  const otherTx: EscrowTransaction = { ...ownTx, id: 't2', employerName: 'Skyline Banquets' };

  assert.equal(isEmployerOwnTransaction(ownTx, 'Café Aroma Indiranagar'), true);
  assert.equal(isEmployerOwnTransaction(otherTx, 'Café Aroma Indiranagar'), false);
  assert.equal(isWorkerOwnTransaction(ownTx, 'Aarav Sharma'), true);
  assert.equal(isWorkerOwnTransaction(ownTx, 'Meera Kapoor'), false);
});

test('role view guards prevent cross-role dashboard access', () => {
  assert.equal(getAllowedViewsForRole('employer').includes('profile'), false);
  assert.equal(getAllowedViewsForRole('employer').includes('shifts'), false);
  assert.equal(getAllowedViewsForRole('worker').includes('employer'), false);

  assert.equal(resolveRoleSafeView('profile', 'employer'), 'employer');
  assert.equal(resolveRoleSafeView('shifts', 'employer'), 'employer');
  assert.equal(resolveRoleSafeView('employer', 'worker'), 'shifts');
  assert.equal(resolveRoleSafeView('payments', 'employer'), 'payments');
  assert.equal(resolveRoleSafeView('payments', 'worker'), 'payments');
});

test('getPrivacyProtectionSummary scores default settings cleanly', () => {
  const summary = getPrivacyProtectionSummary(DEFAULT_PRIVACY_SETTINGS);
  assert.equal(summary.protectedCount, 4);
  assert.equal(summary.label, 'Strong');
});
