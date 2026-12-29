import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateEscrowBreakdown,
  canTransitionEscrow,
  computeRoleLedgerTotals,
  createEscrowTransaction,
  createNotification,
  getUnreadCount,
  isValidDemoOtp,
} from './marketplace';

test('calculateEscrowBreakdown charges 5% transparent employer fee and 0% worker cut', () => {
  const breakdown = calculateEscrowBreakdown(1000);
  assert.equal(breakdown.shiftPay, 1000);
  assert.equal(breakdown.employerFee, 50);
  assert.equal(breakdown.workerFee, 0);
  assert.equal(breakdown.totalCharged, 1050);
  assert.equal(breakdown.netWorkerPayout, 1000);
});

test('canTransitionEscrow enforces safe escrow state machine', () => {
  assert.equal(canTransitionEscrow('unfunded', 'escrow_held'), true);
  assert.equal(canTransitionEscrow('unfunded', 'released'), false);
  assert.equal(canTransitionEscrow('escrow_held', 'in_progress'), true);
  assert.equal(canTransitionEscrow('in_progress', 'released'), true);
  assert.equal(canTransitionEscrow('escrow_held', 'disputed'), true);
  assert.equal(canTransitionEscrow('disputed', 'released'), true);
  assert.equal(canTransitionEscrow('released', 'disputed'), false);
});

test('computeRoleLedgerTotals aggregates held, released, disputed, and fee totals', () => {
  const t1 = createEscrowTransaction({
    shiftId: 1,
    shiftTitle: 'Waiter shift',
    employerName: 'Café Aroma',
    workerName: 'Aarav Sharma',
    workerUpiId: 'aarav@okhdfcbank',
    shiftPay: 800,
    method: 'upi',
  });
  const t2 = {
    ...createEscrowTransaction({
      shiftId: 2,
      shiftTitle: 'Event crew',
      employerName: 'Skyline Banquets',
      workerName: 'Aarav Sharma',
      workerUpiId: 'aarav@okhdfcbank',
      shiftPay: 1200,
      method: 'card',
    }),
    status: 'released' as const,
  };
  const t3 = {
    ...createEscrowTransaction({
      shiftId: 3,
      shiftTitle: 'Retail helper',
      employerName: 'FreshMart',
      workerName: 'Aarav Sharma',
      workerUpiId: 'aarav@okhdfcbank',
      shiftPay: 600,
      method: 'netbanking',
    }),
    status: 'disputed' as const,
  };

  const totals = computeRoleLedgerTotals([t1, t2, t3]);
  assert.equal(totals.heldAmount, 800);
  assert.equal(totals.releasedToWorkers, 1200);
  assert.equal(totals.totalEmployerFees, 60);
  assert.equal(totals.disputedAmount, 600);
});

test('isValidDemoOtp checks exact sandbox OTP', () => {
  assert.equal(isValidDemoOtp('123456'), true);
  assert.equal(isValidDemoOtp(' 123456 '), true);
  assert.equal(isValidDemoOtp('000000'), false);
});

test('getUnreadCount counts unread notifications scoped by role', () => {
  const list = [
    createNotification({
      role: 'worker',
      category: 'shift',
      title: 'Offer received',
      message: 'Near Indiranagar',
      targetView: 'shifts',
    }),
    {
      ...createNotification({
        role: 'worker',
        category: 'payout',
        title: 'Paid',
        message: '₹850 sent',
        targetView: 'payments',
      }),
      read: true,
    },
    createNotification({
      role: 'employer',
      category: 'escrow',
      title: 'Escrow funded',
      message: 'TXN ready',
      targetView: 'payments',
    }),
  ];

  assert.equal(getUnreadCount(list, 'worker'), 1);
  assert.equal(getUnreadCount(list, 'employer'), 1);
});
