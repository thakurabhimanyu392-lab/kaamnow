import { Check, MapPin, ShieldCheck } from 'lucide-react';
import { useMemo, useState } from 'react';
import { SKILL_CATEGORIES } from '../data/seed';
import { getEscrowStatusLabel } from '../lib/marketplace';
import { formatRupees, matchAndRankShifts } from '../lib/matching';
import type { EscrowTransaction, Shift, SkillCategory, WorkerProfile } from '../types/kaamnow';

interface ShiftsViewProps {
  profile: WorkerProfile;
  shifts: Shift[];
  transactions: EscrowTransaction[];
  appliedShiftIds: number[];
  checkedInShiftIds: number[];
  onApply: (shift: Shift) => void;
  onCheckIn: (shiftId: number) => void;
  onEditLocation: () => void;
  onOpenCourses: () => void;
  onOpenPayments: () => void;
  onNotify: (msg: string) => void;
}

type ShiftFilterMode = 'all' | 'radius' | 'skills';

export function ShiftsView({
  profile,
  shifts,
  transactions,
  appliedShiftIds,
  checkedInShiftIds,
  onApply,
  onCheckIn,
  onEditLocation,
  onOpenCourses,
  onOpenPayments,
  onNotify,
}: ShiftsViewProps) {
  const [subTab, setSubTab] = useState<'nearby' | 'mine'>('nearby');
  const [filterMode, setFilterMode] = useState<ShiftFilterMode>('all');
  const [category, setCategory] = useState<'All' | SkillCategory>('All');
  const [codeInputs, setCodeInputs] = useState<Record<number, string>>({});

  const rankedShifts = useMemo(() => matchAndRankShifts(shifts, profile), [shifts, profile]);

  const txByShiftId = useMemo(() => {
    const map = new Map<number, EscrowTransaction>();
    for (const tx of transactions) map.set(tx.shiftId, tx);
    return map;
  }, [transactions]);

  const filteredShifts = useMemo(() => {
    return rankedShifts.filter((shift) => {
      if (category !== 'All' && shift.cat !== category) return false;
      if (filterMode === 'radius' && !shift.inRadius) return false;
      if (filterMode === 'skills' && shift.matchedSkills.length === 0) return false;
      return true;
    });
  }, [rankedShifts, category, filterMode]);

  const myShifts = useMemo(
    () => rankedShifts.filter((s) => appliedShiftIds.includes(s.id)),
    [rankedShifts, appliedShiftIds]
  );

  const inRadiusCount = rankedShifts.filter((s) => s.inRadius).length;

  const handleCheckInSubmit = (shiftId: number) => {
    const code = (codeInputs[shiftId] || '').trim();
    if (code === '4821') {
      onCheckIn(shiftId);
    } else {
      onNotify('Invalid check-in code. Use sandbox code 4821.');
    }
  };

  return (
    <div className="mx-auto max-w-[1220px] px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-col gap-4 border-b border-[#E2E8F0] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#0F172A] sm:text-3xl">
            Shifts near {profile.location.locality}
          </h1>
          <p className="mt-1 font-mono text-xs tabular-nums text-[#64748B]">
            {inRadiusCount}/{shifts.length} shifts inside {profile.location.radiusKm} km · Pay goal{' '}
            {formatRupees(profile.minDailyPay)}+ · 0% worker fee
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={onOpenCourses} className="btn-secondary">
            Skill badges
          </button>
          <button type="button" onClick={onEditLocation} className="btn-secondary">
            <MapPin className="h-4 w-4 text-[#0F766E]" aria-hidden="true" />
            Change pin or radius
          </button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
          <div className="font-mono text-xl font-semibold tabular-nums text-[#0F172A]">
            {formatRupees(profile.weeklyEarned)}
          </div>
          <div className="mt-0.5 text-xs text-[#64748B]">Earned this week</div>
        </div>
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
          <div className="font-mono text-xl font-semibold tabular-nums text-[#0F172A]">
            {profile.completedShifts}
          </div>
          <div className="mt-0.5 text-xs text-[#64748B]">Shifts completed</div>
        </div>
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
          <div className="font-mono text-xl font-semibold tabular-nums text-[#0F172A]">
            {profile.rating.toFixed(1)} ★
          </div>
          <div className="mt-0.5 text-xs text-[#64748B]">Worker rating</div>
        </div>
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
          <div className="font-mono text-xl font-semibold tabular-nums text-[#0F766E]">
            {appliedShiftIds.length}
          </div>
          <div className="mt-0.5 text-xs text-[#64748B]">Applied shifts</div>
        </div>
      </div>

      {/* Sub-tabs & Filters */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2" role="tablist" aria-label="Shift views">
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'nearby'}
            onClick={() => setSubTab('nearby')}
            className={subTab === 'nearby' ? 'btn-dark' : 'btn-secondary'}
          >
            Nearby ({filteredShifts.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'mine'}
            onClick={() => setSubTab('mine')}
            className={subTab === 'mine' ? 'btn-dark' : 'btn-secondary'}
          >
            My shifts ({myShifts.length})
          </button>
        </div>

        {subTab === 'nearby' && (
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex rounded-lg border border-[#E2E8F0] bg-[#F1F5F9] p-0.5">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'radius', label: `Within ${profile.location.radiusKm} km` },
                  { id: 'skills', label: 'Skill match' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFilterMode(opt.id)}
                  className={`whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                    filterMode === opt.id
                      ? 'bg-white text-[#0F172A] shadow-sm'
                      : 'text-[#64748B] hover:text-[#0F172A]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <label htmlFor="shift-cat-filter" className="sr-only">
              Filter by work category
            </label>
            <select
              id="shift-cat-filter"
              value={category}
              onChange={(e) => setCategory(e.target.value as 'All' | SkillCategory)}
              className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
            >
              <option value="All">All categories</option>
              {SKILL_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {subTab === 'nearby' ? (
        filteredShifts.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-white p-10 text-center">
            <h2 className="text-base font-bold text-[#0F172A]">No shifts match this filter</h2>
            <p className="mt-1 text-xs text-[#64748B]">
              Widen your travel radius or clear the category filter.
            </p>
            <button
              type="button"
              onClick={() => {
                setFilterMode('all');
                setCategory('All');
              }}
              className="btn-dark mt-4"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredShifts.map((shift) => {
              const applied = appliedShiftIds.includes(shift.id);
              const tx = txByShiftId.get(shift.id);
              return (
                <article
                  key={shift.id}
                  className="flex flex-col rounded-xl border border-[#E2E8F0] bg-white p-5 transition-colors hover:border-[#CBD5E1]"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-mono text-lg font-semibold tabular-nums text-[#0F172A]">
                      {formatRupees(shift.pay)}
                    </span>
                    <span
                      className={`text-xs font-semibold ${
                        shift.urgent ? 'text-[#B45309]' : 'text-[#64748B]'
                      }`}
                    >
                      {shift.urgent ? 'Urgent' : shift.durationLabel}
                    </span>
                  </div>

                  <h2 className="mt-2 text-base font-bold text-[#0F172A]">{shift.title}</h2>
                  <p className="mt-1 text-xs text-[#64748B]">
                    {shift.biz} · {shift.rating.toFixed(1)} ★ · {shift.cat}
                  </p>
                  <p className="mt-2 text-sm text-[#334155]">{shift.when}</p>
                  <p className="mt-1 font-mono text-xs tabular-nums text-[#64748B]">
                    {shift.loc} · {shift.distanceKm} km ·{' '}
                    <span className={shift.inRadius ? 'font-semibold text-[#0F766E]' : ''}>
                      {shift.inRadius ? 'Inside radius' : 'Outside radius'}
                    </span>
                  </p>

                  {tx && (
                    <p className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-medium text-[#0F766E]">
                      <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      {getEscrowStatusLabel(tx.status)}
                    </p>
                  )}

                  {shift.matchedSkills.length > 0 && (
                    <p className="mt-1 text-xs text-[#475569]">
                      Skill match: {shift.matchedSkills.join(', ')}
                    </p>
                  )}

                  <div className="mt-auto pt-4">
                    <button
                      type="button"
                      disabled={applied}
                      onClick={() => onApply(shift)}
                      className={`w-full ${applied ? 'btn-secondary text-[#0F766E]' : 'btn-primary'}`}
                    >
                      {applied ? (
                        <>
                          <Check className="h-4 w-4" aria-hidden="true" /> Applied
                        </>
                      ) : (
                        'Apply for shift'
                      )}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )
      ) : myShifts.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-white p-10 text-center">
          <h2 className="text-base font-bold text-[#0F172A]">No applied shifts yet</h2>
          <p className="mt-1 text-xs text-[#64748B]">
            Apply to a nearby shift to view venue check-in and escrow status here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {myShifts.map((shift) => {
            const checkedIn = checkedInShiftIds.includes(shift.id);
            const tx = txByShiftId.get(shift.id);
            return (
              <article key={shift.id} className="rounded-xl border border-[#E2E8F0] bg-white p-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <h2 className="text-base font-bold text-[#0F172A]">{shift.title}</h2>
                    <p className="mt-0.5 text-xs text-[#64748B]">
                      {shift.biz} ({shift.rating.toFixed(1)} ★) · {shift.loc} ·{' '}
                      <span className="font-mono tabular-nums">{shift.distanceKm} km</span>
                    </p>
                  </div>
                  <div className="text-right">
                    <div className="font-mono text-base font-semibold tabular-nums text-[#0F172A]">
                      {formatRupees(shift.pay)}
                    </div>
                    <div className="text-xs font-medium text-[#0F766E]">
                      {tx ? getEscrowStatusLabel(tx.status) : 'Awaiting escrow'}
                    </div>
                  </div>
                </div>

                <p className="mt-2 text-sm text-[#334155]">{shift.when}</p>

                {checkedIn ? (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#99F6E4] bg-[#F0FDFA] px-4 py-2.5 text-xs font-medium text-[#0F766E]">
                    <span>
                      Checked in via venue code. Payout settles to{' '}
                      <strong className="font-mono">{profile.upiId || 'your UPI ID'}</strong> on release.
                    </span>
                    <button
                      type="button"
                      onClick={onOpenPayments}
                      className="font-semibold underline"
                    >
                      View escrow
                    </button>
                  </div>
                ) : (
                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <label htmlFor={`code-${shift.id}`} className="sr-only">
                      4-digit venue check-in code
                    </label>
                    <input
                      id={`code-${shift.id}`}
                      type="text"
                      maxLength={4}
                      placeholder="4-digit code"
                      value={codeInputs[shift.id] || ''}
                      onChange={(e) =>
                        setCodeInputs((prev) => ({ ...prev, [shift.id]: e.target.value }))
                      }
                      className="field-input w-36 font-mono tracking-[0.15em] tabular-nums"
                    />
                    <button
                      type="button"
                      onClick={() => handleCheckInSubmit(shift.id)}
                      className="btn-primary"
                    >
                      Check in
                    </button>
                    <span className="font-mono text-xs text-[#64748B]">Demo code: 4821</span>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
