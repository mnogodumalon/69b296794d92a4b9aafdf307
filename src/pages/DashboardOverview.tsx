import { useState, useMemo, useCallback } from 'react';
import { useDashboardData } from '@/hooks/useDashboardData';
import { enrichNotizen } from '@/lib/enrich';
import type { EnrichedNotizen } from '@/types/enriched';
import type { Kategorien } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { LivingAppsService, extractRecordId, createRecordUrl } from '@/services/livingAppsService';
import { formatDate } from '@/lib/formatters';
import { AI_PHOTO_SCAN } from '@/config/ai-features';
import { NotizenDialog } from '@/components/dialogs/NotizenDialog';
import { KategorienDialog } from '@/components/dialogs/KategorienDialog';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { StatCard } from '@/components/StatCard';
import { Skeleton } from '@/components/ui/skeleton';
import { AlertCircle, Plus, Pencil, Trash2, FileText, Tag, Search, X, StickyNote, CalendarDays, Hash } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';

export default function DashboardOverview() {
  const {
    kategorien, notizen,
    kategorienMap,
    loading, error, fetchAll,
  } = useDashboardData();

  const enrichedNotizen = enrichNotizen(notizen, { kategorienMap });

  // State — ALL hooks before any early returns
  const [search, setSearch] = useState('');
  const [selectedKategorie, setSelectedKategorie] = useState<string | null>(null);
  const [notizenDialogOpen, setNotizenDialogOpen] = useState(false);
  const [editNotiz, setEditNotiz] = useState<EnrichedNotizen | null>(null);
  const [kategorienDialogOpen, setKategorienDialogOpen] = useState(false);
  const [editKategorie, setEditKategorie] = useState<Kategorien | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ type: 'notiz' | 'kategorie'; id: string; name: string } | null>(null);
  const [prefilledKategorie, setPrefilledKategorie] = useState<string | null>(null);

  const filteredNotizen = useMemo(() => {
    let list = enrichedNotizen;
    if (selectedKategorie) {
      list = list.filter(n => extractRecordId(n.fields.kategorie) === selectedKategorie);
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(n =>
        (n.fields.notiz_titel ?? '').toLowerCase().includes(q) ||
        (n.fields.notiz_inhalt ?? '').toLowerCase().includes(q) ||
        (n.fields.tags ?? '').toLowerCase().includes(q) ||
        n.kategorieName.toLowerCase().includes(q)
      );
    }
    return list;
  }, [enrichedNotizen, selectedKategorie, search]);

  const notizenByKategorie = useMemo(() => {
    const groups = new Map<string, EnrichedNotizen[]>();
    // Uncategorized
    groups.set('__none__', []);
    kategorien.forEach(k => groups.set(k.record_id, []));
    filteredNotizen.forEach(n => {
      const kid = extractRecordId(n.fields.kategorie);
      const key = kid && groups.has(kid) ? kid : '__none__';
      groups.get(key)!.push(n);
    });
    return groups;
  }, [filteredNotizen, kategorien]);

  const totalNotizen = notizen.length;
  const totalKategorien = kategorien.length;
  const recentCount = useMemo(() => {
    const now = new Date();
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    return notizen.filter(n => {
      const d = n.fields.erstellungsdatum;
      if (!d) return false;
      return new Date(d) >= weekAgo;
    }).length;
  }, [notizen]);

  const handleCreateNotiz = useCallback(async (fields: any) => {
    await LivingAppsService.createNotizenEntry(fields);
    fetchAll();
  }, [fetchAll]);

  const handleEditNotiz = useCallback(async (fields: any) => {
    if (!editNotiz) return;
    await LivingAppsService.updateNotizenEntry(editNotiz.record_id, fields);
    fetchAll();
  }, [editNotiz, fetchAll]);

  const handleCreateKategorie = useCallback(async (fields: any) => {
    await LivingAppsService.createKategorienEntry(fields);
    fetchAll();
  }, [fetchAll]);

  const handleEditKategorie = useCallback(async (fields: any) => {
    if (!editKategorie) return;
    await LivingAppsService.updateKategorienEntry(editKategorie.record_id, fields);
    fetchAll();
  }, [editKategorie, fetchAll]);

  const handleDelete = useCallback(async () => {
    if (!deleteTarget) return;
    if (deleteTarget.type === 'notiz') {
      await LivingAppsService.deleteNotizenEntry(deleteTarget.id);
    } else {
      await LivingAppsService.deleteKategorienEntry(deleteTarget.id);
    }
    fetchAll();
    setDeleteTarget(null);
  }, [deleteTarget, fetchAll]);

  if (loading) return <DashboardSkeleton />;
  if (error) return <DashboardError error={error} onRetry={fetchAll} />;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Meine Notizen</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Übersicht und Verwaltung aller Einträge</p>
        </div>
        <div className="flex gap-2 shrink-0 flex-wrap">
          <Button
            variant="outline"
            size="sm"
            onClick={() => { setEditKategorie(null); setKategorienDialogOpen(true); }}
            className="gap-1.5"
          >
            <Tag size={14} className="shrink-0" />
            <span className="hidden sm:inline">Kategorie</span>
            <Plus size={14} className="shrink-0" />
          </Button>
          <Button
            size="sm"
            onClick={() => { setEditNotiz(null); setPrefilledKategorie(selectedKategorie); setNotizenDialogOpen(true); }}
            className="gap-1.5"
          >
            <Plus size={14} className="shrink-0" />
            Neue Notiz
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
        <StatCard
          title="Notizen gesamt"
          value={String(totalNotizen)}
          description="Alle Einträge"
          icon={<StickyNote size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Kategorien"
          value={String(totalKategorien)}
          description="Gruppen"
          icon={<Tag size={18} className="text-muted-foreground" />}
        />
        <div className="col-span-2 lg:col-span-1">
          <StatCard
            title="Diese Woche"
            value={String(recentCount)}
            description="Neue Notizen (7 Tage)"
            icon={<CalendarDays size={18} className="text-muted-foreground" />}
          />
        </div>
      </div>

      {/* Search + Filter bar */}
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1 min-w-0">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground shrink-0" />
          <Input
            placeholder="Notizen durchsuchen..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-9 h-9"
          />
          {search && (
            <button
              className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
              onClick={() => setSearch('')}
            >
              <X size={14} />
            </button>
          )}
        </div>
        <div className="flex gap-1.5 flex-wrap">
          <button
            onClick={() => setSelectedKategorie(null)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
              selectedKategorie === null
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted text-muted-foreground hover:bg-muted/80'
            }`}
          >
            Alle
          </button>
          {kategorien.map(k => (
            <button
              key={k.record_id}
              onClick={() => setSelectedKategorie(prev => prev === k.record_id ? null : k.record_id)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap flex items-center gap-1.5 ${
                selectedKategorie === k.record_id
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground hover:bg-muted/80'
              }`}
            >
              {k.fields.farbe && (
                <span
                  className="w-2 h-2 rounded-full shrink-0 inline-block"
                  style={{ backgroundColor: k.fields.farbe }}
                />
              )}
              <span className="truncate max-w-[120px]">{k.fields.kategorie_name ?? 'Ohne Name'}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Main board: notes grouped by category */}
      {filteredNotizen.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 gap-4 rounded-[27px] bg-card border">
          <div className="w-14 h-14 rounded-2xl bg-muted flex items-center justify-center">
            <FileText size={28} className="text-muted-foreground" />
          </div>
          <div className="text-center">
            <h3 className="font-semibold text-foreground mb-1">Keine Notizen gefunden</h3>
            <p className="text-sm text-muted-foreground">
              {search || selectedKategorie ? 'Suche anpassen oder Filter zurücksetzen.' : 'Erstelle deine erste Notiz.'}
            </p>
          </div>
          {!search && !selectedKategorie && (
            <Button
              size="sm"
              onClick={() => { setEditNotiz(null); setPrefilledKategorie(null); setNotizenDialogOpen(true); }}
              className="gap-1.5"
            >
              <Plus size={14} /> Erste Notiz erstellen
            </Button>
          )}
        </div>
      ) : (
        <div className="space-y-8">
          {kategorien.map(k => {
            const notes = notizenByKategorie.get(k.record_id) ?? [];
            if (notes.length === 0 && selectedKategorie && selectedKategorie !== k.record_id) return null;
            if (notes.length === 0 && !selectedKategorie) return null;
            return (
              <KategorieSection
                key={k.record_id}
                kategorie={k}
                notes={notes}
                onAddNote={() => {
                  setEditNotiz(null);
                  setPrefilledKategorie(k.record_id);
                  setNotizenDialogOpen(true);
                }}
                onEditNote={n => { setEditNotiz(n); setNotizenDialogOpen(true); }}
                onDeleteNote={n => setDeleteTarget({ type: 'notiz', id: n.record_id, name: n.fields.notiz_titel ?? 'Notiz' })}
                onEditKategorie={() => { setEditKategorie(k); setKategorienDialogOpen(true); }}
                onDeleteKategorie={() => setDeleteTarget({ type: 'kategorie', id: k.record_id, name: k.fields.kategorie_name ?? 'Kategorie' })}
              />
            );
          })}

          {/* Uncategorized notes */}
          {(() => {
            const uncategorized = notizenByKategorie.get('__none__') ?? [];
            if (uncategorized.length === 0) return null;
            return (
              <div key="__none__">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-3 h-3 rounded-full bg-muted-foreground/30 shrink-0" />
                  <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Ohne Kategorie</h2>
                  <Badge variant="secondary" className="text-xs">{uncategorized.length}</Badge>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                  {uncategorized.map(n => (
                    <NoteCard
                      key={n.record_id}
                      note={n}
                      onEdit={() => { setEditNotiz(n); setNotizenDialogOpen(true); }}
                      onDelete={() => setDeleteTarget({ type: 'notiz', id: n.record_id, name: n.fields.notiz_titel ?? 'Notiz' })}
                    />
                  ))}
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* Notizen Dialog */}
      <NotizenDialog
        open={notizenDialogOpen || !!editNotiz}
        onClose={() => { setNotizenDialogOpen(false); setEditNotiz(null); setPrefilledKategorie(null); }}
        onSubmit={editNotiz ? handleEditNotiz : handleCreateNotiz}
        defaultValues={
          editNotiz
            ? editNotiz.fields
            : prefilledKategorie
              ? { kategorie: createRecordUrl(APP_IDS.KATEGORIEN, prefilledKategorie) }
              : undefined
        }
        kategorienList={kategorien}
        enablePhotoScan={AI_PHOTO_SCAN['Notizen']}
      />

      {/* Kategorien Dialog */}
      <KategorienDialog
        open={kategorienDialogOpen || !!editKategorie}
        onClose={() => { setKategorienDialogOpen(false); setEditKategorie(null); }}
        onSubmit={editKategorie ? handleEditKategorie : handleCreateKategorie}
        defaultValues={editKategorie?.fields}
        enablePhotoScan={AI_PHOTO_SCAN['Kategorien']}
      />

      {/* Confirm Delete */}
      <ConfirmDialog
        open={!!deleteTarget}
        title={deleteTarget?.type === 'notiz' ? 'Notiz löschen' : 'Kategorie löschen'}
        description={`"${deleteTarget?.name}" wirklich löschen? Diese Aktion kann nicht rückgängig gemacht werden.`}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}

// ─── KategorieSection ────────────────────────────────────────────────────────

interface KategorieSectionProps {
  kategorie: Kategorien;
  notes: EnrichedNotizen[];
  onAddNote: () => void;
  onEditNote: (n: EnrichedNotizen) => void;
  onDeleteNote: (n: EnrichedNotizen) => void;
  onEditKategorie: () => void;
  onDeleteKategorie: () => void;
}

function KategorieSection({ kategorie, notes, onAddNote, onEditNote, onDeleteNote, onEditKategorie, onDeleteKategorie }: KategorieSectionProps) {
  const color = kategorie.fields.farbe;

  return (
    <div>
      <div className="flex items-center gap-2 mb-3 group">
        <div
          className="w-3 h-3 rounded-full shrink-0"
          style={{ backgroundColor: color || 'var(--muted-foreground)' }}
        />
        <h2 className="text-sm font-semibold uppercase tracking-wide" style={{ color: color || undefined }}>
          {kategorie.fields.kategorie_name ?? 'Kategorie'}
        </h2>
        <Badge variant="secondary" className="text-xs">{notes.length}</Badge>
        {kategorie.fields.kategorie_beschreibung && (
          <span className="text-xs text-muted-foreground hidden sm:block truncate max-w-[200px]">
            — {kategorie.fields.kategorie_beschreibung}
          </span>
        )}
        <div className="ml-auto flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={onEditKategorie}
            className="p-1 rounded hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
            title="Kategorie bearbeiten"
          >
            <Pencil size={13} />
          </button>
          <button
            onClick={onDeleteKategorie}
            className="p-1 rounded hover:bg-destructive/10 transition-colors text-muted-foreground hover:text-destructive"
            title="Kategorie löschen"
          >
            <Trash2 size={13} />
          </button>
          <button
            onClick={onAddNote}
            className="p-1 rounded hover:bg-muted transition-colors text-muted-foreground hover:text-primary"
            title="Notiz hinzufügen"
          >
            <Plus size={13} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
        {notes.map(n => (
          <NoteCard
            key={n.record_id}
            note={n}
            accentColor={color}
            onEdit={() => onEditNote(n)}
            onDelete={() => onDeleteNote(n)}
          />
        ))}
        {/* Add note card */}
        <button
          onClick={onAddNote}
          className="min-h-[120px] rounded-2xl border-2 border-dashed border-border hover:border-primary/40 hover:bg-primary/5 transition-all flex flex-col items-center justify-center gap-2 text-muted-foreground hover:text-primary group"
        >
          <Plus size={20} className="group-hover:scale-110 transition-transform" />
          <span className="text-xs font-medium">Notiz hinzufügen</span>
        </button>
      </div>
    </div>
  );
}

// ─── NoteCard ────────────────────────────────────────────────────────────────

interface NoteCardProps {
  note: EnrichedNotizen;
  accentColor?: string;
  onEdit: () => void;
  onDelete: () => void;
}

function NoteCard({ note, accentColor, onEdit, onDelete }: NoteCardProps) {
  const tags = note.fields.tags
    ? note.fields.tags.split(/[,;]+/).map(t => t.trim()).filter(Boolean)
    : [];

  return (
    <div
      className="group relative rounded-2xl bg-card border border-border hover:shadow-md transition-all overflow-hidden cursor-pointer flex flex-col"
      onClick={onEdit}
    >
      {/* Color strip */}
      {accentColor && (
        <div className="h-1 w-full" style={{ backgroundColor: accentColor }} />
      )}

      <div className="p-4 flex flex-col gap-2 flex-1 min-w-0">
        {/* Title */}
        <h3 className="font-semibold text-sm text-foreground leading-snug line-clamp-2 min-w-0">
          {note.fields.notiz_titel || <span className="text-muted-foreground italic">Ohne Titel</span>}
        </h3>

        {/* Content preview */}
        {note.fields.notiz_inhalt && (
          <p className="text-xs text-muted-foreground line-clamp-3 min-w-0 leading-relaxed">
            {note.fields.notiz_inhalt}
          </p>
        )}

        {/* Tags */}
        {tags.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-auto">
            {tags.slice(0, 3).map(tag => (
              <span key={tag} className="inline-flex items-center gap-0.5 text-[10px] bg-secondary text-secondary-foreground px-1.5 py-0.5 rounded-md font-medium">
                <Hash size={9} className="shrink-0" />
                <span className="truncate max-w-[60px]">{tag}</span>
              </span>
            ))}
            {tags.length > 3 && (
              <span className="text-[10px] text-muted-foreground">+{tags.length - 3}</span>
            )}
          </div>
        )}

        {/* Footer */}
        <div className="flex items-center justify-between mt-auto pt-1 border-t border-border/50">
          <span className="text-[10px] text-muted-foreground">
            {note.fields.erstellungsdatum ? formatDate(note.fields.erstellungsdatum) : formatDate(note.createdat)}
          </span>
          <div
            className="flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
            onClick={e => e.stopPropagation()}
          >
            <button
              onClick={onEdit}
              className="p-1 rounded hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
            >
              <Pencil size={12} />
            </button>
            <button
              onClick={onDelete}
              className="p-1 rounded hover:bg-destructive/10 transition-colors text-muted-foreground hover:text-destructive"
            >
              <Trash2 size={12} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Skeleton & Error ────────────────────────────────────────────────────────

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-9 w-36" />
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
        {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
      </div>
      <Skeleton className="h-10 rounded-lg" />
      <div className="space-y-6">
        {[...Array(2)].map((_, i) => (
          <div key={i} className="space-y-3">
            <Skeleton className="h-5 w-32" />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {[...Array(3)].map((_, j) => <Skeleton key={j} className="h-32 rounded-2xl" />)}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function DashboardError({ error, onRetry }: { error: Error; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4">
      <div className="w-12 h-12 rounded-2xl bg-destructive/10 flex items-center justify-center">
        <AlertCircle size={22} className="text-destructive" />
      </div>
      <div className="text-center">
        <h3 className="font-semibold text-foreground mb-1">Fehler beim Laden</h3>
        <p className="text-sm text-muted-foreground max-w-xs">{error.message}</p>
      </div>
      <Button variant="outline" size="sm" onClick={onRetry}>Erneut versuchen</Button>
    </div>
  );
}
