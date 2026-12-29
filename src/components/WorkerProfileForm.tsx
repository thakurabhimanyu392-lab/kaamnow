import { Camera, RotateCcw, Upload } from 'lucide-react';
import { useRef } from 'react';
import {
  DAY_OPTIONS,
  DEFAULT_AVATAR_URL,
  LANGUAGE_OPTIONS,
  TIME_SLOT_OPTIONS,
} from '../data/seed';
import type {
  DayKey,
  ProfileValidationErrors,
  TimeSlotKey,
  WorkerProfile,
} from '../types/kaamnow';
import { WorkerAvatar } from './WorkerAvatar';

interface WorkerProfileFormProps {
  profile: WorkerProfile;
  errors: ProfileValidationErrors;
  onChange: (next: WorkerProfile) => void;
  onNotify: (msg: string) => void;
}

export function WorkerProfileForm({
  profile,
  errors,
  onChange,
  onNotify,
}: WorkerProfileFormProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const toggleDay = (day: DayKey) => {
    const exists = profile.preferredDays.includes(day);
    const nextDays = exists
      ? profile.preferredDays.filter((d) => d !== day)
      : [...profile.preferredDays, day];
    onChange({ ...profile, preferredDays: nextDays });
  };

  const toggleSlot = (slot: TimeSlotKey) => {
    const exists = profile.preferredSlots.includes(slot);
    const nextSlots = exists
      ? profile.preferredSlots.filter((s) => s !== slot)
      : [...profile.preferredSlots, slot];
    onChange({ ...profile, preferredSlots: nextSlots });
  };

  const toggleLanguage = (lang: string) => {
    const exists = profile.languages.includes(lang);
    const next = exists
      ? profile.languages.filter((l) => l !== lang)
      : [...profile.languages, lang];
    onChange({ ...profile, languages: next });
  };

  const handlePhotoUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onNotify('Please pick a JPG, PNG, or WebP image file.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      onNotify('Please pick a photo smaller than 2 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onChange({ ...profile, avatarUrl: reader.result });
        onNotify('Profile photo updated. Save changes to keep it.');
      }
    };
    reader.readAsDataURL(file);
    event.target.value = '';
  };

  const bioLength = profile.bio.length;

  return (
    <div className="space-y-8">
      <section aria-labelledby="section-identity">
        <div className="mb-4">
          <h2 id="section-identity" className="text-base font-bold text-[#0F172A]">
            Personal details
          </h2>
          <p className="text-sm text-[#64748B]">
            Contact details are shared only after a shift is confirmed and escrow funded.
          </p>
        </div>

        <div className="mb-6 flex flex-col gap-4 rounded-xl border border-[#E2E8F0] bg-white p-5 sm:flex-row sm:items-center">
          <WorkerAvatar name={profile.fullName || 'Worker'} src={profile.avatarUrl} size="xl" />
          <div className="flex-1">
            <h3 className="text-sm font-bold text-[#0F172A]">Profile photo</h3>
            <p className="mt-0.5 text-xs text-[#64748B]">
              Clear headshots help cafés and event managers confirm bookings faster.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <input
                ref={fileInputRef}
                id="avatar-upload-input"
                type="file"
                accept="image/*"
                onChange={handlePhotoUpload}
                className="hidden"
              />
              <label htmlFor="avatar-upload-input" className="btn-secondary cursor-pointer py-1.5 text-xs">
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                Upload photo
              </label>
              {profile.avatarUrl !== DEFAULT_AVATAR_URL && (
                <button
                  type="button"
                  onClick={() => onChange({ ...profile, avatarUrl: DEFAULT_AVATAR_URL })}
                  className="btn-secondary py-1.5 text-xs"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Use demo photo
                </button>
              )}
              {profile.avatarUrl && (
                <button
                  type="button"
                  onClick={() => onChange({ ...profile, avatarUrl: '' })}
                  className="btn-secondary py-1.5 text-xs"
                >
                  <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                  Use initials
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="worker-name" className="mb-1.5 block text-xs font-semibold text-[#334155]">
              Full name <span className="text-[#B91C1C]">*</span>
            </label>
            <input
              id="worker-name"
              type="text"
              value={profile.fullName}
              onChange={(e) => onChange({ ...profile, fullName: e.target.value })}
              placeholder="e.g. Aarav Sharma"
              aria-invalid={Boolean(errors.fullName)}
              className="field-input"
            />
            {errors.fullName && (
              <p role="alert" className="mt-1 text-xs font-medium text-[#B91C1C]">
                {errors.fullName}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="worker-phone" className="mb-1.5 block text-xs font-semibold text-[#334155]">
              Mobile number <span className="text-[#B91C1C]">*</span>
            </label>
            <input
              id="worker-phone"
              type="tel"
              value={profile.phone}
              onChange={(e) => onChange({ ...profile, phone: e.target.value })}
              placeholder="+91 98450 22190"
              aria-invalid={Boolean(errors.phone)}
              className="field-input font-mono tabular-nums"
            />
            {errors.phone && (
              <p role="alert" className="mt-1 text-xs font-medium text-[#B91C1C]">
                {errors.phone}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="worker-email" className="mb-1.5 block text-xs font-semibold text-[#334155]">
              Email <span className="font-normal text-[#64748B]">(optional)</span>
            </label>
            <input
              id="worker-email"
              type="email"
              value={profile.email}
              onChange={(e) => onChange({ ...profile, email: e.target.value })}
              placeholder="name@example.com"
              aria-invalid={Boolean(errors.email)}
              className="field-input"
            />
            {errors.email && (
              <p role="alert" className="mt-1 text-xs font-medium text-[#B91C1C]">
                {errors.email}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="worker-occupation" className="mb-1.5 block text-xs font-semibold text-[#334155]">
              Current role / college
            </label>
            <input
              id="worker-occupation"
              type="text"
              value={profile.occupation}
              onChange={(e) => onChange({ ...profile, occupation: e.target.value })}
              placeholder="e.g. B.Com Student, Freelancer"
              className="field-input"
            />
          </div>

          <div className="sm:col-span-2">
            <div className="mb-1.5 flex items-baseline justify-between">
              <label htmlFor="worker-bio" className="text-xs font-semibold text-[#334155]">
                Short introduction
              </label>
              <span
                className={`font-mono text-xs tabular-nums ${
                  bioLength > 240 ? 'font-semibold text-[#B91C1C]' : 'text-[#64748B]'
                }`}
              >
                {bioLength}/240
              </span>
            </div>
            <textarea
              id="worker-bio"
              rows={3}
              value={profile.bio}
              onChange={(e) => onChange({ ...profile, bio: e.target.value })}
              placeholder="Describe past shift experience, speed, reliability, or strengths."
              className="field-input"
            />
            {errors.bio && (
              <p role="alert" className="mt-1 text-xs font-medium text-[#B91C1C]">
                {errors.bio}
              </p>
            )}
          </div>
        </div>

        <div className="mt-5">
          <span className="mb-2 block text-xs font-semibold text-[#334155]">
            Languages spoken
          </span>
          <div className="flex flex-wrap gap-2">
            {LANGUAGE_OPTIONS.map((lang) => {
              const selected = profile.languages.includes(lang);
              return (
                <button
                  key={lang}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => toggleLanguage(lang)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    selected
                      ? 'border-[#0F766E] bg-[#0F766E] text-white'
                      : 'border-[#CBD5E1] bg-white text-[#334155] hover:bg-[#F8FAFC]'
                  }`}
                >
                  {lang}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <hr className="border-[#E2E8F0]" />

      <section aria-labelledby="section-availability">
        <div className="mb-4">
          <h2 id="section-availability" className="text-base font-bold text-[#0F172A]">
            Availability & minimum pay
          </h2>
          <p className="text-sm text-[#64748B]">
            Priority dispatch matches your free days and shift windows automatically.
          </p>
        </div>

        <label className="mb-5 flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-[#E2E8F0] bg-white p-4">
          <div>
            <span className="block text-sm font-semibold text-[#0F172A]">
              Available now for nearby shifts
            </span>
            <span className="text-xs text-[#64748B]">
              {profile.availableNow
                ? 'Visible in employer dispatch queues inside your pinned radius.'
                : 'Paused from new shift offers until re-enabled.'}
            </span>
          </div>
          <input
            type="checkbox"
            checked={profile.availableNow}
            onChange={(e) => onChange({ ...profile, availableNow: e.target.checked })}
            className="h-4.5 w-4.5 shrink-0 accent-[#0F766E]"
          />
        </label>

        <div className="space-y-5">
          <div>
            <span className="mb-2 block text-xs font-semibold text-[#334155]">
              Days available <span className="text-[#B91C1C]">*</span>
            </span>
            <div className="flex flex-wrap gap-2">
              {DAY_OPTIONS.map((day) => {
                const active = profile.preferredDays.includes(day.key);
                return (
                  <button
                    key={day.key}
                    type="button"
                    aria-pressed={active}
                    aria-label={day.full}
                    onClick={() => toggleDay(day.key)}
                    className={`min-h-[38px] min-w-[52px] rounded-lg border px-3 text-xs font-semibold transition-colors ${
                      active
                        ? 'border-[#0F172A] bg-[#0F172A] text-white'
                        : 'border-[#CBD5E1] bg-white text-[#334155] hover:bg-[#F8FAFC]'
                    }`}
                  >
                    {day.label}
                  </button>
                );
              })}
            </div>
            {errors.preferredDays && (
              <p role="alert" className="mt-1.5 text-xs font-medium text-[#B91C1C]">
                {errors.preferredDays}
              </p>
            )}
          </div>

          <div>
            <span className="mb-2 block text-xs font-semibold text-[#334155]">
              Preferred shift windows
            </span>
            <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-5">
              {TIME_SLOT_OPTIONS.map((slot) => {
                const active = profile.preferredSlots.includes(slot.key);
                return (
                  <button
                    key={slot.key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleSlot(slot.key)}
                    className={`flex flex-col items-start rounded-lg border px-3 py-2.5 text-left transition-colors ${
                      active
                        ? 'border-[#0F766E] bg-[#ECFDF5] text-[#0F172A]'
                        : 'border-[#CBD5E1] bg-white text-[#334155] hover:bg-[#F8FAFC]'
                    }`}
                  >
                    <span className="text-xs font-semibold">{slot.label}</span>
                    <span className="font-mono text-[11px] tabular-nums text-[#64748B]">
                      {slot.hours}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="min-pay" className="mb-1.5 block text-xs font-semibold text-[#334155]">
                Minimum daily pay (₹)
              </label>
              <input
                id="min-pay"
                type="number"
                min={200}
                max={5000}
                step={50}
                value={profile.minDailyPay}
                onChange={(e) =>
                  onChange({
                    ...profile,
                    minDailyPay: e.target.value === '' ? 0 : Number(e.target.value),
                  })
                }
                className="field-input font-mono tabular-nums"
              />
              {errors.minDailyPay && (
                <p role="alert" className="mt-1 text-xs font-medium text-[#B91C1C]">
                  {errors.minDailyPay}
                </p>
              )}
            </div>

            <div className="flex items-end">
              <label className="flex min-h-[42px] w-full cursor-pointer items-center justify-between gap-3 rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2">
                <span className="text-xs font-semibold text-[#0F172A]">
                  Own two-wheeler & driving licence
                </span>
                <input
                  type="checkbox"
                  checked={profile.hasTwoWheeler}
                  onChange={(e) => onChange({ ...profile, hasTwoWheeler: e.target.checked })}
                  className="h-4 w-4 shrink-0 accent-[#0F766E]"
                />
              </label>
            </div>
          </div>
        </div>
      </section>

      <hr className="border-[#E2E8F0]" />

      <section aria-labelledby="section-payout">
        <div className="mb-4">
          <h2 id="section-payout" className="text-base font-bold text-[#0F172A]">
            Payout UPI & emergency contact
          </h2>
          <p className="text-sm text-[#64748B]">
            Private to your account. Released escrow settles directly to this UPI handle.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="worker-upi" className="mb-1.5 block text-xs font-semibold text-[#334155]">
              UPI ID for same-day payout
            </label>
            <input
              id="worker-upi"
              type="text"
              value={profile.upiId}
              onChange={(e) => onChange({ ...profile, upiId: e.target.value })}
              placeholder="e.g. aarav.sharma@okhdfcbank"
              className="field-input font-mono"
            />
            {errors.upiId && (
              <p role="alert" className="mt-1 text-xs font-medium text-[#B91C1C]">
                {errors.upiId}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="emergency-name"
              className="mb-1.5 block text-xs font-semibold text-[#334155]"
            >
              Emergency contact name
            </label>
            <input
              id="emergency-name"
              type="text"
              value={profile.emergencyName}
              onChange={(e) => onChange({ ...profile, emergencyName: e.target.value })}
              placeholder="Parent, sibling, or roommate"
              className="field-input"
            />
          </div>

          <div>
            <label
              htmlFor="emergency-phone"
              className="mb-1.5 block text-xs font-semibold text-[#334155]"
            >
              Emergency contact phone
            </label>
            <input
              id="emergency-phone"
              type="tel"
              value={profile.emergencyPhone}
              onChange={(e) => onChange({ ...profile, emergencyPhone: e.target.value })}
              placeholder="+91 98450 11042"
              className="field-input font-mono tabular-nums"
            />
            {errors.emergencyPhone && (
              <p role="alert" className="mt-1 text-xs font-medium text-[#B91C1C]">
                {errors.emergencyPhone}
              </p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
