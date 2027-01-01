import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Trash2,
  Search,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  Database,
  Copy,
  Eye,
  X,
  FolderOpen,
  ShieldAlert
} from 'lucide-react';
import {
  db,
  collection,
  getDocs,
  query,
  limit,
  doc,
  deleteDoc,
  setDoc,
  serverTimestamp
} from '../../lib/sanctuaryStore.ts';

interface CollectionOption {
  id: string;
  label: string;
  group: string;
  tombstoneCollection?: string;
}

const APP_COLLECTIONS: CollectionOption[] = [
  { id: 'posts', label: 'NoorTalk Posts', group: 'Community' },
  { id: 'stories', label: 'Stories', group: 'Community' },
  { id: 'rooms', label: 'Chat Rooms', group: 'Community' },
  { id: 'post_reports', label: 'Content Reports', group: 'Community' },
  { id: 'announcements', label: 'Announcements', group: 'Community' },
  { id: 'creator_messages', label: 'Creator Messages', group: 'Community' },
  { id: 'listings', label: 'Marketplace Listings', group: 'Marketplace' },
  { id: 'marketplace_orders', label: 'Marketplace Orders', group: 'Marketplace' },
  { id: 'market_placements', label: 'Banner Campaigns', group: 'Marketplace' },
  { id: 'seller_profiles', label: 'Seller Profiles', group: 'Marketplace' },
  { id: 'khatam_videos', label: 'Kids Videos', group: 'Media', tombstoneCollection: 'deleted_khatam_videos' },
  { id: 'haramain_videos', label: 'Haramain 4K Videos', group: 'Media', tombstoneCollection: 'deleted_haramain_videos' },
  { id: 'daily_wisdom', label: 'Daily Wisdom', group: 'Media' },
  { id: 'islamic_teachings', label: 'Islamic Teachings', group: 'Media' },
  { id: 'informational_cards', label: 'Info Cards', group: 'Media' },
  { id: 'firdaus_charity_campaigns', label: 'Firdaus Campaigns', group: 'Charity' },
  { id: 'firdaus_charity_donations', label: 'Firdaus Donations', group: 'Charity' },
  { id: 'users', label: 'Users', group: 'System' },
  { id: 'activity_logs', label: 'Activity Logs', group: 'System' }
];

interface LoadedDoc {
  id: string;
  data: Record<string, any>;
}

function getPreviewTitle(d: Record<string, any>, id: string): string {
  return String(
    d.title ||
      d.name ||
      d.displayName ||
      d.storeName ||
      d.subject ||
      d.headline ||
      (typeof d.content === 'string' && d.content.slice(0, 70)) ||
      (typeof d.message === 'string' && d.message.slice(0, 70)) ||
      (typeof d.text === 'string' && d.text.slice(0, 70)) ||
      d.email ||
      id
  );
}

function getPreviewSubtitle(d: Record<string, any>): string {
  const parts: string[] = [];
  if (d.authorName || d.userName || d.sender || d.sellerName || d.email) {
    parts.push(String(d.authorName || d.userName || d.sender || d.sellerName || d.email));
  }
  if (d.status) parts.push(`status: ${d.status}`);
  if (d.category) parts.push(String(d.category));
  if (d.price !== undefined && d.price !== null) parts.push(`price: ${d.price}`);
  if (d.speaker) parts.push(String(d.speaker));
  return parts.join(' • ');
}

function formatCreatedAt(val: any): string {
  if (!val) return '';
  try {
    if (typeof val?.toDate === 'function') return val.toDate().toLocaleString();
    const ms = typeof val === 'number' ? val : Date.parse(String(val));
    if (Number.isFinite(ms)) return new Date(ms).toLocaleString();
  } catch {}
  return '';
}

interface AdminDeleteAnythingSectionProps {
  adminEmail?: string;
  onNotice?: (msg: string) => void;
}

export default function AdminDeleteAnythingSection({
  adminEmail,
  onNotice
}: AdminDeleteAnythingSectionProps) {
  const [selectedCollection, setSelectedCollection] = useState<string>('posts');
  const [docs, setDocs] = useState<LoadedDoc[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [previewDoc, setPreviewDoc] = useState<LoadedDoc | null>(null);
  const [pendingDelete, setPendingDelete] = useState<LoadedDoc | null>(null);
  const [deleting, setDeleting] = useState<boolean>(false);

  const activeConfig = useMemo(
    () => APP_COLLECTIONS.find((c) => c.id === selectedCollection),
    [selectedCollection]
  );

  const loadCollection = useCallback(async (colId: string) => {
    setLoading(true);
    setError(null);
    setPreviewDoc(null);
    try {
      const snap = await getDocs(query(collection(db, colId), limit(100)));
      const rows: LoadedDoc[] = [];
      snap.forEach((docSnap) => {
        rows.push({ id: docSnap.id, data: docSnap.data() as Record<string, any> });
      });
      rows.sort((a, b) => {
        const ta = a.data.createdAt?.toMillis?.() || Date.parse(a.data.createdAt || '') || 0;
        const tb = b.data.createdAt?.toMillis?.() || Date.parse(b.data.createdAt || '') || 0;
        return tb - ta;
      });
      setDocs(rows);
    } catch (err: any) {
      setDocs([]);
      setError(err?.message || `Could not read "${colId}". Verify admin permissions.`);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCollection(selectedCollection);
  }, [selectedCollection, loadCollection]);

  const filteredDocs = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return docs;
    return docs.filter((item) => {
      if (item.id.toLowerCase().includes(q)) return true;
      try {
        return JSON.stringify(item.data).toLowerCase().includes(q);
      } catch {
        return getPreviewTitle(item.data, item.id).toLowerCase().includes(q);
      }
    });
  }, [docs, searchTerm]);

  const handleConfirmDelete = async () => {
    if (!pendingDelete || deleting) return;
    setDeleting(true);
    setError(null);
    const targetId = pendingDelete.id;
    try {
      await deleteDoc(doc(db, selectedCollection, targetId));
      if (activeConfig?.tombstoneCollection) {
        try {
          await setDoc(doc(db, activeConfig.tombstoneCollection, targetId), {
            id: targetId,
            deletedAt: serverTimestamp(),
            deletedBy: adminEmail || 'Admin'
          });
        } catch {}
      }
      setDocs((prev) => prev.filter((d) => d.id !== targetId));
      if (previewDoc?.id === targetId) setPreviewDoc(null);
      if (onNotice) {
        onNotice(`Permanently deleted "${targetId}" from ${activeConfig?.label || selectedCollection}.`);
      }
      setPendingDelete(null);
    } catch (err: any) {
      setError(err?.message || `Failed to delete "${targetId}".`);
    } finally {
      setDeleting(false);
    }
  };

  const handleCopyId = (id: string) => {
    try {
      void navigator.clipboard.writeText(id);
      if (onNotice) onNotice(`Copied ID: ${id}`);
    } catch {}
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="pb-5 border-b border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-rose-400">
            <ShieldAlert size={13} />
            <span>Universal Content Removal</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            Delete Anything Manager
          </h2>
          <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
            Browse, search, inspect, and permanently delete any record across all sections of the app — posts, stories, listings, orders, campaigns, videos, wisdom cards, reports, users, charity entries, and logs.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadCollection(selectedCollection)}
          disabled={loading}
          className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-bold text-white flex items-center gap-2 self-start cursor-pointer disabled:opacity-50"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          <span>Refresh List</span>
        </button>
      </div>

      {/* Collection Selector Chips */}
      <div className="space-y-2">
        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
          <FolderOpen size={13} />
          <span>Choose Section ({APP_COLLECTIONS.length} Collections)</span>
        </p>
        <div className="flex flex-wrap gap-2">
          {APP_COLLECTIONS.map((col) => {
            const active = col.id === selectedCollection;
            return (
              <button
                key={col.id}
                type="button"
                onClick={() => {
                  setSelectedCollection(col.id);
                  setSearchTerm('');
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                  active
                    ? 'bg-rose-600 border-rose-500 text-white shadow-sm'
                    : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                }`}
              >
                {col.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Search & Count Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={`Search ${activeConfig?.label || selectedCollection} by title, text, user, or ID...`}
            className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-black/50 border border-white/15 focus:border-rose-400 text-xs text-white outline-none"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
            >
              <X size={14} />
            </button>
          )}
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-300 font-mono">
          <Database size={13} className="text-emerald-400" />
          <span>
            {filteredDocs.length} / {docs.length} items
          </span>
        </div>
      </div>

      {/* Error State */}
      {error && (
        <div className="p-3.5 rounded-2xl bg-rose-950/50 border border-rose-500/40 text-xs text-rose-200 flex items-center gap-2">
          <AlertTriangle size={15} className="text-rose-400 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Results List */}
      <div className="rounded-2xl border border-white/10 bg-black/30 overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
            <RefreshCw size={15} className="animate-spin text-emerald-400" />
            <span>Loading {activeConfig?.label || selectedCollection}...</span>
          </div>
        ) : filteredDocs.length === 0 ? (
          <div className="p-10 text-center space-y-1">
            <p className="text-sm font-bold text-white">No records found</p>
            <p className="text-xs text-slate-400">
              {searchTerm
                ? 'Try clearing your search filter.'
                : `There are currently no documents in ${activeConfig?.label || selectedCollection}.`}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-white/10 max-h-[60vh] overflow-y-auto">
            {filteredDocs.map((item) => {
              const title = getPreviewTitle(item.data, item.id);
              const subtitle = getPreviewSubtitle(item.data);
              const dateStr = formatCreatedAt(item.data.createdAt || item.data.updatedAt);

              return (
                <div
                  key={item.id}
                  className="p-3.5 sm:p-4 hover:bg-white/[0.04] transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="text-sm font-bold text-white truncate">{title}</p>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-slate-400">
                      <span className="font-mono text-slate-500">ID: {item.id}</span>
                      {subtitle && <span>{subtitle}</span>}
                      {dateStr && <span>{dateStr}</span>}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleCopyId(item.id)}
                      className="p-2 rounded-xl bg-white/5 hover:bg-white/15 text-slate-300 cursor-pointer"
                      title="Copy document ID"
                    >
                      <Copy size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewDoc(item)}
                      className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/15 text-slate-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Eye size={13} />
                      <span>Preview</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingDelete(item)}
                      className="px-3 py-2 rounded-xl bg-rose-600/20 hover:bg-rose-600 border border-rose-500/40 text-rose-200 hover:text-white text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
                    >
                      <Trash2 size={13} />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Preview Modal */}
      <AnimatePresence>
        {previewDoc && (
          <div
            className="fixed inset-0 z-[10050] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setPreviewDoc(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl max-h-[85vh] overflow-hidden flex flex-col rounded-3xl bg-[#0b1821] border border-white/15 shadow-2xl"
            >
              <div className="p-4 sm:p-5 border-b border-white/10 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[10px] font-black uppercase tracking-wider text-emerald-400">
                    {activeConfig?.label || selectedCollection}
                  </p>
                  <h3 className="text-sm sm:text-base font-bold text-white truncate">
                    {previewDoc.id}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewDoc(null)}
                  className="p-2 rounded-full bg-white/10 text-slate-300 hover:text-white cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>
              <pre className="p-4 sm:p-5 text-[11px] font-mono text-slate-200 bg-black/50 overflow-auto flex-1 whitespace-pre-wrap break-all">
                {JSON.stringify(previewDoc.data, null, 2)}
              </pre>
              <div className="p-4 border-t border-white/10 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewDoc(null)}
                  className="px-4 py-2 rounded-xl bg-white/10 text-xs font-bold text-white cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => setPendingDelete(previewDoc)}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-xs font-bold text-white flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 size={13} />
                  <span>Delete Permanently</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {pendingDelete && (
          <div
            className="fixed inset-0 z-[10070] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => !deleting && setPendingDelete(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-3xl bg-[#0d1c26] border border-rose-500/40 p-6 space-y-4 shadow-2xl"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-rose-500/20 text-rose-400 flex items-center justify-center shrink-0">
                  <AlertTriangle size={20} />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-white">Permanent Deletion</h3>
                  <p className="text-xs text-slate-400">
                    {activeConfig?.label || selectedCollection}
                  </p>
                </div>
              </div>

              <p className="text-xs text-slate-200 leading-relaxed">
                Are you sure you want to permanently delete{' '}
                <strong className="text-white">
                  &ldquo;{getPreviewTitle(pendingDelete.data, pendingDelete.id)}&rdquo;
                </strong>{' '}
                (<span className="font-mono text-slate-400">{pendingDelete.id}</span>)? This cannot be undone.
              </p>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => setPendingDelete(null)}
                  className="px-4 py-2 rounded-xl text-xs font-bold border border-white/15 text-slate-200 hover:bg-white/10 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => void handleConfirmDelete()}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                >
                  {deleting ? (
                    <>
                      <RefreshCw size={13} className="animate-spin" />
                      <span>Deleting...</span>
                    </>
                  ) : (
                    <>
                      <Trash2 size={13} />
                      <span>Delete Forever</span>
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
