import type {
  AppNotification,
  AppView,
  EscrowStatus,
  EscrowTransaction,
  NotificationCategory,
  PaymentMethod,
  UserRole,
} from '../types/kaamnow';

export const EMPLOYER_FEE_RATE = 0.05; // 5% platform protection fee paid by hiring poster
export const WORKER_FEE_RATE = 0; // 0% hidden cut for worker

export interface EscrowBreakdown {
  shiftPay: number;
  employerFee: number;
  workerFee: number;
  totalCharged: number;
  netWorkerPayout: number;
}

export function calculateEscrowBreakdown(shiftPay: number): EscrowBreakdown {
  const safePay = Math.max(0, Math.round(Number.isFinite(shiftPay) ? shiftPay : 0));
  const employerFee = Math.round(safePay * EMPLOYER_FEE_RATE);
  const workerFee = Math.round(safePay * WORKER_FEE_RATE);
  return {
    shiftPay: safePay,
    employerFee,
    workerFee,
    totalCharged: safePay + employerFee,
    netWorkerPayout: safePay - workerFee,
  };
}

export function generateTransactionRef(seedNumber: number): string {
  const suffix = Math.abs(Math.floor(seedNumber) % 1000000)
    .toString()
    .padStart(6, '0');
  return `TXN-KN-${suffix}`;
}

export function isValidDemoOtp(code: string): boolean {
  return code.trim() === '123456';
}

export function canTransitionEscrow(from: EscrowStatus, to: EscrowStatus): boolean {
  const allowed: Record<EscrowStatus, EscrowStatus[]> = {
    unfunded: ['escrow_held'],
    escrow_held: ['in_progress', 'released', 'disputed'],
    in_progress: ['released', 'disputed'],
    disputed: ['escrow_held', 'released'],
    released: [],
  };
  return allowed[from].includes(to);
}

export function createEscrowTransaction(params: {
  shiftId: number;
  shiftTitle: string;
  employerName: string;
  workerName: string;
  workerUpiId: string;
  shiftPay: number;
  method: PaymentMethod;
  nowIso?: string;
}): EscrowTransaction {
  const breakdown = calculateEscrowBreakdown(params.shiftPay);
  const now = params.nowIso ?? new Date().toISOString();
  const stamp = Date.now() + params.shiftId;
  return {
    id: `esc-${params.shiftId}-${stamp.toString(36)}`,
    shiftId: params.shiftId,
    shiftTitle: params.shiftTitle,
    employerName: params.employerName,
    workerName: params.workerName,
    workerUpiId: params.workerUpiId || 'upi-not-set',
    ...breakdown,
    method: params.method,
    status: 'escrow_held',
    createdAt: now,
    updatedAt: now,
    referenceCode: generateTransactionRef(stamp),
  };
}

export function getEscrowStatusLabel(status: EscrowStatus): string {
  switch (status) {
    case 'unfunded':
      return 'Awaiting escrow';
    case 'escrow_held':
      return 'Held in escrow';
    case 'in_progress':
      return 'Checked in · Active';
    case 'released':
      return 'Paid out';
    case 'disputed':
      return 'On hold (Dispute)';
  }
}

export function computeRoleLedgerTotals(transactions: EscrowTransaction[]) {
  let heldAmount = 0;
  let releasedToWorkers = 0;
  let totalEmployerFees = 0;
  let disputedAmount = 0;

  for (const tx of transactions) {
    if (tx.status === 'escrow_held' || tx.status === 'in_progress') {
      heldAmount += tx.netWorkerPayout;
    } else if (tx.status === 'released') {
      releasedToWorkers += tx.netWorkerPayout;
      totalEmployerFees += tx.employerFee;
    } else if (tx.status === 'disputed') {
      disputedAmount += tx.netWorkerPayout;
    }
  }

  return {
    heldAmount,
    releasedToWorkers,
    totalEmployerFees,
    disputedAmount,
  };
}

export function createNotification(params: {
  role: UserRole;
  category: NotificationCategory;
  title: string;
  message: string;
  targetView: AppView;
  nowIso?: string;
}): AppNotification {
  return {
    id: `ntf-${params.role}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    role: params.role,
    category: params.category,
    title: params.title,
    message: params.message,
    createdAt: params.nowIso ?? new Date().toISOString(),
    read: false,
    targetView: params.targetView,
  };
}

export function getUnreadCount(notifications: AppNotification[], role: UserRole): number {
  return notifications.filter((n) => n.role === role && !n.read).length;
}

export function formatRelativeTime(isoString: string, nowMs = Date.now()): string {
  const ts = Date.parse(isoString);
  if (Number.isNaN(ts)) return 'Just now';
  const diffSec = Math.max(0, Math.floor((nowMs - ts) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  return `${diffDays}d ago`;
}
