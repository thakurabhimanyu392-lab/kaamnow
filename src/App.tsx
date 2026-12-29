import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AuthModal } from './components/AuthModal';
import { CoursesView } from './components/CoursesView';
import { EmployerView } from './components/EmployerView';
import { EscrowCheckoutModal } from './components/EscrowCheckoutModal';
import { Header } from './components/Header';
import { NotificationDrawer } from './components/NotificationDrawer';
import { OverviewView } from './components/OverviewView';
import { PaymentsView } from './components/PaymentsView';
import { ProfileWorkspace } from './components/ProfileWorkspace';
import { ShiftsView } from './components/ShiftsView';
import { WorkerPreviewModal } from './components/WorkerPreviewModal';
import {
  createEscrowTransaction,
  createNotification,
  getUnreadCount,
} from './lib/marketplace';
import { formatRupees, validateProfile } from './lib/matching';
import { resolveRoleSafeView } from './lib/privacy';
import {
  loadAppState,
  resetAppState,
  saveAppState,
  type PersistedAppState,
} from './lib/profileStore';
import type {
  AppView,
  AuthUser,
  PaymentMethod,
  ProfileSubTab,
  Shift,
  UserRole,
  WorkerProfile,
} from './types/kaamnow';

function getInitialView(): AppView {
  if (typeof window === 'undefined') return 'overview';
  const params = new URLSearchParams(window.location.search);
  const view = params.get('view');
  if (
    view === 'overview' ||
    view === 'shifts' ||
    view === 'profile' ||
    view === 'payments' ||
    view === 'employer' ||
    view === 'courses'
  ) {
    return view;
  }
  return 'overview';
}

function getInitialProfileTab(): ProfileSubTab {
  if (typeof window === 'undefined') return 'basics';
  const params = new URLSearchParams(window.location.search);
  const tab = params.get('tab');
  if (tab === 'basics' || tab === 'skills' || tab === 'location' || tab === 'privacy') {
    return tab;
  }
  return 'basics';
}

export default function App() {
  const [state, setState] = useState<PersistedAppState>(() => loadAppState());
  const [draftProfile, setDraftProfile] = useState<WorkerProfile>(() => loadAppState().profile);
  const [activeView, setActiveView] = useState<AppView>(getInitialView);
  const [profileTab, setProfileTab] = useState<ProfileSubTab>(getInitialProfileTab);
  const [showValidation, setShowValidation] = useState(false);

  const [previewOpen, setPreviewOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [escrowShift, setEscrowShift] = useState<Shift | null>(null);

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const activeRole: UserRole = state.auth.user?.role ?? 'worker';
  const employerAccount = state.auth.accounts.employer;
  const employerBusinessName = employerAccount.businessName || employerAccount.fullName;
  const unreadCount = useMemo(
    () => getUnreadCount(state.notifications, activeRole),
    [state.notifications, activeRole]
  );

  const safeActiveView = useMemo(
    () => resolveRoleSafeView(activeView, activeRole),
    [activeView, activeRole]
  );

  const notify = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMessage(null), 3200);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    saveAppState(state);
  }, [state]);

  const isDirty = useMemo(
    () => JSON.stringify(draftProfile) !== JSON.stringify(state.profile),
    [draftProfile, state.profile]
  );

  const handleNavigate = (view: AppView) => {
    setActiveView(resolveRoleSafeView(view, activeRole));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Auth handlers
  const handleAuthenticate = (user: AuthUser) => {
    setState((prev) => ({
      ...prev,
      auth: {
        user,
        accounts: {
          ...prev.auth.accounts,
          [user.role]: user,
        },
      },
      notifications: [
        createNotification({
          role: user.role,
          category: 'security',
          title: `Signed in as ${user.fullName}`,
          message: `Authenticated via ${user.authProvider.toUpperCase()} for the ${user.role} account.`,
          targetView: user.role === 'employer' ? 'employer' : 'profile',
        }),
        ...prev.notifications,
      ],
    }));
    setActiveView(user.role === 'employer' ? 'employer' : 'shifts');
    notify(`Signed in as ${user.fullName} (${user.role}).`);
  };

  const handleSwitchRole = (role: UserRole) => {
    setState((prev) => ({
      ...prev,
      auth: {
        ...prev.auth,
        user: prev.auth.accounts[role],
      },
    }));
    const nextHome: AppView = role === 'employer' ? 'employer' : 'shifts';
    setActiveView(nextHome);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    notify(
      role === 'employer'
        ? 'Entered Employer hiring dashboard.'
        : 'Entered Worker shift workspace.'
    );
  };

  const handleSignOut = () => {
    setState((prev) => ({
      ...prev,
      auth: {
        ...prev.auth,
        user: null,
      },
    }));
    setActiveView('overview');
    notify('Signed out.');
  };

  const handleStartAsRole = (role: UserRole) => {
    handleSwitchRole(role);
  };

  // Profile P4 handlers
  const handleSaveProfile = () => {
    const errors = validateProfile(draftProfile);
    if (Object.keys(errors).length > 0) {
      setShowValidation(true);
      if (errors.skills && !errors.fullName && !errors.phone && !errors.upiId) {
        setProfileTab('skills');
      }
      notify('Fix the highlighted fields before saving.');
      return;
    }

    const updated: WorkerProfile = {
      ...draftProfile,
      fullName: draftProfile.fullName.trim(),
      phone: draftProfile.phone.trim(),
      email: draftProfile.email.trim(),
      occupation: draftProfile.occupation.trim(),
      bio: draftProfile.bio.trim(),
      upiId: draftProfile.upiId.trim(),
      emergencyName: draftProfile.emergencyName.trim(),
      emergencyPhone: draftProfile.emergencyPhone.trim(),
      updatedAt: new Date().toISOString(),
    };

    setState((prev) => ({
      ...prev,
      profile: updated,
      auth: {
        ...prev.auth,
        accounts: {
          ...prev.auth.accounts,
          worker: {
            ...prev.auth.accounts.worker,
            fullName: updated.fullName,
            phone: updated.phone,
            email: updated.email,
          },
        },
        user:
          prev.auth.user?.role === 'worker'
            ? {
                ...prev.auth.user,
                fullName: updated.fullName,
                phone: updated.phone,
                email: updated.email,
              }
            : prev.auth.user,
      },
    }));
    setDraftProfile(updated);
    setShowValidation(false);
    notify('Profile saved and synced to dispatch.');
  };

  const handleDiscardChanges = () => {
    setDraftProfile(state.profile);
    setShowValidation(false);
    notify('Reverted unsaved changes.');
  };

  const handleResetDemo = () => {
    const fresh = resetAppState();
    setState(fresh);
    setDraftProfile(fresh.profile);
    setShowValidation(false);
    notify('Demo data reset to defaults.');
  };

  // Marketplace action handlers (with paired Worker + Employer notifications)
  const handleApplyShift = (shift: Shift) => {
    if (!state.auth.user) {
      setAuthOpen(true);
      notify('Sign in to apply for shifts.');
      return;
    }
    if (state.appliedShiftIds.includes(shift.id)) return;
    setState((prev) => ({
      ...prev,
      appliedShiftIds: [shift.id, ...prev.appliedShiftIds],
      notifications: [
        createNotification({
          role: 'worker',
          category: 'shift',
          title: `Applied: ${shift.title}`,
          message: `Sent to ${shift.biz} (${formatRupees(shift.pay)}). Check My Shifts for check-in code.`,
          targetView: 'shifts',
        }),
        createNotification({
          role: 'employer',
          category: 'shift',
          title: `New applicant: ${prev.profile.fullName}`,
          message: `${prev.profile.fullName} (${prev.profile.rating.toFixed(1)} ★) applied for ${shift.title}.`,
          targetView: 'employer',
        }),
        ...prev.notifications,
      ],
    }));
    notify(`Applied for “${shift.title}”. Both worker & employer notified.`);
  };

  const handleCheckIn = (shiftId: number) => {
    if (state.checkedInShiftIds.includes(shiftId)) return;
    const shift = state.shifts.find((s) => s.id === shiftId);
    setState((prev) => ({
      ...prev,
      checkedInShiftIds: [...prev.checkedInShiftIds, shiftId],
      transactions: prev.transactions.map((tx) =>
        tx.shiftId === shiftId && tx.status === 'escrow_held'
          ? { ...tx, status: 'in_progress', updatedAt: new Date().toISOString() }
          : tx
      ),
      notifications: [
        createNotification({
          role: 'worker',
          category: 'checkin',
          title: `Checked in: ${shift?.title ?? 'Shift'}`,
          message: 'Venue code 4821 verified. Your escrow payout stays protected until completion.',
          targetView: 'payments',
        }),
        createNotification({
          role: 'employer',
          category: 'checkin',
          title: `${prev.profile.fullName} checked in`,
          message: `Verified arrival for ${shift?.title ?? 'shift'} with venue code 4821.`,
          targetView: 'payments',
        }),
        ...prev.notifications,
      ],
    }));
    notify('Checked in with code 4821. Both parties notified.');
  };

  const handlePostShift = (newShift: Shift) => {
    if (!state.auth.user) {
      setAuthOpen(true);
      notify('Sign in as Employer to publish shifts.');
      return;
    }
    setState((prev) => ({
      ...prev,
      shifts: [newShift, ...prev.shifts],
      notifications: [
        createNotification({
          role: 'employer',
          category: 'shift',
          title: `Shift published: ${newShift.title}`,
          message: `Dispatched in ${newShift.loc} (${formatRupees(newShift.pay)}). Fund escrow to lock worker confirmation.`,
          targetView: 'payments',
        }),
        createNotification({
          role: 'worker',
          category: 'shift',
          title: `New nearby shift in ${newShift.loc}`,
          message: `${newShift.biz} posted ${newShift.title} (${formatRupees(newShift.pay)}).`,
          targetView: 'shifts',
        }),
        ...prev.notifications,
      ],
    }));
    notify(`Shift “${newShift.title}” published and dispatched.`);
  };

  // Escrow Payment Gateway handlers
  const handleFundEscrow = (shift: Shift, method: PaymentMethod) => {
    const newTx = createEscrowTransaction({
      shiftId: shift.id,
      shiftTitle: shift.title,
      employerName: shift.biz,
      workerName: state.profile.fullName,
      workerUpiId: state.profile.upiId,
      shiftPay: shift.pay,
      method,
    });

    setState((prev) => ({
      ...prev,
      transactions: [newTx, ...prev.transactions],
      notifications: [
        createNotification({
          role: 'employer',
          category: 'escrow',
          title: `Escrow funded · ${newTx.referenceCode}`,
          message: `${formatRupees(newTx.totalCharged)} held safely for ${shift.title} via ${method.toUpperCase()}.`,
          targetView: 'payments',
        }),
        createNotification({
          role: 'worker',
          category: 'escrow',
          title: `Pay secured in escrow (${formatRupees(newTx.netWorkerPayout)})`,
          message: `${shift.biz} locked funds for ${shift.title}. Reference: ${newTx.referenceCode}.`,
          targetView: 'payments',
        }),
        ...prev.notifications,
      ],
    }));
    notify(`Escrow funded (${newTx.referenceCode}). Worker & employer notified.`);
  };

  const handleReleasePayout = (txId: string) => {
    const tx = state.transactions.find((t) => t.id === txId);
    if (!tx) return;
    const now = new Date().toISOString();

    setState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        weeklyEarned: prev.profile.weeklyEarned + tx.netWorkerPayout,
        completedShifts: prev.profile.completedShifts + 1,
      },
      transactions: prev.transactions.map((item) =>
        item.id === txId
          ? { ...item, status: 'released', updatedAt: now, releasedAt: now }
          : item
      ),
      notifications: [
        createNotification({
          role: 'worker',
          category: 'payout',
          title: `${formatRupees(tx.netWorkerPayout)} paid out`,
          message: `Released from escrow (${tx.referenceCode}) to ${tx.workerUpiId}.`,
          targetView: 'payments',
        }),
        createNotification({
          role: 'employer',
          category: 'payout',
          title: `Payout released · ${tx.referenceCode}`,
          message: `Settled ${formatRupees(tx.netWorkerPayout)} to ${tx.workerName}. Rate your experience in Payments.`,
          targetView: 'payments',
        }),
        ...prev.notifications,
      ],
    }));
    setDraftProfile((prev) => ({
      ...prev,
      weeklyEarned: prev.weeklyEarned + tx.netWorkerPayout,
      completedShifts: prev.completedShifts + 1,
    }));
    notify(`Released ${formatRupees(tx.netWorkerPayout)} to ${tx.workerUpiId}.`);
  };

  const handleRaiseDispute = (txId: string, reason: string) => {
    const tx = state.transactions.find((t) => t.id === txId);
    if (!tx) return;
    setState((prev) => ({
      ...prev,
      transactions: prev.transactions.map((item) =>
        item.id === txId
          ? { ...item, status: 'disputed', disputeReason: reason, updatedAt: new Date().toISOString() }
          : item
      ),
      notifications: [
        createNotification({
          role: 'worker',
          category: 'escrow',
          title: `Payout placed on hold · ${tx.referenceCode}`,
          message: `Reason: ${reason}. Support review active in sandbox.`,
          targetView: 'payments',
        }),
        createNotification({
          role: 'employer',
          category: 'escrow',
          title: `Dispute logged · ${tx.referenceCode}`,
          message: `Escrow for ${tx.shiftTitle} is frozen pending resolution.`,
          targetView: 'payments',
        }),
        ...prev.notifications,
      ],
    }));
    notify('Payout frozen in escrow review.');
  };

  const handleResolveDispute = (txId: string) => {
    handleReleasePayout(txId);
  };

  const handleRateTransaction = (txId: string, role: UserRole, stars: number) => {
    const tx = state.transactions.find((t) => t.id === txId);
    if (!tx) return;
    const otherRole: UserRole = role === 'employer' ? 'worker' : 'employer';

    setState((prev) => ({
      ...prev,
      transactions: prev.transactions.map((item) =>
        item.id === txId
          ? role === 'employer'
            ? { ...item, employerRatingGiven: stars }
            : { ...item, workerRatingGiven: stars }
          : item
      ),
      notifications: [
        createNotification({
          role: otherRole,
          category: 'rating',
          title: `New ${stars}★ rating received`,
          message: `${role === 'employer' ? tx.employerName : tx.workerName} rated ${tx.shiftTitle}.`,
          targetView: 'payments',
        }),
        ...prev.notifications,
      ],
    }));
    notify(`Submitted ${stars}★ rating for ${tx.shiftTitle}.`);
  };

  const handleEnrollCourse = (courseId: string, title: string) => {
    if (state.enrolledCourseIds.includes(courseId)) return;
    setState((prev) => ({
      ...prev,
      enrolledCourseIds: [...prev.enrolledCourseIds, courseId],
      notifications: [
        createNotification({
          role: 'worker',
          category: 'shift',
          title: `Workshop reserved: ${title}`,
          message: 'Complete this workshop to unlock a verified badge on your profile.',
          targetView: 'courses',
        }),
        ...prev.notifications,
      ],
    }));
    notify(`Seat reserved for “${title}”.`);
  };

  // Notification center handlers
  const handleMarkRead = (id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  };

  const handleMarkAllRead = (role: UserRole) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.role === role ? { ...n, read: true } : n)),
    }));
  };

  const handleClearRead = (role: UserRole) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.filter((n) => n.role !== role || !n.read),
    }));
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-[#0F172A]">
      <Header
        activeView={safeActiveView}
        activeRole={activeRole}
        user={state.auth.user}
        unreadCount={unreadCount}
        onNavigate={handleNavigate}
        onOpenNotifications={() => setNotifOpen(true)}
        onOpenAuth={() => setAuthOpen(true)}
      />

      {activeRole === 'worker' && isDirty && safeActiveView !== 'profile' && safeActiveView !== 'overview' && (
        <div
          role="region"
          aria-label="Unsaved profile changes"
          className="border-b border-[#FDE68A] bg-[#FFFBEB]"
        >
          <div className="mx-auto flex max-w-[1220px] flex-wrap items-center justify-between gap-2 px-4 py-2 text-xs sm:px-6">
            <span className="font-medium text-[#92400E]">
              Unsaved profile edits ({draftProfile.location.locality}, {draftProfile.location.radiusKm} km). Save to update matches and dispatch.
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <button type="button" onClick={handleDiscardChanges} className="btn-secondary py-1 text-xs">
                Discard
              </button>
              <button type="button" onClick={handleSaveProfile} className="btn-primary py-1 text-xs">
                Save now
              </button>
            </div>
          </div>
        </div>
      )}

      {safeActiveView === 'overview' && (
        <OverviewView
          profile={state.profile}
          shifts={state.shifts}
          onNavigate={handleNavigate}
          onStartAsRole={handleStartAsRole}
        />
      )}

      {safeActiveView === 'profile' && (
        <ProfileWorkspace
          draft={draftProfile}
          isDirty={isDirty}
          showValidation={showValidation}
          activeTab={profileTab}
          shifts={state.shifts}
          onTabChange={setProfileTab}
          onDraftChange={setDraftProfile}
          onSave={handleSaveProfile}
          onDiscard={handleDiscardChanges}
          onResetDemo={handleResetDemo}
          onOpenPreview={() => setPreviewOpen(true)}
          onNotify={notify}
        />
      )}

      {safeActiveView === 'shifts' && (
        <ShiftsView
          profile={state.profile}
          shifts={state.shifts}
          transactions={state.transactions}
          appliedShiftIds={state.appliedShiftIds}
          checkedInShiftIds={state.checkedInShiftIds}
          onApply={handleApplyShift}
          onCheckIn={handleCheckIn}
          onEditLocation={() => {
            setProfileTab('location');
            handleNavigate('profile');
          }}
          onOpenCourses={() => handleNavigate('courses')}
          onOpenPayments={() => handleNavigate('payments')}
          onNotify={notify}
        />
      )}

      {safeActiveView === 'payments' && (
        <PaymentsView
          activeRole={activeRole}
          employerBusinessName={employerBusinessName}
          workerProfile={state.profile}
          transactions={state.transactions}
          shifts={state.shifts}
          onOpenEscrowCheckout={(shift) => setEscrowShift(shift)}
          onReleasePayout={handleReleasePayout}
          onRaiseDispute={handleRaiseDispute}
          onResolveDispute={handleResolveDispute}
          onRateTransaction={handleRateTransaction}
          onNotify={notify}
        />
      )}

      {safeActiveView === 'employer' && (
        <EmployerView
          businessName={employerBusinessName}
          employerName={employerAccount.fullName}
          profile={state.profile}
          shifts={state.shifts}
          transactions={state.transactions}
          appliedShiftIds={state.appliedShiftIds}
          onPostShift={handlePostShift}
          onOpenEscrowCheckout={(shift) => setEscrowShift(shift)}
          onOpenPayments={() => handleNavigate('payments')}
        />
      )}

      {safeActiveView === 'courses' && (
        <CoursesView
          profile={state.profile}
          enrolledCourseIds={state.enrolledCourseIds}
          onEnroll={handleEnrollCourse}
        />
      )}

      <AuthModal
        open={authOpen}
        session={state.auth}
        onClose={() => setAuthOpen(false)}
        onAuthenticate={handleAuthenticate}
        onSwitchRole={handleSwitchRole}
        onSignOut={handleSignOut}
      />

      <NotificationDrawer
        open={notifOpen}
        activeRole={activeRole}
        notifications={state.notifications}
        onClose={() => setNotifOpen(false)}
        onMarkRead={handleMarkRead}
        onMarkAllRead={handleMarkAllRead}
        onClearRead={handleClearRead}
        onNavigate={handleNavigate}
      />

      <EscrowCheckoutModal
        open={Boolean(escrowShift)}
        shift={escrowShift}
        onClose={() => setEscrowShift(null)}
        onConfirmFunding={handleFundEscrow}
      />

      <WorkerPreviewModal
        open={previewOpen}
        profile={draftProfile}
        onClose={() => setPreviewOpen(false)}
      />

      {/* Toast */}
      <div
        role="status"
        aria-live="polite"
        className={`fixed bottom-5 left-1/2 z-50 max-w-[92vw] -translate-x-1/2 rounded-lg border border-[#334155] bg-[#0F172A] px-4 py-2.5 text-center text-xs font-medium text-white shadow-lg transition-all duration-200 ${
          toastMessage
            ? 'translate-y-0 opacity-100'
            : 'pointer-events-none translate-y-4 opacity-0'
        }`}
      >
        {toastMessage}
      </div>
    </div>
  );
}
