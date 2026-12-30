import React, { useState } from 'react';
import { addDays, subDays } from 'date-fns';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { todayISODate, toISODate, type HealthModule } from '../lib/health-calculations.ts';
import { Button, Card, FieldLabel, Input, MedicalNote, Select } from './ui/primitives.tsx';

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
  activeClass: string;
  checkBg: string;
}> = [
  {
    id: 'menstrual',
    title: 'Menstrual Cycle',
    subtitle: 'Track periods, symptoms, moods, and cycle patterns',
    image: '/src/assets/images/illust_menstrual_cycle_1798477709419.jpg',
    activeClass: 'border-[#D94B70] bg-gradient-to-r from-[#FFF1F4] to-[#FCE4EB]/70 shadow-sm',
    checkBg: 'border-[#D94B70] bg-[#D94B70] text-white',
  },
  {
    id: 'pregnancy',
    title: 'Pregnancy',
    subtitle: 'Follow gestational weeks, due date estimates, and milestones',
    image: '/src/assets/images/illust_pregnancy_bloom_1798477710133.jpg',
    activeClass: 'border-[#7A5FA6] bg-gradient-to-r from-[#F7F3FC] to-[#EAE3F8]/80 shadow-sm',
    checkBg: 'border-[#5E4686] bg-[#5E4686] text-white',
  },
  {
    id: 'postpartum',
    title: 'Postpartum Recovery',
    subtitle: 'Record healing, emotional wellness, feedings, and milestones',
    image: '/src/assets/images/illust_postpartum_embrace_1798477711964.jpg',
    activeClass: 'border-[#4E7A58] bg-gradient-to-r from-[#F3F9F3] to-[#DDEBDD]/80 shadow-sm',
    checkBg: 'border-[#396142] bg-[#396142] text-white',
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
    if (step === 1) {
      setStep(2);
      return;
    }
    if (activeModule === 'menstrual') {
      if (averageCycleLength < 20 || averageCycleLength > 45) {
        setError('Typical cycle length should be between 20 and 45 days.');
        return;
      }
      if (averagePeriodLength < 1 || averagePeriodLength > 12) {
        setError('Typical period length should be between 1 and 12 days.');
        return;
      }
      if (lastPeriodStart && lastPeriodStart > todayISODate()) {
        setError('Last period start date cannot be in the future.');
        return;
      }
    }
    if (activeModule === 'pregnancy' && !pregnancyDate) {
      setError('Please enter a date to calculate your gestational estimate.');
      return;
    }
    if (activeModule === 'postpartum') {
      if (!deliveryDate) {
        setError('Please enter your delivery date.');
        return;
      }
      if (deliveryDate > todayISODate()) {
        setError('Delivery date cannot be in the future.');
        return;
      }
    }
    setSubmitting(true);
    try {
      await onComplete({
        displayName: displayName.trim(),
        activeModule,
        averageCycleLength,
        averagePeriodLength,
        lastPeriodStart: activeModule === 'menstrual' && lastPeriodStart ? lastPeriodStart : undefined,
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
    <div className="min-h-screen bg-wellness-canvas flex flex-col justify-center px-5 py-10 relative overflow-x-clip">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-10 right-10 h-64 w-64 rounded-full bg-[#FCE4EB]/65 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-10 left-10 h-64 w-64 rounded-full bg-[#EAE3F8]/60 blur-3xl"
      />

      <div className="relative mx-auto w-full max-w-2xl">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex w-28 items-center justify-center gap-2">
            <span className="h-1.5 flex-1 rounded-full bg-gradient-to-r from-[#D94B70] to-[#B83257]" />
            <span
              className={`h-1.5 flex-1 rounded-full transition-colors ${
                step === 2 ? 'bg-gradient-to-r from-[#D94B70] to-[#B83257]' : 'bg-[#F2DFE6]'
              }`}
            />
          </div>
          <p className="text-xs font-semibold text-[#D94B70] mb-2">
            Step {step} of 2 · Welcome setup
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-medium text-[#35252B] tracking-tight">
            {step === 1 ? 'Personalize your sanctuary' : 'Set your gentle baseline'}
          </h1>
          <p className="mt-2 text-sm text-[#88747D] max-w-md mx-auto">
            Switch between Menstrual, Pregnancy, and Postpartum modules anytime without losing a single record.
          </p>
        </div>

        <Card className="p-6 sm:p-8 bg-white/95 backdrop-blur-sm">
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
                  <p className="text-xs font-semibold text-[#5E4952] mb-3">
                    Which chapter would you like to begin with?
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
                          className={`flex items-center gap-4 rounded-2xl border p-3.5 text-left transition-all cursor-pointer ${
                            selected
                              ? option.activeClass
                              : 'border-[#F2DFE6] bg-[#FFFDFC] hover:bg-[#FFF1F4]/60'
                          }`}
                        >
                          <img
                            src={option.image}
                            alt=""
                            referrerPolicy="no-referrer"
                            className="h-16 w-20 rounded-xl object-cover shrink-0 border border-[#F2DFE6] bg-white"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="font-display text-lg font-medium text-[#35252B]">
                              {option.title}
                            </p>
                            <p className="text-xs text-[#88747D] mt-0.5 leading-relaxed">
                              {option.subtitle}
                            </p>
                          </div>
                          <div
                            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-colors ${
                              selected ? option.checkBg : 'border-[#DFC9D1] bg-white'
                            }`}
                          >
                            {selected && <Check className="w-3.5 h-3.5" />}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {error && (
                  <div className="rounded-2xl border border-[#F2C3D1] bg-[#FFF1F4] px-4 py-3 text-sm text-[#B83257]">
                    {error}
                  </div>
                )}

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
                        placeholder="e.g., Little Rosebud"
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
                        placeholder="e.g., Aria"
                      />
                    </div>
                  </div>
                )}

                <MedicalNote>
                  Health forecasts are informational estimates, not medical diagnoses or contraceptive
                  guarantees. Always rely on your healthcare provider for clinical decisions.
                </MedicalNote>

                {error && (
                  <div className="rounded-2xl border border-[#F2C3D1] bg-[#FFF1F4] px-4 py-3 text-sm text-[#B83257]">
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
