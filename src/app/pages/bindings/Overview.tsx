import type { Component } from 'solid-js';
import { A } from '@solidjs/router';
import { PageHeader } from '../../shell/PageHeader';
import { DocSection } from '../../shell/DocSection';

const Overview: Component = () => {
  return (
    <>
      <PageHeader>
        <p>
          A <A href="/native/hardware">Medius box</A> sits between a mouse, keyboard or controller and a PC: it relays native
          reports untouched, and your program <A href="/native/injection">injects input</A> over a{' '}
          <A href="/native/transport">USB-serial link</A>.
        </p>
        <p>
          With the bindings, that program is <A href="/bindings/c">C / C++</A> or{' '}
          <A href="/bindings/python">Python</A> instead of{' '}
          <a href="https://crates.io/crates/medius" target="_blank" rel="noreferrer">Rust</a> and
          sends the same frames.
        </p>
        <pre class="diagram">{`        your program   ( C / C++ / Python )
                       │
        ┌──────────────▼──────────────┐
        │      language binding       │   ◀ these pages
        └──────────────┬──────────────┘
                       │   C ABI · medius.h + libmedius_capi
        ┌──────────────▼──────────────┐
        │     medius (Rust core)      │   ◀ the client library
        └──────────────┬──────────────┘
                       │   6 Mbaud USB-serial frames
        ┌──────────────▼──────────────┐
        │       the Medius box        │   ▶ real device + game PC
        └─────────────────────────────┘`}</pre>
        <div class="callout callout--info">
          <p>
            C and C++ are one binding: the header, <A href="/bindings/c"><code>medius.h</code></A>,
            compiles as both. The{' '}
            <A href="/native/quickstart">Quickstart</A> covers what the box does; the{' '}
            <A href="/library">Rust Library</A> and <A href="/native">Native API</A> define each
            command.
          </p>
        </div>
      </PageHeader>

      <DocSection id="pick" title="Languages" caption="Install, errors and cleanup per language">
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Language</th><th>Install</th><th>Errors</th><th>Cleanup</th><th>Use for</th></tr>
            </thead>
            <tbody>
              <tr>
                <td><A href="/bindings/python"><code>Python</code></A></td>
                <td><code><a href="https://pip.pypa.io" target="_blank" rel="noreferrer">pip</a> install medius</code></td>
                <td>raises <A href="/bindings/python/types#errors"><code>MediusError</code></A></td>
                <td>automatic (<code><a href="https://docs.python.org/3/reference/datamodel.html#context-managers" target="_blank" rel="noreferrer">with</a></code> / <a href="https://docs.python.org/3/glossary.html#term-garbage-collection" target="_blank" rel="noreferrer">GC</a>)</td>
                <td>scripts, automation, prototyping</td>
              </tr>
              <tr>
                <td><A href="/bindings/c"><code>C / C++</code></A></td>
                <td>download the prebuilt library</td>
                <td>returns <A href="/bindings/c/types#errors"><code>MediusStatus</code></A></td>
                <td>manual (<A href="/bindings/c/api"><code>*_free</code></A>)</td>
                <td>C or C++ apps, embedding, a base for another <a href="https://en.wikipedia.org/wiki/Foreign_function_interface" target="_blank" rel="noreferrer">FFI</a></td>
              </tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="coverage" title="Coverage" caption="Capability per language">
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Capability</th><th>C / C++</th><th>Python</th></tr>
            </thead>
            <tbody>
              <tr><td><A href="/library/connection">Connect, find, clone the link</A></td><td>yes</td><td>yes</td></tr>
              <tr><td><A href="/library/move">Move the cursor, wheel, sticks, triggers, sensors</A></td><td>yes</td><td>yes</td></tr>
              <tr><td><A href="/library/inject">Inject buttons, keys, media</A></td><td>yes</td><td>yes</td></tr>
              <tr><td><A href="/library/output">Set motors, trigger effects, lights</A></td><td>yes</td><td>yes</td></tr>
              <tr><td><A href="/library/lock">Lock or weigh controls</A></td><td>yes</td><td>yes</td></tr>
              <tr><td><A href="/library/transform">Swap, remap or copy controls</A></td><td>yes</td><td>yes</td></tr>
              <tr><td><A href="/library/catch">Catch live input (streams)</A></td><td>yes</td><td>yes</td></tr>
              <tr><td><A href="/library/clip">Buffered clip playback</A></td><td>yes</td><td>yes</td></tr>
              <tr><td><A href="/library/options">Options &amp; LED</A></td><td>yes</td><td>yes</td></tr>
              <tr><td><A href="/library/requests">Queries (version, health, caps)</A></td><td>yes</td><td>yes</td></tr>
              <tr><td><A href="/library/features/mock">Mock box (testing)</A></td><td>build flag</td><td>build flag</td></tr>
              <tr><td><A href="/library/update">Update firmware</A></td><td>yes</td><td>yes</td></tr>
              <tr><td><A href="/library/features/async">Async</A></td><td colspan="2">sync only; build async on the stream timeouts (see each Streams page)</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          Mock is off by default; each binding's <strong>Build &amp; features</strong>{' '}
          page shows how to turn it on.
        </p>
      </DocSection>
    </>
  );
};

export default Overview;
