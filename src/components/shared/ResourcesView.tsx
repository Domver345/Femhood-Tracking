import React, { useMemo, useState } from 'react';
import { EDUCATION_ARTICLES } from '../../lib/education-content.ts';
import { Card, MedicalNote } from '../ui/primitives.tsx';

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

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs text-[#68625C] mb-1">Educational library · Medically responsible guides</p>
        <h1 className="font-display text-3xl font-medium text-[#262321] tracking-tight">
          Resources &amp; guidance
        </h1>
        <p className="mt-1 text-sm text-[#68625C] max-w-2xl">
          Clear, evidence-informed explanations across cycles, fertility, pregnancy, and fourth-trimester recovery.
        </p>
      </div>

      <div className="flex flex-wrap gap-1.5 p-1 bg-[#F3EFEA] rounded-xl border border-[#E8E1D9] w-fit max-w-full">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              category === cat
                ? 'bg-white text-[#262321] shadow-xs'
                : 'text-[#68625C] hover:text-[#262321]'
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
                className="w-full text-left p-5 sm:p-6 hover:bg-[#FAF8F5] transition-colors cursor-pointer"
              >
                <p className="text-xs text-[#68625C]">
                  {article.category} · {article.readTime}
                </p>
                <h2 className="mt-1 font-display text-xl font-medium text-[#262321]">
                  {article.title}
                </h2>
                <p className="mt-2 text-sm text-[#5A544E] leading-relaxed">{article.summary}</p>
              </button>
              {isOpen && (
                <div className="px-5 sm:px-6 pb-6 pt-4 border-t border-[#EFEAE4] bg-[#FAF8F5] space-y-4">
                  <ul className="space-y-2 text-sm text-[#49433E] list-disc pl-5 leading-relaxed">
                    {article.keyPoints.map((pt) => (
                      <li key={pt}>{pt}</li>
                    ))}
                  </ul>
                  <div className="rounded-xl border border-[#E8E1D9] bg-white p-4">
                    <p className="text-xs font-medium text-[#A85862] mb-1">When to contact a clinician</p>
                    <p className="text-xs text-[#5A544E] leading-relaxed">{article.whenToSeekCare}</p>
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
