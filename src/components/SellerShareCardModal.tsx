import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  HeartHandshake,
  MessageCircle,
  Share2,
  X,
} from 'lucide-react';
import {
  DOWNLOAD_NOW_LABEL,
  PLAY_STORE_DOWNLOAD_URL,
  copyTextWithDownloadLink,
} from '../services/shareService.ts';

export interface ShareCardSubject {
  title: string;
  message: string;
  storeName: string;
  priceLabel?: string;
  discountPercent?: number;
  bundleLabel?: string;
  charityPledgePct?: number;
  endDate?: string;
  imageUrl?: string;
  trackingCode?: string;
}

interface SellerShareCardModalProps {
  subject: ShareCardSubject | null;
  onClose: () => void;
  onShared?: () => void;
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.replace(/\s+/g, ' ').trim().split(' ');
  const lines: string[] = [];
  let line = '';

  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (ctx.measureText(candidate).width > maxWidth && line) {
      lines.push(line);
      line = word;
      if (lines.length === maxLines - 1) break;
    } else {
      line = candidate;
    }
  }
  if (line && lines.length < maxLines) {
    lines.push(line);
  }
  if (words.length > lines.join(' ').split(' ').length && lines.length === maxLines) {
    lines[maxLines - 1] = lines[maxLines - 1].replace(/[.,;:\s]*$/, '') + '…';
  }
  return lines;
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export default function SellerShareCardModal({
  subject,
  onClose,
  onShared,
}: SellerShareCardModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string>('');

  const buildShareText = (s: ShareCardSubject): string => {
    const parts: string[] = [`*${s.title}*`];
    if (s.bundleLabel) parts.push(`Bundle: ${s.bundleLabel}`);
    if (s.discountPercent && s.discountPercent > 0) parts.push(`Save ${s.discountPercent}%`);
    if (s.priceLabel) parts.push(s.priceLabel);
    parts.push('');
    parts.push(s.message);
    if (s.charityPledgePct && s.charityPledgePct > 0) {
      parts.push('');
      parts.push(`${s.charityPledgePct}% of sales pledged to Firdaus Charity Organisation.`);
    }
    if (s.endDate) {
      parts.push(`Ends: ${s.endDate}`);
    }
    parts.push('');
    parts.push(`Shop: ${s.storeName} · Habibi Market`);
    if (s.trackingCode) {
      parts.push(`Ref: ${s.trackingCode}`);
    }
    return parts.join('\n').trim();
  };

  useEffect(() => {
    if (!subject || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 1080;
    const H = 1080;
    canvas.width = W;
    canvas.height = H;

    // Warm dark emerald-slate sanctuary canvas
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, '#071d24');
    bgGrad.addColorStop(0.52, '#0b2a2f');
    bgGrad.addColorStop(1, '#06131a');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Subtle warm gold radial glow
    const glow = ctx.createRadialGradient(W * 0.82, H * 0.16, 40, W * 0.82, H * 0.16, 520);
    glow.addColorStop(0, 'rgba(212, 175, 55, 0.22)');
    glow.addColorStop(1, 'rgba(212, 175, 55, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    // Outer hairline frame
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.35)';
    ctx.lineWidth = 3;
    roundRect(ctx, 48, 48, W - 96, H - 96, 36);
    ctx.stroke();

    // Store & brand header
    ctx.fillStyle = '#d4af37';
    ctx.font = '600 28px system-ui, -apple-system, sans-serif';
    ctx.fillText((subject.storeName || 'Habibi Market Seller').toUpperCase(), 100, 140);

    ctx.fillStyle = 'rgba(226, 232, 240, 0.72)';
    ctx.font = '500 24px system-ui, -apple-system, sans-serif';
    ctx.fillText('Habibi Sanctuary · Halal Market', 100, 180);

    // Optional discount / bundle line
    let cursorY = 265;
    const highlightBits: string[] = [];
    if (subject.bundleLabel) highlightBits.push(subject.bundleLabel);
    if (subject.discountPercent && subject.discountPercent > 0) {
      highlightBits.push(`${subject.discountPercent}% OFF`);
    }
    if (highlightBits.length > 0) {
      ctx.fillStyle = '#10b981';
      ctx.font = '700 32px system-ui, -apple-system, sans-serif';
      ctx.fillText(highlightBits.join('  ·  '), 100, cursorY);
      cursorY += 72;
    }

    // Main title
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 64px Georgia, serif';
    const titleLines = wrapCanvasText(ctx, subject.title, W - 200, 3);
    for (const line of titleLines) {
      ctx.fillText(line, 100, cursorY);
      cursorY += 78;
    }
    cursorY += 20;

    // Hairline divider
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(100, cursorY);
    ctx.lineTo(W - 100, cursorY);
    ctx.stroke();
    cursorY += 54;

    // Body copy
    ctx.fillStyle = 'rgba(241, 245, 249, 0.9)';
    ctx.font = '400 34px system-ui, -apple-system, sans-serif';
    const bodyLines = wrapCanvasText(ctx, subject.message, W - 200, 4);
    for (const line of bodyLines) {
      ctx.fillText(line, 100, cursorY);
      cursorY += 48;
    }

    // Price if present
    if (subject.priceLabel) {
      cursorY += 24;
      ctx.fillStyle = '#d4af37';
      ctx.font = '700 44px system-ui, -apple-system, sans-serif';
      ctx.fillText(subject.priceLabel, 100, cursorY);
    }

    // Optional Barakah Firdaus Charity Pledge banner
    if (subject.charityPledgePct && subject.charityPledgePct > 0) {
      ctx.fillStyle = 'rgba(16, 185, 129, 0.16)';
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.45)';
      ctx.lineWidth = 2;
      roundRect(ctx, 100, H - 300, W - 200, 90, 20);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#a7f3d0';
      ctx.font = '600 28px system-ui, -apple-system, sans-serif';
      ctx.fillText(
        `Barakah Pledge: ${subject.charityPledgePct}% of sales go to Firdaus Charity`,
        136,
        H - 245
      );
    }

    // Footer CTA
    ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.font = '500 24px system-ui, -apple-system, sans-serif';
    ctx.fillText(
      subject.endDate ? `Valid until ${subject.endDate}` : 'Available on Habibi Sanctuary',
      100,
      H - 120
    );

    ctx.fillStyle = '#d4af37';
    ctx.font = '700 26px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(DOWNLOAD_NOW_LABEL, W - 100, H - 120);
    ctx.textAlign = 'left';

    try {
      setPreviewUrl(canvas.toDataURL('image/png'));
    } catch {
      setPreviewUrl('');
    }
  }, [subject]);

  if (!subject) return null;

  const shareText = buildShareText(subject);

  const handleCopyCopy = async () => {
    await copyTextWithDownloadLink(shareText, true);
    onShared?.();
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2200);
  };

  const handleWhatsAppShare = () => {
    const fullText = `${shareText}\n\n${DOWNLOAD_NOW_LABEL}: ${PLAY_STORE_DOWNLOAD_URL}`;
    onShared?.();
    window.open(
      `https://api.whatsapp.com/send?text=${encodeURIComponent(fullText)}`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  const handleDownloadPng = () => {
    if (!canvasRef.current) return;
    setDownloading(true);
    try {
      const link = document.createElement('a');
      link.download = `habibi-campaign-${subject.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 32)}.png`;
      link.href = canvasRef.current.toDataURL('image/png');
      link.click();
      onShared?.();
    } finally {
      setDownloading(false);
    }
  };

  const handleNativeShare = async () => {
    if (!navigator.share) {
      await handleCopyCopy();
      return;
    }
    try {
      const canvas = canvasRef.current;
      if (canvas && navigator.canShare) {
        const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
        if (blob) {
          const file = new File([blob], 'habibi-campaign-card.png', { type: 'image/png' });
          if (navigator.canShare({ files: [file] })) {
            await navigator.share({
              title: subject.title,
              text: `${shareText}\n\n${DOWNLOAD_NOW_LABEL}: ${PLAY_STORE_DOWNLOAD_URL}`,
              files: [file],
            });
            onShared?.();
            return;
          }
        }
      }
      await navigator.share({
        title: subject.title,
        text: `${shareText}\n\n${DOWNLOAD_NOW_LABEL}`,
        url: PLAY_STORE_DOWNLOAD_URL,
      });
      onShared?.();
    } catch {
      // ignore cancel
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="WhatsApp Broadcast Share Card"
      className="fixed inset-0 z-[160] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-brand-border bg-brand-sidebar text-app-text shadow-2xl overflow-hidden max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-brand-border flex items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-app-text">WhatsApp Share Card</h3>
            <p className="text-xs text-app-text-dim">
              Download the square image card or share directly with your buyers
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share card"
            className="w-9 h-9 rounded-lg border border-brand-border text-app-text-dim hover:text-app-text hover:bg-white/10 inline-flex items-center justify-center cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          <canvas ref={canvasRef} className="hidden" />
          <div className="aspect-square w-full max-w-[340px] mx-auto rounded-xl overflow-hidden border border-white/10 bg-[#06131a]">
            {previewUrl ? (
              <img
                src={previewUrl}
                alt={`Share card preview for ${subject.title}`}
                className="w-full h-full object-contain"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-xs text-slate-400">
                Preparing card...
              </div>
            )}
          </div>

          {subject.charityPledgePct && subject.charityPledgePct > 0 ? (
            <div className="flex items-center gap-2 text-xs text-emerald-400 justify-center">
              <HeartHandshake size={14} />
              <span>Includes {subject.charityPledgePct}% Firdaus Charity Barakah pledge</span>
            </div>
          ) : null}

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleWhatsAppShare}
              className="min-h-[42px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <MessageCircle size={15} />
              <span>WhatsApp</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadPng}
              disabled={downloading}
              className="min-h-[42px] px-4 rounded-xl bg-brand-primary text-on-primary text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Download size={15} />
              <span>Download Card</span>
            </button>
            <button
              type="button"
              onClick={handleCopyCopy}
              className="min-h-[42px] px-4 rounded-xl border border-brand-border bg-brand-depth hover:bg-white/10 text-app-text text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              {copied ? <Check size={15} className="text-emerald-400" /> : <Copy size={15} />}
              <span>{copied ? 'Copied!' : 'Copy Broadcast'}</span>
            </button>
            <button
              type="button"
              onClick={handleNativeShare}
              className="min-h-[42px] px-4 rounded-xl border border-brand-border bg-brand-depth hover:bg-white/10 text-app-text text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <Share2 size={15} />
              <span>Share Image</span>
            </button>
          </div>

          <p className="text-[11px] text-app-text-dim text-center">
            Includes the{' '}
            <a
              href={PLAY_STORE_DOWNLOAD_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-brand-primary underline font-semibold"
            >
              {DOWNLOAD_NOW_LABEL}
            </a>{' '}
            link automatically in every share &amp; copy.
          </p>
        </div>
      </div>
    </div>
  );
}
