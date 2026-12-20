import React, { useCallback, useEffect, useState } from 'react';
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
import type { BootstrapPayload } from './lib/types.ts';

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

  const handleSignIn = async () => {
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        return;
      }
      setAuthError('Unable to complete sign-in. Please allow pop-ups and try again.');
    }
  };

  const handleSignOut = async () => {
    await logOut();
    setData(null);
    toast.success('Signed out safely.');
  };

  const handleCompleteOnboarding = async (payload: OnboardingPayload) => {
    const updated = await apiJson<BootstrapPayload>('/api/onboarding', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setData(updated);
    setActiveRoute(updated.user.activeModule);
    toast.success('Welcome to Women\'s Health Companion.');
  };

  const handleSwitchModule = async (mod: HealthModule) => {
    setActiveRoute(mod);
    if (!data || data.user.activeModule === mod) return;
    try {
      await apiJson('/api/profile', {
        method: 'PATCH',
        body: JSON.stringify({ activeModule: mod }),
      });
      await refreshData(false);
    } catch {
      toast.error('Unable to switch default module right now.');
    }
  };

  const handleExportData = async () => {
    const res = await authFetch('/api/account/export');
    if (!res.ok) throw new Error('Export failed.');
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
    setData(null);
    toast.success('Your account and records have been permanently deleted.');
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#FAF8F5] flex items-center justify-center">
        <p className="text-sm text-[#68625C]">Loading Women&apos;s Health Companion...</p>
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
      <div className="min-h-screen bg-[#FAF8F5] flex items-center justify-center p-6">
        <div className="w-full max-w-md space-y-4">
          <div className="h-7 w-48 rounded-lg bg-[#EAE3DB] animate-pulse" />
          <div className="h-28 w-full rounded-2xl bg-[#EFEAE4] animate-pulse" />
          <div className="h-44 w-full rounded-2xl bg-[#EFEAE4] animate-pulse" />
        </div>
      </div>
    );
  }

  if (dataError && !data) {
    return (
      <div className="min-h-screen bg-[#FAF8F5] flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-2xl bg-white border border-[#E8E1D9] p-6 space-y-4 text-center">
          <h1 className="font-display text-2xl font-medium text-[#262321]">Unable to load records</h1>
          <p className="text-sm text-[#68625C]">{dataError}</p>
          <div className="flex justify-center gap-3">
            <button
              type="button"
              onClick={() => void refreshData(true)}
              className="rounded-xl bg-[#A85862] px-4 py-2 text-sm font-medium text-white cursor-pointer"
            >
              Try again
            </button>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="rounded-xl border border-[#E8E1D9] px-4 py-2 text-sm font-medium text-[#262321] cursor-pointer"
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

  const moduleItems: Array<{ id: HealthModule; label: string; icon: React.ReactNode; activeClass: string }> = [
    {
      id: 'menstrual',
      label: 'Menstrual',
      icon: <Droplets className="w-4 h-4 shrink-0" />,
      activeClass: 'bg-[#F7ECEE] text-[#7D363F]',
    },
    {
      id: 'pregnancy',
      label: 'Pregnancy',
      icon: <Baby className="w-4 h-4 shrink-0" />,
      activeClass: 'bg-[#F1EEF6] text-[#4C3D63]',
    },
    {
      id: 'postpartum',
      label: 'Postpartum',
      icon: <HeartHandshake className="w-4 h-4 shrink-0" />,
      activeClass: 'bg-[#EBF2EE] text-[#2F4D3F]',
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

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#262321] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 border-r border-[#E8E1D9] bg-white sticky top-0 h-screen">
        <div className="px-6 py-5 border-b border-[#EFEAE4]">
          <p className="font-display text-lg font-medium tracking-tight text-[#262321] leading-snug">
            Women&apos;s Health Companion
          </p>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-5 space-y-6">
          <div>
            <p className="px-3 mb-2 text-xs text-[#8C847C]">Care modules</p>
            <nav className="space-y-1">
              {moduleItems.map((item) => {
                const active = activeRoute === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => void handleSwitchModule(item.id)}
                    className={`w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? item.activeClass
                        : 'text-[#5A544E] hover:bg-[#FAF8F5] hover:text-[#262321]'
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          <div>
            <p className="px-3 mb-2 text-xs text-[#8C847C]">Shared workspace</p>
            <nav className="space-y-1">
              {sharedItems.map((item) => {
                const active = activeRoute === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveRoute(item.id)}
                    className={`w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[#F3EFEA] text-[#262321]'
                        : 'text-[#5A544E] hover:bg-[#FAF8F5] hover:text-[#262321]'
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

        <div className="p-4 border-t border-[#EFEAE4] space-y-3">
          <PWAInstallButton compact />
          <div className="px-2">
            <p className="text-sm font-medium text-[#262321] truncate">
              {data.user.displayName || data.user.email}
            </p>
            <p className="text-xs text-[#8C847C] truncate">{data.user.email}</p>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Compact Mobile Top Header (52px) */}
        <header className="lg:hidden sticky top-0 z-30 flex h-[52px] items-center justify-between gap-3 border-b border-[#E8E1D9] bg-[#FAF8F5]/95 backdrop-blur-sm px-4">
          <span className="font-display text-base font-medium text-[#262321] truncate">
            Women&apos;s Health Companion
          </span>
          <div className="flex items-center gap-1 shrink-0">
            {moduleItems.map((m) => (
              <button
                key={m.id}
                type="button"
                aria-label={m.label}
                onClick={() => void handleSwitchModule(m.id)}
                className={`h-9 w-9 flex items-center justify-center rounded-lg transition-colors cursor-pointer ${
                  activeRoute === m.id ? m.activeClass : 'text-[#68625C]'
                }`}
              >
                {m.icon}
              </button>
            ))}
          </div>
        </header>

        <main className="flex-1 mx-auto w-full max-w-6xl px-4 sm:px-8 pt-6 pb-24 lg:py-10">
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
              onSavePregnancy={async (payload) => {
                await apiJson('/api/pregnancies', {
                  method: 'POST',
                  body: JSON.stringify(payload),
                });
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
              onSaveProfile={async (payload) => {
                await apiJson('/api/postpartum-profiles', {
                  method: 'POST',
                  body: JSON.stringify(payload),
                });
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
              onSaveAppointment={async (payload) => {
                await apiJson('/api/appointments', {
                  method: 'POST',
                  body: JSON.stringify(payload),
                });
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
              onSaveReminder={async (payload) => {
                await apiJson('/api/reminders', {
                  method: 'POST',
                  body: JSON.stringify(payload),
                });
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
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-16 border-t border-[#E8E1D9] bg-white/95 backdrop-blur-md grid grid-cols-5 items-center pb-safe"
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
              className={`flex flex-col items-center justify-center min-h-[44px] gap-1 text-[10px] font-medium transition-colors cursor-pointer ${
                active ? 'text-[#A85862]' : 'text-[#7E766E]'
              }`}
            >
              {tab.icon}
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
