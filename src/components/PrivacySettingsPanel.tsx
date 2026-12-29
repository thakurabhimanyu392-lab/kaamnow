import { Eye, EyeOff, Lock, ShieldCheck } from 'lucide-react';
import {
  formatWorkerDisplayName,
  formatWorkerLocation,
  formatWorkerPhone,
  getPrivacyProtectionSummary,
} from '../lib/privacy';
import type { ProfileVisibility, WorkerPrivacySettings, WorkerProfile } from '../types/kaamnow';

interface PrivacySettingsPanelProps {
  profile: WorkerProfile;
  onChange: (next: WorkerProfile) => void;
}

const VISIBILITY_OPTIONS: {
  value: ProfileVisibility;
  title: string;
  description: string;
}[] = [
  {
    value: 'verified_employers',
    title: 'Verified employers in my radius',
    description: 'Matched hiring posters inside your pinned area can invite you to open shifts.',
  },
  {
    value: 'applied_only',
    title: 'Only shifts I apply to',
    description: 'Stay hidden from live dispatch queues. Only businesses you apply to can view your card.',
  },
  {
    value: 'hidden',
    title: 'Hidden from all employers',
    description: 'Pause discovery completely while keeping your skills, tools, and history saved.',
  },
];

export function PrivacySettingsPanel({ profile, onChange }: PrivacySettingsPanelProps) {
  const privacy = profile.privacy;
  const summary = getPrivacyProtectionSummary(privacy);

  const updatePrivacy = (patch: Partial<WorkerPrivacySettings>) => {
    onChange({
      ...profile,
      privacy: {
        ...privacy,
        ...patch,
      },
    });
  };

  const previewNameBefore = formatWorkerDisplayName(profile.fullName, privacy, false);
  const previewPhoneBefore = formatWorkerPhone(profile.phone, privacy, false);
  const previewLocBefore = formatWorkerLocation(profile.location, privacy, false);

  return (
    <div className="space-y-8">
      {/* Visibility & Protection Summary */}
      <section aria-labelledby="privacy-visibility-heading">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="privacy-visibility-heading" className="text-base font-bold text-[#0F172A]">
              Who can see your profile
            </h2>
            <p className="mt-0.5 text-xs text-[#64748B]">
              Control how hiring parties discover you. Other workers can never see your profile, earnings, or shifts.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-md border border-[#99F6E4] bg-[#F0FDFA] px-2.5 py-1 font-mono text-xs font-semibold tabular-nums text-[#0F766E]">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            {summary.label} privacy ({summary.protectedCount}/{summary.totalCount})
          </span>
        </div>

        <div className="space-y-2.5">
          {VISIBILITY_OPTIONS.map((opt) => {
            const selected = privacy.profileVisibility === opt.value;
            return (
              <label
                key={opt.value}
                className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors ${
                  selected
                    ? 'border-[#0F766E] bg-[#F0FDFA]/60'
                    : 'border-[#E2E8F0] bg-white hover:border-[#CBD5E1]'
                }`}
              >
                <input
                  type="radio"
                  name="profile-visibility"
                  value={opt.value}
                  checked={selected}
                  onChange={() => updatePrivacy({ profileVisibility: opt.value })}
                  className="mt-0.5 h-4 w-4 accent-[#0F766E]"
                />
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-[#0F172A]">{opt.title}</div>
                  <p className="mt-0.5 text-xs leading-relaxed text-[#64748B]">
                    {opt.description}
                  </p>
                </div>
              </label>
            );
          })}
        </div>
      </section>

      <hr className="border-[#E2E8F0]" />

      {/* Field-level masking controls */}
      <section aria-labelledby="privacy-controls-heading">
        <div className="mb-4">
          <h2 id="privacy-controls-heading" className="text-base font-bold text-[#0F172A]">
            Before a shift is confirmed
          </h2>
          <p className="mt-0.5 text-xs text-[#64748B]">
            Full contact details only unlock after an employer funds escrow and confirms your booking.
          </p>
        </div>

        <div className="divide-y divide-[#E2E8F0] rounded-xl border border-[#E2E8F0] bg-white">
          <label className="flex cursor-pointer items-center justify-between gap-4 px-5 py-4">
            <div>
              <div className="text-sm font-semibold text-[#0F172A]">Mask surname until booking</div>
              <div className="text-xs text-[#64748B]">
                Show initials ({formatWorkerDisplayName(profile.fullName, { ...privacy, showFullName: false }, false)}) instead of your full name before confirmation.
              </div>
            </div>
            <input
              type="checkbox"
              checked={!privacy.showFullName}
              onChange={(e) => updatePrivacy({ showFullName: !e.target.checked })}
              className="h-4 w-4 shrink-0 accent-[#0F766E]"
            />
          </label>

          <label className="flex cursor-pointer items-center justify-between gap-4 px-5 py-4">
            <div>
              <div className="text-sm font-semibold text-[#0F172A]">Lock mobile number until escrow is funded</div>
              <div className="text-xs text-[#64748B]">
                Keeps your phone masked as {formatWorkerPhone(profile.phone, { ...privacy, showPhoneAfterConfirmOnly: true }, false)} until shift confirmation.
              </div>
            </div>
            <input
              type="checkbox"
              checked={privacy.showPhoneAfterConfirmOnly}
              onChange={(e) => updatePrivacy({ showPhoneAfterConfirmOnly: e.target.checked })}
              className="h-4 w-4 shrink-0 accent-[#0F766E]"
            />
          </label>

          <label className="flex cursor-pointer items-center justify-between gap-4 px-5 py-4">
            <div>
              <div className="text-sm font-semibold text-[#0F172A]">Hide exact landmark</div>
              <div className="text-xs text-[#64748B]">
                Share locality and distance only ({profile.location.locality}) instead of your exact street landmark.
              </div>
            </div>
            <input
              type="checkbox"
              checked={!privacy.showExactLocation}
              onChange={(e) => updatePrivacy({ showExactLocation: !e.target.checked })}
              className="h-4 w-4 shrink-0 accent-[#0F766E]"
            />
          </label>

          <label className="flex cursor-pointer items-center justify-between gap-4 px-5 py-4">
            <div>
              <div className="text-sm font-semibold text-[#0F172A]">Keep earnings & shift history private</div>
              <div className="text-xs text-[#64748B]">
                Prevents employers from seeing how much you earned or other businesses you worked for.
              </div>
            </div>
            <input
              type="checkbox"
              checked={!privacy.showEarningsPublicly}
              onChange={(e) => updatePrivacy({ showEarningsPublicly: !e.target.checked })}
              className="h-4 w-4 shrink-0 accent-[#0F766E]"
            />
          </label>

          <label className="flex cursor-pointer items-center justify-between gap-4 px-5 py-4">
            <div>
              <div className="text-sm font-semibold text-[#0F172A]">Allow direct shift invites</div>
              <div className="text-xs text-[#64748B]">
                Let verified employers within {profile.location.radiusKm} km send you private shift offers.
              </div>
            </div>
            <input
              type="checkbox"
              checked={privacy.allowDirectInvites}
              onChange={(e) => updatePrivacy({ allowDirectInvites: e.target.checked })}
              className="h-4 w-4 shrink-0 accent-[#0F766E]"
            />
          </label>
        </div>
      </section>

      {/* Always Locked + Live Employer View Preview */}
      <section className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-5">
          <div className="flex items-center gap-2 text-sm font-bold text-[#0F172A]">
            {privacy.profileVisibility === 'hidden' ? (
              <EyeOff className="h-4 w-4 text-[#64748B]" aria-hidden="true" />
            ) : (
              <Eye className="h-4 w-4 text-[#0F766E]" aria-hidden="true" />
            )}
            What employers see right now
          </div>
          {privacy.profileVisibility === 'hidden' ? (
            <p className="mt-2 text-xs leading-relaxed text-[#64748B]">
              Your profile is hidden. You will not appear in any employer dispatch queue until you switch visibility back on.
            </p>
          ) : (
            <dl className="mt-3 space-y-2 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-[#64748B]">Name</dt>
                <dd className="font-semibold text-[#0F172A]">{previewNameBefore}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#64748B]">Mobile</dt>
                <dd className="font-mono tabular-nums text-[#0F172A]">{previewPhoneBefore}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#64748B]">Location</dt>
                <dd className="text-right text-[#0F172A]">{previewLocBefore}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#64748B]">Earnings & past venues</dt>
                <dd className="font-semibold text-[#0F766E]">
                  {privacy.showEarningsPublicly ? 'Visible summary' : 'Hidden'}
                </dd>
              </div>
            </dl>
          )}
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-5">
          <div className="flex items-center gap-2 text-sm font-bold text-[#0F172A]">
            <Lock className="h-4 w-4 text-[#0F766E]" aria-hidden="true" />
            Always private (never shared)
          </div>
          <ul className="mt-3 space-y-1.5 text-xs text-[#475569]">
            <li>Your payout UPI ID ({profile.upiId || 'not set'})</li>
            <li>Your email address and emergency contact details</li>
            <li>Other employers’ shift offers, payments, and messages</li>
            <li>Full work history outside shifts booked with that business</li>
          </ul>
        </div>
      </section>
    </div>
  );
}
