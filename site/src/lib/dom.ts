export const qs = <T extends Element = HTMLElement>(
  selector: string,
  scope: ParentNode = document,
): T | null => scope.querySelector<T>(selector);

export const qsa = <T extends Element = HTMLElement>(
  selector: string,
  scope: ParentNode = document,
): T[] => Array.from(scope.querySelectorAll<T>(selector));

export const prefersReducedMotion = (): boolean =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Copy text to the clipboard, with a fallback for browsers without the async API. */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through to the legacy path */
  }

  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.top = '-1000px';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}

let cachedWebmSupport: boolean | null = null;

/**
 * Prefer open-source VP8 WebM in browsers/webviews that support it (including
 * Chromium/Electron builds without proprietary H.264 decoders), falling back
 * to the H.264 MP4 on Safari/iOS.
 */
export function preferredVideoSrc(mp4Url: string): string {
  if (!mp4Url.endsWith('.mp4')) return mp4Url;
  if (cachedWebmSupport === null) {
    const probe = document.createElement('video');
    cachedWebmSupport = Boolean(probe.canPlayType('video/webm; codecs="vp8"'));
  }
  return cachedWebmSupport ? mp4Url.replace(/\.mp4$/, '.webm') : mp4Url;
}

