import { Lock, X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { DAY_OPTIONS, TIME_SLOT_OPTIONS } from '../data/seed';
import { formatRupees } from '../lib/matching';
import {
  formatWorkerDisplayName,
  formatWorkerLocation,
  formatWorkerPhone,
} from '../lib/privacy';
import type { WorkerProfile } from '../types/kaamnow';
import { WorkerAvatar } from './WorkerAvatar';

interface WorkerPreviewModalProps {
  open: boolean;
  profile: WorkerProfile;
  onClose: () => void;
}

export function WorkerPreviewModal({ open, profile, onClose }: WorkerPreviewModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);

  if (!open) return null;

  const dayLabels = DAY_OPTIONS.filter((d) => profile.preferredDays.includes(d.key))
    .map((d) => d.label)
    .join(', ');

  const slotLabels = TIME_SLOT_OPTIONS.filter((s) => profile.preferredSlots.includes(s.key))
    .map((s) => s.label)
    .join(' · ');

  const availableTools = profile.tools.filter((t) => t.available);

  return (
    <dialog
      ref={dialogRef}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      aria-labelledby="preview-modal-title"
      className="m-auto w-[min(92vw,520px)] rounded-xl border border-[#CBD5E1] bg-white p-0 text-[#0F172A] shadow-2xl backdrop:bg-[#0F172A]/45"
    >
      <div className="flex items-center justify-between border-b border-[#E2E8F0] px-6 py-4">
        <div>
          <h2 id="preview-modal-title" className="text-base font-bold text-[#0F172A]">
            Employer dispatch card
          </h2>
          <p className="text-xs text-[#64748B]">Shown to verified businesses before confirmation</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close preview"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E2E8F0] text-[#475569] hover:bg-[#F8FAFC]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="space-y-5 p-6">
        <div className="flex items-start gap-4">
          <WorkerAvatar name={profile.fullName || 'Worker'} src={profile.avatarUrl} size="lg" />
          <div className="min-w-0 flex-1">
            <h3 className="text-lg font-bold text-[#0F172A]">
              {formatWorkerDisplayName(profile.fullName, profile.privacy, false)}
            </h3>
            <p className="text-sm text-[#64748B]">
              {profile.occupation || 'KaamNow worker'} ·{' '}
              {formatWorkerLocation(profile.location, profile.privacy, false)}
            </p>
            <p className="mt-1 font-mono text-xs font-medium tabular-nums text-[#0F766E]">
              {profile.rating.toFixed(1)} ★ · {profile.completedShifts} shifts ·{' '}
              {profile.availableNow ? 'Available' : 'Paused'}
            </p>
          </div>
        </div>

        {profile.bio && <p className="text-sm leading-relaxed text-[#334155]">{profile.bio}</p>}

        <dl className="grid gap-3 border-y border-[#E2E8F0] py-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs font-medium text-[#64748B]">Dispatch radius</dt>
            <dd className="mt-0.5 font-mono text-xs font-semibold tabular-nums text-[#0F172A]">
              {profile.location.radiusKm} km from {profile.location.locality}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-[#64748B]">Mobile (pre-booking)</dt>
            <dd className="mt-0.5 font-mono text-xs font-semibold tabular-nums text-[#0F172A]">
              {formatWorkerPhone(profile.phone, profile.privacy, false)}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-[#64748B]">Minimum daily pay</dt>
            <dd className="mt-0.5 font-mono text-xs font-semibold tabular-nums text-[#0F172A]">
              {formatRupees(profile.minDailyPay)} / shift
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-[#64748B]">Preferred days</dt>
            <dd className="mt-0.5 text-xs font-medium text-[#0F172A]">{dayLabels || 'Not set'}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-[#64748B]">Shift windows</dt>
            <dd className="mt-0.5 text-xs font-medium text-[#0F172A]">{slotLabels || 'Flexible'}</dd>
          </div>
        </dl>

        <div>
          <h4 className="text-xs font-semibold text-[#64748B]">Skills</h4>
          <ul className="mt-1.5 space-y-1 text-xs text-[#0F172A]">
            {profile.skills.map((skill) => (
              <li key={skill.id} className="flex items-baseline justify-between gap-2">
                <span className="font-semibold">{skill.name}</span>
                <span className="text-[#64748B]">
                  {skill.level === 'verified'
                    ? 'Badge earned'
                    : skill.level === 'experienced'
                    ? 'Experienced'
                    : 'Beginner'}
                </span>
              </li>
            ))}
          </ul>
        </div>

        {availableTools.length > 0 && (
          <div>
            <h4 className="text-xs font-semibold text-[#64748B]">Tools available</h4>
            <ul className="mt-1.5 space-y-1 text-xs text-[#0F172A]">
              {availableTools.map((tool) => (
                <li key={tool.id} className="flex items-baseline justify-between gap-2">
                  <span className="font-semibold">{tool.name}</span>
                  <span className="font-mono font-semibold tabular-nums text-[#0F766E]">
                    {formatRupees(tool.rate)} / {tool.rateUnit}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="flex items-start gap-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-[11px] text-[#475569]">
          <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0F766E]" aria-hidden="true" />
          <span>
            Hidden from employers: UPI ID, email, emergency contact, and{' '}
            {profile.privacy.showEarningsPublicly ? 'past venue details.' : 'earnings & past venues.'}
          </span>
        </div>

        <button type="button" onClick={onClose} className="btn-dark w-full">
          Close preview
        </button>
      </div>
    </dialog>
  );
}
