import React, { useMemo, useState } from 'react';
import { ChevronDown, ShieldAlert } from 'lucide-react';
import { EDUCATION_ARTICLES } from '../../lib/education-content.ts';
import { Card, MedicalNote } from '../ui/primitives.tsx';
import { WellnessImage } from '../visuals/WellnessImage.tsx';

const ARTICLE_MEDIA: Record<
  string,
  {
    src: string;
    alt: string;
    tone: 'rose' | 'lavender' | 'sage' | 'cream';
    imgClassName?: string;
  }
> = {
  'cycle-phases': {
    src: '/src/assets/images/edu_cycle_phases_1798478804285.jpg',
    alt: 'Editorial gouache illustration of four moon phases framed by blush peonies, rose petals, and eucalyptus',
    tone: 'rose',
  },
  'fertile-window-limits': {
    src: '/src/assets/images/edu_fertile_window_1798478806253.jpg',
    alt: 'Editorial gouache illustration of a blooming blush rosebud with morning dew drops and lavender sprigs',
    tone: 'sage',
    imgClassName: 'scale-[1.10]',
  },
  'pregnancy-dating': {
    src: '/src/assets/images/edu_pregnancy_dating_1798478805752.jpg',
    alt: 'Editorial gouache illustration of a botanical hourglass filled with rose petals and pearlescent blossoms',
    tone: 'lavender',
  },
  'fetal-movement': {
    src: '/src/assets/images/edu_fetal_movement_1798478806340.jpg',
    alt: 'Editorial gouache illustration of concentric water ripples and rose silk ribbons around a blooming lotus bud',
    tone: 'lavender',
  },
  'postpartum-bleeding': {
    src: '/src/assets/images/edu_postpartum_healing_1798478808343.jpg',
    alt: 'Editorial gouache illustration of warm chamomile tea beside cream linen, eucalyptus, and blush blossoms',
    tone: 'sage',
    imgClassName: 'scale-[1.10]',
  },
  'postpartum-mood': {
    src: '/src/assets/images/edu_emotional_wellness_1798478808231.jpg',
    alt: 'Editorial gouache illustration of gentle cupped botanical hands holding a glowing blush lotus flower',
    tone: 'lavender',
  },
};

export const ResourcesView: React.FC = () => {
  const [category, setCategory] = useState('All');
  const [expandedId, setExpandedId] = useState<string>(EDUCATION_ARTICLES[0].id);

  const categories = useMemo(
    () => ['All', ...Array.from(new Set(EDUCATION_ARTICLES.map((a) => a.category)))],
    [],
  );

  const filtered = useMemo(
    () =>
      category === 'All'
        ? EDUCATION_ARTICLES
        : EDUCATION_ARTICLES.filter((a) => a.category === category),
    [category],
  );

  const getToneColor = (cat: string) => {
    if (cat.includes('Pregnancy') || cat.includes('Emotional')) return 'text-[#5E4686]';
    if (cat.includes('Postpartum') || cat.includes('Fertility')) return 'text-[#396142]';
    return 'text-[#B83257]';
  };

  return (
    <div className="space-y-7">
      {/* Illustrated Resources Hero Header */}
      <section className="overflow-hidden rounded-[2rem] border border-[#F2DFE6] bg-gradient-to-br from-[#FFF1F4] via-[#FFF9F6] to-[#DDEBDD]/55 shadow-wellness">
        <div className="grid grid-cols-1 md:grid-cols-12 items-stretch">
          <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-center">
            <p className="text-xs font-semibold text-[#D94B70] mb-1.5">
              Educational library · Evidence-informed guides
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-medium text-[#35252B] tracking-tight">
              Resources &amp; guidance
            </h1>
            <p className="mt-2 text-sm sm:text-base text-[#6D5A63] max-w-xl leading-relaxed">
              Warm, medically responsible guides across cycles, fertility, pregnancy, and fourth-trimester healing—each paired with clear care milestones.
            </p>
          </div>
          <div className="md:col-span-5 min-h-[190px] max-h-[250px] md:max-h-none bg-[#FFF9F6]">
            <WellnessImage
              src="/src/assets/images/edu_cycle_phases_1798478804285.jpg"
              alt="Botanical moon phases and peonies illustration"
              fallbackTone="rose"
            />
          </div>
        </div>
      </section>

      {/* Interactive Category Filter */}
      <div className="flex flex-wrap gap-1.5 p-1.5 bg-white rounded-2xl border border-[#F2DFE6] shadow-xs w-fit max-w-full">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`px-3.5 py-2 text-xs font-semibold rounded-xl transition-all whitespace-nowrap shrink-0 cursor-pointer ${
              category === cat
                ? 'bg-gradient-to-r from-[#D94B70] to-[#B83257] text-white shadow-xs'
                : 'text-[#88747D] hover:text-[#35252B] hover:bg-[#FFF1F4]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Illustrated Article Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
        {filtered.map((article) => {
          const isOpen = expandedId === article.id;
          const media = ARTICLE_MEDIA[article.id] ?? {
            src: '/src/assets/images/illust_journal_botanical_1798477711662.jpg',
            alt: article.title,
            tone: 'cream' as const,
          };

          return (
            <Card
              key={article.id}
              interactive
              className={`p-0 overflow-hidden transition-all ${isOpen ? 'md:col-span-2' : ''}`}
            >
              <button
                type="button"
                onClick={() => setExpandedId(isOpen ? '' : article.id)}
                className="w-full text-left group cursor-pointer flex flex-col"
              >
                <div className={`w-full overflow-hidden border-b border-[#F4E3E9] bg-[#FFF9F6] ${isOpen ? 'aspect-[16/6] max-h-[260px]' : 'aspect-[4/3]'}`}>
                  <WellnessImage
                    src={media.src}
                    alt={media.alt}
                    fallbackTone={media.tone}
                    imgClassName={`transition-transform duration-300 group-hover:scale-[1.03] ${media.imgClassName ?? ''}`}
                  />
                </div>
                <div className="p-5 sm:p-6 flex items-start justify-between gap-4 hover:bg-[#FFF9F6] transition-colors">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[#88747D]">
                      <span className={`font-semibold ${getToneColor(article.category)}`}>
                        {article.category}
                      </span>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span>{article.readTime}</span>
                    </p>
                    <h2 className="mt-1.5 font-display text-xl sm:text-2xl font-medium text-[#35252B] group-hover:text-[#B83257] transition-colors">
                      {article.title}
                    </h2>
                    <p className="mt-2 text-sm text-[#6D5A63] leading-relaxed">{article.summary}</p>
                  </div>
                  <span
                    className={`mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FFF1F4] text-[#B83257] transition-transform duration-200 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  >
                    <ChevronDown className="w-4 h-4" />
                  </span>
                </div>
              </button>

              {isOpen && (
                <div className="px-5 sm:px-6 pb-6 pt-4 border-t border-[#F4E3E9] bg-[#FFF9F6] space-y-4">
                  <ul className="space-y-2.5 text-sm text-[#4A383F] list-disc pl-5 leading-relaxed max-w-3xl">
                    {article.keyPoints.map((pt) => (
                      <li key={pt}>{pt}</li>
                    ))}
                  </ul>
                  <div className="rounded-2xl border border-[#F3CBD7] bg-[#FFF1F4] p-4 flex gap-3 items-start max-w-3xl">
                    <ShieldAlert className="w-4 h-4 text-[#B83257] shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs font-semibold text-[#B83257] mb-1">
                        When to contact a clinician
                      </p>
                      <p className="text-xs text-[#6A4E58] leading-relaxed">
                        {article.whenToSeekCare}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </Card>
          );
        })}
      </div>

      <MedicalNote>
        Educational articles are intended for general informational support and never replace personalized
        advice, diagnosis, or urgent care from a licensed healthcare professional.
      </MedicalNote>
    </div>
  );
};
