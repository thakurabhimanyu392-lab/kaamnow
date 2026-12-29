import { Check, Pencil, Plus, Trash2, Wrench, X } from 'lucide-react';
import { useState } from 'react';
import {
  SKILL_CATALOG,
  SKILL_CATEGORIES,
  TOOL_CATEGORIES,
  TOOL_PRESETS,
} from '../data/seed';
import { formatRupees } from '../lib/matching';
import type {
  SkillCategory,
  SkillLevel,
  ToolCategory,
  ToolCondition,
  ToolRateUnit,
  WorkerProfile,
  WorkerSkill,
  WorkerTool,
} from '../types/kaamnow';

interface SkillsToolsPanelProps {
  profile: WorkerProfile;
  skillsError?: string;
  onChange: (next: WorkerProfile) => void;
  onNotify: (msg: string) => void;
}

const LEVEL_LABELS: Record<SkillLevel, string> = {
  beginner: 'Beginner',
  experienced: 'Experienced',
  verified: 'Badge earned',
};

const CONDITION_LABELS: Record<ToolCondition, string> = {
  like_new: 'Like new',
  good: 'Good condition',
  well_used: 'Well-used',
};

const RATE_UNIT_LABELS: Record<ToolRateUnit, string> = {
  visit: 'per visit',
  hour: 'per hour',
  evening: 'per evening',
  day: 'per day',
};

interface ToolDraft {
  id: string | null;
  name: string;
  category: ToolCategory;
  rate: string;
  rateUnit: ToolRateUnit;
  condition: ToolCondition;
  notes: string;
  available: boolean;
}

const EMPTY_TOOL_DRAFT: ToolDraft = {
  id: null,
  name: '',
  category: 'Hand & Power Tools',
  rate: '350',
  rateUnit: 'visit',
  condition: 'good',
  notes: '',
  available: true,
};

export function SkillsToolsPanel({
  profile,
  skillsError,
  onChange,
  onNotify,
}: SkillsToolsPanelProps) {
  const [selectedCategory, setSelectedCategory] = useState<'All' | SkillCategory>('All');
  const [customSkillName, setCustomSkillName] = useState('');
  const [customSkillCat, setCustomSkillCat] = useState<SkillCategory>('Restaurant & Café');
  const [customSkillError, setCustomSkillError] = useState('');

  const [toolFormOpen, setToolFormOpen] = useState(false);
  const [toolDraft, setToolDraft] = useState<ToolDraft>(EMPTY_TOOL_DRAFT);
  const [toolError, setToolError] = useState('');

  const selectedSkillNames = new Set(profile.skills.map((s) => s.name.toLowerCase()));

  const visibleCatalog =
    selectedCategory === 'All'
      ? SKILL_CATALOG
      : SKILL_CATALOG.filter((item) => item.category === selectedCategory);

  const toggleCatalogSkill = (name: string, category: SkillCategory) => {
    const existing = profile.skills.find((s) => s.name.toLowerCase() === name.toLowerCase());
    if (existing) {
      onChange({
        ...profile,
        skills: profile.skills.filter((s) => s.id !== existing.id),
      });
      return;
    }
    const newSkill: WorkerSkill = {
      id: `sk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name,
      category,
      level: 'experienced',
    };
    onChange({
      ...profile,
      skills: [...profile.skills, newSkill],
    });
  };

  const updateSkillLevel = (id: string, level: SkillLevel) => {
    onChange({
      ...profile,
      skills: profile.skills.map((s) => (s.id === id ? { ...s, level } : s)),
    });
  };

  const removeSkill = (id: string) => {
    onChange({
      ...profile,
      skills: profile.skills.filter((s) => s.id !== id),
    });
  };

  const handleAddCustomSkill = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customSkillName.trim();
    if (trimmed.length < 2) {
      setCustomSkillError('Enter a skill name (at least 2 characters).');
      return;
    }
    if (selectedSkillNames.has(trimmed.toLowerCase())) {
      setCustomSkillError('That skill is already on your profile.');
      return;
    }
    const newSkill: WorkerSkill = {
      id: `sk-custom-${Date.now()}`,
      name: trimmed,
      category: customSkillCat,
      level: 'beginner',
    };
    onChange({ ...profile, skills: [...profile.skills, newSkill] });
    setCustomSkillName('');
    setCustomSkillError('');
    onNotify(`Added skill “${trimmed}”.`);
  };

  const openNewToolForm = () => {
    setToolDraft(EMPTY_TOOL_DRAFT);
    setToolError('');
    setToolFormOpen(true);
  };

  const openEditToolForm = (tool: WorkerTool) => {
    setToolDraft({
      id: tool.id,
      name: tool.name,
      category: tool.category,
      rate: String(tool.rate),
      rateUnit: tool.rateUnit,
      condition: tool.condition,
      notes: tool.notes,
      available: tool.available,
    });
    setToolError('');
    setToolFormOpen(true);
  };

  const handleQuickAddTool = (preset: (typeof TOOL_PRESETS)[number]) => {
    const exists = profile.tools.some((t) => t.name.toLowerCase() === preset.name.toLowerCase());
    if (exists) {
      onNotify(`“${preset.name}” is already in your tool list.`);
      return;
    }
    const newTool: WorkerTool = {
      id: `tl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: preset.name,
      category: preset.category,
      rate: preset.rate,
      rateUnit: preset.rateUnit,
      condition: 'good',
      notes: preset.notes,
      available: true,
    };
    onChange({ ...profile, tools: [newTool, ...profile.tools] });
    onNotify(`Listed “${preset.name}” (${formatRupees(preset.rate)} / ${preset.rateUnit}).`);
  };

  const handleSaveTool = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = toolDraft.name.trim();
    const numericRate = Number(toolDraft.rate);
    if (trimmed.length < 2) {
      setToolError('Enter a clear tool or equipment name.');
      return;
    }
    if (!Number.isFinite(numericRate) || numericRate < 50 || numericRate > 25000) {
      setToolError('Enter a rate between ₹50 and ₹25,000.');
      return;
    }

    if (toolDraft.id) {
      const nextTools = profile.tools.map((t) =>
        t.id === toolDraft.id
          ? {
              ...t,
              name: trimmed,
              category: toolDraft.category,
              rate: Math.round(numericRate),
              rateUnit: toolDraft.rateUnit,
              condition: toolDraft.condition,
              notes: toolDraft.notes.trim(),
              available: toolDraft.available,
            }
          : t
      );
      onChange({ ...profile, tools: nextTools });
      onNotify(`Updated “${trimmed}”.`);
    } else {
      const newTool: WorkerTool = {
        id: `tl-${Date.now()}`,
        name: trimmed,
        category: toolDraft.category,
        rate: Math.round(numericRate),
        rateUnit: toolDraft.rateUnit,
        condition: toolDraft.condition,
        notes: toolDraft.notes.trim(),
        available: toolDraft.available,
      };
      onChange({ ...profile, tools: [newTool, ...profile.tools] });
      onNotify(`Added “${trimmed}” to your tools.`);
    }

    setToolFormOpen(false);
    setToolDraft(EMPTY_TOOL_DRAFT);
    setToolError('');
  };

  const handleDeleteTool = (tool: WorkerTool) => {
    onChange({
      ...profile,
      tools: profile.tools.filter((t) => t.id !== tool.id),
    });
    onNotify(`Removed “${tool.name}”.`);
  };

  const toggleToolAvailability = (id: string) => {
    onChange({
      ...profile,
      tools: profile.tools.map((t) => (t.id === id ? { ...t, available: !t.available } : t)),
    });
  };

  return (
    <div className="space-y-9">
      <section aria-labelledby="section-my-skills">
        <div className="mb-4">
          <h2 id="section-my-skills" className="text-base font-bold text-[#0F172A]">
            Active skills ({profile.skills.length})
          </h2>
          <p className="text-sm text-[#64748B]">
            Employers match and rank shift offers directly against this list.
          </p>
        </div>

        {skillsError && (
          <p
            role="alert"
            className="mb-4 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 py-2.5 text-xs font-medium text-[#B91C1C]"
          >
            {skillsError}
          </p>
        )}

        {profile.skills.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-white p-6 text-center">
            <p className="text-sm font-semibold text-[#0F172A]">No skills added yet</p>
            <p className="mt-1 text-xs text-[#64748B]">
              Pick from the catalog below or add a custom skill.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#E2E8F0] rounded-xl border border-[#E2E8F0] bg-white">
            {profile.skills.map((skill) => (
              <div
                key={skill.id}
                className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-[#0F172A]">{skill.name}</div>
                  <div className="mt-0.5 text-xs text-[#64748B]">
                    {skill.category}
                    {skill.note ? ` · ${skill.note}` : ''}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <label htmlFor={`level-${skill.id}`} className="sr-only">
                    Experience level for {skill.name}
                  </label>
                  <select
                    id={`level-${skill.id}`}
                    value={skill.level}
                    onChange={(e) => updateSkillLevel(skill.id, e.target.value as SkillLevel)}
                    className="rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-2.5 py-1.5 text-xs font-semibold text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
                  >
                    <option value="beginner">{LEVEL_LABELS.beginner}</option>
                    <option value="experienced">{LEVEL_LABELS.experienced}</option>
                    <option value="verified">{LEVEL_LABELS.verified}</option>
                  </select>

                  <button
                    type="button"
                    onClick={() => removeSkill(skill.id)}
                    aria-label={`Remove skill ${skill.name}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-[#64748B] hover:border-[#FECACA] hover:text-[#B91C1C]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="mt-6">
          <div className="mb-3 space-y-2.5">
            <h3 className="text-xs font-semibold text-[#334155]">Common shift skills</h3>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter skill catalog">
              {(['All', ...SKILL_CATEGORIES] as const).map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-[#0F172A] text-white'
                        : 'bg-[#F1F5F9] text-[#475569] hover:text-[#0F172A]'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {visibleCatalog.map((item) => {
              const selected = selectedSkillNames.has(item.name.toLowerCase());
              return (
                <button
                  key={item.name}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => toggleCatalogSkill(item.name, item.category)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    selected
                      ? 'border-[#0F766E] bg-[#0F766E] text-white'
                      : 'border-[#CBD5E1] bg-white text-[#0F172A] hover:bg-[#F8FAFC]'
                  }`}
                >
                  {selected ? (
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Plus className="h-3.5 w-3.5 text-[#0F766E]" aria-hidden="true" />
                  )}
                  {item.name}
                </button>
              );
            })}
          </div>
        </div>

        <form
          onSubmit={handleAddCustomSkill}
          className="mt-5 grid gap-3 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:grid-cols-[1fr_190px_auto] sm:items-end"
        >
          <div>
            <label htmlFor="custom-skill-name" className="mb-1 block text-xs font-semibold text-[#334155]">
              Add custom skill
            </label>
            <input
              id="custom-skill-name"
              type="text"
              value={customSkillName}
              onChange={(e) => {
                setCustomSkillName(e.target.value);
                if (customSkillError) setCustomSkillError('');
              }}
              placeholder="e.g. Espresso calibration, Mehendi, Bike repair"
              className="field-input"
            />
          </div>
          <div>
            <label htmlFor="custom-skill-cat" className="mb-1 block text-xs font-semibold text-[#334155]">
              Category
            </label>
            <select
              id="custom-skill-cat"
              value={customSkillCat}
              onChange={(e) => setCustomSkillCat(e.target.value as SkillCategory)}
              className="field-input"
            >
              {SKILL_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
          <button type="submit" className="btn-dark h-[38px] px-4">
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add skill
          </button>
          {customSkillError && (
            <p role="alert" className="text-xs font-medium text-[#B91C1C] sm:col-span-3">
              {customSkillError}
            </p>
          )}
        </form>
      </section>

      <hr className="border-[#E2E8F0]" />

      <section aria-labelledby="section-my-tools">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 id="section-my-tools" className="text-base font-bold text-[#0F172A]">
              Tools & equipment ({profile.tools.length})
            </h2>
            <p className="text-sm text-[#64748B]">
              List gear you own (drill, ladder, speaker, scooter) for extra local visit earnings.
            </p>
          </div>
          <button type="button" onClick={openNewToolForm} className="btn-primary">
            <Plus className="h-4 w-4" aria-hidden="true" />
            List tool
          </button>
        </div>

        {toolFormOpen && (
          <form
            onSubmit={handleSaveTool}
            className="mb-6 rounded-xl border border-[#0F766E]/40 bg-white p-5"
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#0F172A]">
                {toolDraft.id ? 'Edit tool listing' : 'Add tool or equipment'}
              </h3>
              <button
                type="button"
                onClick={() => setToolFormOpen(false)}
                aria-label="Close tool form"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E2E8F0] text-[#475569] hover:bg-[#F8FAFC]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="tool-name" className="mb-1 block text-xs font-semibold text-[#334155]">
                  Tool / equipment name <span className="text-[#B91C1C]">*</span>
                </label>
                <input
                  id="tool-name"
                  type="text"
                  value={toolDraft.name}
                  onChange={(e) => setToolDraft({ ...toolDraft, name: e.target.value })}
                  placeholder="e.g. Folding aluminium ladder, Cordless drill"
                  className="field-input"
                />
              </div>

              <div>
                <label htmlFor="tool-category" className="mb-1 block text-xs font-semibold text-[#334155]">
                  Category
                </label>
                <select
                  id="tool-category"
                  value={toolDraft.category}
                  onChange={(e) =>
                    setToolDraft({ ...toolDraft, category: e.target.value as ToolCategory })
                  }
                  className="field-input"
                >
                  {TOOL_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="tool-condition" className="mb-1 block text-xs font-semibold text-[#334155]">
                  Condition
                </label>
                <select
                  id="tool-condition"
                  value={toolDraft.condition}
                  onChange={(e) =>
                    setToolDraft({ ...toolDraft, condition: e.target.value as ToolCondition })
                  }
                  className="field-input"
                >
                  <option value="like_new">Like new</option>
                  <option value="good">Good condition</option>
                  <option value="well_used">Well-used</option>
                </select>
              </div>

              <div>
                <label htmlFor="tool-rate" className="mb-1 block text-xs font-semibold text-[#334155]">
                  Rate (₹) <span className="text-[#B91C1C]">*</span>
                </label>
                <input
                  id="tool-rate"
                  type="number"
                  min={50}
                  max={25000}
                  step={50}
                  value={toolDraft.rate}
                  onChange={(e) => setToolDraft({ ...toolDraft, rate: e.target.value })}
                  className="field-input font-mono tabular-nums"
                />
              </div>

              <div>
                <label htmlFor="tool-unit" className="mb-1 block text-xs font-semibold text-[#334155]">
                  Billing unit
                </label>
                <select
                  id="tool-unit"
                  value={toolDraft.rateUnit}
                  onChange={(e) =>
                    setToolDraft({ ...toolDraft, rateUnit: e.target.value as ToolRateUnit })
                  }
                  className="field-input"
                >
                  <option value="visit">Per visit</option>
                  <option value="hour">Per hour</option>
                  <option value="evening">Per evening</option>
                  <option value="day">Per day</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="tool-notes" className="mb-1 block text-xs font-semibold text-[#334155]">
                  Included accessories / notes
                </label>
                <textarea
                  id="tool-notes"
                  rows={2}
                  value={toolDraft.notes}
                  onChange={(e) => setToolDraft({ ...toolDraft, notes: e.target.value })}
                  placeholder="e.g. Wall plugs, spare bits, or travel range"
                  className="field-input"
                />
              </div>

              <label className="flex cursor-pointer items-center gap-2.5 text-xs font-medium text-[#0F172A] sm:col-span-2">
                <input
                  type="checkbox"
                  checked={toolDraft.available}
                  onChange={(e) => setToolDraft({ ...toolDraft, available: e.target.checked })}
                  className="h-4 w-4 accent-[#0F766E]"
                />
                Available for bookings right now
              </label>
            </div>

            {toolError && (
              <p role="alert" className="mt-3 text-xs font-medium text-[#B91C1C]">
                {toolError}
              </p>
            )}

            <div className="mt-4 flex flex-wrap gap-2">
              <button type="submit" className="btn-primary">
                {toolDraft.id ? 'Update tool' : 'Save tool'}
              </button>
              <button
                type="button"
                onClick={() => setToolFormOpen(false)}
                className="btn-secondary"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {profile.tools.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-white p-6 text-center">
            <Wrench className="mx-auto h-5 w-5 text-[#64748B]" />
            <p className="mt-2 text-sm font-semibold text-[#0F172A]">No tools listed yet</p>
            <p className="mt-1 text-xs text-[#64748B]">
              Add equipment you own below for extra neighbourhood visit bookings.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#E2E8F0] rounded-xl border border-[#E2E8F0] bg-white">
            {profile.tools.map((tool) => (
              <div
                key={tool.id}
                className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                    <h3 className="text-sm font-semibold text-[#0F172A]">{tool.name}</h3>
                    <span className="font-mono text-xs font-semibold tabular-nums text-[#0F766E]">
                      {formatRupees(tool.rate)} {RATE_UNIT_LABELS[tool.rateUnit]}
                    </span>
                  </div>
                  <div className="mt-0.5 text-xs text-[#64748B]">
                    {tool.category} · {CONDITION_LABELS[tool.condition]} ·{' '}
                    <span className={tool.available ? 'font-medium text-[#0F766E]' : ''}>
                      {tool.available ? 'Available' : 'Paused'}
                    </span>
                  </div>
                  {tool.notes && <p className="mt-1.5 text-xs text-[#475569]">{tool.notes}</p>}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => toggleToolAvailability(tool.id)}
                    className="btn-secondary py-1 text-xs"
                  >
                    {tool.available ? 'Pause' : 'Resume'}
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditToolForm(tool)}
                    aria-label={`Edit tool ${tool.name}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-[#475569] hover:text-[#0F172A]"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteTool(tool)}
                    aria-label={`Delete tool ${tool.name}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-[#475569] hover:border-[#FECACA] hover:text-[#B91C1C]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="mt-5">
          <p className="mb-2 text-xs font-semibold text-[#64748B]">Quick-add equipment</p>
          <div className="flex flex-wrap gap-2">
            {TOOL_PRESETS.map((preset) => {
              const added = profile.tools.some(
                (t) => t.name.toLowerCase() === preset.name.toLowerCase()
              );
              return (
                <button
                  key={preset.name}
                  type="button"
                  disabled={added}
                  onClick={() => handleQuickAddTool(preset)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                    added
                      ? 'cursor-default border-[#E2E8F0] bg-[#F1F5F9] text-[#94A3B8]'
                      : 'border-[#CBD5E1] bg-white text-[#0F172A] hover:bg-[#F8FAFC]'
                  }`}
                >
                  {added ? (
                    <Check className="h-3 w-3" aria-hidden="true" />
                  ) : (
                    <Plus className="h-3 w-3 text-[#0F766E]" aria-hidden="true" />
                  )}
                  <span>{preset.name}</span>
                  <span className="font-mono tabular-nums text-[#64748B]">
                    · {formatRupees(preset.rate)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
