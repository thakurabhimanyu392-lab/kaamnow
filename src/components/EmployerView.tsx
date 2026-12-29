import { Lock, Plus, ShieldCheck, Users } from 'lucide-react';
import { useMemo, useState } from 'react';
import { BENGALURU_LOCALITIES, PEER_WORKERS, SKILL_CATALOG } from '../data/seed';
import { computeRoleLedgerTotals, getEscrowStatusLabel } from '../lib/marketplace';
import { formatRupees, rankWorkersForShift } from '../lib/matching';
import {
  formatWorkerLocation,
  formatWorkerPhone,
  isEmployerOwnShift,
  isEmployerOwnTransaction,
} from '../lib/privacy';
import type { EscrowTransaction, Shift, SkillCategory, WorkerProfile } from '../types/kaamnow';
import { WorkerAvatar } from './WorkerAvatar';

interface EmployerViewProps {
  businessName: string;
  employerName: string;
  profile: WorkerProfile;
  shifts: Shift[];
  transactions: EscrowTransaction[];
  appliedShiftIds: number[];
  onPostShift: (shift: Shift) => void;
  onOpenEscrowCheckout: (shift: Shift) => void;
  onOpenPayments: () => void;
}

type EmployerTab = 'overview' | 'post' | 'dispatch';

export function EmployerView({
  businessName,
  employerName,
  profile,
  shifts,
  transactions,
  appliedShiftIds,
  onPostShift,
  onOpenEscrowCheckout,
  onOpenPayments,
}: EmployerViewProps) {
  const [tab, setTab] = useState<EmployerTab>('overview');
  const [title, setTitle] = useState('');
  const [locality, setLocality] = useState(BENGALURU_LOCALITIES[0].name);
  const [date, setDate] = useState('2026-12-25');
  const [start, setStart] = useState('11:00');
  const [end, setEnd] = useState('21:00');
  const [pay, setPay] = useState('850');
  const [skill, setSkill] = useState('Waiting tables');
  const [formError, setFormError] = useState('');
  const [acceptedWorkerId, setAcceptedWorkerId] = useState<string | null>(null);
  const [lastPostedShift, setLastPostedShift] = useState<Shift | null>(null);

  // Strict business isolation: only this employer's own shifts & escrow records
  const ownShifts = useMemo(
    () => shifts.filter((s) => isEmployerOwnShift(s, businessName)),
    [shifts, businessName]
  );
  const ownTransactions = useMemo(
    () => transactions.filter((tx) => isEmployerOwnTransaction(tx, businessName)),
    [transactions, businessName]
  );
  const totals = useMemo(() => computeRoleLedgerTotals(ownTransactions), [ownTransactions]);

  const ownAppliedCount = ownShifts.filter((s) => appliedShiftIds.includes(s.id)).length;
  const hasAppliedToOwnShift = ownAppliedCount > 0;
  const isConfirmedWithCurrentWorker = ownTransactions.some(
    (tx) => tx.status === 'escrow_held' || tx.status === 'in_progress' || tx.status === 'released'
  );

  const selectedLocObj =
    BENGALURU_LOCALITIES.find((l) => l.name === locality) ?? BENGALURU_LOCALITIES[0];

  const rankedWorkers = useMemo(
    () =>
      rankWorkersForShift(
        {
          lat: selectedLocObj.lat,
          lng: selectedLocObj.lng,
          requiredSkills: [skill],
        },
        profile,
        PEER_WORKERS,
        10,
        {
          maskForEmployer: true,
          hasAppliedToShift: hasAppliedToOwnShift,
          isConfirmed: isConfirmedWithCurrentWorker,
        }
      ),
    [selectedLocObj, skill, profile, hasAppliedToOwnShift, isConfirmedWithCurrentWorker]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    const numericPay = Number(pay);
    if (trimmedTitle.length < 3) {
      setFormError('Describe the shift (at least 3 characters).');
      return;
    }
    if (!Number.isFinite(numericPay) || numericPay < 150) {
      setFormError('Shift pay must be at least ₹150.');
      return;
    }

    const skillEntry = SKILL_CATALOG.find((s) => s.name === skill);
    const cat: SkillCategory = skillEntry?.category ?? 'Restaurant & Café';

    const newShift: Shift = {
      id: Date.now(),
      title: trimmedTitle,
      biz: businessName,
      ownerBusinessName: businessName,
      cat,
      requiredSkills: [skill],
      pay: Math.round(numericPay),
      when: `${date} · ${start}–${end}`,
      loc: selectedLocObj.name,
      lat: selectedLocObj.lat,
      lng: selectedLocObj.lng,
      rating: 4.8,
      urgent: true,
      durationLabel: 'New',
      isUserPosted: true,
    };

    onPostShift(newShift);
    setLastPostedShift(newShift);
    setAcceptedWorkerId(null);
    setFormError('');
    setTitle('');
    setTab('dispatch');

    const topCandidate = rankedWorkers.find((w) => w.availableNow && w.inRadius) ?? rankedWorkers[0];
    if (topCandidate) {
      window.setTimeout(() => setAcceptedWorkerId(topCandidate.id), 750);
    }
  };

  return (
    <div>
      {/* Distinct dark slate hiring command header */}
      <section className="border-b border-[#1E293B] bg-[#0F172A] text-white">
        <div className="mx-auto max-w-[1220px] px-4 py-8 sm:px-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="font-mono text-xs font-medium text-[#5EEAD4]">
                Employer Workspace · {businessName}
              </p>
              <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                Hiring dashboard
              </h1>
              <p className="mt-1 max-w-2xl text-sm text-[#94A3B8]">
                Manage only your business’s shifts, escrow deposits, and matched candidates. Signed in as {employerName}.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 shrink-0">
              <button
                type="button"
                onClick={onOpenPayments}
                className="inline-flex h-10 items-center justify-center rounded-lg border border-[#334155] bg-[#1E293B] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#334155]"
              >
                Escrow billing
              </button>
              <button
                type="button"
                onClick={() => setTab('post')}
                className="btn-primary h-10 px-4"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Post a shift
              </button>
            </div>
          </div>

          {/* Business-scoped KPI strip */}
          <div className="mt-7 grid grid-cols-2 gap-4 border-t border-[#1E293B] pt-6 sm:grid-cols-4">
            <div>
              <div className="font-mono text-2xl font-semibold tabular-nums text-white">
                {ownShifts.length}
              </div>
              <div className="mt-0.5 text-xs text-[#94A3B8]">Your active shifts</div>
            </div>
            <div>
              <div className="font-mono text-2xl font-semibold tabular-nums text-[#5EEAD4]">
                {formatRupees(totals.heldAmount)}
              </div>
              <div className="mt-0.5 text-xs text-[#94A3B8]">Locked in escrow</div>
            </div>
            <div>
              <div className="font-mono text-2xl font-semibold tabular-nums text-white">
                {ownAppliedCount}
              </div>
              <div className="mt-0.5 text-xs text-[#94A3B8]">Confirmed applicants</div>
            </div>
            <div>
              <div className="font-mono text-2xl font-semibold tabular-nums text-white">
                {formatRupees(totals.releasedToWorkers)}
              </div>
              <div className="mt-0.5 text-xs text-[#94A3B8]">Settled payouts</div>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1220px] px-4 py-7 sm:px-6">
        {/* Hiring Workspace Sub-tabs */}
        <div
          role="tablist"
          aria-label="Employer dashboard sections"
          className="mb-6 flex flex-wrap gap-6 border-b border-[#E2E8F0]"
        >
          {(
            [
              { id: 'overview', label: `Your shifts (${ownShifts.length})` },
              { id: 'post', label: 'Post a shift' },
              { id: 'dispatch', label: `Candidates (${rankedWorkers.length})` },
            ] as const
          ).map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(item.id)}
                className={`relative whitespace-nowrap pb-3 text-sm font-semibold transition-colors ${
                  active ? 'text-[#0F172A]' : 'text-[#64748B] hover:text-[#0F172A]'
                }`}
              >
                {item.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-[-1px] h-[2px] bg-[#0F172A]"
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Overview Tab: Only this employer's shifts */}
        {tab === 'overview' && (
          <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr] lg:items-start">
            <section className="rounded-xl border border-[#E2E8F0] bg-white">
              <div className="flex items-center justify-between border-b border-[#E2E8F0] px-5 py-4">
                <div>
                  <h2 className="text-base font-bold text-[#0F172A]">Active shifts for {businessName}</h2>
                  <p className="text-xs text-[#64748B]">
                    Other businesses’ shifts and worker earnings are strictly hidden from this account.
                  </p>
                </div>
              </div>

              {ownShifts.length === 0 ? (
                <div className="p-8 text-center">
                  <p className="text-sm font-semibold text-[#0F172A]">No shifts posted yet</p>
                  <button
                    type="button"
                    onClick={() => setTab('post')}
                    className="btn-primary mt-4"
                  >
                    Post your first shift
                  </button>
                </div>
              ) : (
                <ul className="divide-y divide-[#E2E8F0]">
                  {ownShifts.map((shift) => {
                    const tx = ownTransactions.find((t) => t.shiftId === shift.id);
                    const hasApplicant = appliedShiftIds.includes(shift.id);
                    return (
                      <li key={shift.id} className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-baseline gap-x-2">
                            <h3 className="text-sm font-bold text-[#0F172A]">{shift.title}</h3>
                            <span className="font-mono text-xs font-semibold tabular-nums text-[#0F172A]">
                              {formatRupees(shift.pay)}
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs text-[#64748B]">
                            {shift.loc} · {shift.when} · {shift.requiredSkills.join(', ')}
                          </p>
                          <div className="mt-2 flex flex-wrap items-center gap-3 text-xs">
                            <span className="inline-flex items-center gap-1 font-medium text-[#334155]">
                              <Users className="h-3.5 w-3.5 text-[#64748B]" aria-hidden="true" />
                              {hasApplicant ? '1 worker applied' : 'Awaiting applicants'}
                            </span>
                            {tx && (
                              <span className="inline-flex items-center gap-1 font-semibold text-[#0F766E]">
                                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                                {getEscrowStatusLabel(tx.status)}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {tx ? (
                            <button
                              type="button"
                              onClick={onOpenPayments}
                              className="btn-secondary py-1.5 text-xs"
                            >
                              Manage escrow
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onOpenEscrowCheckout(shift)}
                              className="btn-primary py-1.5 text-xs"
                            >
                              Fund escrow
                            </button>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            {/* Right Sidebar: Workspace Isolation & Quick Actions */}
            <aside className="space-y-4">
              <div className="rounded-xl border border-[#E2E8F0] bg-white p-5">
                <h2 className="text-sm font-bold text-[#0F172A]">Quick hiring checklist</h2>
                <ul className="mt-3 space-y-2 text-xs text-[#475569]">
                  <li>1. Post shift pay, location & required skill.</li>
                  <li>2. Lock upfront escrow (5% fee; worker keeps 100%).</li>
                  <li>3. Share check-in code <strong className="font-mono text-[#0F172A]">4821</strong> on arrival.</li>
                  <li>4. Release payout from Escrow billing once shift ends.</li>
                </ul>
                <button
                  type="button"
                  onClick={() => setTab('dispatch')}
                  className="btn-dark mt-4 w-full py-2 text-xs"
                >
                  View matched candidates
                </button>
              </div>

              <div className="flex items-start gap-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-xs text-[#475569]">
                <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#0F766E]" aria-hidden="true" />
                <div>
                  <div className="font-semibold text-[#0F172A]">Data isolation active</div>
                  <p className="mt-0.5 leading-relaxed">
                    You only see shifts posted by {businessName}. Worker contact info, UPI ID, and personal earnings remain hidden unless allowed by the worker’s privacy settings.
                  </p>
                </div>
              </div>
            </aside>
          </div>
        )}

        {/* Post Shift Tab */}
        {tab === 'post' && (
          <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
            <form onSubmit={handleSubmit} className="rounded-xl border border-[#E2E8F0] bg-white p-6">
              <h2 className="text-base font-bold text-[#0F172A]">Publish a new shift</h2>
              <p className="mt-0.5 text-xs text-[#64748B]">
                Posted strictly under {businessName}. 5% employer protection fee; workers keep 100%.
              </p>

              <div className="mt-5 space-y-4">
                <div>
                  <label htmlFor="emp-title" className="mb-1 block text-xs font-semibold text-[#334155]">
                    Shift title
                  </label>
                  <input
                    id="emp-title"
                    type="text"
                    value={title}
                    onChange={(e) => {
                      setTitle(e.target.value);
                      if (formError) setFormError('');
                    }}
                    placeholder="e.g. Waiter for weekend lunch rush"
                    className="field-input"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="emp-loc" className="mb-1 block text-xs font-semibold text-[#334155]">
                      Locality
                    </label>
                    <select
                      id="emp-loc"
                      value={locality}
                      onChange={(e) => setLocality(e.target.value)}
                      className="field-input"
                    >
                      {BENGALURU_LOCALITIES.map((loc) => (
                        <option key={loc.name} value={loc.name}>
                          {loc.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="emp-date" className="mb-1 block text-xs font-semibold text-[#334155]">
                      Date
                    </label>
                    <input
                      id="emp-date"
                      type="date"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="field-input font-mono tabular-nums"
                    />
                  </div>

                  <div>
                    <label htmlFor="emp-start" className="mb-1 block text-xs font-semibold text-[#334155]">
                      Start time
                    </label>
                    <input
                      id="emp-start"
                      type="time"
                      value={start}
                      onChange={(e) => setStart(e.target.value)}
                      className="field-input font-mono tabular-nums"
                    />
                  </div>

                  <div>
                    <label htmlFor="emp-end" className="mb-1 block text-xs font-semibold text-[#334155]">
                      End time
                    </label>
                    <input
                      id="emp-end"
                      type="time"
                      value={end}
                      onChange={(e) => setEnd(e.target.value)}
                      className="field-input font-mono tabular-nums"
                    />
                  </div>

                  <div>
                    <label htmlFor="emp-pay" className="mb-1 block text-xs font-semibold text-[#334155]">
                      Total shift pay (₹)
                    </label>
                    <input
                      id="emp-pay"
                      type="number"
                      min={150}
                      step={50}
                      value={pay}
                      onChange={(e) => setPay(e.target.value)}
                      className="field-input font-mono tabular-nums"
                    />
                  </div>

                  <div>
                    <label htmlFor="emp-skill" className="mb-1 block text-xs font-semibold text-[#334155]">
                      Required skill
                    </label>
                    <select
                      id="emp-skill"
                      value={skill}
                      onChange={(e) => setSkill(e.target.value)}
                      className="field-input"
                    >
                      {SKILL_CATALOG.map((item) => (
                        <option key={item.name} value={item.name}>
                          {item.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {formError && (
                <p role="alert" className="mt-3 text-xs font-medium text-[#B91C1C]">
                  {formError}
                </p>
              )}

              <button type="submit" className="btn-primary mt-5 w-full py-2.5">
                Publish shift & dispatch nearest worker
              </button>
            </form>

            <div className="rounded-xl border border-[#E2E8F0] bg-white p-6">
              <h2 className="text-base font-bold text-[#0F172A]">
                Preview matching — {selectedLocObj.name}
              </h2>
              <p className="mt-0.5 text-xs text-[#64748B]">
                Only workers who allow employer discovery in their privacy settings appear here.
              </p>

              <ul className="mt-4 divide-y divide-[#E2E8F0]">
                {rankedWorkers.map((worker, index) => (
                  <li key={worker.id} className="flex items-center gap-3 py-3">
                    <span className="font-mono w-5 text-xs font-semibold tabular-nums text-[#64748B]">
                      {index + 1}.
                    </span>
                    <WorkerAvatar name={worker.name} src={worker.avatarUrl} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline gap-x-2">
                        <span className="text-sm font-semibold text-[#0F172A]">{worker.name}</span>
                        <span className="font-mono text-xs tabular-nums text-[#B45309]">
                          {worker.rating.toFixed(1)} ★
                        </span>
                      </div>
                      <p className="font-mono text-[11px] tabular-nums text-[#64748B]">
                        {worker.distanceKm} km · {worker.locality}
                      </p>
                    </div>
                    <span className="shrink-0 text-xs font-medium text-[#64748B]">
                      {!worker.availableNow
                        ? 'Paused'
                        : !worker.inRadius
                        ? 'Out of range'
                        : index === 0
                        ? 'Offered first'
                        : 'Queued'}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {/* Candidates & Dispatch Tab (strictly honors WorkerPrivacySettings) */}
        {tab === 'dispatch' && (
          <section className="rounded-xl border border-[#E2E8F0] bg-white p-6">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-2 border-b border-[#E2E8F0] pb-4">
              <div>
                <h2 className="text-base font-bold text-[#0F172A]">
                  Matched candidates — {selectedLocObj.name}
                </h2>
                <p className="mt-0.5 text-xs text-[#64748B]">
                  {lastPostedShift
                    ? `Dispatched “${lastPostedShift.title}” for ${lastPostedShift.requiredSkills[0]}.`
                    : `Respects each worker’s privacy controls. Contact details unlock after escrow funding.`}
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0F766E]">
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                Privacy rules enforced
              </span>
            </div>

            {rankedWorkers.length === 0 ? (
              <p className="py-8 text-center text-sm text-[#64748B]">
                No discoverable candidates match right now. Workers set to hidden are omitted automatically.
              </p>
            ) : (
              <div className="divide-y divide-[#E2E8F0]">
                {rankedWorkers.map((worker, index) => {
                  const isAccepted = acceptedWorkerId === worker.id;
                  const contactLabel = worker.isCurrentUser
                    ? formatWorkerPhone(profile.phone, profile.privacy, isConfirmedWithCurrentWorker)
                    : 'Unlocked after booking';
                  const locationLabel = worker.isCurrentUser
                    ? formatWorkerLocation(
                        profile.location,
                        profile.privacy,
                        isConfirmedWithCurrentWorker
                      )
                    : worker.locality;

                  return (
                    <div key={worker.id} className="flex flex-wrap items-center gap-4 py-4">
                      <span className="font-mono w-5 text-xs font-semibold tabular-nums text-[#64748B]">
                        {index + 1}.
                      </span>
                      <WorkerAvatar name={worker.name} src={worker.avatarUrl} size="md" />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-baseline gap-x-2">
                          <span className="text-sm font-bold text-[#0F172A]">{worker.name}</span>
                          <span className="font-mono text-xs tabular-nums text-[#B45309]">
                            {worker.rating.toFixed(1)} ★
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-[#64748B]">
                          {locationLabel} ·{' '}
                          <span className="font-mono tabular-nums">{worker.distanceKm} km</span> ·{' '}
                          {worker.matchedSkills.length > 0
                            ? `Matches ${worker.matchedSkills.join(', ')}`
                            : worker.skills.slice(0, 2).join(', ')}
                        </p>
                        <p className="mt-1 font-mono text-[11px] text-[#475569]">
                          Phone: {contactLabel}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 text-xs font-semibold ${
                          isAccepted
                            ? 'text-[#0F766E]'
                            : !worker.availableNow || !worker.inRadius
                            ? 'text-[#94A3B8]'
                            : index === 0
                            ? 'text-[#0F172A]'
                            : 'text-[#64748B]'
                        }`}
                      >
                        {isAccepted
                          ? 'Accepted'
                          : !worker.availableNow
                          ? 'Paused'
                          : !worker.inRadius
                          ? 'Out of range'
                          : index === 0
                          ? 'Offered first'
                          : 'Queued'}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
