import { Bell, Menu, UserRound, X } from 'lucide-react';
import { useState } from 'react';
import type { AppView, AuthUser, UserRole } from '../types/kaamnow';

interface HeaderProps {
  activeView: AppView;
  activeRole: UserRole;
  user: AuthUser | null;
  unreadCount: number;
  onNavigate: (view: AppView) => void;
  onOpenNotifications: () => void;
  onOpenAuth: () => void;
}

const WORKER_NAV: { id: AppView; label: string }[] = [
  { id: 'shifts', label: 'Find shifts' },
  { id: 'profile', label: 'Profile' },
  { id: 'payments', label: 'Earnings' },
  { id: 'courses', label: 'Badges' },
];

const EMPLOYER_NAV: { id: AppView; label: string }[] = [
  { id: 'employer', label: 'Dashboard' },
  { id: 'payments', label: 'Escrow' },
];

export function Header({
  activeView,
  activeRole,
  user,
  unreadCount,
  onNavigate,
  onOpenNotifications,
  onOpenAuth,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isLanding = activeView === 'overview';
  const navItems = isLanding
    ? [{ id: 'overview' as AppView, label: 'Overview' }]
    : activeRole === 'employer'
    ? EMPLOYER_NAV
    : WORKER_NAV;

  const isEmployerWorkspace = !isLanding && activeRole === 'employer';

  const handleSelect = (view: AppView) => {
    onNavigate(view);
    setMobileMenuOpen(false);
  };

  return (
    <header
      className={`sticky top-0 z-40 border-b backdrop-blur-md transition-colors ${
        isEmployerWorkspace
          ? 'border-[#1E293B] bg-[#0F172A]/95 text-white'
          : 'border-[#E2E8F0] bg-white/95 text-[#0F172A]'
      }`}
    >
      <div className="mx-auto flex h-16 max-w-[1220px] items-center justify-between gap-3 px-4 sm:px-6 md:gap-8">
        {/* Zone 1: Brand wordmark */}
        <button
          type="button"
          onClick={() => handleSelect('overview')}
          className={`font-display whitespace-nowrap shrink-0 text-[19px] font-extrabold tracking-tight transition-opacity hover:opacity-80 ${
            isEmployerWorkspace ? 'text-white' : 'text-[#0F172A]'
          }`}
        >
          Kaam<span className={isEmployerWorkspace ? 'text-[#5EEAD4]' : 'text-[#0F766E]'}>Now</span>
        </button>

        {/* Zone 2: Strictly role-scoped navigation */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-6">
          {navItems.map((item) => {
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`relative whitespace-nowrap shrink-0 py-1 text-sm font-medium transition-colors ${
                  isEmployerWorkspace
                    ? active
                      ? 'text-white font-semibold'
                      : 'text-[#94A3B8] hover:text-white'
                    : active
                    ? 'text-[#0F172A] font-semibold'
                    : 'text-[#64748B] hover:text-[#0F172A]'
                }`}
              >
                {item.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className={`absolute inset-x-0 -bottom-[21px] h-[2px] ${
                      isEmployerWorkspace ? 'bg-[#5EEAD4]' : 'bg-[#0F766E]'
                    }`}
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Role-private Notifications + Account / Switcher */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenNotifications}
            aria-label={
              unreadCount > 0
                ? `Open notifications (${unreadCount} unread)`
                : 'Open notifications'
            }
            className={`relative inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-colors ${
              isEmployerWorkspace
                ? 'border-[#334155] bg-[#1E293B] text-[#E2E8F0] hover:bg-[#334155]'
                : 'border-[#E2E8F0] bg-white text-[#334155] hover:bg-[#F8FAFC] hover:text-[#0F172A]'
            }`}
          >
            <Bell className="h-4 w-4" aria-hidden="true" />
            {unreadCount > 0 && (
              <span className="font-mono absolute -right-1.5 -top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded bg-[#0F766E] px-1 text-[10px] font-semibold tabular-nums text-white">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenAuth}
            className={`inline-flex h-9 whitespace-nowrap shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-sm font-semibold transition-colors sm:gap-2 sm:px-3.5 ${
              isEmployerWorkspace
                ? 'bg-white text-[#0F172A] hover:bg-[#F1F5F9]'
                : 'bg-[#0F172A] text-white hover:bg-[#1E293B]'
            }`}
          >
            <UserRound className="h-3.5 w-3.5" aria-hidden="true" />
            {user ? (
              <span className="max-w-[130px] truncate">
                <span className="hidden sm:inline">
                  {user.role === 'employer' ? 'Hiring' : 'Worker'} ·{' '}
                </span>
                {user.fullName.split(' ')[0]}
              </span>
            ) : (
              <span>Sign in</span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border md:hidden ${
              isEmployerWorkspace
                ? 'border-[#334155] bg-[#1E293B] text-white'
                : 'border-[#E2E8F0] bg-white text-[#0F172A]'
            }`}
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation (strictly scoped to active role) */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className={`border-t px-4 py-2 md:hidden ${
            isEmployerWorkspace
              ? 'border-[#1E293B] bg-[#0F172A]'
              : 'border-[#E2E8F0] bg-white'
          }`}
        >
          <div className="flex flex-col gap-0.5">
            {navItems.map((item) => {
              const active = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`flex min-h-[42px] items-center justify-between rounded-lg px-3 text-left text-sm font-medium transition-colors ${
                    isEmployerWorkspace
                      ? active
                        ? 'bg-[#1E293B] text-white font-semibold'
                        : 'text-[#CBD5E1] hover:bg-[#1E293B]'
                      : active
                      ? 'bg-[#F1F5F9] text-[#0F172A] font-semibold'
                      : 'text-[#475569] hover:bg-[#F8FAFC]'
                  }`}
                >
                  <span>{item.label}</span>
                  {active && (
                    <span
                      className={`text-xs ${
                        isEmployerWorkspace ? 'text-[#5EEAD4]' : 'text-[#0F766E]'
                      }`}
                    >
                      Active
                    </span>
                  )}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => handleSelect('overview')}
              className={`mt-1 flex min-h-[42px] items-center justify-between rounded-lg border-t px-3 text-left text-sm font-medium ${
                isEmployerWorkspace
                  ? 'border-[#1E293B] text-[#94A3B8] hover:text-white'
                  : 'border-[#E2E8F0] text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              <span>Home / Switch mode</span>
            </button>
          </div>
        </nav>
      )}
    </header>
  );
}
