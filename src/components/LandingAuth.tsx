import React, { useState } from 'react';
import { ArrowRight, Baby, CalendarHeart, Droplets, HeartHandshake, Lock, ShieldCheck } from 'lucide-react';
import { Button, TintedIconBox } from './ui/primitives.tsx';
import { LandingProductPreviews } from './visuals/LandingProductPreviews.tsx';
import { WellnessImage } from './visuals/WellnessImage.tsx';

interface LandingAuthProps {
  onSignIn: () => Promise<void>;
  authError: string | null;
}

const STAGE_CARDS = [
  {
    title: 'Menstrual Cycle',
    caption: 'Cycle forecasts · Ovulation · Flow & mood',
    description:
      'Log periods, daily symptoms, energy, and mood to uncover natural patterns with rose-tinted calendars and cycle trend visualizations.',
    image: '/src/assets/images/illust_menstrual_cycle_1798477709419.jpg',
    alt: 'Editorial botanical wreath illustration of blush peonies, rose petals, and crescent moon',
    surface: 'bg-gradient-to-br from-white via-[#FFF9F6] to-[#FFF1F4]',
    accent: 'text-[#B83257]',
    iconTone: 'rose' as const,
    icon: <Droplets className="w-5 h-5" />,
  },
  {
    title: 'Pregnancy',
    caption: 'Gestational weeks · Milestones · Movement',
    description:
      'Follow week-by-week fetal growth, due date estimates from LMP or ultrasound, kick-count sessions, and prenatal care reminders.',
    image: '/src/assets/images/illust_pregnancy_bloom_1798477710133.jpg',
    alt: 'Editorial illustration of an expectant mother surrounded by lavender sprigs and blush petals',
    surface: 'bg-gradient-to-br from-white via-[#FAF7FE] to-[#EAE3F8]/70',
    accent: 'text-[#5E4686]',
    iconTone: 'lavender' as const,
    icon: <Baby className="w-5 h-5" />,
  },
  {
    title: 'Postpartum Recovery',
    caption: 'Healing journal · Feedings · Wellness',
    description:
      'Move gently through the fourth trimester with recovery check-ins, feeding logs, sleep and mood trends, and tender milestone notes.',
    image: '/src/assets/images/illust_postpartum_embrace_1798477711964.jpg',
    alt: 'Editorial illustration of a mother cradling her newborn framed by sage eucalyptus and blush blooms',
    surface: 'bg-gradient-to-br from-white via-[#F6FAF6] to-[#DDEBDD]/70',
    accent: 'text-[#396142]',
    iconTone: 'sage' as const,
    icon: <HeartHandshake className="w-5 h-5" />,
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
    <div className="min-h-screen bg-wellness-canvas text-[#35252B] relative overflow-x-clip">
      {/* Subtle decorative radial petals */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 -right-24 h-96 w-96 rounded-full bg-[#FCE4EB]/60 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-[26rem] -left-28 h-80 w-80 rounded-full bg-[#EAE3F8]/55 blur-3xl"
      />

      {/* Strict 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-[#F2DFE6]/80 bg-[#FFF9F6]/88 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-5 sm:px-8">
          <a
            href="#top"
            className="font-display text-lg font-semibold tracking-tight text-[#35252B] whitespace-nowrap shrink-0"
          >
            Women&apos;s Health Companion
          </a>
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#88747D]">
            <a href="#preview" className="hover:text-[#B83257] transition-colors whitespace-nowrap shrink-0">
              Preview
            </a>
            <a href="#modules" className="hover:text-[#B83257] transition-colors whitespace-nowrap shrink-0">
              Care Modules
            </a>
            <a href="#experience" className="hover:text-[#B83257] transition-colors whitespace-nowrap shrink-0">
              Journal
            </a>
            <a href="#privacy" className="hover:text-[#B83257] transition-colors whitespace-nowrap shrink-0">
              Privacy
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

      <main id="top" className="relative">
        {/* Hero Section */}
        <section className="mx-auto max-w-6xl px-5 sm:px-8 pt-10 pb-16 lg:pt-16 lg:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-semibold tracking-wide text-[#D94B70] mb-4">
                Menstrual wellness · Pregnancy · Postpartum care
              </p>
              <h1
                className="font-display font-medium text-[#35252B] leading-[1.06] tracking-tight"
                style={{ fontSize: 'clamp(2.4rem, 4.6vw, 3.85rem)', textWrap: 'balance' }}
              >
                Graceful care for every chapter of womanhood.
              </h1>
              <p className="mt-5 max-w-xl text-base text-[#6D5A63] leading-relaxed">
                A warm, private companion that evolves beside you—connecting cycle insights,
                pregnancy milestones, and fourth-trimester recovery in one serene timeline.
              </p>

              {authError && (
                <div className="mt-5 rounded-2xl border border-[#F2C3D1] bg-[#FFF1F4] px-4 py-3 text-sm text-[#B83257]">
                  {authError}
                </div>
              )}

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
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
                  className="inline-flex min-h-[50px] items-center rounded-2xl px-5 text-sm font-semibold text-[#B83257] bg-[#FFF1F4] border border-[#F3CBD7] hover:bg-[#FCE4EB] transition-colors whitespace-nowrap"
                >
                  Explore chapters
                </a>
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#88747D]">
                <span>Private relational storage</span>
                <span aria-hidden="true">·</span>
                <span>Full JSON export &amp; deletion</span>
                <span aria-hidden="true">·</span>
                <span>Evidence-informed estimates</span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-full min-h-[300px] sm:min-h-[420px] overflow-hidden rounded-[2rem] border border-[#F2DFE6] bg-gradient-to-br from-[#FFF1F4] via-[#FFF9F6] to-[#EAE3F8]/70 shadow-wellness p-2.5 sm:p-3">
                <div className="h-full w-full overflow-hidden rounded-[1.5rem] bg-[#FFF9F6]">
                  <WellnessImage
                    src="/src/assets/images/illust_hero_wellness_1798477709798.jpg"
                    alt="Editorial botanical gouache illustration of a woman surrounded by blush peonies, sage eucalyptus, crescent moon, and rose silk ribbons"
                    fallbackTone="rose"
                    fallbackLabel="Women's Health Companion"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Interactive Miniature App Previews */}
        <section id="preview" className="mx-auto max-w-6xl px-5 sm:px-8 pb-16 lg:pb-24">
          <div className="max-w-2xl mb-8">
            <p className="text-xs font-semibold text-[#D94B70] mb-2">Inside the companion</p>
            <h2 className="font-display text-3xl sm:text-4xl font-medium text-[#35252B] tracking-tight">
              Visual clarity for every phase of your journey.
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#88747D] leading-relaxed">
              Explore live sample previews of the cycle phase wheel, weekly botanical pregnancy guide, and fourth-trimester wellness rings.
            </p>
          </div>
          <LandingProductPreviews />
        </section>

        {/* Three Connected Care Chapters */}
        <section id="modules" className="py-16 lg:py-24 relative">
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold text-[#D94B70] mb-2">Three interconnected chapters</p>
              <h2 className="font-display text-3xl sm:text-4xl font-medium text-[#35252B] tracking-tight">
                Move through every season with your history intact.
              </h2>
              <p className="mt-3 text-sm sm:text-base text-[#88747D] leading-relaxed">
                Switch between menstrual tracking, pregnancy, and postpartum recovery anytime. Your
                calendar, reflections, appointments, and reminders remain beautifully linked.
              </p>
            </div>

            <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-7">
              {STAGE_CARDS.map((card) => (
                <article
                  key={card.title}
                  className={`flex flex-col rounded-[2rem] border border-[#F2DFE6] p-5 shadow-wellness shadow-wellness-hover ${card.surface}`}
                >
                  <div className="aspect-[4/3] overflow-hidden rounded-2xl border border-[#F3E2E8] bg-[#FFF9F6]">
                    <WellnessImage
                      src={card.image}
                      alt={card.alt}
                      fallbackTone={card.iconTone}
                    />
                  </div>
                  <div className="mt-5 flex items-center gap-3">
                    <TintedIconBox tone={card.iconTone}>{card.icon}</TintedIconBox>
                    <div>
                      <h3 className="font-display text-xl font-medium text-[#35252B]">
                        {card.title}
                      </h3>
                      <p className={`text-xs font-medium ${card.accent}`}>{card.caption}</p>
                    </div>
                  </div>
                  <p className="mt-3.5 text-sm text-[#6D5A63] leading-relaxed">
                    {card.description}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Journal & Unified Experience Spotlight */}
        <section id="experience" className="mx-auto max-w-6xl px-5 sm:px-8 pb-16 lg:pb-24">
          <div className="overflow-hidden rounded-[2.25rem] border border-[#F2DFE6] bg-gradient-to-br from-[#FFF1F4] via-white to-[#EAE3F8]/60 shadow-wellness">
            <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
              <div className="lg:col-span-6 p-7 sm:p-10 lg:p-12 flex flex-col justify-center">
                <TintedIconBox tone="rose" className="mb-5">
                  <CalendarHeart className="w-5 h-5" />
                </TintedIconBox>
                <h2 className="font-display text-3xl sm:text-4xl font-medium text-[#35252B] tracking-tight">
                  One calming journal, calendar, and care planner.
                </h2>
                <p className="mt-4 text-sm sm:text-base text-[#6D5A63] leading-relaxed">
                  Capture symptoms, prepare questions for your clinician, view predicted cycle
                  windows in soft rose tones, and keep gentle daily reminders organized without
                  clutter.
                </p>
                <div className="mt-7">
                  <Button variant="primary" onClick={() => void handleSignIn()} disabled={signingIn}>
                    <span>Create your private space</span>
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </div>
              </div>
              <div className="lg:col-span-6 min-h-[260px] lg:min-h-[360px]">
                <WellnessImage
                  src="/src/assets/images/illust_journal_botanical_1798477711662.jpg"
                  alt="Editorial illustration of an open wellness journal with rose ribbon, herbal tea, lavender, and sage leaves"
                  fallbackTone="cream"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Privacy & Clinical Standards */}
        <section id="privacy" className="border-t border-[#F2DFE6] bg-white/70 backdrop-blur-sm py-16 lg:py-20">
          <div className="mx-auto max-w-6xl px-5 sm:px-8 grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="rounded-3xl bg-gradient-to-br from-[#F4FAF4] to-[#DDEBDD]/50 border border-[#D4E4D4] p-7 space-y-3">
              <TintedIconBox tone="sage">
                <Lock className="w-5 h-5" />
              </TintedIconBox>
              <h3 className="font-display text-2xl font-medium text-[#35252B]">
                Built for private health records
              </h3>
              <p className="text-sm text-[#4F5D52] leading-relaxed">
                Every entry lives in a dedicated PostgreSQL database behind authenticated server
                routes that verify your identity on every request. Export or permanently delete
                your entire history anytime.
              </p>
            </div>
            <div
              id="responsibility"
              className="rounded-3xl bg-gradient-to-br from-[#F8F5FD] to-[#EAE3F8]/60 border border-[#DFD5F2] p-7 space-y-3"
            >
              <TintedIconBox tone="lavender">
                <ShieldCheck className="w-5 h-5" />
              </TintedIconBox>
              <h3 className="font-display text-2xl font-medium text-[#35252B]">
                Medically responsible guidance
              </h3>
              <p className="text-sm text-[#5A4F6B] leading-relaxed">
                Cycle forecasts, fertile windows, and due dates clearly explain their assumptions.
                Educational guides cover natural variation and highlight clear moments to consult
                a qualified clinician.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#F2DFE6] bg-[#FFF9F6] py-8">
        <div className="mx-auto flex max-w-6xl flex-col sm:flex-row items-start sm:items-center justify-between gap-4 px-5 sm:px-8 text-xs text-[#88747D]">
          <span className="font-medium text-[#35252B]">
            Women&apos;s Health Companion · Private reproductive wellness space
          </span>
          <span>Informational support only — always consult a clinician for medical care</span>
        </div>
      </footer>
    </div>
  );
};
