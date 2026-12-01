/**
 * The collection — the house's real films, on the page, with a way to remix
 * them.
 *
 * The page used to describe its examples. That is the thing this replaces:
 * a paragraph of adjectives is not an example. So the collection shows
 * **films** — real files this repository rendered — and beside each one, a
 * plain sentence saying what the film does.
 *
 * Two blocks:
 *
 *   - **The films.** Every card is a real MP4 with a real poster. The
 *     family filter narrows them. `Remix` opens the project editor with the
 *     film's title and its prompt already in the form, so the next thing a
 *     visitor does is make their own version.
 *   - **The recipes.** 104 style directions vendored from openmotion. A
 *     recipe is a palette, a type treatment, a beat structure and a list of
 *     what to avoid — it is *not* a film, and the page says so. The ones the
 *     house has rendered link to their film.
 *
 * The films play only when they are on screen. A page that decodes six
 * videos nobody is looking at is a page that eats someone's battery.
 */
import { copyText, prefersReducedMotion, qsa } from '../lib/dom';

interface ShowcaseItem {
  id: string;
  title: string;
  family: string;
  description: string;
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

  const frame = el('div', 'collection__frame');
  const media = el('div', 'collection__media');
  const video = document.createElement('video');
  video.className = 'collection__video';
  video.muted = true;
  video.loop = true;
  video.playsInline = true;
  video.preload = 'none';
  video.setAttribute('data-collection-video', '');
  video.setAttribute('aria-label', `${item.title}. ${item.description}`);
  if (item.poster) video.poster = item.poster;
  /* The source goes on the video itself, the way every other film on the
     page does it. A nested <source> is valid HTML, but it leaves the
     video's own src empty, and the house's own checks ask the video where
     its film is. */
  video.src = item.src;
  video.setAttribute('type', 'video/mp4');

  const toggle = el<HTMLButtonElement>('button', 'collection__toggle');
  toggle.type = 'button';
  toggle.setAttribute('data-collection-toggle', '');
  toggle.setAttribute('aria-pressed', 'false');
  toggle.setAttribute('aria-label', `Play ${item.title}`);
  toggle.innerHTML = '<span class="collection__toggle-label">Play</span>';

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
  const copy = el<HTMLButtonElement>('button', 'btn btn--quiet btn--sm');
  copy.type = 'button';
  copy.setAttribute('data-collection-copy', '');
  copy.textContent = 'Copy prompt';
  copy.setAttribute('aria-label', `Copy the prompt for ${item.title}`);
  actions.append(remix, copy);

  card.append(frame, head, description, actions);
  return card;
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
  description.textContent = style.description;

  const use = el('p', 'collection__style-use');
  use.textContent = style.useFor;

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

  /*
   * The index is fetched, not bundled: a hundred and four recipes in the
   * JavaScript is a hundred and four recipes of download for every visitor
   * who came for the films.
   */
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

  /* The films. */
  for (const item of data.items) grid.appendChild(filmCard(item));

  /* The recipes. */
  for (const style of data.styles) styleGrid.appendChild(styleRow(style));

  if (count) {
    count.textContent = `${data.counts.items} films · ${data.counts.styles} styles`;
  }

  /* Filters: family, then the recipe search. */
  if (filterRow) {
    const all = el<HTMLButtonElement>('button', 'collection__filter collection__filter--on');
    all.type = 'button';
    all.setAttribute('data-collection-filter', '');
    all.textContent = 'Everything';
    filterRow.appendChild(all);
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
        const match = !family || card.dataset.family === family;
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

  /* Play and pause. The films only move when they are on screen. */
  grid.addEventListener('click', (event) => {
    const target = event.target as HTMLElement;

    const toggle = target.closest<HTMLElement>('[data-collection-toggle]');
    if (toggle) {
      const video = toggle.parentElement?.querySelector<HTMLVideoElement>('video');
      if (!video) return;
      const playing = !video.paused;
      if (playing) video.pause();
      else void video.play().catch(() => undefined);
      toggle.setAttribute('aria-pressed', String(!playing));
      const label = toggle.querySelector('.collection__toggle-label');
      if (label) label.textContent = playing ? 'Play' : 'Pause';
      toggle.setAttribute('aria-label', `${playing ? 'Play' : 'Pause'} this film`);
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

    const remix = target.closest<HTMLElement>('[data-collection-remix]');
    if (remix) {
      const card = remix.closest<HTMLElement>('.collection__card');
      const id = card?.dataset.style;
      const item = data.items.find((entry) => entry.id === id);
      if (!item) return;
      /*
       * The remix is not a link to a template — it is the editor, open with
       * this film's title and its prompt already in the form. The next thing
       * the visitor does is make their own version of it.
       */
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

  /* Play what is on screen; pause what is not. */
  if ('IntersectionObserver' in window && !prefersReducedMotion()) {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const video = entry.target as HTMLVideoElement;
          if (entry.isIntersecting) void video.play().catch(() => undefined);
          else video.pause();
        }
      },
      { rootMargin: '120px 0px' },
    );
    for (const video of qsa<HTMLVideoElement>('video[data-collection-video]')) observer.observe(video);
  }
}
