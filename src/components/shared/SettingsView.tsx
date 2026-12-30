import React, { useEffect, useMemo, useState } from 'react';
import { Download, Library, LogOut, ShieldCheck, Trash2, User } from 'lucide-react';
import { toast } from 'sonner';
import type { HealthModule } from '../../lib/health-calculations.ts';
import type { BootstrapPayload } from '../../lib/types.ts';
import { PWAInstallButton } from '../PWAInstall.tsx';
import { Button, Card, Dialog, FieldLabel, Input, Select, TintedIconBox } from '../ui/primitives.tsx';

const COMMON_TIMEZONES = [
  'UTC',
  'America/Los_Angeles',
  'America/Denver',
  'America/Chicago',
  'America/New_York',
  'America/Toronto',
  'Europe/London',
  'Europe/Paris',
  'Europe/Berlin',
  'Asia/Dubai',
  'Asia/Kolkata',
  'Asia/Singapore',
  'Asia/Tokyo',
  'Australia/Sydney',
];

interface SettingsViewProps {
  data: BootstrapPayload;
  onUpdateProfile: (payload: {
    displayName: string;
    activeModule: HealthModule;
    averageCycleLength: number;
    averagePeriodLength: number;
    lutealPhaseLength: number;
    timezone: string;
  }) => Promise<void>;
  onExportData: () => Promise<void>;
  onDeleteAccount: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onOpenResources?: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  data,
  onUpdateProfile,
  onExportData,
  onDeleteAccount,
  onSignOut,
  onOpenResources,
}) => {
  const [displayName, setDisplayName] = useState(data.user.displayName ?? '');
  const [activeModule, setActiveModule] = useState<HealthModule>(data.user.activeModule);
  const [avgCycle, setAvgCycle] = useState(data.user.averageCycleLength);
  const [avgPeriod, setAvgPeriod] = useState(data.user.averagePeriodLength);
  const [luteal, setLuteal] = useState(data.user.lutealPhaseLength);
  const [timezone, setTimezone] = useState(data.user.timezone || 'UTC');
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    setDisplayName(data.user.displayName ?? '');
    setActiveModule(data.user.activeModule);
    setAvgCycle(data.user.averageCycleLength);
    setAvgPeriod(data.user.averagePeriodLength);
    setLuteal(data.user.lutealPhaseLength);
    setTimezone(data.user.timezone || 'UTC');
  }, [data.user]);

  const timezoneOptions = useMemo(() => {
    const localTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return Array.from(new Set([timezone, localTz, ...COMMON_TIMEZONES].filter(Boolean)));
  }, [timezone]);

  return (
    <div className="space-y-7 max-w-3xl">
      <div className="rounded-[2rem] bg-gradient-to-r from-[#FFF1F4] via-[#FFF9F6] to-[#EAE3F8]/60 border border-[#F2DFE6] p-6 sm:p-7 shadow-wellness flex items-center gap-4">
        <TintedIconBox tone="rose" className="h-12 w-12 rounded-2xl bg-white shadow-sm">
          <User className="w-5 h-5" />
        </TintedIconBox>
        <div>
          <p className="text-xs font-semibold text-[#D94B70]">Account · Privacy &amp; preferences</p>
          <h1 className="font-display text-3xl sm:text-4xl font-medium text-[#35252B] tracking-tight">
            Settings
          </h1>
          <p className="text-sm text-[#88747D] mt-0.5">{data.user.email}</p>
        </div>
      </div>

      <Card>
        <h2 className="font-display text-2xl font-medium text-[#35252B] mb-5">Profile &amp; defaults</h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setSaving(true);
            void onUpdateProfile({
              displayName: displayName.trim() || data.user.email.split('@')[0],
              activeModule,
              averageCycleLength: avgCycle,
              averagePeriodLength: avgPeriod,
              lutealPhaseLength: luteal,
              timezone,
            })
              .then(() => toast.success('Preferences saved.'))
              .catch((err) =>
                toast.error(err instanceof Error ? err.message : 'Unable to save preferences.'),
              )
              .finally(() => setSaving(false));
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <FieldLabel htmlFor="set-name">Preferred name</FieldLabel>
              <Input
                id="set-name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
              />
            </div>
            <div>
              <FieldLabel htmlFor="set-module">Active health module</FieldLabel>
              <Select
                id="set-module"
                value={activeModule}
                onChange={(e) => setActiveModule(e.target.value as HealthModule)}
              >
                <option value="menstrual">Menstrual Tracker</option>
                <option value="pregnancy">Pregnancy Tracker</option>
                <option value="postpartum">Postpartum Tracker</option>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <FieldLabel htmlFor="set-cycle" hint="days">
                Default cycle length
              </FieldLabel>
              <Input
                id="set-cycle"
                type="number"
                min={20}
                max={45}
                value={avgCycle}
                onChange={(e) => setAvgCycle(Number(e.target.value) || 28)}
              />
            </div>
            <div>
              <FieldLabel htmlFor="set-period" hint="days">
                Default period length
              </FieldLabel>
              <Input
                id="set-period"
                type="number"
                min={1}
                max={12}
                value={avgPeriod}
                onChange={(e) => setAvgPeriod(Number(e.target.value) || 5)}
              />
            </div>
            <div>
              <FieldLabel htmlFor="set-luteal" hint="days">
                Luteal phase
              </FieldLabel>
              <Input
                id="set-luteal"
                type="number"
                min={10}
                max={16}
                value={luteal}
                onChange={(e) => setLuteal(Number(e.target.value) || 14)}
              />
            </div>
          </div>

          <div>
            <FieldLabel htmlFor="set-tz">Timezone</FieldLabel>
            <Select id="set-tz" value={timezone} onChange={(e) => setTimezone(e.target.value)}>
              {timezoneOptions.map((tz) => (
                <option key={tz} value={tz}>
                  {tz}
                </option>
              ))}
            </Select>
          </div>

          <div className="flex justify-end pt-2">
            <Button type="submit" variant="primary" disabled={saving}>
              {saving ? 'Saving...' : 'Save preferences'}
            </Button>
          </div>
        </form>
      </Card>

      <Card className="space-y-4">
        <div className="flex items-center gap-3">
          <TintedIconBox tone="sage" className="h-10 w-10 rounded-xl">
            <ShieldCheck className="w-5 h-5" />
          </TintedIconBox>
          <h2 className="font-display text-2xl font-medium text-[#35252B]">Your records &amp; privacy</h2>
        </div>
        <p className="text-sm text-[#6D5A63] leading-relaxed">
          Switching modules never deletes historical records. Download a complete JSON copy of
          every cycle, pregnancy log, postpartum entry, appointment, reminder, and journal note at any time.
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <Button
            variant="secondary"
            disabled={exporting}
            onClick={() => {
              setExporting(true);
              void onExportData()
                .then(() => toast.success('Health data export downloaded.'))
                .catch((err) =>
                  toast.error(err instanceof Error ? err.message : 'Unable to export data.'),
                )
                .finally(() => setExporting(false));
            }}
          >
            <Download className="w-4 h-4" />
            <span>{exporting ? 'Preparing export...' : 'Export all data (JSON)'}</span>
          </Button>
          <PWAInstallButton />
          {onOpenResources && (
            <Button variant="outline" onClick={onOpenResources} className="lg:hidden">
              <Library className="w-4 h-4" />
              <span>Educational library</span>
            </Button>
          )}
          <Button variant="outline" onClick={() => void onSignOut()}>
            <LogOut className="w-4 h-4" />
            <span>Sign out</span>
          </Button>
        </div>
      </Card>

      <Card className="border-[#F2C3D1] bg-gradient-to-br from-[#FFF1F4] to-white space-y-3">
        <h2 className="font-display text-2xl font-medium text-[#B83257]">Permanent data deletion</h2>
        <p className="text-sm text-[#7A5460] leading-relaxed">
          Deleting your account permanently removes all menstrual, pregnancy, postpartum, appointment,
          reminder, and journal records from the database. This action cannot be undone.
        </p>
        <div>
          <Button variant="danger" onClick={() => setDeleteDialogOpen(true)}>
            <Trash2 className="w-4 h-4" />
            <span>Delete account and all records</span>
          </Button>
        </div>
      </Card>

      <Dialog
        open={deleteDialogOpen}
        onClose={() => setDeleteDialogOpen(false)}
        title="Confirm permanent deletion"
        description="Type DELETE below to permanently erase your account and all health records."
      >
        <div className="space-y-4">
          <Input
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
            placeholder="Type DELETE"
            aria-label="Confirmation text"
          />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setDeleteDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              disabled={confirmText !== 'DELETE' || deleting}
              onClick={() => {
                setDeleting(true);
                void onDeleteAccount()
                  .then(() => {
                    setDeleteDialogOpen(false);
                    setConfirmText('');
                  })
                  .catch((err) =>
                    toast.error(err instanceof Error ? err.message : 'Unable to delete account.'),
                  )
                  .finally(() => setDeleting(false));
              }}
            >
              {deleting ? 'Deleting...' : 'Permanently delete'}
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
};
