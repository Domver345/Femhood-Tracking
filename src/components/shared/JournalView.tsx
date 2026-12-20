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
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[#68625C] mb-1">Private reflections · Cross-module history</p>
          <h1 className="font-display text-3xl font-medium text-[#262321] tracking-tight">
            Health journal
          </h1>
          <p className="mt-1 text-sm text-[#68625C]">
            Keep questions for your clinician, personal observations, and reflections in one searchable place.
          </p>
        </div>
        <Button variant="primary" onClick={openNew}>
          <Plus className="w-4 h-4" />
          <span>New entry</span>
        </Button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#8C847C] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search journal titles, notes, or tags..."
            className="pl-10"
          />
        </div>
        <div className="flex items-center gap-1 p-1 bg-[#F3EFEA] rounded-xl border border-[#E8E1D9] overflow-x-auto">
          {['all', 'menstrual', 'pregnancy', 'postpartum', 'general'].map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setModuleFilter(m)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg capitalize transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                moduleFilter === m
                  ? 'bg-white text-[#262321] shadow-xs'
                  : 'text-[#68625C] hover:text-[#262321]'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="w-5 h-5" />}
          title="No journal entries found"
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
            <Card key={entry.id} className="flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <p className="text-xs text-[#68625C] capitalize tabular-nums">
                    {formatReadableDate(entry.entryDate, 'MMM d, yyyy')} · {entry.module}
                    {entry.mood ? ` · ${entry.mood}` : ''}
                  </p>
                  <button
                    type="button"
                    aria-label="Delete entry"
                    onClick={() => void onDeleteEntry(entry.id).then(() => toast.success('Entry deleted.'))}
                    className="p-1 text-[#8C847C] hover:text-[#B43D44] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => openEdit(entry)}
                  className="mt-2 text-left block w-full cursor-pointer group"
                >
                  <h2 className="font-display text-xl font-medium text-[#262321] group-hover:text-[#A85862] transition-colors">
                    {entry.title}
                  </h2>
                  <p className="mt-2 text-sm text-[#5A544E] leading-relaxed whitespace-pre-line line-clamp-4">
                    {entry.content}
                  </p>
                </button>
              </div>
              {entry.tags.length > 0 && (
                <p className="text-xs text-[#8C847C]">{entry.tags.join(' · ')}</p>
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
            if (!title.trim() || !content.trim()) return;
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
              className="min-h-[140px]"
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
