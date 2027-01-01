import React, { useEffect, useState } from 'react';
import {
  Megaphone,
  ShieldCheck,
  XCircle,
  Pause,
  Trash2,
  Calendar,
  Clock,
  Eye,
} from 'lucide-react';
import {
  DEFAULT_CAMPAIGN_SETTINGS,
  MarketCampaignSettings,
  MarketPlacement,
  approveMarketPlacement,
  deleteMarketPlacement,
  formatShortDate,
  getPlacementCountdown,
  getPlacementStartsInLabel,
  subscribeAllPlacementsForAdmin,
  subscribeCampaignSettings,
  updateCampaignSettings,
  updateMarketPlacementStatus,
} from '../../services/marketPlacementsService.ts';

interface AdminMarketCampaignsPanelProps {
  onNotify?: (msg: string) => void;
}

export const AdminMarketCampaignsPanel: React.FC<AdminMarketCampaignsPanelProps> = ({ onNotify }) => {
  const [settings, setSettings] = useState<MarketCampaignSettings>(DEFAULT_CAMPAIGN_SETTINGS);
  const [items, setItems] = useState<MarketPlacement[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [savingMode, setSavingMode] = useState(false);

  useEffect(() => {
    const unsubSettings = subscribeCampaignSettings(setSettings);
    const unsubAll = subscribeAllPlacementsForAdmin(true, setItems);
    return () => {
      unsubSettings();
      unsubAll();
    };
  }, []);

  const handleModeChange = async (mode: 'auto' | 'manual') => {
    setSavingMode(true);
    try {
      const updated = await updateCampaignSettings(mode);
      setSettings(updated);
      onNotify?.(
        mode === 'auto'
          ? 'Market campaigns set to Auto-Accept (FIFO sequential queue).'
          : 'Market campaigns set to Manual Review.'
      );
    } catch (err: any) {
      onNotify?.(err?.message || 'Could not update approval mode.');
    } finally {
      setSavingMode(false);
    }
  };

  const pendingCount = items.filter((i) => i.status === 'pending').length;
  const activeCount = items.filter((i) => i.status === 'active').length;
  const queuedCount = items.filter((i) => i.status === 'queued').length;

  return (
    <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div className="space-y-1">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Megaphone size={17} className="text-amber-400" />
            <span>Storefront Campaign Requests &amp; FIFO Queue</span>
          </h3>
          <p className="text-xs text-slate-400 tabular-nums">
            Free for paid Premium sellers only (trials excluded) · Max 7 days · {activeCount} live · {queuedCount} queued · {pendingCount} pending
          </p>
        </div>

        <div className="inline-flex items-center rounded-xl border border-white/15 bg-black/40 p-1 shrink-0">
          <button
            type="button"
            disabled={savingMode}
            onClick={() => handleModeChange('manual')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              settings.approvalMode === 'manual'
                ? 'bg-amber-400 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Manual Approval
          </button>
          <button
            type="button"
            disabled={savingMode}
            onClick={() => handleModeChange('auto')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              settings.approvalMode === 'auto'
                ? 'bg-emerald-500 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Auto-Accept
          </button>
        </div>
      </div>

      {items.length === 0 ? (
        <p className="text-xs text-slate-400 py-6 text-center">
          No storefront campaign requests yet.
        </p>
      ) : (
        <div className="divide-y divide-white/10">
          {items.map((item) => {
            const busy = busyId === item.id;
            const timing =
              item.status === 'active'
                ? getPlacementCountdown(item.scheduledEndMs || item.endDate)
                : item.status === 'queued'
                  ? getPlacementStartsInLabel(item.scheduledStartMs)
                  : '';

            const badgeCls =
              item.status === 'active'
                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30'
                : item.status === 'queued'
                  ? 'bg-sky-500/15 text-sky-300 border-sky-400/30'
                  : item.status === 'pending'
                    ? 'bg-amber-500/15 text-amber-300 border-amber-400/30'
                    : item.status === 'rejected'
                      ? 'bg-rose-500/15 text-rose-300 border-rose-400/30'
                      : 'bg-white/10 text-slate-300 border-white/15';

            return (
              <div
                key={item.id}
                className="py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-bold text-white truncate">{item.title}</span>
                    <span className={`px-2 py-0.5 rounded-md border text-[10px] font-bold uppercase ${badgeCls}`}>
                      {item.status === 'queued' && item.queuePosition
                        ? `Queued #${item.queuePosition}`
                        : item.status === 'active' && item.queuePosition
                          ? `Live #${item.queuePosition}`
                          : item.status}
                    </span>
                    <span className="text-slate-400">
                      {item.slotId === 'hero_featured' ? 'Hero Banner' : 'Seller Spotlight'}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-slate-400 tabular-nums">
                    <span>{item.storeName}</span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar size={11} />
                      {item.durationDays}d ({formatShortDate(item.scheduledStartMs || item.startDate)} → {formatShortDate(item.scheduledEndMs || item.endDate)})
                    </span>
                    {timing && (
                      <span className="inline-flex items-center gap-1 text-slate-300">
                        <Clock size={11} />
                        {timing}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1">
                      <Eye size={11} />
                      {Number(item.clicks || 0)} clicks
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {(item.status === 'pending' || item.status === 'paused' || item.status === 'rejected') && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={async () => {
                        setBusyId(item.id);
                        try {
                          const res = await approveMarketPlacement(item.id);
                          onNotify?.(
                            res?.status === 'queued'
                              ? `Approved "${item.title}" at queue #${res.queuePosition}.`
                              : `Approved "${item.title}" — now live.`
                          );
                        } catch (err: any) {
                          onNotify?.(err?.message || 'Could not approve campaign.');
                        } finally {
                          setBusyId(null);
                        }
                      }}
                      className="h-8 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                    >
                      <ShieldCheck size={12} />
                      <span>{item.status === 'paused' ? 'Resume' : 'Approve'}</span>
                    </button>
                  )}
                  {item.status === 'pending' && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={async () => {
                        setBusyId(item.id);
                        try {
                          await updateMarketPlacementStatus(item.id, 'rejected');
                          onNotify?.(`Rejected "${item.title}".`);
                        } catch (err: any) {
                          onNotify?.(err?.message || 'Could not reject campaign.');
                        } finally {
                          setBusyId(null);
                        }
                      }}
                      className="h-8 px-3 rounded-lg border border-rose-500/40 text-rose-300 hover:bg-rose-500/10 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                    >
                      <XCircle size={12} />
                      <span>Reject</span>
                    </button>
                  )}
                  {(item.status === 'active' || item.status === 'queued') && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={async () => {
                        setBusyId(item.id);
                        try {
                          await updateMarketPlacementStatus(item.id, 'paused');
                          onNotify?.(`Paused "${item.title}". Queue shifted forward.`);
                        } catch (err: any) {
                          onNotify?.(err?.message || 'Could not pause campaign.');
                        } finally {
                          setBusyId(null);
                        }
                      }}
                      className="h-8 px-3 rounded-lg border border-white/15 text-slate-200 hover:bg-white/10 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                    >
                      <Pause size={12} />
                      <span>Pause</span>
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={busy}
                    onClick={async () => {
                      setBusyId(item.id);
                      try {
                        await deleteMarketPlacement(item.id);
                        onNotify?.(`Removed "${item.title}". Queue updated.`);
                      } catch (err: any) {
                        onNotify?.(err?.message || 'Could not remove campaign.');
                      } finally {
                        setBusyId(null);
                      }
                    }}
                    className="h-8 px-2.5 rounded-lg border border-rose-500/30 text-rose-400 hover:bg-rose-500/10 cursor-pointer disabled:opacity-50"
                    aria-label="Delete campaign"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};

export default AdminMarketCampaignsPanel;
