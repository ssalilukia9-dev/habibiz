export interface ShareablePayload {
  title: string;
  text: string;
  url?: string;
  arabic?: string;
  author?: string;
  source?: string;
  category?: string;
  imageUrl?: string;
  badge?: string;
  onShared?: () => void;
  onShareToNoor?: (note?: string) => Promise<{ success: boolean; error?: string }>;
}

type ShareListener = (payload: ShareablePayload | null) => void;

export const PLAY_STORE_DOWNLOAD_URL =
  'https://play.google.com/store/apps/details?id=com.habibisanctuary.app';

export const CANONICAL_PUBLIC_WEB_URL = PLAY_STORE_DOWNLOAD_URL;

export const DOWNLOAD_NOW_LABEL = 'Download';

export function formatDownloadNowLine(): string {
  return `${DOWNLOAD_NOW_LABEL}: ${PLAY_STORE_DOWNLOAD_URL}`;
}

export function getDownloadNowHtml(): string {
  return `<a href="${PLAY_STORE_DOWNLOAD_URL}">${DOWNLOAD_NOW_LABEL}</a>`;
}

export function getPublicShareUrl(_rawUrl?: string): string {
  return PLAY_STORE_DOWNLOAD_URL;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export async function copyTextWithDownloadLink(plainText: string, includeLink = true): Promise<boolean> {
  const safePlain = includeLink
    ? `${plainText.trim()}\n\n${DOWNLOAD_NOW_LABEL}: ${PLAY_STORE_DOWNLOAD_URL}`
    : plainText.trim();

  try {
    if (
      typeof navigator !== 'undefined' &&
      navigator.clipboard &&
      'write' in navigator.clipboard &&
      typeof ClipboardItem !== 'undefined' &&
      includeLink
    ) {
      const htmlContent = `${escapeHtml(plainText.trim()).replace(/\n/g, '<br>')}<br><br>${getDownloadNowHtml()}`;
      const item = new ClipboardItem({
        'text/plain': new Blob([safePlain], { type: 'text/plain' }),
        'text/html': new Blob([htmlContent], { type: 'text/html' }),
      });
      await navigator.clipboard.write([item]);
      return true;
    }
  } catch {
    // Fall back to plain-text clipboard write below
  }

  try {
    await navigator.clipboard.writeText(safePlain);
    return true;
  } catch {
    return false;
  }
}

class ShareManager {
  private activePayload: ShareablePayload | null = null;
  private listeners: Set<ShareListener> = new Set();

  subscribe(listener: ShareListener): () => void {
    this.listeners.add(listener);
    listener(this.activePayload);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify() {
    this.listeners.forEach(fn => fn(this.activePayload));
  }

  open(payload: ShareablePayload) {
    const cleanPayload: ShareablePayload = {
      ...payload,
      url: PLAY_STORE_DOWNLOAD_URL
    };
    this.activePayload = cleanPayload;
    this.notify();
  }

  close() {
    this.activePayload = null;
    this.notify();
  }

  getPayload(): ShareablePayload | null {
    return this.activePayload;
  }

  // Generate platform-specific share URLs
  getWhatsAppUrl(payload: ShareablePayload): string {
    const lines = [
      `*${payload.title}*`,
      payload.arabic ? `\n"${payload.arabic}"\n` : '',
      payload.text,
      payload.source ? `\n— _${payload.source}_` : (payload.author ? `\n— _${payload.author}_` : ''),
      `\n\n*${DOWNLOAD_NOW_LABEL}:* ${PLAY_STORE_DOWNLOAD_URL}`
    ].filter(Boolean).join('\n');
    return `https://api.whatsapp.com/send?text=${encodeURIComponent(lines.trim())}`;
  }

  getTelegramUrl(payload: ShareablePayload): string {
    const text = [
      payload.title,
      payload.arabic ? `\n${payload.arabic}\n` : '',
      payload.text,
      payload.source ? `— ${payload.source}` : (payload.author ? `— ${payload.author}` : ''),
      `\n${DOWNLOAD_NOW_LABEL}`
    ].filter(Boolean).join('\n');
    return `https://t.me/share/url?url=${encodeURIComponent(PLAY_STORE_DOWNLOAD_URL)}&text=${encodeURIComponent(text)}`;
  }

  getTwitterUrl(payload: ShareablePayload): string {
    const text = [
      payload.arabic ? `${payload.arabic}\n` : '',
      payload.text.length > 160 ? `${payload.text.slice(0, 155)}...` : payload.text,
      payload.source ? `— ${payload.source}` : '',
      `\n${DOWNLOAD_NOW_LABEL}`
    ].filter(Boolean).join(' ');
    return `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(PLAY_STORE_DOWNLOAD_URL)}`;
  }

  getFacebookUrl(payload: ShareablePayload): string {
    return `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(PLAY_STORE_DOWNLOAD_URL)}&quote=${encodeURIComponent(`${payload.text}\n\n${DOWNLOAD_NOW_LABEL}`)}`;
  }

  getLinkedInUrl(_payload: ShareablePayload): string {
    return `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(PLAY_STORE_DOWNLOAD_URL)}`;
  }

  getEmailUrl(payload: ShareablePayload): string {
    const subject = encodeURIComponent(`Habibi Sanctuary: ${payload.title}`);
    const body = encodeURIComponent(
      `${payload.title}\n\n${payload.arabic ? payload.arabic + '\n\n' : ''}${payload.text}\n\n${payload.source || payload.author || ''}\n\n${DOWNLOAD_NOW_LABEL}: ${PLAY_STORE_DOWNLOAD_URL}`
    );
    return `mailto:?subject=${subject}&body=${body}`;
  }

  async triggerNativeShare(payload: ShareablePayload): Promise<boolean> {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: payload.title,
          text: [
            payload.arabic ? `${payload.arabic}\n` : '',
            payload.text,
            payload.source ? `\n— ${payload.source}` : '',
            `\n\n${DOWNLOAD_NOW_LABEL}`
          ].filter(Boolean).join(' '),
          url: PLAY_STORE_DOWNLOAD_URL
        });
        return true;
      } catch (e: any) {
        if (e.name !== 'AbortError') {
          console.warn('Native share error:', e);
        }
        return false;
      }
    }
    return false;
  }
}

export const shareService = new ShareManager();
