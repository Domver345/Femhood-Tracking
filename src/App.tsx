import React, { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import {
  Baby,
  BookOpen,
  Calendar,
  CalendarCheck,
  Droplets,
  HeartHandshake,
  Library,
  Settings,
} from 'lucide-react';
import { format } from 'date-fns';
import { Toaster, toast } from 'sonner';
import { LandingAuth } from './components/LandingAuth.tsx';
import { MenstrualModule } from './components/modules/MenstrualModule.tsx';
import { PostpartumModule } from './components/modules/PostpartumModule.tsx';
import { PregnancyModule } from './components/modules/PregnancyModule.tsx';
import { OnboardingFlow, type OnboardingPayload } from './components/OnboardingFlow.tsx';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstall.tsx';
import { CareView } from './components/shared/CareView.tsx';
import { JournalView } from './components/shared/JournalView.tsx';
import { ResourcesView } from './components/shared/ResourcesView.tsx';
import { SettingsView } from './components/shared/SettingsView.tsx';
import { UnifiedCalendar } from './components/shared/UnifiedCalendar.tsx';
import { auth, authFetch, logOut, signInWithGoogle } from './lib/firebase.ts';
import type { HealthModule } from './lib/health-calculations.ts';
import type { BootstrapPayload, UserProfile } from './lib/types.ts';

type ActiveRoute =
  | 'menstrual'
  | 'pregnancy'
  | 'postpartum'
  | 'calendar'
  | 'journal'
  | 'care'
  | 'resources'
  | 'settings';

async function apiJson<T>(url: string, init: RequestInit = {}): Promise<T> {
  const res = await authFetch(url, init);
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((json as { error?: string }).error ?? 'Request failed. Please try again.');
  }
  return json as T;
}

export default function App() {
  const [fbUser, setFbUser] = useState<FirebaseUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [data, setData] = useState<BootstrapPayload | null>(null);
  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [activeRoute, setActiveRoute] = useState<ActiveRoute>('menstrual');

  const refreshData = useCallback(async (syncModule = false) => {
    setLoadingData(true);
    setDataError(null);
    try {
      const payload = await apiJson<BootstrapPayload>('/api/bootstrap');
      setData(payload);
      if (syncModule) {
        setActiveRoute(payload.user.activeModule);
      }
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Unable to load your health records.');
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFbUser(user);
      setAuthReady(true);
      if (user) {
        void refreshData(true);
      } else {
        setData(null);
        setDataError(null);
      }
    });
    return () => unsubscribe();
  }, [refreshData]);

  const firedRemindersRef = useRef<Set<string>>(new Set());

  // Check enabled database reminders while the app is open
  useEffect(() => {
    if (!data || data.reminders.length === 0) return;

    const checkReminders = () => {
      const now = new Date();
      const weekday = format(now, 'EEE');
      const currentTime = format(now, 'HH:mm');
      const dateKey = format(now, 'yyyy-MM-dd');

      for (const rem of data.reminders) {
        if (!rem.enabled) continue;
        if (!rem.daysOfWeek.includes(weekday)) continue;
        if (rem.timeOfDay !== currentTime) continue;

        const key = `${rem.id}:${dateKey}:${currentTime}`;
        if (firedRemindersRef.current.has(key)) continue;
        firedRemindersRef.current.add(key);

        toast.info(`Reminder: ${rem.title}`, {
          description: rem.notes || `Scheduled for ${rem.timeOfDay}`,
          duration: 8000,
        });

        if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
          try {
            new Notification("Women's Health Companion", {
              body: `${rem.title}${rem.notes ? ` — ${rem.notes}` : ''}`,
              icon: '/icon.svg',
            });
          } catch {
            // Browser denied notification creation; in-app toast already shown
          }
        }
      }
    };

    checkReminders();
    const interval = window.setInterval(checkReminders, 30_000);
    return () => window.clearInterval(interval);
  }, [data]);

  const handleSignIn = async () => {
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        return;
      }
      if (code === 'auth/popup-blocked') {
        setAuthError('Sign-in pop-up was blocked by your browser. Please allow pop-ups for this site and try again.');
        return;
      }
      if (code === 'auth/unauthorized-domain') {
        setAuthError('This domain is not yet authorized in Firebase Authentication. Please check your Firebase console settings.');
        return;
      }
      if (code === 'auth/network-request-failed') {
        setAuthError('Network error while connecting to sign-in. Please check your connection and try again.');
        return;
      }
      setAuthError('Unable to complete sign-in. Please allow pop-ups and try again.');
    }
  };

  const handleSignOut = async () => {
    try {
      await logOut();
      firedRemindersRef.current.clear();
      setData(null);
      toast.success('Signed out safely.');
    } catch {
      toast.error('Unable to sign out right now. Please try again.');
    }
  };

  const handleCompleteOnboarding = async (payload: OnboardingPayload) => {
    const updated = await apiJson<BootstrapPayload>('/api/onboarding', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setData(updated);
    setActiveRoute(updated.user.activeModule);
    toast.success("Welcome to Women's Health Companion.");
  };

  const handleSwitchModule = async (mod: HealthModule) => {
    const previousRoute = activeRoute;
    setActiveRoute(mod);
    if (!data || data.user.activeModule === mod) return;
    try {
      const res = await apiJson<{ user: UserProfile }>('/api/profile', {
        method: 'PATCH',
        body: JSON.stringify({ activeModule: mod }),
      });
      setData((prev) => (prev ? { ...prev, user: res.user } : prev));
    } catch (err) {
      setActiveRoute(previousRoute);
      toast.error(err instanceof Error ? err.message : 'Unable to switch active module right now.');
    }
  };

  const handleExportData = async () => {
    const res = await authFetch('/api/account/export');
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new Error((body as { error?: string }).error ?? 'Export failed. Please try again.');
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'womens-health-companion-export.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleDeleteAccount = async () => {
    await apiJson('/api/account', { method: 'DELETE' });
    await logOut();
    firedRemindersRef.current.clear();
    setData(null);
    toast.success('Your account and records have been permanently deleted.');
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-wellness-canvas flex items-center justify-center">
        <div className="text-center space-y-3">
          <img src="/icon.svg" alt="" className="w-12 h-12 mx-auto rounded-2xl shadow-sm" />
          <p className="text-sm text-[#88747D]">Preparing your wellness space...</p>
        </div>
      </div>
    );
  }

  if (!fbUser) {
    return (
      <>
        <LandingAuth onSignIn={handleSignIn} authError={authError} />
        <Toaster position="bottom-center" richColors />
      </>
    );
  }

  if (loadingData && !data) {
    return (
      <div className="min-h-screen bg-wellness-canvas flex items-center justify-center p-6">
        <div className="w-full max-w-md space-y-4">
          <div className="h-8 w-56 rounded-2xl bg-[#FCE4EB] animate-pulse" />
          <div className="h-36 w-full rounded-3xl bg-[#FFF1F4] border border-[#F2DFE6] animate-pulse" />
          <div className="h-44 w-full rounded-3xl bg-white border border-[#F2DFE6] animate-pulse" />
        </div>
      </div>
    );
  }

  if (dataError && !data) {
    return (
      <div className="min-h-screen bg-wellness-canvas flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-3xl bg-white border border-[#F2DFE6] shadow-wellness p-7 space-y-4 text-center">
          <h1 className="font-display text-2xl font-medium text-[#35252B]">Unable to load records</h1>
          <p className="text-sm text-[#88747D]">{dataError}</p>
          <div className="flex justify-center gap-3">
            <button
              type="button"
              onClick={() => void refreshData(true)}
              className="rounded-2xl bg-gradient-to-r from-[#D94B70] to-[#B83257] px-5 py-2.5 text-sm font-semibold text-white cursor-pointer"
            >
              Try again
            </button>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="rounded-2xl border border-[#F2DFE6] bg-[#FFF9F6] px-5 py-2.5 text-sm font-semibold text-[#35252B] cursor-pointer"
            >
              Sign out
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!data) return null;

  if (!data.user.onboardingCompleted) {
    return (
      <>
        <OnboardingFlow
          initialName={fbUser.displayName ?? ''}
          email={fbUser.email ?? data.user.email}
          onComplete={handleCompleteOnboarding}
        />
        <Toaster position="bottom-center" richColors />
      </>
    );
  }

  const moduleItems: Array<{
    id: HealthModule;
    label: string;
    icon: React.ReactNode;
    activeClass: string;
    dotColor: string;
  }> = [
    {
      id: 'menstrual',
      label: 'Menstrual',
      icon: <Droplets className="w-4 h-4 shrink-0" />,
      activeClass: 'bg-gradient-to-r from-[#FFF1F4] to-[#FCE4EB] text-[#B83257] shadow-xs border border-[#F3CBD7]',
      dotColor: 'bg-[#D94B70]',
    },
    {
      id: 'pregnancy',
      label: 'Pregnancy',
      icon: <Baby className="w-4 h-4 shrink-0" />,
      activeClass: 'bg-gradient-to-r from-[#F6F2FD] to-[#EAE3F8] text-[#5E4686] shadow-xs border border-[#DCD0F0]',
      dotColor: 'bg-[#7A5FA6]',
    },
    {
      id: 'postpartum',
      label: 'Postpartum',
      icon: <HeartHandshake className="w-4 h-4 shrink-0" />,
      activeClass: 'bg-gradient-to-r from-[#F2F8F2] to-[#DDEBDD] text-[#396142] shadow-xs border border-[#CCE0CC]',
      dotColor: 'bg-[#4E7A58]',
    },
  ];

  const sharedItems: Array<{ id: ActiveRoute; label: string; icon: React.ReactNode }> = [
    { id: 'calendar', label: 'Calendar', icon: <Calendar className="w-4 h-4 shrink-0" /> },
    { id: 'journal', label: 'Journal', icon: <BookOpen className="w-4 h-4 shrink-0" /> },
    { id: 'care', label: 'Care & Reminders', icon: <CalendarCheck className="w-4 h-4 shrink-0" /> },
    { id: 'resources', label: 'Resources', icon: <Library className="w-4 h-4 shrink-0" /> },
    { id: 'settings', label: 'Settings', icon: <Settings className="w-4 h-4 shrink-0" /> },
  ];

  const mobileTabs: Array<{ id: ActiveRoute; label: string; icon: React.ReactNode }> = [
    {
      id: data.user.activeModule,
      label: 'Today',
      icon:
        data.user.activeModule === 'pregnancy' ? (
          <Baby className="w-5 h-5" />
        ) : data.user.activeModule === 'postpartum' ? (
          <HeartHandshake className="w-5 h-5" />
        ) : (
          <Droplets className="w-5 h-5" />
        ),
    },
    { id: 'calendar', label: 'Calendar', icon: <Calendar className="w-5 h-5" /> },
    { id: 'journal', label: 'Journal', icon: <BookOpen className="w-5 h-5" /> },
    { id: 'care', label: 'Care', icon: <CalendarCheck className="w-5 h-5" /> },
    { id: 'settings', label: 'More', icon: <Settings className="w-5 h-5" /> },
  ];

  const initials = (data.user.displayName || data.user.email || 'W')
    .trim()
    .charAt(0)
    .toUpperCase();

  return (
    <div className="min-h-screen bg-wellness-canvas text-[#35252B] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-68 lg:shrink-0 border-r border-[#F2DFE6] bg-white/90 backdrop-blur-md sticky top-0 h-screen shadow-[4px_0_24px_-18px_rgba(184,50,87,0.18)]">
        <div className="px-5 py-5 border-b border-[#F5E7EC] flex items-center gap-3">
          <img
            src="/icon.svg"
            alt=""
            className="h-9 w-9 rounded-2xl shrink-0 shadow-sm"
          />
          <p className="font-display text-base font-semibold tracking-tight text-[#35252B] leading-tight">
            Women&apos;s Health Companion
          </p>
        </div>

        <div className="flex-1 overflow-y-auto px-3.5 py-6 space-y-7">
          <div>
            <p className="px-3 mb-2.5 text-[11px] font-semibold tracking-wider text-[#88747D]">
              Care chapters
            </p>
            <nav className="space-y-1.5">
              {moduleItems.map((item) => {
                const active = activeRoute === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => void handleSwitchModule(item.id)}
                    className={`w-full flex items-center justify-between gap-2.5 rounded-2xl px-3.5 py-2.5 text-sm font-semibold transition-all cursor-pointer whitespace-nowrap border ${
                      active
                        ? item.activeClass
                        : 'border-transparent text-[#6D5A63] hover:bg-[#FFF1F4]/70 hover:text-[#35252B]'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      {item.icon}
                      <span>{item.label}</span>
                    </span>
                    {active && <span className={`h-2 w-2 rounded-full ${item.dotColor}`} />}
                  </button>
                );
              })}
            </nav>
          </div>

          <div>
            <p className="px-3 mb-2.5 text-[11px] font-semibold tracking-wider text-[#88747D]">
              Shared space
            </p>
            <nav className="space-y-1">
              {sharedItems.map((item) => {
                const active = activeRoute === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveRoute(item.id)}
                    className={`w-full flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-medium transition-all cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[#FFF1F4] text-[#B83257] font-semibold border border-[#F3CBD7]'
                        : 'border border-transparent text-[#6D5A63] hover:bg-[#FFF1F4]/60 hover:text-[#35252B]'
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        </div>

        <div className="p-4 border-t border-[#F5E7EC] bg-gradient-to-b from-transparent to-[#FFF1F4]/50 space-y-3">
          <PWAInstallButton compact />
          <div className="flex items-center gap-3 px-1.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#FCE4EB] to-[#EAE3F8] font-display text-sm font-semibold text-[#B83257]">
              {initials}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#35252B] truncate">
                {data.user.displayName || data.user.email}
              </p>
              <p className="text-xs text-[#88747D] truncate">{data.user.email}</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Compact Mobile Top Header (52px) */}
        <header className="lg:hidden sticky top-0 z-30 flex h-[54px] items-center justify-between gap-3 border-b border-[#F2DFE6] bg-[#FFF9F6]/92 backdrop-blur-md px-4">
          <div className="flex items-center gap-2 min-w-0">
            <img src="/icon.svg" alt="" className="h-7 w-7 rounded-xl shrink-0" />
            <span className="font-display text-base font-semibold text-[#35252B] truncate">
              WH Companion
            </span>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {moduleItems.map((m) => (
              <button
                key={m.id}
                type="button"
                aria-label={m.label}
                onClick={() => void handleSwitchModule(m.id)}
                className={`h-9 w-9 flex items-center justify-center rounded-xl transition-all cursor-pointer border ${
                  activeRoute === m.id ? m.activeClass : 'border-transparent text-[#88747D]'
                }`}
              >
                {m.icon}
              </button>
            ))}
          </div>
        </header>

        <main className="flex-1 mx-auto w-full max-w-6xl px-4 sm:px-8 pt-6 pb-24 lg:py-9">
          {activeRoute === 'menstrual' && (
            <MenstrualModule
              data={data}
              onSaveCycle={async (payload, id) => {
                if (id) {
                  await apiJson(`/api/cycles/${id}`, {
                    method: 'PATCH',
                    body: JSON.stringify(payload),
                  });
                } else {
                  await apiJson('/api/cycles', {
                    method: 'POST',
                    body: JSON.stringify(payload),
                  });
                }
                await refreshData(false);
              }}
              onDeleteCycle={async (id) => {
                await apiJson(`/api/cycles/${id}`, { method: 'DELETE' });
                await refreshData(false);
              }}
              onSaveDailyLog={async (payload) => {
                await apiJson('/api/daily-logs', {
                  method: 'POST',
                  body: JSON.stringify(payload),
                });
                await refreshData(false);
              }}
            />
          )}

          {activeRoute === 'pregnancy' && (
            <PregnancyModule
              data={data}
              onSavePregnancy={async (payload, id) => {
                if (id) {
                  await apiJson(`/api/pregnancies/${id}`, {
                    method: 'PATCH',
                    body: JSON.stringify(payload),
                  });
                } else {
                  await apiJson('/api/pregnancies', {
                    method: 'POST',
                    body: JSON.stringify(payload),
                  });
                }
                await refreshData(false);
              }}
              onAddMilestone={async (payload) => {
                await apiJson('/api/pregnancy-milestones', {
                  method: 'POST',
                  body: JSON.stringify(payload),
                });
                await refreshData(false);
              }}
              onToggleMilestone={async (id, completed) => {
                await apiJson(`/api/pregnancy-milestones/${id}`, {
                  method: 'PATCH',
                  body: JSON.stringify({ completed }),
                });
                await refreshData(false);
              }}
              onDeleteMilestone={async (id) => {
                await apiJson(`/api/pregnancy-milestones/${id}`, { method: 'DELETE' });
                await refreshData(false);
              }}
              onSaveKickSession={async (payload) => {
                await apiJson('/api/kick-counts', {
                  method: 'POST',
                  body: JSON.stringify(payload),
                });
                await refreshData(false);
              }}
              onDeleteKickSession={async (id) => {
                await apiJson(`/api/kick-counts/${id}`, { method: 'DELETE' });
                await refreshData(false);
              }}
            />
          )}

          {activeRoute === 'postpartum' && (
            <PostpartumModule
              data={data}
              onSaveProfile={async (payload, id) => {
                if (id) {
                  await apiJson(`/api/postpartum-profiles/${id}`, {
                    method: 'PATCH',
                    body: JSON.stringify(payload),
                  });
                } else {
                  await apiJson('/api/postpartum-profiles', {
                    method: 'POST',
                    body: JSON.stringify(payload),
                  });
                }
                await refreshData(false);
              }}
              onAddFeeding={async (payload) => {
                await apiJson('/api/feeding-logs', {
                  method: 'POST',
                  body: JSON.stringify(payload),
                });
                await refreshData(false);
              }}
              onDeleteFeeding={async (id) => {
                await apiJson(`/api/feeding-logs/${id}`, { method: 'DELETE' });
                await refreshData(false);
              }}
              onSaveRecovery={async (payload) => {
                await apiJson('/api/postpartum-recovery', {
                  method: 'POST',
                  body: JSON.stringify(payload),
                });
                await refreshData(false);
              }}
            />
          )}

          {activeRoute === 'calendar' && (
            <UnifiedCalendar data={data} onJumpToCare={() => setActiveRoute('care')} />
          )}

          {activeRoute === 'journal' && (
            <JournalView
              data={data}
              onSaveEntry={async (payload, id) => {
                if (id) {
                  await apiJson(`/api/journal/${id}`, {
                    method: 'PATCH',
                    body: JSON.stringify(payload),
                  });
                } else {
                  await apiJson('/api/journal', {
                    method: 'POST',
                    body: JSON.stringify(payload),
                  });
                }
                await refreshData(false);
              }}
              onDeleteEntry={async (id) => {
                await apiJson(`/api/journal/${id}`, { method: 'DELETE' });
                await refreshData(false);
              }}
            />
          )}

          {activeRoute === 'care' && (
            <CareView
              data={data}
              onSaveAppointment={async (payload, id) => {
                if (id) {
                  await apiJson(`/api/appointments/${id}`, {
                    method: 'PATCH',
                    body: JSON.stringify(payload),
                  });
                } else {
                  await apiJson('/api/appointments', {
                    method: 'POST',
                    body: JSON.stringify(payload),
                  });
                }
                await refreshData(false);
              }}
              onToggleAppointment={async (id, completed) => {
                await apiJson(`/api/appointments/${id}`, {
                  method: 'PATCH',
                  body: JSON.stringify({ completed }),
                });
                await refreshData(false);
              }}
              onDeleteAppointment={async (id) => {
                await apiJson(`/api/appointments/${id}`, { method: 'DELETE' });
                await refreshData(false);
              }}
              onSaveReminder={async (payload, id) => {
                if (id) {
                  await apiJson(`/api/reminders/${id}`, {
                    method: 'PATCH',
                    body: JSON.stringify(payload),
                  });
                } else {
                  await apiJson('/api/reminders', {
                    method: 'POST',
                    body: JSON.stringify(payload),
                  });
                }
                await refreshData(false);
              }}
              onToggleReminder={async (id, enabled) => {
                await apiJson(`/api/reminders/${id}`, {
                  method: 'PATCH',
                  body: JSON.stringify({ enabled }),
                });
                await refreshData(false);
              }}
              onDeleteReminder={async (id) => {
                await apiJson(`/api/reminders/${id}`, { method: 'DELETE' });
                await refreshData(false);
              }}
            />
          )}

          {activeRoute === 'resources' && <ResourcesView />}

          {activeRoute === 'settings' && (
            <SettingsView
              data={data}
              onUpdateProfile={async (payload) => {
                await apiJson('/api/profile', {
                  method: 'PATCH',
                  body: JSON.stringify(payload),
                });
                await refreshData(false);
                setActiveRoute(payload.activeModule);
              }}
              onExportData={handleExportData}
              onDeleteAccount={handleDeleteAccount}
              onSignOut={handleSignOut}
              onOpenResources={() => setActiveRoute('resources')}
            />
          )}
        </main>
      </div>

      {/* Mobile Fixed Bottom Nav (64px) */}
      <nav
        aria-label="Primary navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-16 border-t border-[#F2DFE6] bg-white/95 backdrop-blur-md grid grid-cols-5 items-center pb-safe shadow-[0_-6px_24px_-12px_rgba(184,50,87,0.16)]"
      >
        {mobileTabs.map((tab) => {
          const active =
            activeRoute === tab.id ||
            (tab.id === 'settings' && activeRoute === 'resources') ||
            (tab.label === 'Today' &&
              (activeRoute === 'menstrual' || activeRoute === 'pregnancy' || activeRoute === 'postpartum'));
          return (
            <button
              key={tab.label}
              type="button"
              onClick={() => setActiveRoute(tab.id)}
              className={`flex flex-col items-center justify-center min-h-[44px] gap-0.5 text-[10px] font-semibold transition-colors cursor-pointer ${
                active ? 'text-[#D94B70]' : 'text-[#88747D]'
              }`}
            >
              <span
                className={`flex h-7 w-12 items-center justify-center rounded-xl transition-colors ${
                  active ? 'bg-[#FCE4EB]' : ''
                }`}
              >
                {tab.icon}
              </span>
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>

      <OfflineIndicator />
      <Toaster position="bottom-center" richColors />
    </div>
  );
}
