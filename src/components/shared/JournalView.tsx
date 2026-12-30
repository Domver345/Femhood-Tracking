import React, { useMemo, useState } from 'react';
import { BookOpen, Plus, Search, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { COMMON_MOODS } from '../../lib/education-content.ts';
import { formatReadableDate, todayISODate } from '../../lib/health-calculations.ts';
import type { BootstrapPayload, JournalEntry } from '../../lib/types.ts';
import {
  Button,
  Card,
  Dialog,
  EmptyState,
  FieldLabel,
  Input,
  Select,
  Textarea,
} from '../ui/primitives.tsx';
import { WellnessImage } from '../visuals/WellnessImage.tsx';

interface JournalViewProps {
  data: BootstrapPayload;
  onSaveEntry: (
    payload: {
      module: string;
      entryDate: string;
      title: string;
      content: string;
      mood?: string;
      tags: string[];
    },
    id?: number,
  ) => Promise<void>;
  onDeleteEntry: (id: number) => Promise<void>;
}

const MODULE_ACCENTS: Record<string, string> = {
  menstrual: 'text-[#B83257]',
  pregnancy: 'text-[#5E4686]',
  postpartum: 'text-[#396142]',
  general: 'text-[#88747D]',
};

export const JournalView: React.FC<JournalViewProps> = ({ data, onSaveEntry, onDeleteEntry }) => {
  const [search, setSearch] = useState('');
  const [moduleFilter, setModuleFilter] = useState('all');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<JournalEntry | null>(null);

  const [entryDate, setEntryDate] = useState(todayISODate());
  const [module, setModule] = useState<string>(data.user.activeModule);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [mood, setMood] = useState('');
  const [tagsRaw, setTagsRaw] = useState('');
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.journalEntries.filter((e) => {
      if (moduleFilter !== 'all' && e.module !== moduleFilter) return false;
      if (!q) return true;
      return (
        e.title.toLowerCase().includes(q) ||
        e.content.toLowerCase().includes(q) ||
        e.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [data.journalEntries, search, moduleFilter]);

  const openNew = () => {
    setEditing(null);
    setEntryDate(todayISODate());
    setModule(data.user.activeModule);
    setTitle('');
    setContent('');
    setMood('');
    setTagsRaw('');
    setDialogOpen(true);
  };

  const openEdit = (entry: JournalEntry) => {
    setEditing(entry);
    setEntryDate(entry.entryDate);
    setModule(entry.module);
    setTitle(entry.title);
    setContent(entry.content);
    setMood(entry.mood ?? '');
    setTagsRaw(entry.tags.join(', '));
    setDialogOpen(true);
  };

  return (
    <div className="space-y-7">
      {/* Illustrated Journal Banner */}
      <section className="overflow-hidden rounded-[2rem] border border-[#F2DFE6] bg-gradient-to-br from-[#FFF1F4] via-[#FFF9F6] to-[#EAE3F8]/60 shadow-wellness">
        <div className="grid grid-cols-1 md:grid-cols-12 items-stretch">
          <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-center">
            <p className="text-xs font-semibold text-[#D94B70] mb-1">
              Private reflections · Cross-module history
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-medium text-[#35252B] tracking-tight">
              Health journal
            </h1>
            <p className="mt-2 text-sm text-[#6D5A63] max-w-lg leading-relaxed">
              Capture feelings, symptoms, and questions for your clinician in one calm, searchable space.
            </p>
            <div className="mt-5">
              <Button variant="primary" onClick={openNew}>
                <Plus className="w-4 h-4" />
                <span>New entry</span>
              </Button>
            </div>
          </div>
          <div className="md:col-span-5 min-h-[180px] max-h-[250px] md:max-h-none">
            <WellnessImage
              src="/src/assets/images/illust_journal_botanical_1798477711662.jpg"
              alt="Illustration of an open cream journal with a rose silk ribbon, herbal tea, and lavender"
              fallbackTone="cream"
            />
          </div>
        </div>
      </section>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#A8929B] absolute left-4 top-1/2 -translate-y-1/2" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search journal titles, reflections, or tags..."
            className="pl-11"
          />
        </div>
        <div className="flex items-center gap-1 p-1.5 bg-white rounded-2xl border border-[#F2DFE6] shadow-xs overflow-x-auto">
          {['all', 'menstrual', 'pregnancy', 'postpartum', 'general'].map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setModuleFilter(m)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-xl capitalize transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                moduleFilter === m
                  ? 'bg-gradient-to-r from-[#D94B70] to-[#B83257] text-white shadow-xs'
                  : 'text-[#88747D] hover:text-[#35252B] hover:bg-[#FFF1F4]'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          spotKind="journal"
          title="No journal entries yet"
          description="Write down symptoms, emotional reflections, or questions to bring to your next appointment."
          action={
            <Button variant="primary" size="sm" onClick={openNew}>
              Write first entry
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filtered.map((entry) => (
            <Card key={entry.id} interactive className="flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <p className="text-xs font-medium text-[#88747D] capitalize tabular-nums">
                    <span>{formatReadableDate(entry.entryDate, 'MMM d, yyyy')}</span>
                    <span className="mx-1.5">·</span>
                    <span className={MODULE_ACCENTS[entry.module] ?? 'text-[#88747D]'}>
                      {entry.module}
                    </span>
                    {entry.mood ? ` · ${entry.mood}` : ''}
                  </p>
                  <button
                    type="button"
                    disabled={deletingId === entry.id}
                    aria-label={`Delete ${entry.title}`}
                    onClick={() => {
                      setDeletingId(entry.id);
                      void onDeleteEntry(entry.id)
                        .then(() => toast.success('Entry deleted.'))
                        .catch((err) =>
                          toast.error(err instanceof Error ? err.message : 'Unable to delete entry.'),
                        )
                        .finally(() => setDeletingId(null));
                    }}
                    className="p-1.5 rounded-xl text-[#A8929B] hover:text-[#B83257] hover:bg-[#FFF1F4] cursor-pointer transition-colors disabled:opacity-50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => openEdit(entry)}
                  className="mt-2.5 text-left block w-full cursor-pointer group"
                >
                  <h2 className="font-display text-2xl font-medium text-[#35252B] group-hover:text-[#B83257] transition-colors">
                    {entry.title}
                  </h2>
                  <p className="mt-2 text-sm text-[#6D5A63] leading-relaxed whitespace-pre-line line-clamp-4">
                    {entry.content}
                  </p>
                </button>
              </div>
              {entry.tags.length > 0 && (
                <p className="text-xs font-medium text-[#B08A98] pt-2 border-t border-[#F6E8ED]">
                  {entry.tags.join(' · ')}
                </p>
              )}
            </Card>
          ))}
        </div>
      )}

      <Dialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        title={editing ? 'Edit journal entry' : 'New journal entry'}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!title.trim() || !content.trim()) {
              toast.error('Please enter both a title and reflection.');
              return;
            }
            setSaving(true);
            const tags = tagsRaw
              .split(',')
              .map((t) => t.trim())
              .filter(Boolean)
              .slice(0, 12);
            void onSaveEntry(
              {
                module,
                entryDate,
                title: title.trim(),
                content: content.trim(),
                mood: mood || undefined,
                tags,
              },
              editing?.id,
            )
              .then(() => {
                toast.success(editing ? 'Entry updated.' : 'Journal entry saved.');
                setDialogOpen(false);
              })
              .catch((err) =>
                toast.error(err instanceof Error ? err.message : 'Unable to save journal entry.'),
              )
              .finally(() => setSaving(false));
          }}
          className="space-y-4"
        >
          <div>
            <FieldLabel htmlFor="j-title">Title</FieldLabel>
            <Input
              id="j-title"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Questions for Friday checkup"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <FieldLabel htmlFor="j-date">Date</FieldLabel>
              <Input
                id="j-date"
                type="date"
                required
                value={entryDate}
                onChange={(e) => setEntryDate(e.target.value)}
              />
            </div>
            <div>
              <FieldLabel htmlFor="j-module">Chapter</FieldLabel>
              <Select id="j-module" value={module} onChange={(e) => setModule(e.target.value)}>
                <option value="menstrual">Menstrual</option>
                <option value="pregnancy">Pregnancy</option>
                <option value="postpartum">Postpartum</option>
                <option value="general">General</option>
              </Select>
            </div>
            <div>
              <FieldLabel htmlFor="j-mood">Mood</FieldLabel>
              <Select id="j-mood" value={mood} onChange={(e) => setMood(e.target.value)}>
                <option value="">None</option>
                {COMMON_MOODS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </Select>
            </div>
          </div>
          <div>
            <FieldLabel htmlFor="j-content">Reflection</FieldLabel>
            <Textarea
              id="j-content"
              required
              className="min-h-[150px]"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write freely..."
            />
          </div>
          <div>
            <FieldLabel htmlFor="j-tags" hint="comma-separated">
              Tags
            </FieldLabel>
            <Input
              id="j-tags"
              value={tagsRaw}
              onChange={(e) => setTagsRaw(e.target.value)}
              placeholder="energy, prenatal, sleep"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={saving}>
              {saving ? 'Saving...' : 'Save entry'}
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
};
