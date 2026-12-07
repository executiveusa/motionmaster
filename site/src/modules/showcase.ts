/**
 * The collection — the house's real rendered films in true aspect-preserving
 * masonry, with Pain -> Fix framing, browser-native Remix Customizer, and
 * progressive-disclosure style recipes.
 */
import { copyText, preferredVideoSrc, prefersReducedMotion, qsa } from '../lib/dom';

interface ShowcaseItem {
  id: string;
  title: string;
  family: string;
  description: string;
  pain?: string;
  fix?: string;
  featured?: boolean;
  prompt: string;
  role: string;
  duration: string;
  durationSeconds: number;
  format: { width: number; height: number; aspect: string };
  stack: string;
  src: string;
  poster: string;
}

interface ShowcaseStyle {
  id: string;
  name: string;
  description: string;
  useFor: string;
  look: Record<string, string>;
  motion: string[];
  avoid: string[];
  licence: string;
  source: string;
  status: string;
  film: string;
  poster: string;
}

interface ShowcaseData {
  counts: { items: number; styles: number; rendered: number };
  families: { id: string; title: string }[];
  items: ShowcaseItem[];
  styles: ShowcaseStyle[];
}

let data: ShowcaseData = { counts: { items: 0, styles: 0, rendered: 0 }, families: [], items: [], styles: [] };

const el = <T extends HTMLElement = HTMLElement>(tag: string, className?: string): T => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  return node as T;
};

const announce = (message: string): void => {
  const region = document.querySelector<HTMLElement>('[data-live-region]');
  if (region) region.textContent = message;
};

/* ───────────────────────────── the films ───────────────────────────── */

function filmCard(item: ShowcaseItem): HTMLElement {
  const card = el('article', 'collection__card');
  card.dataset.family = item.family;
  card.dataset.style = item.id;
  card.dataset.aspect = item.format?.aspect || '16:9';
  card.dataset.pain = item.pain ? '1' : '0';

  const frame = el('div', 'collection__frame');
  const media = el('div', 'collection__media');
  const video = document.createElement('video');
  video.className = 'collection__video';
  video.muted = true;
  video.loop = true;
  video.playsInline = true;
  video.preload = 'metadata';
  video.setAttribute('data-collection-video', '');
  video.setAttribute('aria-label', `${item.title}. ${item.description}`);
  if (item.poster) video.poster = item.poster;
  const resolvedSrc = preferredVideoSrc(item.src);
  video.src = resolvedSrc;
  video.setAttribute('type', resolvedSrc.endsWith('.webm') ? 'video/webm' : 'video/mp4');

  const toggle = el<HTMLButtonElement>('button', 'collection__toggle');
  toggle.type = 'button';
  toggle.setAttribute('data-collection-toggle', '');
  toggle.setAttribute('aria-pressed', 'false');
  toggle.setAttribute('aria-label', `Play ${item.title}`);
  toggle.innerHTML = '<span class="collection__toggle-label">Play</span>';

  const syncButton = (playing: boolean): void => {
    toggle.setAttribute('aria-pressed', String(playing));
    const label = toggle.querySelector('.collection__toggle-label');
    if (label) label.textContent = playing ? 'Pause' : 'Play';
    toggle.setAttribute('aria-label', `${playing ? 'Pause' : 'Play'} ${item.title}`);
  };
  video.addEventListener('play', () => syncButton(true));
  video.addEventListener('pause', () => syncButton(false));
  video.addEventListener('ended', () => syncButton(false));

  media.append(video, toggle);
  frame.appendChild(media);

  const head = el('div', 'collection__head');
  const title = el('h3', 'collection__title');
  title.textContent = item.title;
  const meta = el('p', 'collection__meta');
  const mark = el('span', 'mark');
  mark.setAttribute('aria-hidden', 'true');
  meta.append(mark, document.createTextNode(`${item.duration} · ${item.format.aspect} · ${item.stack}`));
  head.append(title, meta);

  const description = el('p', 'collection__description');
  description.textContent = item.description;

  const actions = el('div', 'collection__actions');
  const remix = el<HTMLButtonElement>('button', 'btn btn--primary btn--sm');
  remix.type = 'button';
  remix.setAttribute('data-collection-remix', '');
  remix.textContent = 'Remix';
  remix.setAttribute('aria-label', `Remix ${item.title}: open it in the editor with its prompt`);

  const customize = el<HTMLButtonElement>('button', 'btn btn--ghost btn--sm');
  customize.type = 'button';
  customize.setAttribute('data-collection-customize', '');
  customize.textContent = 'Customize';
  customize.setAttribute('aria-label', `Customize prompt for ${item.title} in browser`);

  const copy = el<HTMLButtonElement>('button', 'btn btn--quiet btn--sm');
  copy.type = 'button';
  copy.setAttribute('data-collection-copy', '');
  copy.textContent = 'Copy prompt';
  copy.setAttribute('aria-label', `Copy the prompt for ${item.title}`);
  actions.append(remix, customize, copy);

  card.append(frame, head);

  if (item.pain && item.fix) {
    const pf = el('div', 'collection__painfix');
    const pLine = el('p', 'collection__pain');
    const pTag = el('span', 'collection__pain-tag');
    pTag.textContent = 'PAIN';
    pLine.append(pTag, document.createTextNode(item.pain));

    const fLine = el('p', 'collection__fix');
    const fTag = el('span', 'collection__fix-tag');
    fTag.textContent = 'FIX';
    fLine.append(fTag, document.createTextNode(item.fix));

    pf.append(pLine, fLine);
    card.appendChild(pf);
  }

  card.append(description, actions);
  return card;
}

/* ──────────────────────── browser-native customizer ────────────────── */

function createCustomizerModal(): {
  open: (item: ShowcaseItem) => void;
} {
  const modal = el('div', 'mm-customizer');
  modal.hidden = true;
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-label', 'Customize motion prompt');

  const panel = el('div', 'mm-customizer__panel');
  const head = el('div', 'mm-customizer__head');
  const title = el('h3', 'mm-customizer__title');
  const closeBtn = el<HTMLButtonElement>('button', 'btn btn--ghost btn--sm');
  closeBtn.type = 'button';
  closeBtn.textContent = 'Close';
  head.append(title, closeBtn);

  const body = el('div', 'mm-customizer__body');
  const videoWrap = el('div', 'mm-customizer__video-wrap');
  const previewVideo = document.createElement('video');
  previewVideo.className = 'mm-customizer__video';
  previewVideo.muted = true;
  previewVideo.loop = true;
  previewVideo.playsInline = true;
  previewVideo.controls = true;
  videoWrap.appendChild(previewVideo);

  const fields = el('div', 'mm-customizer__fields');

  const brandField = el('label', 'mm-customizer__field');
  brandField.innerHTML = '<span>Business / Brand name</span><input type="text" placeholder="e.g. Harbor Roasters" data-cust-brand />';

  const offerField = el('label', 'mm-customizer__field');
  offerField.innerHTML = '<span>Pain point &amp; offer to highlight</span><input type="text" placeholder="e.g. Stop losing mobile leads — launch in 48h" data-cust-offer />';

  const row = el('div', 'mm-customizer__row');
  const aspectField = el('label', 'mm-customizer__field');
  aspectField.innerHTML =
    '<span>Aspect ratio</span><select data-cust-aspect><option value="16:9 (1920x1080)">16:9 (1920×1080)</option><option value="9:16 (1080x1920)">9:16 (1080×1920)</option><option value="1:1 (1080x1080)">1:1 (1080×1080)</option></select>';
  const durationField = el('label', 'mm-customizer__field');
  durationField.innerHTML =
    '<span>Length</span><select data-cust-duration><option value="5s">5 seconds</option><option value="6s" selected>6 seconds</option><option value="10s">10 seconds</option><option value="15s">15 seconds</option></select>';
  row.append(aspectField, durationField);

  const outField = el('label', 'mm-customizer__field');
  outField.innerHTML = '<span>Agent-ready prompt (Claude, ChatGPT, Codex, Cursor)</span><textarea readonly data-cust-output></textarea>';

  const actions = el('div', 'mm-customizer__actions');
  const copyOut = el<HTMLButtonElement>('button', 'btn btn--primary btn--sm');
  copyOut.type = 'button';
  copyOut.textContent = 'Copy customized prompt';
  const sendToEditor = el<HTMLButtonElement>('button', 'btn btn--ghost btn--sm');
  sendToEditor.type = 'button';
  sendToEditor.textContent = 'Open in Studio Editor';
  actions.append(copyOut, sendToEditor);

  fields.append(brandField, offerField, row, outField, actions);
  body.append(videoWrap, fields);
  panel.append(head, body);
  modal.appendChild(panel);
  document.body.appendChild(modal);

  let activeItem: ShowcaseItem | null = null;
  const brandInput = modal.querySelector<HTMLInputElement>('[data-cust-brand]')!;
  const offerInput = modal.querySelector<HTMLInputElement>('[data-cust-offer]')!;
  const aspectSelect = modal.querySelector<HTMLSelectElement>('[data-cust-aspect]')!;
  const durationSelect = modal.querySelector<HTMLSelectElement>('[data-cust-duration]')!;
  const outputArea = modal.querySelector<HTMLTextAreaElement>('[data-cust-output]')!;

  const rebuildPrompt = (): void => {
    if (!activeItem) return;
    const parts = [activeItem.prompt.trim()];
    const brand = brandInput.value.trim();
    const offer = offerInput.value.trim();
    if (brand) parts.push(`Brand: ${brand}.`);
    if (offer) parts.push(`Core message: ${offer}.`);
    parts.push(`Format: ${aspectSelect.value}, duration ${durationSelect.value}. Render with HyperFrames and FFmpeg using Motion Master tokens.`);
    outputArea.value = parts.join('\n\n');
  };

  for (const input of [brandInput, offerInput, aspectSelect, durationSelect]) {
    input.addEventListener('input', rebuildPrompt);
    input.addEventListener('change', rebuildPrompt);
  }

  const close = (): void => {
    previewVideo.pause();
    modal.hidden = true;
  };

  closeBtn.addEventListener('click', close);
  modal.addEventListener('click', (event) => {
    if (event.target === modal) close();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !modal.hidden) close();
  });

  copyOut.addEventListener('click', () => {
    void copyText(outputArea.value).then((ok) => {
      copyOut.textContent = ok ? 'Copied to clipboard' : 'Copy failed';
      announce(ok ? 'Customized prompt copied.' : 'Could not copy prompt.');
      setTimeout(() => {
        copyOut.textContent = 'Copy customized prompt';
      }, 1800);
    });
  });

  sendToEditor.addEventListener('click', () => {
    if (!activeItem) return;
    const brief = outputArea.value;
    const customTitle = brandInput.value.trim() ? `${brandInput.value.trim()} — ${activeItem.title}` : activeItem.title;
    close();
    document.dispatchEvent(
      new CustomEvent('motion-master:remix', {
        detail: { title: customTitle, brief, style: activeItem.id },
        bubbles: true,
      }),
    );
  });

  return {
    open(item: ShowcaseItem) {
      activeItem = item;
      title.textContent = `Customize — ${item.title}`;
      previewVideo.src = preferredVideoSrc(item.src);
      previewVideo.poster = item.poster;
      brandInput.value = '';
      offerInput.value = item.fix || '';
      if (item.format.aspect === '9:16') aspectSelect.value = '9:16 (1080x1920)';
      else if (item.format.aspect === '1:1') aspectSelect.value = '1:1 (1080x1080)';
      else aspectSelect.value = '16:9 (1920x1080)';
      rebuildPrompt();
      modal.hidden = false;
      if (!prefersReducedMotion()) void previewVideo.play().catch(() => undefined);
      brandInput.focus();
    },
  };
}

/* ──────────────────────────── the recipes ──────────────────────────── */

function styleRow(style: ShowcaseStyle): HTMLElement {
  const row = el('article', 'collection__style');
  row.dataset.style = style.id;
  const head = el('div', 'collection__style-head');
  const name = el('h4', 'collection__style-name');
  name.textContent = style.name;
  const chip = el('span', `collection__chip collection__chip--${style.status}`);
  chip.textContent = style.status === 'rendered' ? 'Rendered' : 'Recipe';
  head.append(name, chip);

  const description = el('p', 'collection__style-description');
  description.textContent = style.description || 'Direction recipe vendored in the Motion Master catalogue.';

  const use = el('p', 'collection__style-use');
  use.textContent = style.useFor || '';

  row.append(head, description, use);

  if (style.status === 'rendered' && style.film) {
    const jump = el<HTMLButtonElement>('button', 'btn btn--quiet btn--sm');
    jump.type = 'button';
    jump.setAttribute('data-collection-jump', style.id);
    jump.textContent = 'See the film';
    const actions = el('div', 'collection__style-actions');
    actions.appendChild(jump);
    row.appendChild(actions);
  }
  return row;
}

/* ───────────────────────────── the module ──────────────────────────── */

export function initShowcase(): void {
  const grid = document.querySelector<HTMLElement>('[data-collection-grid]');
  const styleGrid = document.querySelector<HTMLElement>('[data-collection-styles]');
  const filterRow = document.querySelector<HTMLElement>('[data-collection-filters]');
  const search = document.querySelector<HTMLInputElement>('[data-collection-search]');
  const count = document.querySelector<HTMLElement>('[data-collection-count]');
  if (!grid || !styleGrid) return;

  void fetch('/showcase.json', { cache: 'no-store' })
    .then((response) => (response.ok ? response.json() : Promise.reject(new Error(String(response.status)))))
    .then((payload: ShowcaseData) => {
      data = payload;
      build(grid, styleGrid, filterRow, search, count);
    })
    .catch(() => {
      const note = document.createElement('p');
      note.className = 'collection__count';
      note.textContent = 'The collection could not be loaded.';
      grid.replaceChildren(note);
    });
}

function build(
  grid: HTMLElement,
  styleGrid: HTMLElement,
  filterRow: HTMLElement | null,
  search: HTMLInputElement | null,
  count: HTMLElement | null,
): void {
  const customizer = createCustomizerModal();

  for (const item of data.items) grid.appendChild(filmCard(item));
  for (const style of data.styles) styleGrid.appendChild(styleRow(style));

  if (count) {
    count.textContent = `${data.counts.items} real films · ${data.counts.styles} style directions`;
  }

  if (filterRow) {
    const all = el<HTMLButtonElement>('button', 'collection__filter collection__filter--on');
    all.type = 'button';
    all.setAttribute('data-collection-filter', '');
    all.textContent = 'Everything';
    filterRow.appendChild(all);

    if (data.items.some((i) => Boolean(i.pain))) {
      const painBtn = el<HTMLButtonElement>('button', 'collection__filter');
      painBtn.type = 'button';
      painBtn.setAttribute('data-collection-filter', 'pain-solutions');
      painBtn.textContent = 'Pain-Point Solutions';
      filterRow.appendChild(painBtn);
    }

    for (const family of data.families) {
      const button = el<HTMLButtonElement>('button', 'collection__filter');
      button.type = 'button';
      button.setAttribute('data-collection-filter', family.id);
      button.textContent = family.title;
      filterRow.appendChild(button);
    }

    filterRow.addEventListener('click', (event) => {
      const target = (event.target as HTMLElement).closest<HTMLElement>('[data-collection-filter]');
      if (!target) return;
      const family = target.getAttribute('data-collection-filter') ?? '';
      for (const button of qsa<HTMLElement>('[data-collection-filter]', filterRow)) {
        button.classList.toggle('collection__filter--on', button === target);
      }
      let shown = 0;
      for (const card of qsa<HTMLElement>('.collection__card', grid)) {
        const match =
          !family ||
          (family === 'pain-solutions' ? card.dataset.pain === '1' : card.dataset.family === family);
        card.hidden = !match;
        if (match) shown += 1;
      }
      announce(`${shown} films shown.`);
    });
  }

  if (search) {
    search.addEventListener('input', () => {
      const term = search.value.trim().toLowerCase();
      let shown = 0;
      for (const row of qsa<HTMLElement>('.collection__style', styleGrid)) {
        const haystack = (row.textContent ?? '').toLowerCase();
        const match = !term || haystack.includes(term);
        row.hidden = !match;
        if (match) shown += 1;
      }
      announce(`${shown} styles shown.`);
    });
  }

  grid.addEventListener('click', (event) => {
    const target = event.target as HTMLElement;

    const toggle = target.closest<HTMLElement>('[data-collection-toggle]');
    const clickedVideo = target.closest<HTMLVideoElement>('video[data-collection-video]');
    if (toggle || clickedVideo) {
      const media = (toggle ?? clickedVideo)?.closest<HTMLElement>('.collection__media');
      const video = media?.querySelector<HTMLVideoElement>('video');
      if (!video) return;
      if (!video.paused) {
        video.dataset.userPaused = '1';
        video.pause();
      } else {
        delete video.dataset.userPaused;
        video.muted = true;
        if (video.readyState === 0) video.load();
        void video.play().catch(() => {
          video.controls = true;
        });
      }
      return;
    }

    const copy = target.closest<HTMLElement>('[data-collection-copy]');
    if (copy) {
      const card = copy.closest<HTMLElement>('.collection__card');
      const id = card?.dataset.style;
      const item = data.items.find((entry) => entry.id === id);
      if (!item) return;
      void copyText(item.prompt).then((ok) => {
        announce(ok ? 'The prompt is on the clipboard.' : 'The clipboard did not take it.');
        copy.textContent = ok ? 'Copied' : 'Copy prompt';
      });
      return;
    }

    const customize = target.closest<HTMLElement>('[data-collection-customize]');
    if (customize) {
      const card = customize.closest<HTMLElement>('.collection__card');
      const id = card?.dataset.style;
      const item = data.items.find((entry) => entry.id === id);
      if (!item) return;
      customizer.open(item);
      return;
    }

    const remix = target.closest<HTMLElement>('[data-collection-remix]');
    if (remix) {
      const card = remix.closest<HTMLElement>('.collection__card');
      const id = card?.dataset.style;
      const item = data.items.find((entry) => entry.id === id);
      if (!item) return;
      document.dispatchEvent(
        new CustomEvent('motion-master:remix', {
          detail: { title: item.title, brief: item.prompt, style: item.id },
          bubbles: true,
        }),
      );
      announce(`${item.title} is open in the editor.`);
      return;
    }
  });

  styleGrid.addEventListener('click', (event) => {
    const jump = (event.target as HTMLElement).closest<HTMLElement>('[data-collection-jump]');
    if (!jump) return;
    const id = jump.getAttribute('data-collection-jump') ?? '';
    const card = grid.querySelector<HTMLElement>(`.collection__card[data-style="${CSS.escape(id)}"]`);
    card?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'center' });
    const video = card?.querySelector<HTMLVideoElement>('video');
    if (video) void video.play().catch(() => undefined);
  });

  if ('IntersectionObserver' in window && !prefersReducedMotion()) {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const video = entry.target as HTMLVideoElement;
          if (entry.isIntersecting) {
            if (!video.dataset.userPaused) void video.play().catch(() => undefined);
          } else {
            video.pause();
          }
        }
      },
      { rootMargin: '120px 0px' },
    );
    for (const video of qsa<HTMLVideoElement>('video[data-collection-video]')) observer.observe(video);
  }
}
