import { createEffect, createSignal, onCleanup, Show } from 'solid-js';
import { Portal } from 'solid-js/web';
import { useLocation, useNavigate } from '@solidjs/router';
import { BsStars } from 'solid-icons/bs';
import { Button } from '../components/inputs/Button';
import { copyText } from './shell/CopyLink';
import { pagePath } from './routes';

const SITE = 'https://medius.k4tech.net';

// Titlebar AI menu, on doc routes only (the ones with a prerendered .md twin).
// Portaled to <body> so the titlebar's overflow:hidden cannot clip it.
export default function AiActions() {
  const location = useLocation();
  const navigate = useNavigate();
  const isDoc = () => /^\/(native|library|bindings|ai)(\/|$)/.test(location.pathname);
  // The page's Markdown twin (a place on a page has none, so it takes the page's).
  const mdPath = () => pagePath(location.pathname.replace(/\/+$/, '') || '/') + '.md';
  const mdUrl = () => SITE + mdPath();

  const [open, setOpen] = createSignal(false);
  const [copied, setCopied] = createSignal<'Copied' | 'Not copied' | null>(null);
  const [pos, setPos] = createSignal({ top: 0, left: 0 });
  let triggerRef: HTMLSpanElement | undefined;
  let menuRef: HTMLDivElement | undefined;
  let copyTimer: ReturnType<typeof setTimeout> | undefined;

  const place = () => {
    if (!triggerRef || !menuRef) return;
    const r = triggerRef.getBoundingClientRect();
    // Under the button, their right edges in line, unless that runs off the screen's left (a phone).
    setPos({ top: Math.round(r.bottom + 6), left: Math.round(Math.max(8, r.right - menuRef.offsetWidth)) });
  };
  const toggle = () => {
    setOpen(!open());
    if (open()) place();
  };
  const close = () => setOpen(false);

  const onDocPointer = (e: PointerEvent) => {
    if (!open()) return;
    const t = e.target as Node;
    if (triggerRef?.contains(t) || menuRef?.contains(t)) return;
    close();
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') close();
  };
  // The menu is fixed where it opened. Once the page scrolls, the menu no longer sits under its button.
  const onScroll = () => open() && close();
  document.addEventListener('pointerdown', onDocPointer);
  document.addEventListener('keydown', onKey);
  window.addEventListener('scroll', onScroll, { passive: true });
  onCleanup(() => {
    document.removeEventListener('pointerdown', onDocPointer);
    document.removeEventListener('keydown', onKey);
    window.removeEventListener('scroll', onScroll);
    clearTimeout(copyTimer);
  });

  // Close on route change.
  createEffect(() => {
    location.pathname;
    close();
  });

  const copyMarkdown = async () => {
    const text = await fetch(mdPath()).then((res) => (res.ok ? res.text() : null)).catch(() => null);
    setCopied(text !== null && (await copyText(text)) ? 'Copied' : 'Not copied');
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => setCopied(null), 1500);
  };

  const prompt = () =>
    `Read the Medius docs page at ${mdUrl()} and help me use it. ` +
    `Docs index: ${SITE}/llms.txt. MCP server: ${SITE}/mcp.`;

  return (
    <Show when={isDoc()}>
      <span class="ai-actions" ref={triggerRef}>
        <Button
          variant="subtle"
          size="compact"
          icon={BsStars}
          onClick={toggle}
          aria-label="Use this page with AI"
        />
        <Show when={open()}>
          <Portal>
            <div
              class="ai-actions__menu"
              role="menu"
              ref={menuRef}
              style={{ top: `${pos().top}px`, left: `${pos().left}px` }}
            >
              <button
                type="button"
                class="ai-actions__item"
                onClick={() => {
                  close();
                  navigate('/ai');
                }}
              >
                About AI access
              </button>
              <div class="ai-actions__sep" role="separator" />
              <button type="button" class="ai-actions__item" onClick={copyMarkdown}>
                {copied() ?? 'Copy as Markdown'}
              </button>
              <a class="ai-actions__item" href={mdPath()} target="_blank" rel="noreferrer" onClick={close}>
                View as Markdown
              </a>
              <a
                class="ai-actions__item"
                href={`https://chatgpt.com/?q=${encodeURIComponent(prompt())}`}
                target="_blank"
                rel="noreferrer"
                onClick={close}
              >
                Open in ChatGPT
              </a>
              <a
                class="ai-actions__item"
                href={`https://claude.ai/new?q=${encodeURIComponent(prompt())}`}
                target="_blank"
                rel="noreferrer"
                onClick={close}
              >
                Open in Claude
              </a>
            </div>
          </Portal>
        </Show>
      </span>
    </Show>
  );
}
