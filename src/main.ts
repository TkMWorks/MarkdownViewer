import './styles.css';
import sample from './sample.md?raw';
import { renderMarkdown, type TocItem } from './render';
import { applyMode, currentMode, dayThemeName, type Mode } from './theme';

const $ = <T extends HTMLElement>(id: string): T => {
  const el = document.getElementById(id);
  if (!el) throw new Error(`missing #${id}`);
  return el as T;
};

const source = $<HTMLTextAreaElement>('source');
const preview = $('preview');
const toc = $('toc');
const stats = $('stats');
const workspace = $('workspace');
const themeSelect = $<HTMLSelectElement>('theme');
const fileInput = $<HTMLInputElement>('file');
const drop = $('drop');
const DRAFT = 'mdv-draft';
const MAX_BYTES = 5 * 1024 * 1024;

function loadDraft(): string | null {
  try {
    return localStorage.getItem(DRAFT);
  } catch {
    return null;
  }
}
function saveDraft(text: string): void {
  try {
    localStorage.setItem(DRAFT, text);
  } catch {
    /* storage blocked or full: the text stays on the page only */
  }
}

function drawToc(items: TocItem[]): void {
  toc.replaceChildren();
  if (items.length < 3) {
    toc.hidden = true;
    return;
  }
  const title = document.createElement('p');
  title.className = 'toc-title';
  title.textContent = 'On this page';
  const ul = document.createElement('ul');
  for (const it of items) {
    const li = document.createElement('li');
    li.className = `l${it.level}`;
    const a = document.createElement('a');
    a.href = `#${it.id}`;
    a.textContent = it.text;
    li.appendChild(a);
    ul.appendChild(li);
  }
  toc.append(title, ul);
  toc.hidden = false;
}

function addCopyButtons(): void {
  preview.querySelectorAll('pre').forEach((pre) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'copy';
    btn.textContent = 'Copy';
    btn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(pre.querySelector('code')?.textContent ?? '');
        btn.textContent = 'Copied';
      } catch {
        btn.textContent = 'Press Ctrl+C';
      }
      setTimeout(() => (btn.textContent = 'Copy'), 1500);
    });
    pre.appendChild(btn);
  });
}

let timer: number | undefined;
function render(): void {
  const text = source.value;
  const { html, toc: items, words } = renderMarkdown(text);
  preview.innerHTML = html; // sanitized in renderMarkdown
  drawToc(items);
  addCopyButtons();
  const mins = Math.max(1, Math.round(words / 220));
  stats.textContent = words ? `${words.toLocaleString()} words · ${mins} min read` : '';
}
function schedule(): void {
  window.clearTimeout(timer);
  timer = window.setTimeout(() => {
    render();
    saveDraft(source.value);
  }, 120);
}

function setText(text: string): void {
  source.value = text;
  render();
  saveDraft(text);
}

async function openFile(file: File): Promise<void> {
  if (file.size > MAX_BYTES) {
    stats.textContent = 'That file is over 5 MB: too large to open here.';
    return;
  }
  setText(await file.text());
  preview.scrollIntoView({ block: 'start' });
}

// Light/Dark, on top of the platform's daily theme
themeSelect.value = currentMode();
themeSelect.addEventListener('change', () => applyMode(themeSelect.value as Mode));
const day = dayThemeName();
if (day && !document.documentElement.hasAttribute('data-fallback')) {
  const el = $('day');
  el.textContent = `Today: ${day}`;
  el.hidden = false;
}

// View mode
document.querySelectorAll<HTMLButtonElement>('[data-view]').forEach((b) =>
  b.addEventListener('click', () => {
    workspace.dataset.view = b.dataset.view;
    document
      .querySelectorAll<HTMLButtonElement>('[data-view]')
      .forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
  }),
);

// Open / clear / drop
$('open').addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', () => {
  const f = fileInput.files?.[0];
  if (f) void openFile(f);
  fileInput.value = '';
});
$('clear').addEventListener('click', () => {
  setText('');
  source.focus();
});

let depth = 0;
const hasFiles = (e: DragEvent): boolean => Array.from(e.dataTransfer?.types ?? []).includes('Files');
window.addEventListener('dragenter', (e) => {
  if (!hasFiles(e)) return;
  depth++;
  drop.hidden = false;
});
window.addEventListener('dragleave', () => {
  depth = Math.max(0, depth - 1);
  if (!depth) drop.hidden = true;
});
window.addEventListener('dragover', (e) => {
  if (hasFiles(e)) e.preventDefault();
});
window.addEventListener('drop', (e) => {
  if (!hasFiles(e)) return;
  e.preventDefault();
  depth = 0;
  drop.hidden = true;
  const f = e.dataTransfer?.files[0];
  if (f) void openFile(f);
});

// In-page anchors (table of contents and [x](#y) links) scroll without touching the URL
document.addEventListener('click', (e) => {
  const a = (e.target as HTMLElement).closest('a[href^="#"]');
  if (!a) return;
  const id = decodeURIComponent(a.getAttribute('href')!.slice(1));
  const target = id ? document.getElementById(id) : null;
  if (target && preview.contains(target)) {
    e.preventDefault();
    target.scrollIntoView({ block: 'start' });
  }
});

source.addEventListener('input', schedule);
setText(loadDraft() ?? sample);
