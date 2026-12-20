import React, { useState } from 'react';
import { addDays, subDays } from 'date-fns';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { todayISODate, toISODate, type HealthModule } from '../lib/health-calculations.ts';
import { Button, Card, FieldLabel, Input, Select } from './ui/primitives.tsx';

export interface OnboardingPayload {
  displayName: string;
  activeModule: HealthModule;
  averageCycleLength: number;
  averagePeriodLength: number;
  lastPeriodStart?: string;
  pregnancyDatingMethod?: 'lmp' | 'edd' | 'conception';
  pregnancyDate?: string;
  babyNickname?: string;
  deliveryDate?: string;
  deliveryType?: 'vaginal' | 'cesarean' | 'assisted';
  babyName?: string;
}

interface OnboardingFlowProps {
  initialName: string;
  email: string;
  onComplete: (payload: OnboardingPayload) => Promise<void>;
}

const MODULE_OPTIONS: Array<{
  id: HealthModule;
  title: string;
  subtitle: string;
  image: string;
  activeBorder: string;
}> = [
  {
    id: 'menstrual',
    title: 'Menstrual Cycle',
    subtitle: 'Track periods, symptoms, moods, and cycle patterns',
    image: '/src/assets/images/stage_menstrual_calm_1797776800305.jpg',
    activeBorder: 'border-[#A85862] bg-[#F7ECEE]/50',
  },
  {
    id: 'pregnancy',
    title: 'Pregnancy',
    subtitle: 'Follow gestational weeks, due date estimates, and prenatal visits',
    image: '/src/assets/images/stage_pregnancy_nurture_1797776800298.jpg',
    activeBorder: 'border-[#6D5B8A] bg-[#F1EEF6]/50',
  },
  {
    id: 'postpartum',
    title: 'Postpartum Recovery',
    subtitle: 'Record healing, emotional wellness, feedings, and milestones',
    image: '/src/assets/images/stage_postpartum_rest_1797776798552.jpg',
    activeBorder: 'border-[#4E7261] bg-[#EBF2EE]/50',
  },
];

export const OnboardingFlow: React.FC<OnboardingFlowProps> = ({
  initialName,
  email,
  onComplete,
}) => {
  const [step, setStep] = useState<1 | 2>(1);
  const [displayName, setDisplayName] = useState(initialName || email.split('@')[0] || '');
  const [activeModule, setActiveModule] = useState<HealthModule>('menstrual');
  const [averageCycleLength, setAverageCycleLength] = useState(28);
  const [averagePeriodLength, setAveragePeriodLength] = useState(5);
  const [lastPeriodStart, setLastPeriodStart] = useState(toISODate(subDays(new Date(), 10)));
  const [pregnancyDatingMethod, setPregnancyDatingMethod] = useState<'lmp' | 'edd' | 'conception'>('lmp');
  const [pregnancyDate, setPregnancyDate] = useState(toISODate(subDays(new Date(), 84)));
  const [babyNickname, setBabyNickname] = useState('');
  const [deliveryDate, setDeliveryDate] = useState(todayISODate());
  const [deliveryType, setDeliveryType] = useState<'vaginal' | 'cesarean' | 'assisted'>('vaginal');
  const [babyName, setBabyName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!displayName.trim()) {
      setError('Please enter the name you would like us to use.');
      return;
    }
    setSubmitting(true);
    try {
      await onComplete({
        displayName: displayName.trim(),
        activeModule,
        averageCycleLength,
        averagePeriodLength,
        lastPeriodStart: activeModule === 'menstrual' ? lastPeriodStart : undefined,
        pregnancyDatingMethod: activeModule === 'pregnancy' ? pregnancyDatingMethod : undefined,
        pregnancyDate: activeModule === 'pregnancy' ? pregnancyDate : undefined,
        babyNickname: activeModule === 'pregnancy' ? babyNickname.trim() : undefined,
        deliveryDate: activeModule === 'postpartum' ? deliveryDate : undefined,
        deliveryType: activeModule === 'postpartum' ? deliveryType : undefined,
        babyName: activeModule === 'postpartum' ? babyName.trim() : undefined,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save setup. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF8F5] flex flex-col justify-center px-5 py-10">
      <div className="mx-auto w-full max-w-2xl">
        <div className="mb-8 text-center">
          <p className="text-xs text-[#68625C] mb-2">Step {step} of 2 · Welcome setup</p>
          <h1 className="font-display text-3xl sm:text-4xl font-medium text-[#262321] tracking-tight">
            {step === 1 ? 'Personalize your companion' : 'Set your starting baseline'}
          </h1>
          <p className="mt-2 text-sm text-[#68625C] max-w-md mx-auto">
            You can switch between Menstrual, Pregnancy, and Postpartum modules anytime without losing records.
          </p>
        </div>

        <Card className="p-6 sm:p-8">
          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-6">
            {step === 1 ? (
              <>
                <div>
                  <FieldLabel htmlFor="onboard-name">Preferred name</FieldLabel>
                  <Input
                    id="onboard-name"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="e.g., Maya"
                    required
                  />
                </div>

                <div>
                  <p className="text-xs font-medium text-[#5A544E] mb-3">
                    Which module would you like to start with?
                  </p>
                  <div className="grid grid-cols-1 gap-3">
                    {MODULE_OPTIONS.map((option) => {
                      const selected = activeModule === option.id;
                      return (
                        <button
                          key={option.id}
                          type="button"
                          onClick={() => {
                            setActiveModule(option.id);
                            if (option.id === 'pregnancy') {
                              setPregnancyDatingMethod('lmp');
                              setPregnancyDate(toISODate(subDays(new Date(), 84)));
                            }
                          }}
                          className={`flex items-center gap-4 rounded-2xl border p-3.5 text-left transition-colors cursor-pointer ${
                            selected
                              ? option.activeBorder
                              : 'border-[#E8E1D9] bg-white hover:bg-[#FAF8F5]'
                          }`}
                        >
                          <img
                            src={option.image}
                            alt=""
                            referrerPolicy="no-referrer"
                            className="h-14 w-16 rounded-xl object-cover shrink-0 border border-[#E8E1D9]"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="font-display text-base font-medium text-[#262321]">
                              {option.title}
                            </p>
                            <p className="text-xs text-[#68625C] mt-0.5 leading-relaxed">
                              {option.subtitle}
                            </p>
                          </div>
                          <div
                            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
                              selected
                                ? 'border-[#262321] bg-[#262321] text-white'
                                : 'border-[#D5CEC5] bg-white'
                            }`}
                          >
                            {selected && <Check className="w-3.5 h-3.5" />}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <Button
                    variant="primary"
                    onClick={() => {
                      if (!displayName.trim()) {
                        setError('Please enter your preferred name.');
                        return;
                      }
                      setError(null);
                      setStep(2);
                    }}
                  >
                    <span>Continue</span>
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </div>
              </>
            ) : (
              <>
                {activeModule === 'menstrual' && (
                  <div className="space-y-5">
                    <div>
                      <FieldLabel htmlFor="onboard-lmp" hint="optional">
                        Most recent period start date
                      </FieldLabel>
                      <Input
                        id="onboard-lmp"
                        type="date"
                        max={todayISODate()}
                        value={lastPeriodStart}
                        onChange={(e) => setLastPeriodStart(e.target.value)}
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <FieldLabel htmlFor="onboard-cycle-len" hint="days">
                          Typical cycle length
                        </FieldLabel>
                        <Input
                          id="onboard-cycle-len"
                          type="number"
                          min={20}
                          max={45}
                          value={averageCycleLength}
                          onChange={(e) => setAverageCycleLength(Number(e.target.value) || 28)}
                        />
                      </div>
                      <div>
                        <FieldLabel htmlFor="onboard-period-len" hint="days">
                          Typical period length
                        </FieldLabel>
                        <Input
                          id="onboard-period-len"
                          type="number"
                          min={1}
                          max={12}
                          value={averagePeriodLength}
                          onChange={(e) => setAveragePeriodLength(Number(e.target.value) || 5)}
                        />
                      </div>
                    </div>
                  </div>
                )}

                {activeModule === 'pregnancy' && (
                  <div className="space-y-5">
                    <div>
                      <FieldLabel htmlFor="onboard-dating-method">Dating method</FieldLabel>
                      <Select
                        id="onboard-dating-method"
                        value={pregnancyDatingMethod}
                        onChange={(e) => {
                          const m = e.target.value as 'lmp' | 'edd' | 'conception';
                          setPregnancyDatingMethod(m);
                          if (m === 'edd') {
                            setPregnancyDate(toISODate(addDays(new Date(), 180)));
                          } else {
                            setPregnancyDate(toISODate(subDays(new Date(), 84)));
                          }
                        }}
                      >
                        <option value="lmp">First day of last menstrual period (LMP)</option>
                        <option value="edd">Estimated due date from clinician / ultrasound</option>
                        <option value="conception">Estimated conception date</option>
                      </Select>
                    </div>
                    <div>
                      <FieldLabel htmlFor="onboard-preg-date">
                        {pregnancyDatingMethod === 'lmp'
                          ? 'Last menstrual period start date'
                          : pregnancyDatingMethod === 'edd'
                            ? 'Estimated due date'
                            : 'Estimated conception date'}
                      </FieldLabel>
                      <Input
                        id="onboard-preg-date"
                        type="date"
                        value={pregnancyDate}
                        onChange={(e) => setPregnancyDate(e.target.value)}
                      />
                    </div>
                    <div>
                      <FieldLabel htmlFor="onboard-baby-nick" hint="optional">
                        Baby nickname
                      </FieldLabel>
                      <Input
                        id="onboard-baby-nick"
                        value={babyNickname}
                        onChange={(e) => setBabyNickname(e.target.value)}
                        placeholder="e.g., Little Bean"
                      />
                    </div>
                  </div>
                )}

                {activeModule === 'postpartum' && (
                  <div className="space-y-5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <FieldLabel htmlFor="onboard-delivery-date">Delivery date</FieldLabel>
                        <Input
                          id="onboard-delivery-date"
                          type="date"
                          max={todayISODate()}
                          value={deliveryDate}
                          onChange={(e) => setDeliveryDate(e.target.value)}
                        />
                      </div>
                      <div>
                        <FieldLabel htmlFor="onboard-delivery-type">Birth type</FieldLabel>
                        <Select
                          id="onboard-delivery-type"
                          value={deliveryType}
                          onChange={(e) =>
                            setDeliveryType(e.target.value as 'vaginal' | 'cesarean' | 'assisted')
                          }
                        >
                          <option value="vaginal">Vaginal birth</option>
                          <option value="cesarean">Cesarean birth</option>
                          <option value="assisted">Assisted vaginal birth</option>
                        </Select>
                      </div>
                    </div>
                    <div>
                      <FieldLabel htmlFor="onboard-baby-name" hint="optional">
                        Baby&apos;s name or nickname
                      </FieldLabel>
                      <Input
                        id="onboard-baby-name"
                        value={babyName}
                        onChange={(e) => setBabyName(e.target.value)}
                        placeholder="e.g., Leo"
                      />
                    </div>
                  </div>
                )}

                <p className="text-xs text-[#6E6760] bg-[#FAF8F5] rounded-xl border border-[#E8E1D9] px-4 py-3 leading-relaxed">
                  Health forecasts are informational estimates, not medical diagnoses or contraceptive
                  guarantees. Always rely on your healthcare provider for clinical decisions.
                </p>

                {error && (
                  <div className="rounded-xl border border-[#E5C2C6] bg-[#F7ECEE] px-4 py-3 text-sm text-[#7D363F]">
                    {error}
                  </div>
                )}

                <div className="flex items-center justify-between gap-3 pt-2">
                  <Button variant="ghost" onClick={() => setStep(1)}>
                    <ArrowLeft className="w-4 h-4" />
                    <span>Back</span>
                  </Button>
                  <Button type="submit" variant="primary" disabled={submitting}>
                    {submitting ? 'Setting up...' : 'Open my dashboard'}
                  </Button>
                </div>
              </>
            )}
          </form>
        </Card>
      </div>
    </div>
  );
};
