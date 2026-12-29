import { Check, Copy, Lock, ShieldAlert } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  calculateEscrowBreakdown,
  computeRoleLedgerTotals,
  getEscrowStatusLabel,
} from '../lib/marketplace';
import { formatRupees } from '../lib/matching';
import {
  formatWorkerDisplayName,
  isEmployerOwnShift,
  isEmployerOwnTransaction,
  isWorkerOwnTransaction,
} from '../lib/privacy';
import type { EscrowTransaction, Shift, UserRole, WorkerProfile } from '../types/kaamnow';

interface PaymentsViewProps {
  activeRole: UserRole;
  employerBusinessName: string;
  workerProfile: WorkerProfile;
  transactions: EscrowTransaction[];
  shifts: Shift[];
  onOpenEscrowCheckout: (shift: Shift) => void;
  onReleasePayout: (txId: string) => void;
  onRaiseDispute: (txId: string, reason: string) => void;
  onResolveDispute: (txId: string) => void;
  onRateTransaction: (txId: string, role: UserRole, stars: number) => void;
  onNotify: (msg: string) => void;
}

export function PaymentsView({
  activeRole,
  employerBusinessName,
  workerProfile,
  transactions,
  shifts,
  onOpenEscrowCheckout,
  onReleasePayout,
  onRaiseDispute,
  onResolveDispute,
  onRateTransaction,
  onNotify,
}: PaymentsViewProps) {
  const [calcPay, setCalcPay] = useState(850);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [disputeTxId, setDisputeTxId] = useState<string | null>(null);
  const [disputeReason, setDisputeReason] = useState('');

  // Strict data isolation by role & account
  const scopedTransactions = useMemo(() => {
    if (activeRole === 'employer') {
      return transactions.filter((tx) => isEmployerOwnTransaction(tx, employerBusinessName));
    }
    return transactions.filter((tx) => isWorkerOwnTransaction(tx, workerProfile.fullName));
  }, [activeRole, transactions, employerBusinessName, workerProfile.fullName]);

  const ownUnfundedShifts = useMemo(() => {
    if (activeRole !== 'employer') return [];
    const fundedShiftIds = new Set(scopedTransactions.map((t) => t.shiftId));
    return shifts.filter(
      (s) => isEmployerOwnShift(s, employerBusinessName) && !fundedShiftIds.has(s.id)
    );
  }, [activeRole, shifts, scopedTransactions, employerBusinessName]);

  const totals = computeRoleLedgerTotals(scopedTransactions);
  const calc = calculateEscrowBreakdown(calcPay);
  const typicalFreelanceCut = Math.round(calc.shiftPay * 0.15);

  const handleCopyRef = (refCode: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(refCode).catch(() => {});
    }
    setCopiedId(refCode);
    onNotify(`Copied reference ${refCode}`);
    window.setTimeout(() => setCopiedId(null), 1600);
  };

  const handleSubmitDispute = (e: React.FormEvent) => {
    e.preventDefault();
    if (!disputeTxId) return;
    if (disputeReason.trim().length < 5) {
      onNotify('Enter a short reason for placing the payout on hold.');
      return;
    }
    onRaiseDispute(disputeTxId, disputeReason.trim());
    setDisputeTxId(null);
    setDisputeReason('');
  };

  const isEmployer = activeRole === 'employer';

  return (
    <div className="mx-auto max-w-[1220px] px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-col gap-3 border-b border-[#E2E8F0] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-xs font-medium text-[#0F766E]">
            {isEmployer
              ? `Employer Escrow & Billing · ${employerBusinessName}`
              : 'Worker Earnings & Payouts · Private ledger'}
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-[#0F172A] sm:text-3xl">
            {isEmployer ? 'Escrow & billing' : 'Earnings & payouts'}
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-[#64748B]">
            {isEmployer
              ? 'Only escrow deposits funded by your business appear here. Release payouts once shifts finish.'
              : 'Only your own shift payouts appear here. You keep 100% of shift pay with 0% commission deducted.'}
          </p>
        </div>

        {!isEmployer && (
          <div className="text-xs text-[#475569]">
            Payout UPI:{' '}
            <strong className="font-mono text-[#0F172A]">{workerProfile.upiId || 'Not set'}</strong>
          </div>
        )}
      </div>

      {/* Role-scoped KPI Strip */}
      <div className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
          <div className="font-mono text-xl font-semibold tabular-nums text-[#0F172A]">
            {formatRupees(totals.heldAmount)}
          </div>
          <div className="mt-1 text-xs text-[#64748B]">
            {isEmployer ? 'Locked for your shifts' : 'Protected in escrow'}
          </div>
        </div>
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
          <div className="font-mono text-xl font-semibold tabular-nums text-[#0F766E]">
            {formatRupees(totals.releasedToWorkers)}
          </div>
          <div className="mt-1 text-xs text-[#64748B]">
            {isEmployer ? 'Paid to workers' : 'Paid out to you'}
          </div>
        </div>
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
          <div className="font-mono text-xl font-semibold tabular-nums text-[#0F172A]">
            {isEmployer
              ? formatRupees(totals.totalEmployerFees)
              : formatRupees(Math.round(totals.releasedToWorkers * 0.15))}
          </div>
          <div className="mt-1 text-xs text-[#64748B]">
            {isEmployer ? 'Protection fees (5%)' : 'Saved vs 15% gig sites'}
          </div>
        </div>
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
          <div className="font-mono text-xl font-semibold tabular-nums text-[#B45309]">
            {formatRupees(totals.disputedAmount)}
          </div>
          <div className="mt-1 text-xs text-[#64748B]">On hold / review</div>
        </div>
      </div>

      {/* Role-scoped Transactions Table */}
      <section aria-labelledby="ledger-heading" className="mb-8 overflow-hidden rounded-xl border border-[#E2E8F0] bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] px-5 py-4">
          <h2 id="ledger-heading" className="text-base font-bold text-[#0F172A]">
            {isEmployer
              ? `Your business transactions (${scopedTransactions.length})`
              : `Your shift payouts (${scopedTransactions.length})`}
          </h2>
          <span className="inline-flex items-center gap-1.5 text-xs text-[#64748B]">
            <Lock className="h-3 w-3 text-[#0F766E]" aria-hidden="true" />
            Private to your account
          </span>
        </div>

        {scopedTransactions.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#64748B]">
            {isEmployer
              ? 'No escrow transactions for your business yet. Fund one of your posted shifts below.'
              : 'No shift payouts yet. Apply to a nearby shift to get started.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold text-[#475569]">
                  <th className="px-5 py-3">{isEmployer ? 'Shift & worker' : 'Shift & employer'}</th>
                  <th className="px-4 py-3">Reference</th>
                  <th className="px-4 py-3 text-right">{isEmployer ? 'Shift pay' : 'Your payout'}</th>
                  <th className="px-4 py-3 text-right">{isEmployer ? 'Fee (5%)' : 'Worker fee'}</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {scopedTransactions.map((tx) => {
                  const ratingField = isEmployer ? tx.employerRatingGiven : tx.workerRatingGiven;
                  const workerLabel = isEmployer
                    ? formatWorkerDisplayName(
                        tx.workerName,
                        workerProfile.privacy,
                        tx.status === 'escrow_held' ||
                          tx.status === 'in_progress' ||
                          tx.status === 'released'
                      )
                    : tx.employerName;

                  return (
                    <tr key={tx.id} className="hover:bg-[#F8FAFC]">
                      <td className="px-5 py-3.5">
                        <div className="font-semibold text-[#0F172A]">{tx.shiftTitle}</div>
                        <div className="text-xs text-[#64748B]">
                          {isEmployer ? `Worker: ${workerLabel}` : `From: ${workerLabel}`}
                          {tx.disputeReason ? ` · Note: ${tx.disputeReason}` : ''}
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <button
                          type="button"
                          onClick={() => handleCopyRef(tx.referenceCode)}
                          className="font-mono inline-flex items-center gap-1.5 text-xs tabular-nums text-[#334155] hover:text-[#0F766E]"
                        >
                          {tx.referenceCode}
                          {copiedId === tx.referenceCode ? (
                            <Check className="h-3 w-3 text-[#0F766E]" />
                          ) : (
                            <Copy className="h-3 w-3 text-[#94A3B8]" />
                          )}
                        </button>
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-xs font-semibold tabular-nums text-[#0F172A]">
                        {formatRupees(tx.shiftPay)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums text-[#64748B]">
                        {isEmployer ? formatRupees(tx.employerFee) : '₹0 (0%)'}
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`text-xs font-semibold ${
                            tx.status === 'released'
                              ? 'text-[#0F766E]'
                              : tx.status === 'disputed'
                              ? 'text-[#B91C1C]'
                              : 'text-[#B45309]'
                          }`}
                        >
                          {getEscrowStatusLabel(tx.status)}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex flex-wrap justify-end gap-1.5">
                          {(tx.status === 'escrow_held' || tx.status === 'in_progress') && (
                            <>
                              {isEmployer ? (
                                <button
                                  type="button"
                                  onClick={() => onReleasePayout(tx.id)}
                                  className="rounded-md bg-[#0F766E] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0D5E57]"
                                >
                                  Release pay
                                </button>
                              ) : (
                                <span className="self-center text-xs text-[#64748B]">
                                  Awaiting release
                                </span>
                              )}
                              <button
                                type="button"
                                onClick={() => setDisputeTxId(tx.id)}
                                className="rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#475569] hover:border-[#FECACA] hover:text-[#B91C1C]"
                              >
                                {isEmployer ? 'Hold' : 'Report issue'}
                              </button>
                            </>
                          )}
                          {tx.status === 'disputed' && (
                            isEmployer ? (
                              <button
                                type="button"
                                onClick={() => onResolveDispute(tx.id)}
                                className="rounded-md bg-[#0F172A] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1E293B]"
                              >
                                Resolve & release
                              </button>
                            ) : (
                              <span className="text-xs font-medium text-[#B91C1C]">
                                Under review
                              </span>
                            )
                          )}
                          {tx.status === 'released' && (
                            ratingField ? (
                              <span className="font-mono text-xs font-semibold tabular-nums text-[#0F766E]">
                                Rated {ratingField}/5 ★
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => onRateTransaction(tx.id, activeRole, 5)}
                                className="rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0F172A] hover:bg-[#F1F5F9]"
                              >
                                Rate 5 ★
                              </button>
                            )
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Dispute inline panel */}
      {disputeTxId && (
        <form
          onSubmit={handleSubmitDispute}
          className="mb-8 rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-5"
        >
          <div className="flex items-center gap-2 text-sm font-bold text-[#991B1B]">
            <ShieldAlert className="h-4 w-4" />
            Place escrow payout on hold (sandbox review)
          </div>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              value={disputeReason}
              onChange={(e) => setDisputeReason(e.target.value)}
              placeholder="Explain why payment needs review (e.g. hours discrepancy)"
              className="field-input flex-1"
            />
            <button
              type="submit"
              className="rounded-lg bg-[#B91C1C] px-4 py-2 text-sm font-semibold text-white hover:bg-[#991B1B]"
            >
              Submit hold
            </button>
            <button
              type="button"
              onClick={() => {
                setDisputeTxId(null);
                setDisputeReason('');
              }}
              className="btn-secondary"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Lower section: strictly role-specific */}
      {isEmployer ? (
        <section className="rounded-xl border border-[#E2E8F0] bg-white p-5">
          <h2 className="text-base font-bold text-[#0F172A]">
            Your unfunded shifts ({ownUnfundedShifts.length})
          </h2>
          <p className="mt-0.5 text-xs text-[#64748B]">
            Only shifts posted by {employerBusinessName} appear here.
          </p>
          {ownUnfundedShifts.length === 0 ? (
            <p className="mt-4 text-sm text-[#64748B]">
              All of your current shifts are funded in escrow.
            </p>
          ) : (
            <div className="mt-4 divide-y divide-[#E2E8F0]">
              {ownUnfundedShifts.map((shift) => (
                <div key={shift.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-[#0F172A]">{shift.title}</div>
                    <div className="text-xs text-[#64748B]">
                      {shift.loc} · <span className="font-mono tabular-nums">{formatRupees(shift.pay)}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenEscrowCheckout(shift)}
                    className="btn-primary shrink-0 py-1.5 text-xs"
                  >
                    Fund escrow
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      ) : (
        <section className="rounded-xl border border-[#E2E8F0] bg-white p-5">
          <h2 className="text-base font-bold text-[#0F172A]">Transparent fee comparison</h2>
          <p className="mt-0.5 text-xs text-[#64748B]">
            See what you keep on KaamNow vs typical 15%-cut freelance sites.
          </p>

          <div className="mt-4 max-w-2xl">
            <div className="mb-1.5 flex items-baseline justify-between">
              <label htmlFor="fee-calc-slider" className="text-xs font-semibold text-[#334155]">
                Shift value
              </label>
              <span className="font-mono text-base font-semibold tabular-nums text-[#0F172A]">
                {formatRupees(calc.shiftPay)}
              </span>
            </div>
            <input
              id="fee-calc-slider"
              type="range"
              min={300}
              max={3000}
              step={50}
              value={calcPay}
              onChange={(e) => setCalcPay(Number(e.target.value))}
              className="kaamnow-slider w-full"
            />
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-[#99F6E4] bg-[#F0FDFA] p-3.5">
              <div className="text-xs font-semibold text-[#0F766E]">KaamNow take-home</div>
              <div className="mt-1 font-mono text-xl font-bold tabular-nums text-[#0F766E]">
                {formatRupees(calc.netWorkerPayout)}
              </div>
              <div className="mt-1 text-[11px] text-[#334155]">
                0% worker cut · Same-day UPI payout
              </div>
            </div>
            <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
              <div className="text-xs font-semibold text-[#475569]">Typical freelance site (15%)</div>
              <div className="mt-1 font-mono text-xl font-bold tabular-nums text-[#64748B]">
                {formatRupees(calc.shiftPay - typicalFreelanceCut)}
              </div>
              <div className="mt-1 text-[11px] text-[#64748B]">
                You lose {formatRupees(typicalFreelanceCut)} + 7–14 day hold
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
