import React, { useMemo, useState } from 'react';
import { ChevronDown, Library, ShieldAlert } from 'lucide-react';
import { EDUCATION_ARTICLES } from '../../lib/education-content.ts';
import { Card, MedicalNote, TintedIconBox } from '../ui/primitives.tsx';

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
    if (cat.includes('Pregnancy')) return 'text-[#5E4686]';
    if (cat.includes('Postpartum')) return 'text-[#396142]';
    return 'text-[#B83257]';
  };

  return (
    <div className="space-y-7">
      <div className="rounded-[2rem] bg-gradient-to-br from-[#FFF1F4] via-[#FFF9F6] to-[#DDEBDD]/55 border border-[#F2DFE6] p-6 sm:p-8 shadow-wellness flex flex-col sm:flex-row sm:items-center gap-5">
        <TintedIconBox tone="rose" className="h-14 w-14 rounded-2xl bg-white shadow-sm">
          <Library className="w-6 h-6" />
        </TintedIconBox>
        <div>
          <p className="text-xs font-semibold text-[#D94B70] mb-1">
            Educational library · Evidence-informed guides
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-medium text-[#35252B] tracking-tight">
            Resources &amp; guidance
          </h1>
          <p className="mt-1 text-sm text-[#6D5A63] max-w-2xl">
            Warm, medically responsible guides across cycles, fertility, pregnancy, and fourth-trimester healing.
          </p>
        </div>
      </div>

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

      <div className="space-y-4">
        {filtered.map((article) => {
          const isOpen = expandedId === article.id;
          return (
            <Card key={article.id} className="p-0 overflow-hidden">
              <button
                type="button"
                onClick={() => setExpandedId(isOpen ? '' : article.id)}
                className="w-full text-left p-5 sm:p-6 hover:bg-[#FFF9F6] transition-colors cursor-pointer flex items-start justify-between gap-4"
              >
                <div>
                  <p className="text-xs font-medium text-[#88747D]">
                    <span className={`font-semibold ${getToneColor(article.category)}`}>
                      {article.category}
                    </span>
                    <span className="mx-1.5">·</span>
                    <span>{article.readTime}</span>
                  </p>
                  <h2 className="mt-1.5 font-display text-xl sm:text-2xl font-medium text-[#35252B]">
                    {article.title}
                  </h2>
                  <p className="mt-2 text-sm text-[#6D5A63] leading-relaxed">{article.summary}</p>
                </div>
                <span
                  className={`mt-2 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FFF1F4] text-[#B83257] transition-transform duration-200 ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                >
                  <ChevronDown className="w-4 h-4" />
                </span>
              </button>
              {isOpen && (
                <div className="px-5 sm:px-6 pb-6 pt-4 border-t border-[#F4E3E9] bg-[#FFF9F6] space-y-4">
                  <ul className="space-y-2.5 text-sm text-[#4A383F] list-disc pl-5 leading-relaxed">
                    {article.keyPoints.map((pt) => (
                      <li key={pt}>{pt}</li>
                    ))}
                  </ul>
                  <div className="rounded-2xl border border-[#F3CBD7] bg-[#FFF1F4] p-4 flex gap-3 items-start">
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
