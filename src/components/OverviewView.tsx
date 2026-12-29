import { ArrowRight, Check, Minus } from 'lucide-react';
import { HERO_CAFE_IMAGE_URL } from '../data/seed';
import { formatRupees } from '../lib/matching';
import type { AppView, Shift, UserRole, WorkerProfile } from '../types/kaamnow';

interface OverviewViewProps {
  profile: WorkerProfile;
  shifts: Shift[];
  onNavigate: (view: AppView) => void;
  onStartAsRole: (role: UserRole) => void;
}

const COMPARISON_ROWS = [
  {
    feature: 'Payment settlement speed',
    kaamnow: 'Same-day UPI after check-out',
    typical: '7–14 day invoice hold',
    highlight: true,
  },
  {
    feature: 'Worker commission deducted',
    kaamnow: '0% cut (100% shift pay kept)',
    typical: '10%–20% service fee deducted',
    highlight: true,
  },
  {
    feature: 'Protection before work starts',
    kaamnow: 'Upfront escrow funded by poster',
    typical: 'Often unpaid until dispute closes',
    highlight: true,
  },
  {
    feature: 'Finding nearby urgent shifts',
    kaamnow: 'Distance-first proximity dispatch',
    typical: 'Manual bidding wars & proposals',
    highlight: true,
  },
  {
    feature: 'Attendance & no-show safety',
    kaamnow: '4-digit venue check-in code',
    typical: 'Unverified chat agreements',
    highlight: false,
  },
  {
    feature: 'Dual-side account verification',
    kaamnow: 'Phone OTP + ID / Business status',
    typical: 'Poster often unverified',
    highlight: false,
  },
];

export function OverviewView({
  profile,
  shifts,
  onNavigate,
  onStartAsRole,
}: OverviewViewProps) {
  const featuredShifts = shifts.slice(0, 3);

  return (
    <div>
      {/* Editorial Split Hero */}
      <section className="border-b border-[#E2E8F0] bg-white">
        <div className="mx-auto max-w-[1220px] px-4 py-12 sm:px-6 lg:py-16">
          <div className="grid items-stretch gap-8 lg:grid-cols-[1.05fr_1fr] lg:gap-12">
            <div className="flex flex-col justify-center">
              <p className="font-mono text-xs font-medium text-[#0F766E]">
                Bengaluru pilot · Dual-verified local shift marketplace
              </p>
              <h1
                className="mt-3 text-4xl font-extrabold leading-[1.08] tracking-tight text-[#0F172A] sm:text-5xl"
                style={{ textWrap: 'balance' }}
              >
                Verified day shifts.
                <br />
                <span className="text-[#0F766E]">
                  <span className="whitespace-nowrap">Same-day</span> escrow payout.
                </span>
              </h1>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-[#475569]">
                Built to fix the slow hiring, hidden cuts, and unpaid delays of traditional freelance boards. Employers fund upfront escrow; the nearest verified worker checks in and gets paid the same day.
              </p>

              <div className="mt-7 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => onStartAsRole('worker')}
                  className="btn-primary px-5 py-2.5"
                >
                  Find work near me
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onStartAsRole('employer')}
                  className="btn-secondary px-5 py-2.5"
                >
                  Hire a shift worker
                </button>
              </div>
            </div>

            <div className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#F1F5F9]">
              <img
                src={HERO_CAFE_IMAGE_URL}
                alt="Young barista and server working together in a sunlit Bengaluru neighbourhood café"
                referrerPolicy="no-referrer"
                className="h-64 w-full object-cover sm:h-80 lg:h-full"
              />
            </div>
          </div>

          {/* Crisp Tabular Metrics Strip */}
          <div className="mt-10 grid grid-cols-2 gap-6 border-t border-[#E2E8F0] pt-6 sm:grid-cols-4">
            <div>
              <div className="font-mono text-2xl font-semibold tabular-nums text-[#0F172A]">
                ₹850
              </div>
              <div className="mt-0.5 text-xs text-[#64748B]">Average daily shift payout</div>
            </div>
            <div>
              <div className="font-mono text-2xl font-semibold tabular-nums text-[#0F766E]">
                0%
              </div>
              <div className="mt-0.5 text-xs text-[#64748B]">Commission deducted from workers</div>
            </div>
            <div>
              <div className="font-mono text-2xl font-semibold tabular-nums text-[#0F172A]">
                {profile.location.radiusKm} km
              </div>
              <div className="mt-0.5 text-xs text-[#64748B]">Your active dispatch radius</div>
            </div>
            <div>
              <div className="font-mono text-2xl font-semibold tabular-nums text-[#0F172A]">
                Same day
              </div>
              <div className="mt-0.5 text-xs text-[#64748B]">Escrow settlement via UPI</div>
            </div>
          </div>
        </div>
      </section>

      {/* Competitive Comparison Matrix */}
      <section className="mx-auto max-w-[1220px] px-4 py-12 sm:px-6">
        <div className="mb-6 max-w-2xl">
          <h2 className="text-2xl font-bold text-[#0F172A]">
            How KaamNow compares to typical freelance & gig boards
          </h2>
          <p className="mt-1.5 text-sm text-[#64748B]">
            Traditional platforms make workers bid for unpaid proposals and wait weeks for invoices. KaamNow eliminates the friction on both sides.
          </p>
        </div>

        <div className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold text-[#475569]">
                  <th className="px-5 py-3.5">Marketplace area</th>
                  <th className="px-5 py-3.5 text-[#0F766E]">KaamNow</th>
                  <th className="px-5 py-3.5">Typical freelance / gig sites</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {COMPARISON_ROWS.map((row) => (
                  <tr key={row.feature}>
                    <td className="px-5 py-3.5 font-medium text-[#0F172A]">{row.feature}</td>
                    <td className="px-5 py-3.5 font-semibold text-[#0F766E]">
                      <span className="inline-flex items-center gap-2">
                        <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                        {row.kaamnow}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-[#64748B]">
                      <span className="inline-flex items-center gap-2">
                        <Minus className="h-4 w-4 shrink-0 text-[#94A3B8]" aria-hidden="true" />
                        {row.typical}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Featured Shifts */}
      <section className="mx-auto max-w-[1220px] px-4 pb-12 sm:px-6">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold text-[#0F172A]">Open shifts today</h2>
            <p className="mt-1 text-sm text-[#64748B]">
              Sample Bengaluru shifts with transparent pay and location radius matching.
            </p>
          </div>
          <div className="flex gap-4 text-sm font-semibold">
            <button
              type="button"
              onClick={() => onNavigate('courses')}
              className="text-[#475569] hover:text-[#0F172A]"
            >
              Skill workshops
            </button>
            <button
              type="button"
              onClick={() => onNavigate('shifts')}
              className="text-[#0F766E] hover:underline"
            >
              View all shifts →
            </button>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {featuredShifts.map((shift) => (
            <div key={shift.id} className="rounded-xl border border-[#E2E8F0] bg-white p-5">
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-mono text-lg font-semibold tabular-nums text-[#0F172A]">
                  {formatRupees(shift.pay)}
                </span>
                <span className="text-xs text-[#64748B]">{shift.loc}</span>
              </div>
              <h3 className="mt-2 text-base font-bold text-[#0F172A]">{shift.title}</h3>
              <p className="mt-1 text-sm text-[#64748B]">
                {shift.biz} · {shift.when}
              </p>
            </div>
          ))}
        </div>
      </section>

      <footer className="border-t border-[#E2E8F0] bg-white py-8 text-center text-xs text-[#64748B]">
        KaamNow · Verified local shifts, sandbox escrow & dual-role notifications. Demo data (Bengaluru, ₹).
      </footer>
    </div>
  );
}
