export interface WeeklyPregnancyGuide {
  week: number;
  trimester: 1 | 2 | 3;
  sizeComparison: string;
  babyDevelopment: string;
  bodyChanges: string;
  careTips: string;
}

export interface EducationArticle {
  id: string;
  category: 'Menstrual Health' | 'Fertility & Ovulation' | 'Pregnancy' | 'Postpartum Recovery' | 'Emotional Wellness';
  title: string;
  readTime: string;
  summary: string;
  keyPoints: string[];
  whenToSeekCare: string;
}

export const PREGNANCY_WEEKLY_GUIDES: WeeklyPregnancyGuide[] = [
  { week: 4, trimester: 1, sizeComparison: 'Poppy seed', babyDevelopment: 'Implantation completes and the early neural structures begin to form.', bodyChanges: 'Mild cramping, light spotting, or missed period may be the first signs.', careTips: 'Begin or continue a prenatal vitamin with folic acid and schedule an initial prenatal visit.' },
  { week: 6, trimester: 1, sizeComparison: 'Sweet pea', babyDevelopment: 'Facial features begin shaping and early cardiac activity may start.', bodyChanges: 'Nausea, tender breasts, and fatigue often emerge as hormone levels climb.', careTips: 'Eat small, frequent snacks and keep water or ginger tea close by.' },
  { week: 8, trimester: 1, sizeComparison: 'Raspberry', babyDevelopment: 'Arms, legs, and tiny finger buds develop rapidly while major organs continue forming.', bodyChanges: 'Heightened sense of smell, bloating, and tiredness are common.', careTips: 'Prioritize rest and list questions for your first ultrasound appointment.' },
  { week: 10, trimester: 1, sizeComparison: 'Strawberry', babyDevelopment: 'The embryonic stage concludes and vital organs are established in miniature.', bodyChanges: 'Round ligament twinges and mild mood fluctuations may appear.', careTips: 'Discuss any screening options such as NIPT with your provider.' },
  { week: 12, trimester: 1, sizeComparison: 'Lime', babyDevelopment: 'Reflexes develop and fingernails begin to grow.', bodyChanges: 'Early nausea often starts easing as the placenta takes over hormone production.', careTips: 'Stay hydrated and consider gentle walks or prenatal stretching.' },
  { week: 14, trimester: 2, sizeComparison: 'Lemon', babyDevelopment: 'The neck lengthens and subtle facial expressions become possible.', bodyChanges: 'Energy frequently rebounds as the second trimester begins.', careTips: 'Review balanced protein, iron, and calcium sources with your care team.' },
  { week: 16, trimester: 2, sizeComparison: 'Avocado', babyDevelopment: 'Eyes can shift slightly and the skeleton continues hardening from cartilage.', bodyChanges: 'A gentle bump may show; nasal congestion or mild backache can occur.', careTips: 'Practice supportive side-sleeping postures with pillows.' },
  { week: 18, trimester: 2, sizeComparison: 'Bell pepper', babyDevelopment: 'Ears reach their position and the baby may start hearing internal sounds.', bodyChanges: 'Some parents notice the first gentle flutters of movement.', careTips: 'Confirm scheduling for the mid-pregnancy anatomy scan.' },
  { week: 20, trimester: 2, sizeComparison: 'Banana', babyDevelopment: 'Halfway milestone: swallowing practice and sleep-wake cycles take shape.', bodyChanges: 'Skin stretching, leg cramps, or heartburn may become more noticeable.', careTips: 'Celebrate halfway progress and talk through anatomical ultrasound findings.' },
  { week: 24, trimester: 2, sizeComparison: 'Ear of corn', babyDevelopment: 'Inner ear balance develops and tiny lung air sacs continue maturing.', bodyChanges: 'Swelling in ankles after standing or occasional Braxton Hicks tightenings.', careTips: 'Expect discussions around gestational diabetes screening between weeks 24–28.' },
  { week: 28, trimester: 3, sizeComparison: 'Eggplant', babyDevelopment: 'Eyes can open and close, and rapid brain growth accelerates.', bodyChanges: 'Shortness of breath, fatigue, or lower back pressure may return.', careTips: 'Ask your provider whether and how they recommend tracking fetal movement patterns.' },
  { week: 30, trimester: 3, sizeComparison: 'Cabbage', babyDevelopment: 'Bone marrow begins producing red blood cells as fat stores slowly build.', bodyChanges: 'Sleep interruptions and pelvic pressure can increase.', careTips: 'Begin organizing birth preferences and postpartum support contacts.' },
  { week: 32, trimester: 3, sizeComparison: 'Squash', babyDevelopment: 'Toenails are formed and practice breathing movements occur regularly.', bodyChanges: 'Frequent urination and heartburn as the uterus rises beneath the ribs.', careTips: 'Review hospital bag essentials and feeding class options if interested.' },
  { week: 34, trimester: 3, sizeComparison: 'Cantaloupe', babyDevelopment: 'Central nervous system and lungs continue their final stages of maturation.', bodyChanges: 'Heavier pelvic sensations and ankle swelling are common by evening.', careTips: 'Elevate feet when resting and keep an eye on headache or vision changes.' },
  { week: 36, trimester: 3, sizeComparison: 'Romaine lettuce', babyDevelopment: 'Baby gains steady weight and may settle lower into the pelvis.', bodyChanges: 'Weekly prenatal checkups typically start; breathing may feel easier if baby drops.', careTips: 'Confirm labor warning signs and contact numbers for your birthing team.' },
  { week: 38, trimester: 3, sizeComparison: 'Leek', babyDevelopment: 'Organs are generally ready for life outside the womb; shedding soft lanugo continues.', bodyChanges: 'More frequent Braxton Hicks contractions and nesting energy.', careTips: 'Focus on calm rest, light nourishing meals, and staying flexible with timing.' },
  { week: 40, trimester: 3, sizeComparison: 'Small pumpkin', babyDevelopment: 'Full term arrival window; skull bones remain gently flexible for birth.', bodyChanges: 'Pelvic pressure, low backache, or subtle cervical changes.', careTips: 'Remember only a small percentage of babies arrive on the exact due date—follow provider guidance.' },
];

export function getWeeklyGuide(week: number): WeeklyPregnancyGuide {
  const clamped = Math.max(4, Math.min(40, week));
  let closest = PREGNANCY_WEEKLY_GUIDES[0];
  for (const guide of PREGNANCY_WEEKLY_GUIDES) {
    if (Math.abs(guide.week - clamped) <= Math.abs(closest.week - clamped)) {
      closest = guide;
    }
  }
  return closest;
}

export const EDUCATION_ARTICLES: EducationArticle[] = [
  {
    id: 'cycle-phases',
    category: 'Menstrual Health',
    title: 'Understanding the Four Phases of a Typical Cycle',
    readTime: '4 min read',
    summary:
      'Normal menstrual cycles generally range from 21 to 35 days in adults. Tracking patterns over several months gives a clearer picture than any single month.',
    keyPoints: [
      'Menstrual phase begins on day one of full bleeding and commonly lasts 3 to 7 days.',
      'Follicular phase overlaps menstruation and continues as follicles mature and estrogen rises.',
      'Ovulation occurs roughly 12 to 16 days before the next period starts, though timing varies.',
      'Luteal phase follows ovulation; progesterone supports the uterine lining until menstruation begins.',
    ],
    whenToSeekCare:
      'Consult a clinician if cycles are consistently shorter than 21 days, longer than 35 days, unexpectedly absent, or accompanied by severe pain or soaking through pads every hour.',
  },
  {
    id: 'fertile-window-limits',
    category: 'Fertility & Ovulation',
    title: 'Why Calendar Fertility Estimates Are Approximations',
    readTime: '3 min read',
    summary:
      'Predictive apps estimate fertile windows from historical averages. Stress, illness, travel, postpartum hormones, or conditions like PCOS can shift ovulation unexpectedly.',
    keyPoints: [
      'Calendar-based windows should not be relied upon as guaranteed contraception.',
      'Combining observations such as cervical mucus changes or basal body temperature improves awareness.',
      'Ovulation predictor kits (OPKs) detect LH surges closer to real time.',
    ],
    whenToSeekCare:
      'If you have been trying to conceive for 12 months (or 6 months if age 35 or older) without success, a reproductive healthcare consultation can help.',
  },
  {
    id: 'pregnancy-dating',
    category: 'Pregnancy',
    title: 'How Gestational Age & Due Dates Are Estimated',
    readTime: '4 min read',
    summary:
      'Clinicians count pregnancy from the first day of the last menstrual period (LMP) assuming a 28-day cycle, then refine the estimate with an early ultrasound when available.',
    keyPoints: [
      'Estimated due dates represent 40 weeks of gestation, not a fixed appointment.',
      'First-trimester ultrasounds are generally the most accurate method for confirming gestational age.',
      'Full-term deliveries typically happen between 39 and 40 weeks and 6 days.',
    ],
    whenToSeekCare:
      'Seek prompt medical attention for vaginal bleeding, persistent severe abdominal pain, fever, sudden swelling, severe headaches, vision changes, or noticeably decreased fetal movement.',
  },
  {
    id: 'fetal-movement',
    category: 'Pregnancy',
    title: 'Observing Fetal Movement Patterns in Late Pregnancy',
    readTime: '3 min read',
    summary:
      'Every baby establishes a unique rhythm of activity, especially during the third trimester. Getting to know your baby’s baseline pattern is more valuable than comparing against another pregnancy.',
    keyPoints: [
      'Many providers suggest resting quietly on your side when noting kicks, rolls, or jabs.',
      'Count sessions are a personal tracking aid—not a substitute for clinical evaluation.',
      'Do not wait until the next morning if movements suddenly slow or stop.',
    ],
    whenToSeekCare:
      'Contact your maternity unit or clinician immediately if you notice a significant decrease or change in your baby’s usual movement pattern.',
  },
  {
    id: 'postpartum-bleeding',
    category: 'Postpartum Recovery',
    title: 'Healing Through the Fourth Trimester',
    readTime: '5 min read',
    summary:
      'Physical recovery after vaginal or cesarean birth unfolds gradually over weeks and months. Rest, nourishment, and realistic expectations matter deeply during early recovery.',
    keyPoints: [
      'Postpartum bleeding (lochia) typically shifts from bright red to pink/brown to light yellow-white over several weeks.',
      'Gentle pelvic floor awareness and gradual walking are safer starting points than high-impact exercise.',
      'Standard 6-week visits check wound healing, blood pressure, contraception goals, and emotional well-being.',
    ],
    whenToSeekCare:
      'Seek urgent care for heavy bleeding soaking a pad an hour, blood clots larger than an egg, fever over 38°C (100.4°F), chest pain, calf swelling, or worsening incision redness.',
  },
  {
    id: 'postpartum-mood',
    category: 'Emotional Wellness',
    title: 'Baby Blues vs. Postpartum Mood & Anxiety Changes',
    readTime: '4 min read',
    summary:
      'Short-lived tearfulness and mood swings affect many new parents in the first two weeks. Longer-lasting sadness, overwhelm, racing thoughts, or numbness are treatable health conditions.',
    keyPoints: [
      'Tracking daily mood and sleep helps reveal patterns worth sharing at follow-up visits.',
      'Postpartum depression and anxiety can emerge anytime during the first year—not only right after birth.',
      'Evidence-based therapy, peer support, sleep planning, and medication options exist and are safe to discuss.',
    ],
    whenToSeekCare:
      'Reach out to your clinician or a local crisis helpline promptly if distress persists beyond two weeks, interferes with daily care, or involves thoughts of harming yourself or your baby.',
  },
];

export const COMMON_SYMPTOMS = [
  'Cramps',
  'Headache',
  'Bloating',
  'Fatigue',
  'Breast tenderness',
  'Backache',
  'Nausea',
  'Insomnia',
  'Hot flashes',
  'Acne',
  'Joint ache',
  'Brain fog',
];

export const COMMON_MOODS = [
  'Calm',
  'Happy',
  'Grateful',
  'Energized',
  'Sensitive',
  'Anxious',
  'Irritable',
  'Low',
  'Overwhelmed',
  'Hopeful',
];

export const POSTPARTUM_SYMPTOMS = [
  'Perineal soreness',
  'Incision discomfort',
  'Night sweats',
  'Breast engorgement',
  'Nipple tenderness',
  'Pelvic heaviness',
  'Fatigue',
  'Afterpains',
  'Constipation',
  'Back tension',
];
