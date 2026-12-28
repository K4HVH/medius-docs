import { describe, it, expect, vi, beforeAll, beforeEach, afterEach, onTestFinished } from 'vitest';
import { render, cleanup, fireEvent, waitFor } from '@solidjs/testing-library';
import { PageHeader } from '../../src/app/shell/PageHeader';
import { createSignal, For } from 'solid-js';
import { A, MemoryRouter, Route, createMemoryHistory } from '@solidjs/router';
import DocsLayout from '../../src/app/pages/DocsLayout';
import { SiteNav } from '../../src/app/shell/SiteNav';
import { useScrollPlace } from '../../src/app/shell/scrollPlace';

const Chrome = (p: { running: () => boolean }) => {
  useScrollPlace();
  return <SiteNav disabled={p.running()} />;
};
import { BoxesContext, NativeFlashContext, type Boxes, type BoxSession, type NativeFlash } from '../../src/app/pages/dashboard/context';
import { PROTO_VER } from '../../src/dashboard/protocol';

beforeAll(() => {
  window.matchMedia ??= ((q: string) => ({
    matches: false,
    media: q,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
  })) as unknown as typeof window.matchMedia;
  Element.prototype.scrollTo ??= () => {};
  Element.prototype.scrollIntoView ??= () => {};
});

const world = (opts: { supported?: boolean; kind?: 'medius' | 'other' | null } = {}) => {
  const [running, setRunning] = createSignal(false);
  // What the selection is: a Medius box by default, the box Desk below.
  const [kind, setKind] = createSignal<'medius' | 'other' | null>(opts.kind === undefined ? 'medius' : opts.kind);
  const [status, setStatus] = createSignal('connected');
  const session = {
    name: () => 'Desk',
    status,
    present: () => true,
    checking: () => false,
    held: () => true,
    probe: () => null,
    version: () => ({ protoVer: PROTO_VER, fwMajor: 3, fwMinor: 4, fwPatch: 4, mac: [], name: 'Desk' }),
    updateOnly: () => false,
    updateProgress: () => null,
    identifying: () => false,
    identify: async () => {},
  } as unknown as BoxSession;
  const start = vi.fn();
  const select = vi.fn();
  const boxes = {
    supported: opts.supported ?? true,
    secure: true,
    start,
    entries: () => [{ key: 'a', session }],
    selected: () => ({ key: 'a', session }),
    selectedKind: kind,
    select,
    add: async () => ({ ok: false, verdict: { kind: 'no-port' } }),
    anyUpdating: () => status() === 'flashing',
    icon: () => 'box',
    setIcon: () => {},
  } as unknown as Boxes;
  const native = { running, progress: () => null, error: () => null, flash: async () => true, clear: () => {} } as unknown as NativeFlash;
  return { boxes, native, setRunning, setStatus, setKind, start, select };
};

const Sections = () => (
  <>
    <section class="doc-section" id="transport" data-search-target><h2 class="doc-h2">Transport</h2><p>opening</p></section>
    <section class="doc-section" id="intro"><h2 class="doc-h2">Intro</h2><p>first <A href="/native/transport/later">later</A> <a href="#frames">frames</a></p></section>
    <section class="doc-section" id="frames" data-search-target><h2 class="doc-h2">Frames</h2><p>target</p></section>
    <section class="doc-section" id="later" data-search-target><h2 class="doc-h2">Later</h2><p>below</p></section>
    <section class="doc-section" id="list"><h2 class="doc-h2">List</h2><div class="table-scroll"><table><tbody><tr><td>a</td></tr><tr id="row-b" data-search-target data-search-title="Row B"><td>b</td></tr></tbody></table></div></section>
  </>
);

// A table whose rows arrive with a fetch, after the page is in.
// Rows that arrive with a fetch, after the page is in, and are drawn again when a second one lands.
const Late = () => {
  const [rows, setRows] = createSignal(0);
  setTimeout(() => setRows(1), 60);
  setTimeout(() => setRows(2), 160);
  return (
    <section class="doc-section" id="devices">
      <h2 class="doc-h2">Devices</h2>
      <table>
        <tbody>
          <For each={rows() ? [rows()] : []}>{(n) => <tr id="device-g502" data-draw={n}><td>G502</td></tr>}</For>
        </tbody>
      </table>
    </section>
  );
};

const mount = (path: string, w = world()) => {
  const history = createMemoryHistory();
  history.set({ value: path });
  // The bar over every page belongs to the app's root, as in App.tsx.
  const r = render(() => (
    <MemoryRouter
      history={history}
      root={(p) => (
        <NativeFlashContext.Provider value={w.native}>
          <BoxesContext.Provider value={w.boxes}>
            <Chrome running={w.native.running} />
            {p.children}
          </BoxesContext.Provider>
        </NativeFlashContext.Provider>
      )}
    >
      <Route path="/" component={DocsLayout}>
        <Route path="/native" component={() => <p>native</p>} />
        <Route path="/native/transport/:place?" component={Sections} />
        <Route
          path="/native/commands/inject"
          component={() => (
            <>
              <PageHeader />
              <p>inject page</p>
            </>
          )}
        />
        <Route path="/native/quickstart" component={() => <pre><code class="language-rust">{'fn main() { let x = 1; }'}</code></pre>} />
        <Route path="/guide/compatibility/:place?" component={Late} />
        <Route path="/guide/help/:place?" component={Sections} />
        <Route path="/dashboard" component={() => <p>device page</p>} />
        <Route path="/dashboard/setup" component={() => <p>setup page</p>} />
        <Route path="/dashboard/changelog" component={() => <p>changelog page</p>} />
        <Route path="/dashboard/update" component={() => <p>update page</p>} />
        <Route path="/dashboard/flash" component={() => <p>flash page</p>} />
        <Route path="/dashboard/control/:place?" component={() => <p>control page</p>} />
        <Route path="*" component={() => <p>other page</p>} />
      </Route>
    </MemoryRouter>
  ));
  return { ...r, history, ...w };
};

afterEach(cleanup);

// The search index the tests serve; the loader keeps the first one fetched for the whole file.
const INDEX = { version: 1, built: 'now', entries: [{ path: '/native/commands/inject', title: 'INJECT', kind: 'page', section: 'Native API', crumb: 'Commands', text: '' }] };

const row = (r: ReturnType<typeof render>) =>
  [...r.container.querySelectorAll('button.tabs__tab')].find((b) => /Desk/.test(b.textContent ?? '')) as HTMLElement;

const bar = (r: ReturnType<typeof render>) => r.container.querySelector('button.docbar')!.textContent ?? '';

describe('DocsLayout and the boxes', () => {
  it('fetches the search index when a reader points at search, never for every page view, a Ctrl press or a focus', async () => {
    const fetches = vi.fn(async () => new Response(JSON.stringify(INDEX), { status: 200 }));
    vi.stubGlobal('fetch', fetches);
    onTestFinished(() => {
      vi.unstubAllGlobals();
    });
    vi.stubGlobal('requestIdleCallback', (f: () => void) => (setTimeout(f, 0), 1));
    vi.useFakeTimers({ shouldAdvanceTime: true });
    onTestFinished(() => {
      vi.useRealTimers();
    });
    const r = mount('/native');
    await waitFor(() => expect(r.container.textContent).toContain('native'));
    await vi.advanceTimersByTimeAsync(10_000);
    fireEvent.keyDown(window, { key: 'Control' });
    fireEvent.focus(r.container.querySelector('button.search')!);
    await vi.advanceTimersByTimeAsync(100);
    expect(fetches).not.toHaveBeenCalled();
    fireEvent.pointerEnter(r.container.querySelector('button.search')!);
    await waitFor(() => expect(fetches).toHaveBeenCalledWith('/search-index.json'));
    // The loader keeps this fetch for the file: its searcher is built here, on this test's clock.
    await vi.advanceTimersByTimeAsync(100);
  });

  it('opens the search panel in the same moment, so the first keys typed land in it', async () => {
    const r = mount('/native');
    await waitFor(() => expect(r.container.textContent).toContain('native'));
    fireEvent.keyDown(window, { key: '/' });
    expect(document.querySelector('.srch input')).not.toBeNull();
  });

  it('marks a page with no code done at once, and a page with code once it is highlighted', async () => {
    const r = mount('/native');
    const main = () => r.container.querySelector<HTMLElement>('main.docs-page')!;
    await waitFor(() => expect(main().dataset.highlighted).toBe('/native'));
    r.history.set({ value: '/native/quickstart' });
    await waitFor(() => expect(main().dataset.highlighted).toBe('/native/quickstart'));
    expect(main().querySelector('code.language-rust .token')).not.toBeNull();
  });

  it('names the selected box in the page bar on a box route, and not on Setup', async () => {
    const r = mount('/dashboard');
    await waitFor(() => expect(bar(r)).toContain('Device - Desk'));
    r.setKind('other');
    await waitFor(() => expect(r.container.textContent).toContain('setup page'));
    expect(bar(r)).not.toContain('Desk');
  });

  const links = (r: ReturnType<typeof mount>) => [...r.container.querySelectorAll('.side nav.group a')].map((a) => a.textContent);

  it('with a Medius box selected, Set up is missing from the sidebar and its address goes to Device', async () => {
    const r = mount('/dashboard/setup');
    await waitFor(() => expect(r.history.get()).toBe('/dashboard'));
    expect(r.container.textContent).toContain('device page');
    expect(links(r)).toEqual(['Device', 'Control', 'Update', 'Flash', 'Changelog', 'Stats']);
  });

  it('with no Medius box selected, Device, Control and Update are missing, and their addresses go to Set up', async () => {
    for (const path of ['/dashboard', '/dashboard/update', '/dashboard/control/input-locks']) {
      const r = mount(path, world({ kind: 'other' }));
      await waitFor(() => expect(r.history.get()).toBe('/dashboard/setup'));
      expect(links(r)).toEqual(['Set up', 'Flash', 'Changelog', 'Stats']);
      cleanup();
    }
  });

  it('names a section once where its only page carries its name', async () => {
    const r = mount('/ai');
    await waitFor(() => expect(bar(r)).toBe('AI accessPages'));
    expect([...r.container.querySelectorAll('.side .group')].at(-1)!.textContent).toBe('AI access');
  });

  it('Changelog and Stats stay whatever is selected', async () => {
    const r = mount('/dashboard/changelog', world({ kind: 'other' }));
    await new Promise((res) => setTimeout(res, 30));
    expect(r.history.get()).toBe('/dashboard/changelog');
  });

  it('keeps every page for the search pass, which reads them all with a box connected', async () => {
    const g = globalThis as { __mediusSearchPass?: boolean };
    g.__mediusSearchPass = true;
    try {
      const r = mount('/dashboard/setup');
      await new Promise((res) => setTimeout(res, 30));
      expect(r.history.get()).toBe('/dashboard/setup');
      expect(links(r)).toEqual(['Set up', 'Device', 'Control', 'Update', 'Flash', 'Changelog', 'Stats']);
    } finally {
      delete g.__mediusSearchPass;
    }
  });

  it('Flash stays in the list and on screen whatever is selected', async () => {
    for (const kind of ['medius', 'other'] as const) {
      const r = mount('/dashboard/flash', world({ kind }));
      await new Promise((res) => setTimeout(res, 30));
      expect(r.history.get()).toBe('/dashboard/flash');
      expect(links(r)).toContain('Flash');
      cleanup();
    }
  });

  it('while the selection is still being checked, every link stays and no page moves', async () => {
    const r = mount('/dashboard/setup', world({ kind: null }));
    await new Promise((res) => setTimeout(res, 30));
    expect(r.history.get()).toBe('/dashboard/setup');
    expect(links(r)).toEqual(['Set up', 'Device', 'Control', 'Update', 'Flash', 'Changelog', 'Stats']);
  });

  it('no page moves during a flash, and a box that connects on Set up moves it to Device after', async () => {
    const w = world({ kind: 'other' });
    w.setRunning(true);
    const r = mount('/dashboard/setup', w);
    w.setKind('medius');
    await new Promise((res) => setTimeout(res, 30));
    expect(r.history.get()).toBe('/dashboard/setup');
    w.setRunning(false);
    await waitFor(() => expect(r.history.get()).toBe('/dashboard'));
  });

  it('names the box on Update, and a box picked there stays on Update', async () => {
    const r = mount('/dashboard/update');
    await waitFor(() => expect(bar(r)).toContain('Update - Desk'));
    fireEvent.click(row(r));
    await new Promise((res) => setTimeout(res, 20));
    expect(r.container.textContent).toContain('update page');
  });

  it('starts looking for boxes only once the dashboard is open', async () => {
    const r = mount('/native');
    await waitFor(() => expect(r.container.textContent).toContain('native'));
    expect(r.start).not.toHaveBeenCalled();
    r.history.set({ value: '/dashboard' });
    await waitFor(() => expect(r.start).toHaveBeenCalled());
  });

  it('a box picked on Changelog opens Device', async () => {
    const r = mount('/dashboard/changelog');
    await waitFor(() => expect(row(r)).toBeTruthy());
    fireEvent.click(row(r));
    await waitFor(() => expect(r.container.textContent).toContain('device page'));
  });

  it('locks the sidebar and the box list during a flash over a chip USB, and not during a box update', async () => {
    const r = mount('/dashboard');
    await waitFor(() => expect(row(r)).toBeTruthy());
    const changelogLink = () => [...r.container.querySelectorAll('.side nav.group a')].find((t) => t.textContent === 'Changelog') as HTMLAnchorElement;
    const inert = () => changelogLink().getAttribute('aria-disabled') === 'true';
    r.setStatus('flashing');
    await new Promise((res) => setTimeout(res, 0));
    expect(inert()).toBe(false);
    expect((row(r) as HTMLButtonElement).disabled).toBe(false);
    r.setRunning(true);
    await waitFor(() => expect(inert()).toBe(true));
    fireEvent.click(changelogLink());
    await new Promise((res) => setTimeout(res, 0));
    expect(r.container.textContent).toContain('device page');
    expect((row(r) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(row(r));
    expect(r.select).not.toHaveBeenCalled();
  });

  it('keeps every link in the nav, the sidebar and the footer from leaving a flash', async () => {
    const r = mount('/dashboard');
    await waitFor(() => expect(r.container.textContent).toContain('device page'));
    r.setRunning(true);
    await new Promise((res) => setTimeout(res, 0));
    const links = [
      r.container.querySelector('header.nav a.brand'),
      r.container.querySelector('header.nav .links a[href="/guide"]'),
      r.container.querySelector('header.nav a.btn'),
      r.container.querySelector('.side a[href="/dashboard/changelog"]'),
      r.container.querySelector('footer.site-footer a[href="/guide/help"]'),
      r.container.querySelector('footer.site-footer a[href="/native"]'),
    ];
    for (const a of links) {
      expect(a).not.toBeNull();
      fireEvent.click(a!);
      await new Promise((res) => setTimeout(res, 0));
      expect(r.history.get()).toBe('/dashboard');
    }
    expect(r.container.textContent).toContain('device page');
    fireEvent.click(r.container.querySelector('.side button.search')!);
    fireEvent.keyDown(document, { key: 'k', ctrlKey: true });
    await new Promise((res) => setTimeout(res, 0));
    expect(document.querySelector('.srch')).toBeNull();
  });

  it('opens search from the sidebar and on Ctrl K', async () => {
    const r = mount('/native');
    await waitFor(() => expect(r.container.textContent).toContain('native'));
    fireEvent.click(r.container.querySelector('.side button.search')!);
    await waitFor(() => expect(document.querySelector('.srch')).not.toBeNull());
    fireEvent.keyDown(document, { key: 'k', ctrlKey: true });
    await waitFor(() => expect(document.querySelector('.srch')).toBeNull());
    fireEvent.keyDown(document, { key: 'k', ctrlKey: true });
    await waitFor(() => expect(document.querySelector('.srch')).not.toBeNull());
  });

  it('closes the phone page panel when a box is picked, and unlocks the page', async () => {
    const r = mount('/dashboard/changelog');
    await waitFor(() => expect(row(r)).toBeTruthy());
    fireEvent.click(r.container.querySelector('button.docbar')!);
    expect(r.container.querySelector('aside.side')!.classList.contains('open')).toBe(true);
    fireEvent.click(row(r));
    await waitFor(() => expect(r.container.textContent).toContain('device page'));
    expect(r.container.querySelector('aside.side')!.classList.contains('open')).toBe(false);
    expect(document.documentElement.classList.contains('locked')).toBe(false);
    fireEvent.click(r.container.querySelector('button.docbar')!);
    fireEvent.click(row(r));
    expect(r.container.querySelector('aside.side')!.classList.contains('open')).toBe(false);
  });

  it('closes the phone page panel when a search result is chosen', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(INDEX), { status: 200 })));
    onTestFinished(() => {
      vi.unstubAllGlobals();
    });
    const r = mount('/native');
    await waitFor(() => expect(r.container.textContent).toContain('native'));
    fireEvent.click(r.container.querySelector('button.docbar')!);
    fireEvent.click(r.container.querySelector('.side button.search')!);
    const input = await waitFor(() => document.querySelector<HTMLInputElement>('.srch input')!);
    fireEvent.input(input, { target: { value: 'Inject' } });
    await waitFor(() => expect(document.querySelector('.srch [role="option"]')).not.toBeNull());
    fireEvent.keyDown(input, { key: 'Enter' });
    await waitFor(() => expect(document.querySelector('.srch')).toBeNull());
    expect(r.container.querySelector('aside.side')!.classList.contains('open')).toBe(false);
    expect(document.documentElement.classList.contains('locked')).toBe(false);
  });

  it('keeps the page locked while either phone panel is still open', async () => {
    const r = mount('/native');
    await waitFor(() => expect(r.container.textContent).toContain('native'));
    fireEvent.click(r.container.querySelector('button.docbar')!);
    fireEvent.click(r.container.querySelector('button.menu-btn')!);
    fireEvent.click(r.container.querySelector('button.menu-btn')!);
    expect(r.container.querySelector('aside.side')!.classList.contains('open')).toBe(true);
    expect(document.documentElement.classList.contains('locked')).toBe(true);
    fireEvent.click(r.container.querySelector('button.docbar')!);
    expect(document.documentElement.classList.contains('locked')).toBe(false);
  });

  it('gives the dashboard the full width beside the sidebar, and the docs their reading measure', async () => {
    const r = mount('/dashboard/update');
    await waitFor(() => expect(r.container.textContent).toContain('update page'));
    expect(r.container.querySelector('.docs')!.classList.contains('tool')).toBe(true);
    r.history.set({ value: '/native' });
    await waitFor(() => expect(r.container.textContent).toContain('native'));
    expect(r.container.querySelector('.docs')!.classList.contains('tool')).toBe(false);
  });

  it('makes every sidebar entry a link a crawler can follow', async () => {
    const r = mount('/native');
    await waitFor(() => expect(r.container.textContent).toContain('native'));
    const side = r.container.querySelector('aside.side')!;
    expect(side.querySelectorAll('.group button, .sections button')).toHaveLength(0);
    const hrefs = [...side.querySelectorAll('a')].map((a) => a.getAttribute('href'));
    expect(hrefs).toEqual(expect.arrayContaining(['/native', '/library', '/bindings', '/native/commands/inject', '/ai']));
    const nav = [...r.container.querySelectorAll('header.nav a')].map((a) => a.getAttribute('href'));
    expect(nav).toEqual(expect.arrayContaining(['/', '/guide', '/dashboard', '/dashboard/changelog']));
    expect(r.container.querySelectorAll('header.nav')).toHaveLength(1);
  });

  it('keeps the sidebar links across a page change, so the one pressed keeps the focus', async () => {
    const r = mount('/native/transport');
    await waitFor(() => expect(r.container.querySelector('#frames')).not.toBeNull());
    const link = r.container.querySelector<HTMLAnchorElement>('.side a[href="/native/connection"]')!;
    link.focus();
    r.history.set({ value: '/native/connection' });
    await waitFor(() => expect(r.container.textContent).toContain('other page'));
    expect(r.container.querySelector('.side a[href="/native/connection"]')).toBe(link);
    expect(document.activeElement).toBe(link);
    expect(link.getAttribute('aria-current')).toBe('page');
  });

  it('puts the page in main, its crumbs in the page header and the footer after the docs grid', async () => {
    const r = mount('/native/commands/inject');
    await waitFor(() => expect(r.container.textContent).toContain('inject page'));
    const main = r.container.querySelector('.docs > main.docs-page')!;
    const crumbs = main.querySelector('header.page-header nav.crumbs')!;
    expect([...crumbs.querySelectorAll('a')].map((a) => a.getAttribute('href'))).toEqual(['/', '/native']);
    expect(main.querySelector('footer')).toBeNull();
    expect(r.container.querySelector('.docs + footer.site-footer')).not.toBeNull();
  });

  it('shows no Boxes section where the browser cannot reach a port', async () => {
    const r = mount('/dashboard', world({ supported: false }));
    await waitFor(() => expect(r.container.textContent).toContain('device page'));
    expect(r.container.textContent).not.toContain('Boxes');
    expect(row(r)).toBeUndefined();
  });
});

describe('DocsLayout fetching ahead', () => {
  it('fetches, when idle, the code of the pages before and after this one in the sidebar, and no others', async () => {
    const fetched: string[] = [];
    const page = (path: string) => Object.assign(() => <p>{path}</p>, { preload: () => (fetched.push(path), Promise.resolve()) });
    vi.stubGlobal('requestIdleCallback', (f: () => void) => (setTimeout(f, 0), 1));
    onTestFinished(() => {
      vi.unstubAllGlobals();
    });
    const history = createMemoryHistory();
    history.set({ value: '/native/transport' });
    const w = world();
    render(() => (
      <MemoryRouter
        history={history}
        root={(p) => (
          <NativeFlashContext.Provider value={w.native}>
            <BoxesContext.Provider value={w.boxes}>{p.children}</BoxesContext.Provider>
          </NativeFlashContext.Provider>
        )}
      >
        <Route path="/" component={DocsLayout}>
          <Route path="/native/transport" component={Sections} />
          {['/native/hardware', '/native/connection', '/native/frame'].map((path) => <Route path={path} component={page(path)} />)}
        </Route>
      </MemoryRouter>
    ));
    await waitFor(() => expect(fetched.sort()).toEqual(['/native/connection', '/native/hardware']));
    await new Promise((r) => setTimeout(r, 50));
    expect(fetched).not.toContain('/native/frame');
  });
});

describe('DocsLayout fetching ahead at a section root', () => {
  const at = (path: string) => {
    const fetched: string[] = [];
    const page = (p: string) => Object.assign(() => <p>{p}</p>, { preload: () => (fetched.push(p), Promise.resolve()) });
    const history = createMemoryHistory();
    history.set({ value: path });
    const w = world();
    render(() => (
      <MemoryRouter
        history={history}
        root={(p) => (
          <NativeFlashContext.Provider value={w.native}>
            <BoxesContext.Provider value={w.boxes}>{p.children}</BoxesContext.Provider>
          </NativeFlashContext.Provider>
        )}
      >
        <Route path="/" component={DocsLayout}>
          <Route path={path} component={() => <p>{path}</p>} />
          {['/native', '/native/quickstart', '/native/flashing', '/native/troubleshooting', '/ai', '/library', '/bindings', '/bindings/c', '/bindings/python', '/bindings/python/quickstart']
            .filter((p) => p !== path)
            .map((p) => <Route path={p} component={page(p)} />)}
        </Route>
      </MemoryRouter>
    ));
    return fetched;
  };
  afterEach(() => vi.unstubAllGlobals());

  it('takes the pages beside this one in its group, never the section or language switches', async () => {
    vi.stubGlobal('requestIdleCallback', (f: () => void) => (setTimeout(f, 0), 1));
    const fetched = at('/native');
    await waitFor(() => expect(fetched).toEqual(['/native/quickstart']));
    await new Promise((r) => setTimeout(r, 50));
    expect(fetched).toEqual(['/native/quickstart']);
  });

  it('stays in the section, so the last page of one never takes the AI page listed after it', async () => {
    vi.stubGlobal('requestIdleCallback', (f: () => void) => (setTimeout(f, 0), 1));
    const fetched = at('/native/troubleshooting');
    await waitFor(() => expect(fetched).toEqual(['/native/flashing']));
    await new Promise((r) => setTimeout(r, 50));
    expect(fetched).toEqual(['/native/flashing']);
  });

  it('takes none on a page the sidebar does not list', async () => {
    vi.stubGlobal('requestIdleCallback', (f: () => void) => (setTimeout(f, 0), 1));
    const fetched = at('/zzz');
    await new Promise((r) => setTimeout(r, 80));
    expect(fetched).toEqual([]);
  });

  it('still fetches them where the browser has no idle callback', async () => {
    vi.stubGlobal('requestIdleCallback', undefined);
    vi.stubGlobal('cancelIdleCallback', undefined);
    const fetched = at('/bindings/python');
    await waitFor(() => expect(fetched).toEqual(['/bindings/python/quickstart']), { timeout: 3000 });
  });
});

describe('DocsLayout scrolling', () => {
  let observed: Element[];
  let jumped: Element | null;
  let how: boolean | ScrollIntoViewOptions | undefined;

  beforeEach(() => {
    observed = [];
    jumped = null;
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        observe(el: Element) {
          observed.push(el);
        }
        unobserve() {}
        disconnect() {}
      },
    );
    // jsdom lays nothing out; every block here is on the page.
    vi.spyOn(Element.prototype, 'getClientRects').mockImplementation(() => [{}] as unknown as DOMRectList);
    vi.spyOn(Element.prototype, 'scrollIntoView').mockImplementation(function (this: Element, arg?: boolean | ScrollIntoViewOptions) {
      jumped = this;
      how = arg;
    });
    // Before the jump the target sits a screen down; after it, at the top. The last section never
    // reaches the screen.
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      const id = this.closest('section')?.id;
      const top = id === 'later' ? window.innerHeight * 3 : id === 'frames' ? (jumped ? 90 : window.innerHeight + 400) : jumped ? -600 : 100;
      return { top, bottom: top + 40, left: 0, right: 0, width: 0, height: 40, x: 0, y: top, toJSON: () => ({}) };
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('lands on the hash section and never hides it behind a reveal', async () => {
    const r = mount('/native/transport#frames');
    await waitFor(() => expect(r.container.querySelector('#later p')?.classList.contains('rv-wait')).toBe(true));
    expect(jumped).toBe(r.container.querySelector('#frames'));
    expect(how).toEqual({ behavior: 'instant', block: 'start' });
    for (const el of r.container.querySelectorAll('#frames h2, #frames p')) {
      expect(el.classList.contains('rb')).toBe(true);
      expect(el.classList.contains('rv-wait')).toBe(false);
    }
  });

  it('lands on a hash target that arrives after the page, with its ring, and again when it is drawn anew', async () => {
    const r = mount('/guide/compatibility#device-g502');
    await waitFor(() => expect(r.container.querySelector('#device-g502')).not.toBeNull());
    await waitFor(() => expect(jumped).toBe(r.container.querySelector('#device-g502')));
    expect(r.container.querySelector('#device-g502')!.classList.contains('search-highlight')).toBe(true);
    await waitFor(() => expect(r.container.querySelector('#device-g502')!.getAttribute('data-draw')).toBe('2'));
    await waitFor(() => expect(r.container.querySelector('#device-g502')!.classList.contains('search-highlight')).toBe(true));
    expect(jumped).toBe(r.container.querySelector('#device-g502'));
  });

  it('leaves a reader who pressed anywhere, such as on the scrollbar, where they are', async () => {
    const r = mount('/guide/compatibility#device-g502');
    await waitFor(() => expect(r.container.querySelector('#device-g502')).not.toBeNull());
    await waitFor(() => expect(jumped).toBe(r.container.querySelector('#device-g502')));
    const first = jumped;
    window.dispatchEvent(new Event('pointerdown'));
    await waitFor(() => expect(r.container.querySelector('#device-g502')!.getAttribute('data-draw')).toBe('2'));
    await new Promise((res) => setTimeout(res, 30));
    expect(jumped).toBe(first);
  });

  it('lands on a place inside a block still arriving at its settled place, with no arrival left around it', async () => {
    const at: (string | null)[] = [];
    vi.spyOn(Element.prototype, 'scrollIntoView').mockImplementation(function (this: Element) {
      jumped = this;
      at.push(this.closest('.moving')?.className ?? null);
    });
    const r = mount('/native/transport/row-b');
    await waitFor(() => expect(jumped).toBe(r.container.querySelector('#row-b')));
    expect(at).toEqual([null]);
    expect(r.container.querySelector('#row-b')!.classList.contains('search-highlight')).toBe(true);
  });

  it("lands on an item's address as on its hash, ringed", async () => {
    const r = mount('/guide/help/frames');
    await waitFor(() => expect(jumped).toBe(r.container.querySelector('#frames')));
    expect(how).toEqual({ behavior: 'instant', block: 'start' });
    expect(r.container.querySelector('#frames')!.classList.contains('search-highlight')).toBe(true);
  });

  it("lands on an item that arrives after the page, by its row's id", async () => {
    const r = mount('/guide/compatibility/g502');
    await waitFor(() => expect(r.container.querySelector('#device-g502')).not.toBeNull());
    await waitFor(() => expect(jumped).toBe(r.container.querySelector('#device-g502')));
    expect(r.container.querySelector('#device-g502')!.classList.contains('search-highlight')).toBe(true);
  });

  it("writes a hash that lands on a place as the place's address", async () => {
    const r = mount('/native/transport#frames');
    await waitFor(() => expect(jumped).toBe(r.container.querySelector('#frames')));
    await waitFor(() => expect(r.history.get()).toBe('/native/transport/frames'));
  });

  it('leaves the hash on the section that opens the page, which search reads as the page', async () => {
    const r = mount('/native/transport#transport');
    await waitFor(() => expect(jumped).toBe(r.container.querySelector('#transport')));
    await new Promise((res) => setTimeout(res, 30));
    expect(r.history.get()).toBe('/native/transport#transport');
  });

  it('leaves the hash on an element that is no place', async () => {
    const r = mount('/native/transport#intro');
    await waitFor(() => expect(jumped).toBe(r.container.querySelector('#intro')));
    await new Promise((res) => setTimeout(res, 30));
    expect(r.history.get()).toBe('/native/transport#intro');
  });

  it("writes a device row's hash as the device's address once the row arrives, and lands on it again when it is drawn anew", async () => {
    const r = mount('/guide/compatibility#device-g502');
    await waitFor(() => expect(r.history.get()).toBe('/guide/compatibility/g502'));
    await waitFor(() => expect(r.container.querySelector('#device-g502')!.getAttribute('data-draw')).toBe('2'));
    await waitFor(() => expect(jumped).toBe(r.container.querySelector('#device-g502')));
  });

  it('moves between places of a page without the page arriving again', async () => {
    const r = mount('/native/transport/frames');
    await waitFor(() => expect(jumped).toBe(r.container.querySelector('#frames')));
    const section = r.container.querySelector('#intro');
    r.history.set({ value: '/native/transport/later' });
    await waitFor(() => expect(jumped).toBe(r.container.querySelector('#later')));
    expect(how).toEqual({ behavior: 'auto', block: 'start' });
    expect(r.container.querySelector('#intro')).toBe(section);
  });

  it('stays on a place of the same page that a link goes to, after the router scrolls to the top', async () => {
    const r = mount('/native/transport');
    await waitFor(() => expect(r.container.querySelector('#later')).not.toBeNull());
    const log: string[] = [];
    vi.spyOn(window, 'scrollTo').mockImplementation(() => log.push('top'));
    vi.spyOn(Element.prototype, 'scrollIntoView').mockImplementation(function (this: Element) {
      jumped = this;
      log.push(this.id);
    });
    fireEvent.click(r.container.querySelector('#intro a')!);
    await waitFor(() => expect(log).toContain('later'));
    await new Promise((done) => setTimeout(done, 50));
    expect(r.history.get()).toBe('/native/transport/later');
    expect(log.at(-1)).toBe('later');
    // Again from the place it names: the address is already shown, and the page still moves there.
    log.length = 0;
    fireEvent.click(r.container.querySelector('#intro a')!);
    await waitFor(() => expect(log).toEqual(['later']));
  });

  it('stays on a place the rail goes to once its address is written, never sent to the top after', async () => {
    const r = mount('/native/transport');
    await waitFor(() => expect(r.container.querySelector('aside.toc a[href="#later"]')).not.toBeNull());
    const log: string[] = [];
    vi.spyOn(window, 'scrollTo').mockImplementation(() => log.push('top'));
    vi.spyOn(Element.prototype, 'scrollIntoView').mockImplementation(function (this: Element) {
      jumped = this;
      log.push(this.id);
    });
    // A bare hash link resolves against the document's address, which is the page's in a browser.
    window.history.replaceState(null, '', '/native/transport');
    fireEvent.click(r.container.querySelector('aside.toc a[href="#later"]')!);
    await waitFor(() => expect(r.history.get()).toBe('/native/transport/later'));
    await new Promise((done) => setTimeout(done, 50));
    expect(log).toContain('later');
    expect(log.at(-1)).toBe('later');
    expect(r.container.querySelector('#later')!.classList.contains('search-highlight')).toBe(false);
  });

  it('rings the place a link in the page goes to, by its address or its hash', async () => {
    const r = mount('/native/transport');
    await waitFor(() => expect(r.container.querySelector('#later')).not.toBeNull());
    fireEvent.click(r.container.querySelector('#intro a[href="/native/transport/later"]')!);
    await waitFor(() => expect(r.container.querySelector('#later')!.classList.contains('search-highlight')).toBe(true));
    window.history.replaceState(null, '', r.history.get());
    fireEvent.click(r.container.querySelector('#intro a[href="#frames"]')!);
    await waitFor(() => expect(r.container.querySelector('#frames')!.classList.contains('search-highlight')).toBe(true));
    await waitFor(() => expect(r.history.get()).toBe('/native/transport/frames'));
  });

  it("names an item's parent in the page bar and marks it in the sidebar", async () => {
    const r = mount('/guide/help/frames');
    await waitFor(() => expect(bar(r)).toContain('Help'));
    expect(r.container.querySelector('.side a[aria-current="page"]')?.getAttribute('href')).toBe('/guide/help');
  });

  it('scrolls the window to the top on a new page without a hash', async () => {
    const top = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    const r = mount('/native');
    await waitFor(() => expect(r.container.textContent).toContain('native'));
    top.mockClear();
    r.history.set({ value: '/native/transport' });
    await waitFor(() => expect(r.container.querySelector('#frames')).not.toBeNull());
    expect(top).toHaveBeenCalledWith({ top: 0, left: 0, behavior: 'instant' });
    expect(jumped).toBeNull();
  });
});
