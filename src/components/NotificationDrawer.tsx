import { CheckCheck, Lock, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { formatRelativeTime } from '../lib/marketplace';
import type { AppNotification, AppView, UserRole } from '../types/kaamnow';

interface NotificationDrawerProps {
  open: boolean;
  activeRole: UserRole;
  notifications: AppNotification[];
  onClose: () => void;
  onMarkRead: (id: string) => void;
  onMarkAllRead: (role: UserRole) => void;
  onClearRead: (role: UserRole) => void;
  onNavigate: (view: AppView) => void;
}

const CATEGORY_LABELS: Record<AppNotification['category'], string> = {
  shift: 'Shift',
  escrow: 'Escrow',
  checkin: 'Check-in',
  payout: 'Payout',
  rating: 'Rating',
  security: 'Security',
};

export function NotificationDrawer({
  open,
  activeRole,
  notifications,
  onClose,
  onMarkRead,
  onMarkAllRead,
  onClearRead,
  onNavigate,
}: NotificationDrawerProps) {
  const [filter, setFilter] = useState<'all' | 'unread' | 'money'>('all');

  if (!open) return null;

  // Strict privacy isolation: users can only see notifications belonging to their active role
  const roleNotifications = notifications.filter((n) => n.role === activeRole);
  const unreadCount = roleNotifications.filter((n) => !n.read).length;

  const visible = roleNotifications.filter((n) => {
    if (filter === 'unread') return !n.read;
    if (filter === 'money') return n.category === 'escrow' || n.category === 'payout';
    return true;
  });

  const handleOpenNotification = (item: AppNotification) => {
    if (!item.read) onMarkRead(item.id);
    onNavigate(item.targetView);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#0F172A]/40"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="notif-drawer-title"
    >
      <aside className="flex h-full w-full max-w-[420px] flex-col border-l border-[#E2E8F0] bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E2E8F0] px-5 py-4">
          <div>
            <h2 id="notif-drawer-title" className="text-base font-bold text-[#0F172A]">
              {activeRole === 'employer' ? 'Employer notifications' : 'Worker notifications'}
            </h2>
            <p className="text-xs text-[#64748B]">
              {unreadCount} unread · Private to your signed-in account
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close notifications"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E2E8F0] text-[#475569] hover:bg-[#F8FAFC]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Filters */}
        <div className="border-b border-[#E2E8F0] bg-[#F8FAFC] px-5 py-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex gap-1.5">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'unread', label: 'Unread' },
                  { id: 'money', label: 'Payments' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                    filter === tab.id
                      ? 'bg-[#0F172A] text-white'
                      : 'border border-[#E2E8F0] bg-white text-[#475569] hover:text-[#0F172A]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onMarkAllRead(activeRole)}
                title="Mark all as read"
                aria-label="Mark all notifications as read"
                className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[#E2E8F0] bg-white text-[#475569] hover:text-[#0F766E]"
              >
                <CheckCheck className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onClearRead(activeRole)}
                title="Clear read notifications"
                aria-label="Clear read notifications"
                className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[#E2E8F0] bg-white text-[#475569] hover:text-[#B91C1C]"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <p className="mt-2.5 flex items-center gap-1.5 text-[11px] text-[#64748B]">
            <Lock className="h-3 w-3 shrink-0 text-[#0F766E]" aria-hidden="true" />
            Alerts from the other party’s workspace are never visible here.
          </p>
        </div>

        {/* Feed */}
        <div className="flex-1 divide-y divide-[#E2E8F0] overflow-y-auto">
          {visible.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm font-semibold text-[#0F172A]">All caught up</p>
              <p className="mt-1 text-xs text-[#64748B]">
                No notifications match this filter.
              </p>
            </div>
          ) : (
            visible.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleOpenNotification(item)}
                className={`block w-full px-5 py-4 text-left transition-colors hover:bg-[#F8FAFC] ${
                  item.read ? 'bg-white' : 'bg-[#F0FDFA]/50'
                }`}
              >
                <div className="flex items-baseline justify-between gap-2 text-[11px] text-[#64748B]">
                  <span className={item.read ? 'font-medium' : 'font-semibold text-[#0F766E]'}>
                    {CATEGORY_LABELS[item.category]}
                    {!item.read ? ' · Unread' : ''}
                  </span>
                  <span className="font-mono tabular-nums">{formatRelativeTime(item.createdAt)}</span>
                </div>
                <p className="mt-1 text-sm font-semibold text-[#0F172A]">{item.title}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-[#475569]">{item.message}</p>
              </button>
            ))
          )}
        </div>
      </aside>
    </div>
  );
}
