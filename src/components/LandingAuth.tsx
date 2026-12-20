import React, { useState } from 'react';
import { ArrowRight, Lock, ShieldCheck } from 'lucide-react';
import { Button } from './ui/primitives.tsx';

interface LandingAuthProps {
  onSignIn: () => Promise<void>;
  authError: string | null;
}

const STAGE_CARDS = [
  {
    title: 'Menstrual Cycle',
    caption: 'Cycle estimates · Ovulation windows · Flow & symptoms',
    description:
      'Log periods, daily symptoms, energy, and mood to uncover patterns across months with clear historical averages and forecast windows.',
    image: '/src/assets/images/stage_menstrual_calm_1797776800305.jpg',
    alt: 'Dried pale rose buds and chamomile stems on warm alabaster linen',
    accent: 'text-[#A85862]',
  },
  {
    title: 'Pregnancy',
    caption: 'Gestational age · Weekly guides · Appointments',
    description:
      'Track week-by-week fetal milestones, due date estimates from LMP or ultrasound, fetal movement sessions, and prenatal care questions.',
    image: '/src/assets/images/stage_pregnancy_nurture_1797776800298.jpg',
    alt: 'Folded ivory gauze blanket with fresh sage eucalyptus sprig and pale stone',
    accent: 'text-[#6D5B8A]',
  },
  {
    title: 'Postpartum Recovery',
    caption: 'Healing journal · Feeding logs · Emotional check-ins',
    description:
      'Navigate the fourth trimester gently with bleeding and pain logs, feeding sessions, sleep tracking, and recovery milestones.',
    image: '/src/assets/images/stage_postpartum_rest_1797776798552.jpg',
    alt: 'Folded oatmeal knit blanket, herbal tea cup, and dried lavender stems',
    accent: 'text-[#4E7261]',
  },
];

export const LandingAuth: React.FC<LandingAuthProps> = ({ onSignIn, authError }) => {
  const [signingIn, setSigningIn] = useState(false);

  const handleSignIn = async () => {
    setSigningIn(true);
    try {
      await onSignIn();
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#262321]">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-[#E8E1D9] bg-[#FAF8F5]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-5 sm:px-8">
          <a
            href="#top"
            className="font-display text-lg font-medium tracking-tight text-[#262321] whitespace-nowrap shrink-0"
          >
            Women&apos;s Health Companion
          </a>
          <nav className="hidden md:flex items-center gap-7 text-sm text-[#68625C]">
            <a href="#modules" className="hover:text-[#262321] transition-colors whitespace-nowrap shrink-0">
              Care Modules
            </a>
            <a href="#privacy" className="hover:text-[#262321] transition-colors whitespace-nowrap shrink-0">
              Privacy
            </a>
            <a href="#responsibility" className="hover:text-[#262321] transition-colors whitespace-nowrap shrink-0">
              Clinical Care
            </a>
          </nav>
          <Button
            variant="primary"
            size="sm"
            onClick={() => void handleSignIn()}
            disabled={signingIn}
            className="shrink-0"
          >
            {signingIn ? 'Signing in...' : 'Sign in'}
          </Button>
        </div>
      </header>

      <main id="top">
        {/* Hero Section */}
        <section className="mx-auto max-w-6xl px-5 sm:px-8 pt-12 pb-16 lg:pt-20 lg:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs text-[#68625C] tracking-wide mb-4">
                Menstrual health · Pregnancy · Postpartum care
              </p>
              <h1
                className="font-display text-[#262321] leading-[1.08] tracking-tight"
                style={{ fontSize: 'clamp(2.25rem, 4.2vw, 3.5rem)', textWrap: 'balance' }}
              >
                Thoughtful reproductive care across every stage.
              </h1>
              <p className="mt-5 max-w-xl text-base text-[#5D5751] leading-relaxed">
                A quiet, private companion designed to stay with you as your health evolves—preserving
                every cycle record, pregnancy note, and postpartum milestone in one secure timeline.
              </p>

              {authError && (
                <div className="mt-5 rounded-xl border border-[#E5C2C6] bg-[#F7ECEE] px-4 py-3 text-sm text-[#7D363F]">
                  {authError}
                </div>
              )}

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Button
                  variant="primary"
                  size="lg"
                  onClick={() => void handleSignIn()}
                  disabled={signingIn}
                >
                  <span>{signingIn ? 'Connecting account...' : 'Continue with Google'}</span>
                  <ArrowRight className="w-4 h-4" />
                </Button>
                <a
                  href="#modules"
                  className="inline-flex min-h-[48px] items-center px-4 text-sm font-medium text-[#5D5751] hover:text-[#262321] transition-colors whitespace-nowrap"
                >
                  Explore care modules
                </a>
              </div>

              <p className="mt-6 text-xs text-[#7E766E] leading-relaxed max-w-md">
                Predictions and educational summaries are informational estimates, never medical
                diagnoses or guaranteed contraception.
              </p>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[280px] sm:min-h-[380px] overflow-hidden rounded-3xl border border-[#E8E1D9] bg-[#F3EFEA]">
                <img
                  src="/src/assets/images/hero_welcome_botanical_1797776799321.jpg"
                  alt="Open cream linen journal beside ceramic tea mug and dried eucalyptus in morning window light"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Three Connected Modules */}
        <section id="modules" className="border-t border-[#E8E1D9] bg-white py-16 lg:py-24">
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <div className="max-w-2xl">
              <p className="text-xs text-[#68625C] mb-2">Three interconnected chapters</p>
              <h2 className="font-display text-3xl sm:text-4xl font-medium text-[#262321] tracking-tight">
                Switch modules without losing your history.
              </h2>
              <p className="mt-3 text-sm sm:text-base text-[#5D5751] leading-relaxed">
                Move seamlessly from cycle tracking to pregnancy and postpartum recovery. Your
                unified calendar, journal, appointments, and reminders remain connected beneath the surface.
              </p>
            </div>

            <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-8">
              {STAGE_CARDS.map((card) => (
                <article key={card.title} className="flex flex-col">
                  <div className="aspect-[4/3] overflow-hidden rounded-2xl border border-[#E8E1D9] bg-[#F3EFEA]">
                    <img
                      src={card.image}
                      alt={card.alt}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <p className={`mt-4 text-xs ${card.accent}`}>{card.caption}</p>
                  <h3 className="mt-1.5 font-display text-xl font-medium text-[#262321]">
                    {card.title}
                  </h3>
                  <p className="mt-2 text-sm text-[#5D5751] leading-relaxed">{card.description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Privacy & Clinical Standards */}
        <section id="privacy" className="border-t border-[#E8E1D9] bg-[#FAF8F5] py-16 lg:py-20">
          <div className="mx-auto max-w-6xl px-5 sm:px-8 grid grid-cols-1 md:grid-cols-2 gap-10">
            <div className="space-y-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EBF2EE] text-[#4E7261]">
                <Lock className="w-5 h-5" />
              </div>
              <h3 className="font-display text-2xl font-medium text-[#262321]">
                Built for private health records
              </h3>
              <p className="text-sm text-[#5D5751] leading-relaxed max-w-lg">
                Your entries are stored in a dedicated relational PostgreSQL database behind
                authenticated server routes that verify your account on every request. Export a full
                copy or permanently erase all records anytime from Settings.
              </p>
            </div>
            <div id="responsibility" className="space-y-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F1EEF6] text-[#6D5B8A]">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h3 className="font-display text-2xl font-medium text-[#262321]">
                Medically responsible guidance
              </h3>
              <p className="text-sm text-[#5D5751] leading-relaxed max-w-lg">
                Cycle forecasts, fertile windows, and due dates clearly note their assumptions and
                limitations. Educational guides highlight normal variation alongside clear signs for
                contacting a qualified healthcare clinician.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#E8E1D9] bg-white py-8">
        <div className="mx-auto flex max-w-6xl flex-col sm:flex-row items-start sm:items-center justify-between gap-4 px-5 sm:px-8 text-xs text-[#7E766E]">
          <span>Women&apos;s Health Companion · Private reproductive health journal</span>
          <span>Informational support only — always consult a clinician for medical care</span>
        </div>
      </footer>
    </div>
  );
};
