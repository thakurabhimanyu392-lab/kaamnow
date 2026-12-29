import { CheckCircle2, Circle, MapPin, RotateCcw, Save, Shield, User, Wrench } from 'lucide-react';
import { getProfileReadiness, validateProfile } from '../lib/matching';
import { getPrivacyProtectionSummary } from '../lib/privacy';
import type { ProfileSubTab, Shift, WorkerProfile } from '../types/kaamnow';
import { LocationPicker } from './LocationPicker';
import { PrivacySettingsPanel } from './PrivacySettingsPanel';
import { SkillsToolsPanel } from './SkillsToolsPanel';
import { WorkerAvatar } from './WorkerAvatar';
import { WorkerProfileForm } from './WorkerProfileForm';

interface ProfileWorkspaceProps {
  draft: WorkerProfile;
  isDirty: boolean;
  showValidation: boolean;
  activeTab: ProfileSubTab;
  shifts: Shift[];
  onTabChange: (tab: ProfileSubTab) => void;
  onDraftChange: (next: WorkerProfile) => void;
  onSave: () => void;
  onDiscard: () => void;
  onResetDemo: () => void;
  onOpenPreview: () => void;
  onNotify: (msg: string) => void;
}

const SUB_TABS: { id: ProfileSubTab; label: string; icon: typeof User }[] = [
  { id: 'basics', label: 'Basics & payout', icon: User },
  { id: 'skills', label: 'Skills & tools', icon: Wrench },
  { id: 'location', label: 'Location & radius', icon: MapPin },
  { id: 'privacy', label: 'Privacy', icon: Shield },
];

export function ProfileWorkspace({
  draft,
  isDirty,
  showValidation,
  activeTab,
  shifts,
  onTabChange,
  onDraftChange,
  onSave,
  onDiscard,
  onResetDemo,
  onOpenPreview,
  onNotify,
}: ProfileWorkspaceProps) {
  const errors = showValidation ? validateProfile(draft) : {};
  const errorCount = Object.keys(validateProfile(draft)).length;
  const readiness = getProfileReadiness(draft);
  const privacySummary = getPrivacyProtectionSummary(draft.privacy);

  const handleChecklistJump = (section: 'basics' | 'skills' | 'location' | 'payout' | 'privacy') => {
    if (section === 'skills') onTabChange('skills');
    else if (section === 'location') onTabChange('location');
    else if (section === 'privacy') onTabChange('privacy');
    else onTabChange('basics');
  };

  return (
    <div className="mx-auto max-w-[1220px] px-4 py-8 sm:px-6">
      {/* Heading */}
      <div className="mb-6 flex flex-col gap-4 border-b border-[#E2E8F0] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-xs font-medium text-[#0F766E]">
            Worker Profile · Local storage demo
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-[#0F172A] sm:text-3xl">
            Profile, skills & service radius
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-[#64748B]">
            Complete details unlock priority proximity dispatch and instant same-day UPI payouts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {isDirty ? (
            <>
              <button type="button" onClick={onDiscard} className="btn-secondary">
                Discard
              </button>
              <button type="button" onClick={onSave} className="btn-primary">
                <Save className="h-4 w-4" aria-hidden="true" />
                Save changes
              </button>
            </>
          ) : (
            <span className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#99F6E4] bg-[#F0FDFA] px-3.5 text-xs font-semibold text-[#0F766E]">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              All changes saved
            </span>
          )}
        </div>
      </div>

      {/* Main Split */}
      <div className="grid gap-8 lg:grid-cols-[290px_1fr] lg:items-start">
        <aside className="space-y-5 lg:sticky lg:top-24">
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-5">
            <div className="flex items-center gap-3.5">
              <WorkerAvatar name={draft.fullName || 'Worker'} src={draft.avatarUrl} size="lg" />
              <div className="min-w-0">
                <h2 className="truncate text-base font-bold text-[#0F172A]">
                  {draft.fullName.trim() || 'Unnamed worker'}
                </h2>
                <p className="truncate text-xs text-[#64748B]">
                  {draft.location.locality} · {draft.location.radiusKm} km
                </p>
                <p className="mt-1 font-mono text-xs font-medium tabular-nums text-[#0F766E]">
                  {draft.rating.toFixed(1)} ★ · {draft.completedShifts} shifts
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-2 border-t border-[#E2E8F0] pt-3.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[#64748B]">Dispatch status</span>
                <span
                  className={`font-semibold ${
                    draft.availableNow ? 'text-[#0F766E]' : 'text-[#64748B]'
                  }`}
                >
                  {draft.availableNow ? 'Active' : 'Paused'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#64748B]">Skills · Tools</span>
                <span className="font-mono font-medium tabular-nums text-[#0F172A]">
                  {draft.skills.length} {draft.skills.length === 1 ? 'skill' : 'skills'} ·{' '}
                  {draft.tools.length} {draft.tools.length === 1 ? 'tool' : 'tools'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#64748B]">Privacy</span>
                <button
                  type="button"
                  onClick={() => onTabChange('privacy')}
                  className="font-semibold text-[#0F766E] hover:underline"
                >
                  {privacySummary.label}
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenPreview}
              className="btn-secondary mt-4 w-full py-2 text-xs"
            >
              Preview employer card
            </button>
          </div>

          <div className="rounded-xl border border-[#E2E8F0] bg-white p-5">
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="text-sm font-bold text-[#0F172A]">Verification checklist</h3>
              <span className="font-mono text-xs font-semibold tabular-nums text-[#0F766E]">
                {readiness.completed}/{readiness.total}
              </span>
            </div>
            <div
              className="mt-2.5 h-1.5 w-full overflow-hidden rounded bg-[#E2E8F0]"
              role="progressbar"
              aria-valuenow={readiness.completed}
              aria-valuemin={0}
              aria-valuemax={readiness.total}
              aria-label="Profile checklist completion"
            >
              <div
                className="h-full bg-[#0F766E] transition-[width] duration-200"
                style={{ width: `${Math.round((readiness.completed / readiness.total) * 100)}%` }}
              />
            </div>

            <ul className="mt-4 space-y-2">
              {readiness.items.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => handleChecklistJump(item.section)}
                    className="flex w-full items-start gap-2.5 py-0.5 text-left text-xs transition-colors hover:text-[#0F766E]"
                  >
                    {item.complete ? (
                      <CheckCircle2
                        aria-hidden="true"
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0F766E]"
                      />
                    ) : (
                      <Circle
                        aria-hidden="true"
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#CBD5E1]"
                      />
                    )}
                    <span className={item.complete ? 'text-[#334155]' : 'font-semibold text-[#0F172A]'}>
                      {item.label}
                    </span>
                  </button>
                </li>
              ))}
            </ul>

            <button
              type="button"
              onClick={onResetDemo}
              className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B] hover:text-[#0F172A]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset demo data
            </button>
          </div>
        </aside>

        <main className="min-w-0">
          {/* Underline Tabs */}
          <div
            role="tablist"
            aria-label="Profile editor sections"
            className="mb-6 flex flex-wrap gap-6 border-b border-[#E2E8F0]"
          >
            {SUB_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onTabChange(tab.id)}
                  className={`relative inline-flex items-center gap-2 whitespace-nowrap pb-3 text-sm font-semibold transition-colors ${
                    active ? 'text-[#0F172A]' : 'text-[#64748B] hover:text-[#0F172A]'
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span>{tab.label}</span>
                  {tab.id === 'skills' && (
                    <span className="font-mono text-xs tabular-nums text-[#64748B]">
                      ({draft.skills.length + draft.tools.length})
                    </span>
                  )}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-[-1px] h-[2px] bg-[#0F766E]"
                    />
                  )}
                </button>
              );
            })}
          </div>

          {showValidation && errorCount > 0 && (
            <div
              role="alert"
              className="mb-6 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#991B1B]"
            >
              Please fix <strong>{errorCount}</strong>{' '}
              {errorCount === 1 ? 'issue' : 'issues'} highlighted before saving.
            </div>
          )}

          {activeTab === 'basics' && (
            <WorkerProfileForm
              profile={draft}
              errors={errors}
              onChange={onDraftChange}
              onNotify={onNotify}
            />
          )}

          {activeTab === 'skills' && (
            <SkillsToolsPanel
              profile={draft}
              skillsError={errors.skills}
              onChange={onDraftChange}
              onNotify={onNotify}
            />
          )}

          {activeTab === 'location' && (
            <LocationPicker
              profile={draft}
              shifts={shifts}
              onChange={onDraftChange}
              onNotify={onNotify}
            />
          )}

          {activeTab === 'privacy' && (
            <PrivacySettingsPanel profile={draft} onChange={onDraftChange} />
          )}

          {isDirty && (
            <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E8F0] pt-5">
              <p className="text-xs font-medium text-[#B45309]">
                Unsaved edits — save to apply across shift matching and dispatch.
              </p>
              <div className="flex items-center gap-2">
                <button type="button" onClick={onDiscard} className="btn-secondary">
                  Discard
                </button>
                <button type="button" onClick={onSave} className="btn-primary">
                  <Save className="h-4 w-4" aria-hidden="true" />
                  Save changes
                </button>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
