import { describe, it, expect, afterEach, vi } from 'vitest';
import { MemoryRouter, Route, createMemoryHistory } from '@solidjs/router';
import { render, cleanup, fireEvent, screen, waitFor } from '@solidjs/testing-library';
import AiActions from '../../src/app/AiActions';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('AiActions', () => {
  it("offers a place's page as Markdown, since a place has no twin", async () => {
    const history = createMemoryHistory();
    history.set({ value: '/native/transport/usb-identity' });
    const r = render(() => (
      <MemoryRouter history={history}>
        <Route path="/native/transport/:place?" component={AiActions} />
      </MemoryRouter>
    ));
    await waitFor(() => expect(r.container.querySelector('button[aria-label="Use this page with AI"]')).not.toBeNull());
    fireEvent.click(r.container.querySelector('button[aria-label="Use this page with AI"]')!);
    await waitFor(() => expect(document.querySelector('a.ai-actions__item[href$=".md"]')).not.toBeNull());
    expect(document.querySelector('a.ai-actions__item[href$=".md"]')!.getAttribute('href')).toBe('/native/transport.md');
  });

  it('says when the page was not copied', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('gone', { status: 404 })));
    const history = createMemoryHistory();
    history.set({ value: '/ai' });
    const r = render(() => (
      <MemoryRouter history={history}>
        <Route path="/ai" component={AiActions} />
      </MemoryRouter>
    ));
    fireEvent.click(await r.findByLabelText('Use this page with AI'));
    fireEvent.click(await screen.findByText('Copy as Markdown'));
    await screen.findByText('Not copied');
  });

  it('opens the menu on the screen when its button sits at the left edge', async () => {
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(190);
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(20, 150, 30, 30));
    const history = createMemoryHistory();
    history.set({ value: '/ai' });
    const r = render(() => (
      <MemoryRouter history={history}>
        <Route path="/ai" component={AiActions} />
      </MemoryRouter>
    ));
    fireEvent.click(await r.findByLabelText('Use this page with AI'));
    await waitFor(() => expect(document.querySelector<HTMLElement>('.ai-actions__menu')!.style.left).toBe('8px'));
  });
});
