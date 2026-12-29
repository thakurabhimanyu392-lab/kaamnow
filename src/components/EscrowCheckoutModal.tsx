import { Building2, CreditCard, Lock, Smartphone, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { calculateEscrowBreakdown } from '../lib/marketplace';
import { formatRupees } from '../lib/matching';
import type { PaymentMethod, Shift } from '../types/kaamnow';

interface EscrowCheckoutModalProps {
  open: boolean;
  shift: Shift | null;
  onClose: () => void;
  onConfirmFunding: (shift: Shift, method: PaymentMethod) => void;
}

export function EscrowCheckoutModal({
  open,
  shift,
  onClose,
  onConfirmFunding,
}: EscrowCheckoutModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [method, setMethod] = useState<PaymentMethod>('upi');
  const [upiInput, setUpiInput] = useState('cafearoma@okicici');
  const [cardLast4, setCardLast4] = useState('4242');
  const [bank, setBank] = useState('HDFC Bank');
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      setProcessing(false);
      setError('');
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  if (!open || !shift) return null;

  const breakdown = calculateEscrowBreakdown(shift.pay);

  const handlePay = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (method === 'upi' && !upiInput.includes('@')) {
      setError('Enter a valid sandbox UPI ID (e.g. business@okicici).');
      return;
    }
    if (method === 'card' && cardLast4.replace(/\D/g, '').length < 4) {
      setError('Enter the last 4 digits of a test card.');
      return;
    }

    setProcessing(true);
    window.setTimeout(() => {
      setProcessing(false);
      onConfirmFunding(shift, method);
      onClose();
    }, 650);
  };

  return (
    <dialog
      ref={dialogRef}
      onCancel={(e) => {
        e.preventDefault();
        if (!processing) onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current && !processing) onClose();
      }}
      aria-labelledby="escrow-title"
      className="m-auto w-[min(94vw,480px)] rounded-xl border border-[#CBD5E1] bg-white p-0 text-[#0F172A] shadow-2xl backdrop:bg-[#0F172A]/45"
    >
      <div className="flex items-center justify-between border-b border-[#E2E8F0] px-6 py-4">
        <div>
          <h2 id="escrow-title" className="text-base font-bold text-[#0F172A]">
            Fund shift escrow
          </h2>
          <p className="text-xs text-[#64748B]">Sandbox gateway · No real payment is charged</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          disabled={processing}
          aria-label="Close escrow checkout"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E2E8F0] text-[#475569] hover:bg-[#F8FAFC]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <form onSubmit={handlePay} className="space-y-5 p-6">
        <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
          <div className="text-xs font-medium text-[#64748B]">{shift.biz} · {shift.loc}</div>
          <div className="mt-0.5 text-sm font-bold text-[#0F172A]">{shift.title}</div>
          <dl className="mt-3 space-y-1.5 border-t border-[#E2E8F0] pt-3 text-xs">
            <div className="flex justify-between">
              <dt className="text-[#475569]">Worker shift payout (100% protected)</dt>
              <dd className="font-mono font-medium tabular-nums text-[#0F172A]">
                {formatRupees(breakdown.shiftPay)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[#475569]">Platform escrow fee (5%)</dt>
              <dd className="font-mono font-medium tabular-nums text-[#0F172A]">
                {formatRupees(breakdown.employerFee)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[#475569]">Worker deduction</dt>
              <dd className="font-mono font-medium tabular-nums text-[#0F766E]">₹0</dd>
            </div>
            <div className="flex justify-between border-t border-[#E2E8F0] pt-2 text-sm font-bold text-[#0F172A]">
              <dt>Total locked in escrow</dt>
              <dd className="font-mono tabular-nums">{formatRupees(breakdown.totalCharged)}</dd>
            </div>
          </dl>
        </div>

        {/* Method Tabs */}
        <div>
          <span className="mb-2 block text-xs font-semibold text-[#334155]">Select payment method</span>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: 'upi', label: 'UPI', icon: Smartphone },
                { id: 'card', label: 'Card', icon: CreditCard },
                { id: 'netbanking', label: 'NetBank', icon: Building2 },
              ] as const
            ).map((opt) => {
              const Icon = opt.icon;
              const active = method === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setMethod(opt.id)}
                  className={`flex flex-col items-center justify-center gap-1 rounded-lg border py-2.5 text-xs font-semibold transition-colors ${
                    active
                      ? 'border-[#0F766E] bg-[#ECFDF5] text-[#0F766E]'
                      : 'border-[#CBD5E1] bg-white text-[#475569] hover:bg-[#F8FAFC]'
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {method === 'upi' && (
          <div>
            <label htmlFor="escrow-upi" className="mb-1 block text-xs font-semibold text-[#334155]">
              Employer UPI handle
            </label>
            <input
              id="escrow-upi"
              type="text"
              value={upiInput}
              onChange={(e) => setUpiInput(e.target.value)}
              className="field-input font-mono"
            />
          </div>
        )}

        {method === 'card' && (
          <div>
            <label htmlFor="escrow-card" className="mb-1 block text-xs font-semibold text-[#334155]">
              Test card (last 4 digits)
            </label>
            <input
              id="escrow-card"
              type="text"
              maxLength={4}
              value={cardLast4}
              onChange={(e) => setCardLast4(e.target.value)}
              className="field-input font-mono tabular-nums"
            />
          </div>
        )}

        {method === 'netbanking' && (
          <div>
            <label htmlFor="escrow-bank" className="mb-1 block text-xs font-semibold text-[#334155]">
              Select bank (sandbox)
            </label>
            <select
              id="escrow-bank"
              value={bank}
              onChange={(e) => setBank(e.target.value)}
              className="field-input"
            >
              <option>HDFC Bank</option>
              <option>ICICI Bank</option>
              <option>State Bank of India</option>
              <option>Axis Bank</option>
            </select>
          </div>
        )}

        {error && (
          <p role="alert" className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs font-medium text-[#B91C1C]">
            {error}
          </p>
        )}

        <button type="submit" disabled={processing} className="btn-primary w-full py-2.5">
          <Lock className="h-4 w-4" aria-hidden="true" />
          {processing
            ? 'Locking funds in sandbox escrow…'
            : `Authorize ${formatRupees(breakdown.totalCharged)} (Demo)`}
        </button>

        <p className="text-center text-[11px] text-[#64748B]">
          Funds stay frozen until the worker checks in and shift completion is confirmed. Ready for Razorpay swap later.
        </p>
      </form>
    </dialog>
  );
}
