# CLAUDE.md

Guidance for Claude Code in this repository: the **Medius documentation site**, built with SolidJS and MidnightUI components.

## Project

A static documentation site for Medius: replacement firmware for MAKCU-class mouse-passthrough boxes, its open binary control protocol, and the `medius` Rust library. Six sections:

| Section | What |
|---|---|
| Native API | Binary control protocol and box behaviour: hardware, transport, frame format, injection model, every command (opcodes `0x01`-`0x1E`). |
| Rust Library | `medius` crate reference: connecting, command bindings, keepalive, reconnect, and the `async` / `mock` / `tracing` features. |
| Bindings | C ABI and Python bindings over the crate. |
| Dashboard | In-browser box dashboard: connect, view the box, firmware update, recovery, device log, public usage stats. |
| AI Access | Markdown twins, `llms.txt`, and an MCP server. |
| Comparison | Stock MAKCU firmware against Medius on the same hardware, every figure built from the comparison tool's committed run files (see Comparison below). |

**MidnightUI** is the component library, in `src/components/` and `src/styles/`, synced from an upstream repo. Do not modify its source files.

## Tech stack

| Tool | Role |
|---|---|
| SolidJS + @solidjs/router | UI framework and client-side routing |
| Vite | Build tool (root set to `src/`) |
| Bun | Runtime and package manager |
| TypeScript | Language |
| MidnightUI | Component library (the dashboard's buttons, chips and inputs), restyled by the site theme |
| solid-icons (`solid-icons/bs`) | Bootstrap icons |

## Commands

```bash
bun run dev          # Dev server (http://localhost:3000)
bun run build        # Production build (output: dist/)
bun run serve        # Preview production build
bun run build:full   # Build and prerender every page, as the Docker image does
bun run crawlcheck   # After build:full: checks every page's status, title, canonical and JSON-LD
bun run comparison:generate   # results.json and tool.json from comparison/ (dev, build, build:full and test run it first)
bun run comparison:package    # the comparison tool as one file (default dist/comparison/medius-compare.pyz)
```

## Project structure

```
src/
  index.html                          # HTML entry point
  index.tsx                           # App bootstrap
  app/
    App.tsx                           # Router setup: a <Route> per path, its page taken from lazyPages.ts
    lazyPages.ts                      # Each page's code, fetched when the page is wanted (codePage, dashboard)
    routes.ts                         # Route registry: every page's title, description, sidebar entry
    site.ts                           # Site URL, outside links (Discord, GitHub, crates.io, PyPI)
    RouteMeta.tsx                     # Per-route <head> from the registry, with structuredData.ts
    items.ts                          # The address of a single Help answer, release or device (/guide/help/bsod)
    card/                             # Link cards: content.ts (what each says, its address), layout.ts (text
                                      # fitted by the font metrics), svg.ts (the card as an SVG)
    AiActions.tsx                     # The "use this page with an AI" menu beside the crumbs
    shell/                            # The site shell: SiteNav, SiteFooter, DocsSidebar, PageHeader, DocSection,
                                      # Anchor, CopyLink (the link icon beside each linkable place),
                                      # OnThisPage, IndexRow, ByteStrip, Arrow, Filter (a live filter, Marked,
                                      # FixLink), motion.ts (scroll reveals), Count (a figure counting up), and the
                                      # dashboard's: PageTabs/Pane, Panels/Stack/Panel, panelMotion.ts, Segmented,
                                      # Select, LogBox, Board (the box drawn from a photo of its board)
    data/                             # Help answers, compatibility reports merged with the stats, the landing's
                                      # figures, and the bench captures the landing draws (never edited by hand)
    data/comparison/                  # generate.ts (run files to results), check.ts, result.ts (each row's
                                      # result), files.ts (the downloads), pages.ts; results.json and tool.json
                                      # are generated and gitignored
    prism.ts                          # Prism and its languages; highlight.ts fetches it, once
    search/                           # Ctrl+K search: extract.ts (a rendered page to entries), rank.ts and
                                      # text.ts (the ranker), load.ts (the index, fetched on use), extra.ts
                                      # (the hand-kept synonyms and keywords)
    pages/
      Home.tsx                        # Landing page: hero and report feed, vitals, descriptor panel, index
      home/                           # The landing's blocks
      guide/                          # The Guide: Start here (/guide), Devices (/guide/compatibility), Help (/guide/help)
      DocsLayout.tsx                  # Every other page: nav, sidebar, the page in main, on-this-page rail, search
      AiAccess.tsx                    # Markdown twins, llms.txt, the MCP server
      comparison/                     # /comparison: Overview, Features, a page per category, Method; parts.tsx
                                      # draws the stock-against-Medius tables
      native/
        Introduction.tsx              # Native API overview
        Quickstart.tsx                # Open the port and send a MOVE
        Architecture.tsx              # Mouse -> box -> PC data path
        Hardware.tsx                  # Three USB ports, the USB3 hazard
        Transport.tsx                 # 6 Mbaud framed serial, CH343, USB id
        Connection.tsx                # Handshake and the boot version hello
        Frame.tsx                     # Frame format, CRC16, opcodes
        Injection.tsx                 # Injection model, carry, emission, safety
        commands/                     # one page per command GROUP (not per opcode)
          Move.tsx                    # MOVE 0x01 (cursor + wheel)
          Inject.tsx                  # INJECT 0x03 (button/key/media)
          Requests.tsx                # QUERY 0x05, RESP 0x06, with VERSION/HEALTH layouts
          Admin.tsx                   # RESET 0x04, REBOOT 0x07, LOG 0x08
          Led.tsx                     # LED 0x09
          Lock.tsx                    # LOCK 0x0A
          Catch.tsx                   # CATCH 0x0B, MOTION_EVENT 0x0C, USAGE_EVENT 0x0F, TRAFFIC_EVENT 0x16
          Transform.tsx               # TRANSFORM 0x1E
          Option.tsx                  # OPTION 0x11
          Clip.tsx                    # CLIP_APPEND 0x12, CLIP_CTRL 0x13, CLIP_SET 0x14, CLIP_TRIGGER 0x15
          Update.tsx                  # UPDATE 0x17, UPDATE_RESP 0x18
          Raw.tsx                     # RAW 0x19 (advanced control)
          Transfer.tsx                # TRANSFER 0x1A, TRANSFER_RESP 0x1B (advanced control)
          Rewrite.tsx                 # REWRITE 0x1C (advanced control)
          Patch.tsx                   # PATCH 0x1D (advanced control)
          Usage.tsx                   # button/keycode/consumer usage id reference
        Flashing.tsx                  # Firmware updates over REBOOT
        Troubleshooting.tsx           # Common problems and fixes
      library/
        Introduction.tsx              # Rust library overview, install, features
        Connection.tsx                # open, find, handshake, threading
        Discovery.tsx                 # /library/discovery
        Inject.tsx                    # inject, press, soft_release, force_release
        Move.tsx                      # move_axis, move_rel, wheel
        Lock.tsx                      # /library/lock
        Catch.tsx                     # /library/catch
        Options.tsx                   # /library/options
        Clip.tsx                      # /library/clip
        Requests.tsx                  # query_version, query_health
        Led.tsx                       # /library/led
        Admin.tsx                     # reset, reboot
        Update.tsx                    # /library/update
        Lifecycle.tsx                 # keepalive, reapply, reconnect
        Diagnostics.tsx               # logs(), counters()
        Transform.tsx                 # /library/transform
        advanced/                     # the advanced control layer
          Raw.tsx  Transfer.tsx  Rewrite.tsx  Patch.tsx
        TypesAndErrors.tsx            # /library/types, the overview card over types/
        GuideCalls.tsx                # /library/guides/calls
        GuideConnection.tsx           # /library/guides/connection
        GuideTesting.tsx              # /library/guides/testing
        types/                        # split per-type reference
          Enums.tsx                   # DeviceKind, Button, Action, Class, Usage, Axis, RenderMode, and more
          Structs.tsx                 # Version, Health, DeviceInfo, Caps, ClipStatus, and more
          Frames.tsx                  # FrameType, DecodedFrame
          Errors.tsx                  # the Error enum and Result alias
        features/
          Async.tsx                   # AsyncDevice (async feature)
          Mock.tsx                    # MockBox (mock feature)
          Tracing.tsx                 # tracing (tracing feature)
      bindings/
        Overview.tsx                  # /bindings: which binding to pick, coverage
        c/                            # /bindings/c
          Install.tsx  Quickstart.tsx  Usage.tsx  Streams.tsx  Api.tsx  Types.tsx  Build.tsx
        python/                       # /bindings/python
          Install.tsx  Quickstart.tsx  Usage.tsx  Streams.tsx  Api.tsx  Types.tsx  Build.tsx
      dashboard/                      # the in-browser dashboard: pages on tabs, and the panels they hold
        context.tsx                   # DashboardProvider: connect, status, flash, update
        poll.ts                       # one shared poller behind every card's readback
        action.ts                     # createCommand: busy flag, error, follow-up read
        ConnectPanel.tsx              # Connect, and what a failed connect means
        PortDiagram.tsx               # the box's wiring and install steps, drawn by shell/Board
        Device.tsx                    # /dashboard: tabs Overview (your box, status, performance, capabilities),
                                      # Options, Log
        DeviceInfo.tsx                # Capabilities and Performance panels
        DeviceOptions.tsx             # Options panels (name, imperfect, riding, bearing, render, spread, emit rate)
        DeviceFactoryReset.tsx        # Factory reset panel
        Control.tsx                   # /dashboard/control: tabs Injection, Input locks, Transforms, Input catch,
                                      # Clip playback, Status light, Advanced
        DeviceInject.tsx  DeviceLock.tsx  DeviceTransform.tsx  DeviceEventCatch.tsx  DeviceClip.tsx  DeviceLed.tsx
                                      # one tab's panels each
        DeviceRewrite.tsx  DevicePatch.tsx  DeviceRaw.tsx  DeviceTransfer.tsx
                                      # the Advanced tab's panels (they need imperfect clones)
        UsagePicker.tsx               # class + usage picker shared by inject, lock and clip
        hex.ts                        # hex parsing, setup-packet fields, traffic class blurbs
        Setup.tsx                     # /dashboard/setup: the install flow, one step at a time
        Update.tsx                    # /dashboard/update: the latest release in one click
        Flash.tsx  FlashUsb2.tsx  releaseChoice.tsx
                                      # /dashboard/flash: any image by hand, over USB2 or ROM download
        Changelog.tsx                 # /dashboard/changelog: release notes, commits grouped by repo
        Stats.tsx                     # /dashboard/stats: figures, then tabs of charts and tables
  dashboard/                          # dashboard logic, not pages
    protocol/                         # opcodes, wire constants, payload builders, response parsers
    serial/                           # SerialLink, port discovery, connect verdicts
    flash/                            # image validation and flashing over Web Serial
    firmware/                         # release listing and asset download
    stats/                            # the stats sink, OS and browser reading, the totals fetch
  components/                         # MidnightUI components (DO NOT MODIFY)
  contexts/                           # form context (DO NOT MODIFY)
  utils/                              # shared helpers (DO NOT MODIFY)
  styles/
    global.css                        # MidnightUI theme tokens (DO NOT MODIFY)
    theme/                            # The site theme over MidnightUI: tokens, base, shell, content, components,
                                      # landing, motion (editable)
    components/                       # MidnightUI component styles (DO NOT MODIFY)
```

## Comparison

The Comparison section is generated. `scripts/comparison-generate.ts` reads the tests' declarations, the hand-written
data and the run files, and writes `src/app/data/comparison/results.json` and `tool.json`. A fault stops it and
writes neither: a row with no run, a run on an older test version or firmware, too few runs, a defect whose rows no
longer show it. Neither file is edited by hand.

```
comparison/
  compare.py                  # the public entry: a still mouse or keyboard; tests needing the emulator are skipped
  compare_sim.py              # the bench's entry: every test, with the USB device emulator; the published runs
  pyz_main.py                 # the single-file download's entry (comparison:package builds medius-compare.pyz)
  quiet_clone.py              # keeps a clone off the desktop while tests inject into it
  medius_compare/             # the engine: selection, run files, boxes, bench cabling, captures, report
  medius_bench/               # bench helpers the firmware's gates share: clone lookup, the quiet rule, the guard
  medius_shapes/              # device shapes the emulator presents, shared with the firmware's gates
  suite/<test>/               # test.toml (version, legs, tables and rows pointing into its run data), test.py
  data/                       # hand-written: categories and section texts, defects, feature tables (facts/),
                              # timing layers, pending, site (the firmware versions compared)
  runs/<box>/<stamp>.json     # committed run files: stock, medius, native
  tests/                      # pytest, no hardware: cd comparison && python3 -m pytest -q
```

| Rule | Detail |
|---|---|
| Every measured figure comes from a run file | Hand-written text holds method parameters only. A defect quotes a row with `{row:<id>:<box>}`; a row reads the real device's own figure with `native_ptr` |
| A change to what a test measures bumps its `version` | The generator then refuses that test's older runs |
| Three runs per box | A test with `jams_stock = true` needs one on stock: each stock run of it costs power cycles by hand |
| Public text names shapes and behaviour | Never products, this bench's ports or serials, or private repos |

## Architecture

### Routing

`App.tsx` routes every path to its page in `src/app/lazyPages.ts`. `src/app/routes.ts` holds each page's metadata; tests keep the two path lists equal. `DocsLayout` wraps each page with the nav, the sidebar, search, the on-this-page rail and the footer. The page renders the `PageHeader` (crumbs, h1, an optional `aside`, the intro body). The landing page (`Home.tsx`) sits outside `DocsLayout`; the catch-all renders `NotFound.tsx` inside it. Moved pages are listed in `MOVED` (`src/app/site.ts`): the server 301s them and `NotFound` forwards them, both keeping the anchor.

The prerender (`scripts/prerender.ts`, run by `build:full` and the Docker build) snapshots every registry page, the 404 page and Home, and writes `dist/routes.json`. `serve.ts` answers a registry path with its snapshot. A trailing slash, a `.html` suffix or the wrong case gets a 301 to the registry path; anything else gets `dist/404.html` with status 404. The changelog and stats snapshots hold a `data-fill` block that the server fills per request (`server/fill.ts`), so crawlers without JavaScript still read the releases and totals. The landing's vitals and the compatibility table are filled the same way. While a source is down, those two pages (`SOFT_FILL_PATHS`) answer 200 with the prerendered snapshot, never 503.

Each Help answer, release and device also has an address (`src/app/items.ts`: `/guide/help/{id}`, `/dashboard/changelog/{tag}`, `/guide/compatibility/{row id without device-}`) with a link card naming the item. `server/items.ts` answers an item address with the parent page's filled snapshot under a head for the item: title, description, card, `theme-color`, `noindex`, no canonical, and `medius-item` naming the address. An unknown item answers 404 with the 404 page (marked `data-not-found`, so the app keeps it). An item whose source can't be read answers 503. The app routes the address to the parent page (`pagePath`), which scrolls to the item as it would to a `#hash`. Item addresses stay out of the sitemap and search.

### Loading

Every page is a separate chunk. A link, Back or Forward keeps the old page until the new page's code arrives (`shell/leave.ts`), so a page never shows empty. The router fetches a page's code when a link to it is hovered, focused or touched; `DocsLayout` fetches the sidebar neighbours' code at idle. If a page's code fails to load, the browser does a full page load instead. In `lazyPages.ts`, a page that shows highlighted code is a `codePage` (it brings the highlighter, so its code never shows plain). A dashboard page is a `dashboard` (it brings the box runtime). A test fails when a page's source and its wrapper disagree. Docs pages never load the dashboard's box runtime.

### Chrome and scrolling

The top bar (`SiteNav`) and the grid are drawn once, in `App.tsx`'s root, never by a page or a layout, so a page change never redraws or fades them. As the old page fades out, the bar takes the look of the page the link leads to (`leavingFor` in `shell/leave.ts`). `shell/scrollPlace.ts` picks each page's scroll position before it draws: where Back, Forward or a reload left it, else its top or its hash. Pages scroll there with `behavior: 'instant'`, because the router's scroll to the top would glide under `scroll-behavior: smooth`.

### Search

Ctrl+K search reads an index the build makes from the rendered site (`scripts/searchindex.ts`), so a new page, section or panel is found without a list to keep. Mark a place with `data-search-target` (DocSection, Panel and PageHeader do it). Keep live values out with `data-search-skip`. Give a panel shown in only one box state the `transient` prop. `src/app/search/extra.ts` holds the few synonyms and keywords that no page uses. The build fails if a page marks a place search can't reach, or a known query stops finding its answer.

`POST /api/search` (`server/search.ts`) serves the same index with the palette's ranker and filters to JSON consumers. `POST /api/answer` (`server/answer.ts`) reranks only Help entries with the `Xenova/ms-marco-MiniLM-L-6-v2` cross-encoder (q8) through `@huggingface/transformers` and returns `{query, confident, results, helpUrl}`; the passage is title, crumb, section and answer text only, so the hand-kept search keywords cannot lengthen the model batch. Query words with adjacent swaps or doubled letters are corrected from the index vocabulary and the `SYNONYMS` in `src/app/search/extra.ts` are expanded before reranking, `ANSWER_THRESHOLD` gates `confident` at 4.8, but when the shared Help keyword search picks an entry with a score of 450 or more that entry goes first and is confident; a below-threshold answer is also accepted when the keyword search picks the same entry with a score of 300 or more. Each result carries its `score`, 2 queries run at once, and clients are limited to 60 queries a minute (600 in all). Model files live in `ANSWER_MODEL_DIR` (default `models/`), which the Docker build fills with `scripts/fetch-answer-model.ts`. The runtime stage uses Debian because `onnxruntime-node` needs glibc.

### Scroll targets

Every section is a `DocSection` with an id. It renders `section.doc-section` with `data-search-target`, so search and deep links scroll to it and highlight it (`scroll-padding-top` on `html` clears the fixed nav).

```tsx
<DocSection id="my-section" title="My section" caption="What it holds">
  ...
</DocSection>
```

A marked block inside a section is an `Anchor` (`shell/Anchor.tsx`), given an id, a label and its content.

```tsx
<Anchor id="scale" label="SCALE">
  ...
</Anchor>
```

Every linkable place carries a link icon (`shell/CopyLink.tsx`) that copies its full address:
- `DocSection`, `Panel` (titled, not transient) and `Anchor` place it themselves;
- Help answers, device rows and releases copy their item address (`/guide/help/bsod`);
- the tab strip's icon copies the open tab.

Anything else marked `data-search-target` adds the icon by hand. The build's search pass fails on a
marked place that has a search entry but no icon.

### Sidebar

The sidebar is built from `src/app/routes.ts`, in registry order. Each entry is placed by its `section`, `group` (the group label) and `nav` (its label, ≤18 characters). `shell/DocsSidebar.tsx` renders the entries as router links (so crawlers can follow them), plus the code-section switcher (Native, Rust, Bindings), the bindings language switcher and the search button. The AI & LLMs page sits at the foot of each code section. On a phone the sidebar opens full height from the bar under the nav.

## Consistency rules (read before editing)

### One table per fact set

Each fact set lives in ONE place; other pages link to it and never re-table it.

| Fact set | Lives only on | Note |
|---|---|---|
| Reboot targets | `commands/Admin.tsx` (`#reboot`) | Flashing, Troubleshooting and the update feature link there |
| HEALTH flags | `commands/Requests.tsx` (`#health`) | |
| Frame layout | `Frame.tsx` (`#layout`) | |
| Opcode list | `Frame.tsx` (`#opcodes`) | |
| Chip roles | `Architecture.tsx` | Elsewhere link the words "device chip" / "host chip" |
| `RESP(PATCHES)` flags (APPLIED, PENDING, REFUSED, FULL) | `commands/Requests.tsx` (`#patches`) | Patch pages describe presentation and link the bits |
| `TRAFFIC_EVENT` flags, the `RULE` bit, which side of the rewrite table each tap sits | `commands/Catch.tsx` (`#traffic-event`, `#rules`) | `Rewrite.tsx` links there |

Library enums and structs live ONCE, as per-type tables under `library/types/` (`Enums.tsx`, `Structs.tsx`, `Frames.tsx`, `Errors.tsx`; one row per variant or field, not a comma-list in a cell). Method pages link to Types and show usage in an example; they do NOT re-table variants or fields.

| Types | Table lives only on |
|---|---|
| Enums `Button`, `Action`, `Class`, `Usage`, `Axis`, `RebootTarget`, `LogLevel` | `library/types` (`#enums`) |
| Structs `Version`, `Health`, `LogLine`, `PortInfo`, `CountersSnapshot` | `library/types` (`#structs`) |
| `FrameType` / `DecodedFrame` | `library/types` (`#frames`) |
| `Error` variants | `library/types` (`#errors`) |

A method states what it returns in one sentence linking `library/types`, plus an example
(see `library/Requests.tsx`, `library/Diagnostics.tsx`).

Link to these; never paste a second copy with different columns. Verify with a grep that distinctive content (e.g. `>device download<`, `<th>Mask</th>`) appears in one file.

### Command section template

Every native opcode section uses one element order (gold references: `commands/Move.tsx`, `commands/Admin.tsx`):

`DocSection` -> intro `<p>` (one sentence, ends "Opcode `0xNN`.") -> `pre.api-signature` -> badge `<p>` -> `PAYLOAD` label + `byte-table` (or `<p>No payload (...).</p>`) -> optional detail table (`ACTIONS`/`TARGETS`/`LEVELS`/`SELECTORS`/`FLAGS`) -> `EFFECT` label + `<p>` (ends "Library binding: ...") -> `EXAMPLE` label + `ByteStrip`.

Library method sections (gold reference: `library/Move.tsx`): `pre.api-signature` (bare `fn name(...) -> T`) -> badge `<p>` under each signature -> a primary table under its ALL-CAPS semantic label -> description `<p>` -> `EXAMPLE` label + `<pre><code>`. Every table in a method section carries a label, and every code example carries `EXAMPLE`. The label names what the table holds: `PARAMETERS` (args), `RETURNS` (a returned struct's fields), `EFFECT` (state changes), `ACTIONS`/`BUTTONS`/`TARGETS`/`LEVELS` (enum detail), `FUNCTIONS`/`CONSTRUCTORS`/`QUERIES` (a grouped section's calls). Index and concept sections (Introduction, the Types page, `Connection#handshake`/`#zero-config`, `Lifecycle#keepalive`) use unlabeled tables and are not method sections.

### Capitalisation

- Table `<th>` headers: sentence case (first word capitalised, rest lowercase); code-identifier headers stay in `<code>` with source case.
- `byte-table` Notes cells: lowercase fragment, no trailing period.
- `api-params` description cells (Effect / Description / Meaning ...): full sentence, ending in a period.
- Short value/label/code cells: no trailing period.
- `api-response-label` divs: ALL-CAPS.

## Terseness

The signature, the table, and the example carry the content. Prose is near zero.
- Outside tables and code blocks, a section has AT MOST 2 short sentences (the page header at most 3). Prefer 1, or zero when the table and example already say it.
- Delete: narration and transitions ("you work in two halves", "first ... second ..."), second-person hand-holding ("you'll", "a junior wants", "so you can"), and any sentence that restates what a table or example already shows.
- If you're explaining how to use something in a paragraph, you're doing it wrong: put it in the example. If you're describing fields/variants in prose, put them in a table.
- When in doubt, cut.

## Styling

- Docs and Guide pages are built from the shell: `PageHeader` first, then a `DocSection` per section, `IndexRow` for a list of links, `ByteStrip` for a frame, `Filter` over a long table or list.
- Dashboard pages are built from the shell too, never MidnightUI's `Card`: `PageHeader` (its `aside` holds the page's state or action), then `PageTabs` with a `Pane` per tab, each holding `Panels` of `Panel`s (a panel's heading is the docs h2 with its rule; `Stack` makes a column). A choice of ≤4 options is `Segmented` (it stacks in one column where a row doesn't fit), ≥5 is `Select` (with `filter` when long), a slider is `Range`, a log is `LogBox`. MidnightUI's `Button`, `Chip`, `NumberInput`, `TextField` and `Checkbox` stay, restyled by the theme. Dashboard styles live in `src/styles/theme/dashboard.css`; no inline style objects. No subtitles under a page or panel title, no flavour text; a caps label is muted, never blue.
- A tab is the hash (`/dashboard#options`). An element id inside a tab opens it, even one that renders later (after Connect or a fetch).
- `bun run dev`, then any dashboard page with `?fakebox`: Connect finds a fake box (`src/dev/fakeBox.ts`) that answers every query, for looking at the connected pages without hardware.
- Site styles live in `src/styles/theme/`, imported after MidnightUI's `global.css` so the theme's tokens win. Those files are editable; `global.css` and `src/components/` / `src/styles/components/` are not. Element styles take their scope through `:where()` so the spacing rules after a heading or a label win: 44px from the last ink to a section's rule, 44px from the rule to the heading's capitals, 24px from the heading's baseline to the content.
- No emojis.
- Terse, declarative wording. No filler, no marketing language. De-AI it: no "robust/seamless/leverage", no "**Bold**: explanation" bullets, and use contractions.
- No em-dashes or en-dashes (rewrite with commas, periods, parentheses, or "to" for ranges) and no unicode minus (use "-"). Text a reader sees may use ≥, ≤ and ×; identifiers, comments and code samples stay ASCII. Verify with a unicode-dash scan before committing.

### Page patterns

| Class | Used on | For |
|---|---|---|
| `PageHeader` | first element | The page's one h1 (its registry title), crumbs to the parent, and the intro body. No subtitle: a page opens on its title and first paragraph |
| `DocSection` | every section | `id` (the anchor), `title`, `caption` (a sentence-case noun phrase, no trailing period) |
| `ByteStrip` | a frame on the wire | Each value over its field name, the payload lit apart from the framing |
| `api-signature` | `<pre>` | An opcode or method signature line only |
| `api-response-label` | `<div>` | ALL-CAPS labels. Native: PAYLOAD, EFFECT, EXAMPLE, ACTIONS, TARGETS, LEVELS, SELECTORS, FLAGS. Library adds: PARAMETERS, RETURNS, FUNCTIONS, CONSTRUCTORS, QUERIES, BUTTONS. |
| `api-params` | `<table>` | Parameter and reference tables, inside `<div class="table-scroll">` |
| `byte-table` | `<table>` | Wire and byte-layout tables (columns Offset / Field / Type / Notes), inside `<div class="table-scroll">` |
| `callout` | `<div>` | Notes (`--info`, `--warning`, `--danger`), labelled Note, Warning, Danger by the theme |
| `diagram` | `<pre>` | ASCII flow diagrams. A frame's bytes are a `ByteStrip`. Any other ASCII byte grid is fixed-width (each cell exactly 8 chars, `+--------+` borders); conformance checks this. |

**Badges.** One `api-badge` span under each signature.

| Modifier | Text | When |
|---|---|---|
| `--executed` (blue) | Fire-and-forget | It sends a frame and expects no reply |
| `--executed` (blue) | No round-trip | It touches no wire at all (type conversions, port scans, `logs`/`counters`) |
| `--responded` (white) | Blocks | It waits for the box's reply ("Returns RESP" / "Reply" on native) |
| `--warning` (amber) | Unsolicited | |

**Links.** Internal: the router `<A href="/...">`. External (crate, tool, chip, spec, std type): a
plain `<a href="https://..." target="_blank" rel="noreferrer">`. Link the first prose mention per
page, never inside a `<pre>` or another link, with a fixed URL (e.g. crates.io for a crate). Leave an
existing internal `<A>` alone; never wrap an external `<a>` around or inside it.

### Mobile

- Every table sits in `.table-scroll`, so a wide one scrolls inside its box and never the page. Even so, avoid tables of 3+ columns with long `code` content.
- Inline `code` wraps; `pre` blocks scroll inside their box.

## Favicon and link previews

The favicon lives in `public/favicon.svg` (served at `/favicon.svg`), and two PNGs are made from it:

| File | Size | Use |
|---|---|---|
| `public/favicon.png` | 512 px, 256-colour palette | Tab icon where SVG isn't supported; every page view may fetch it, so keep it small |
| `public/apple-touch-icon.png` | 180 px, opaque | iOS home screen and Safari |

```bash
magick -background none -density 2048 public/favicon.svg -resize 1024x1024 -depth 8 -strip /tmp/icon-1024.png
python3 - <<'PY'
from PIL import Image  # Pillow built with libimagequant
src = Image.open('/tmp/icon-1024.png').convert('RGBA')
src.resize((512, 512), Image.LANCZOS).quantize(colors=256, method=Image.Quantize.LIBIMAGEQUANT,
    dither=Image.Dither.FLOYDSTEINBERG).save('public/favicon.png', optimize=True)
touch = Image.new('RGBA', (180, 180), src.getpixel((512, 80))[:3] + (255,))
touch.alpha_composite(src.resize((180, 180), Image.LANCZOS))
touch.convert('RGB').save('public/apple-touch-icon.png', optimize=True)
PY
```

`src/index.html` carries Home's head; `RouteMeta.tsx` rewrites title, description, canonical, Open Graph, Twitter, `theme-color` and JSON-LD per route from the registry.

**Link cards.** Every page, Help answer, release and device has a 1200 x 630 card: the page header drawn as an image, from the data the page renders.

| Unit | Job |
|---|---|
| `src/app/card/content.ts` | What a card says (crumb, title, description or list, address, fact, colour), and `cardUrl`: the card's address, carrying a hash of what it says |
| `src/app/card/layout.ts`, `svg.ts` | `layout.ts` fits the title from 140 px down to 56 px in two lines and clamps the rest with an ellipsis, using the font metrics. `svg.ts` draws the SVG, its text as glyph outlines |
| `server/og.ts` | `/og/{path}.png` (Home is `/og/index.png`), drawn by resvg (wasm) on first request and kept by hash. An address with the current `?v=` is cached for a year, any other for 5 minutes |
| `server/og/fonts/` | Inter 400 and 700 and IBM Plex Mono 500 as TrueType, made from `public/fonts` by `scripts/card-fonts.py` (fonttools and brotli); run it again when those fonts change |

A change to how a card is drawn (`layout.ts`, `svg.ts`, the fonts) fails `tests/unit/card-render.test.ts` until you raise `STYLE` in `content.ts` and record the new digest there. Without that, the card's address doesn't change and caches keep the old image for a year. The same test fits the card of every page, Help answer and listed device.

**`theme-color`** is the stripe Discord draws down an embed's edge: blue, or a device's verdict colour. The served HTML carries it. The script right after the tag sets it to black before the page paints, so a phone's address bar stays black. `RouteMeta` keeps the colour in `data-embed`, and the prerender copies it into `content` for the snapshot.

## Content rules

- Native pages document the wire protocol and observable device behaviour, byte-exact. The authoritative source is the firmware's `docs/protocol/control-protocol.md`.
- Library pages document the `medius` crate as it is (1:1 firmware bindings plus connect/keepalive/reconnect infrastructure; no input automation or gestures).
- Document guarantees, not implementation tells. The firmware is closed; do not document the internal transparency/cloning mechanism (e.g. how baselines are seeded or how vendor fields are tracked), specific mouse-model quirks, or microsecond timing figures. State the guarantees (byte-identical clone, additive injection, native-equivalent idle, safety auto-clear) and the full protocol.
- Do not invent facts. If a value isn't confirmed, leave it out.

## Deployment

CI (`.github/workflows/ci.yml`) builds the app and a multi-arch Docker image on every push to `main`, pushes it to `ghcr.io/<repo>` (lowercased: `ghcr.io/k4hvh/medius-docs`) and tags it `latest` on `main`. `docker-compose.yml` runs that image. The Dockerfile builds with Bun, downloads the answer model, prerenders the pages and serves `dist/` via `serve.ts` from production `node_modules` on `oven/bun:1-debian`. Before the image build, CI runs `scripts/lastmod.mjs` over the full git history. It writes each page's last commit date to `src/generated/lastmod.json`, for the sitemap and `dateModified`. A local build has no dates.

## Usage stats

The dashboard reports each box it connects to, the device the box clones, and every flash to `POST /api/stats/event`. `GET /api/stats` serves the totals the Stats page draws. Both live in `server/stats/` and run under `serve.ts` and the vite dev server alike.

| Piece | Where |
|---|---|
| Database | SQLite at `STATS_DB` (default `data/stats.db`, ignored by git). `bun:sqlite` in production, `node:sqlite` under vite and vitest |
| Box identity | A keyed hash of the MAC; the key is made once and kept in the database. The raw MAC is never stored. Only a box event marks a box active |
| Country | Cloudflare's `CF-IPCountry`; no IP address is stored |
| Limits | 2 KB per body (nothing past it is read), 60 events/min per client (an IPv6 /64 counts as one client), 1200/min in all, foreign `Origin` refused; totals cached for 1 min |
| Production | The compose file's `medius-stats` volume at `/app/data`. Redeploy the stack with it, or every restart resets the counts |

Unit tests never count: under vitest the provider builds no sink. A dev server writes to `data/stats.db` in the checkout; delete that file to reset the counts to zero.

## Adding a page

1. Create the component under `src/app/pages/`: a `PageHeader` (with the intro body), then a `DocSection id="..."` per section.
2. Add it to `PAGES` in `src/app/lazyPages.ts` (`codePage` if it shows highlighted code) and a `<Route>` in `App.tsx`.
3. Add its entry to `src/app/routes.ts` in sidebar order: section, group, nav label, icon, title, and a description of 50-155 characters that no other page uses.
4. Search finds it once built; add keywords to `src/app/search/extra.ts` only for names the page never uses.
5. Follow the command/method template and the consistency rules above. Link to canonical tables; never duplicate them.

## Conformance gate

`npm run conformance` (also run by `npm test` and CI) checks that every page is shaped like its
siblings: drift that prose and correctness checks can't see.

Every rule is **derived, not asserted**. A structural rule fires only where ≥85% of the corpus already
agrees. A punctuation rule is measured against the majority **on that page**, so it fires only on
stragglers in an otherwise consistent page. Each rule prints the rate it was derived from, so changing
the corpus changes the rule.

Written against CLAUDE.md alone, the checker produced 466 "findings": 183 were one page's internally
consistent style and 116 were type cards measured as method sections. Measure first; a rule that fires
on the majority is wrong.

When it flags something you believe is correct, either the page or the rule is wrong. If the page is
right, teach the rule the distinction the page makes (a dispatch card whose variants carry the examples, a byte grid
against a topology diagram). Never widen a threshold to quiet the report.

## Landing captures

`src/app/data/descriptorSample.json` and `feedSample.json` are bench captures from medius-fw's
`tools/rig/descriptor_capture.py` (the mouse's descriptors, read through the box, beside the clone's; the
capture fails on any differing byte) and `feed_capture.py` (the reports the PC took while MOVE injected
into native motion). Recapture them; never edit them by hand.

