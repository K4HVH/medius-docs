import type { Component } from 'solid-js';
import { A } from '@solidjs/router';
import { PageHeader } from '../../../shell/PageHeader';
import { DocSection } from '../../../shell/DocSection';

const Tracing: Component = () => {
  return (
    <>
      <PageHeader>
        <p>
          The <code>tracing</code> feature emits a span and events to{' '}
          <a href="https://docs.rs/tracing" target="_blank" rel="noreferrer"><code>tracing</code></a>{' '}
          as the crate works the link, with no new functions and no behaviour change. A{' '}
          <A href="/library/features/tracing#subscriber">subscriber</A> reads them.
        </p>
        <pre><code class="language-bash">cargo add medius --features tracing</code></pre>
        <p>
          Off by default. When off, the macros expand to nothing and cost nothing at runtime.
        </p>
      </PageHeader>

      <DocSection id="targets" title="Targets and levels" caption="What the crate emits and where">
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Target</th><th>Levels</th><th>Emitted</th></tr>
            </thead>
            <tbody>
              <tr>
                <td><code>medius::device</code></td>
                <td><code>INFO</code>, <code>DEBUG</code>, <code>WARN</code></td>
                <td>
                  The <code>connect</code> span and <code>connected</code> event (<code>INFO</code>),
                  handshake retries (<code>DEBUG</code>) and failures (<code>WARN</code>), query resolved
                  (<code>DEBUG</code>) and timed out (<code>WARN</code>), a blocking{' '}
                  <code>transfer</code> resolved (<code>DEBUG</code>) and timed out (<code>WARN</code>)
                  with <code>ep</code> and <code>seq</code>, the <code>reconnected</code> and session
                  recovery events (<code>INFO</code>), plus box logs re-emitted at their level with{' '}
                  <code>device_log=true</code>.
                </td>
              </tr>
              <tr>
                <td><code>medius::transport</code></td>
                <td><code>TRACE</code></td>
                <td>One event per frame written or read, with <code>dir</code>, <code>opcode</code>, <code>seq</code>, and <code>len</code>.</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div class="callout callout--info">
          <p>
            Keepalive frames show up as ordinary <code>medius::transport</code> tx events.
          </p>
        </div>
      </DocSection>

      <DocSection id="spans" title="connect span" caption="Spans wrap related events">
        <p>
          The <code>connect</code> span wraps the handshake, and the retry and <code>connected</code>{' '}
          events nest inside it. The <code>connected</code> event carries the numbers{' '}
          <A href="/library/requests#version"><code>query_version</code></A> returns as a{' '}
          <A href="/library/types/structs#version"><code>Version</code></A>.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`// With "medius=debug" and a box that replies on the second probe, the
// fmt subscriber prints the span name on each nested event:
//   DEBUG connect: medius::device: handshake: version probe timed out, retrying
//   INFO  connect: medius::device: connected proto_ver=12 fw_major=3 fw_minor=6 fw_patch=0
// "connect:" is the span; the rest is the event with its fields.`}</code></pre>
      </DocSection>

      <DocSection id="events" title="Frames, device logs, and reconnects" caption="Transport, log and recovery events">
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Message</th><th>Emitted on</th><th>Fields</th></tr>
            </thead>
            <tbody>
              <tr>
                <td>none (<code>medius::transport</code>)</td>
                <td>Each frame the <A href="/library/diagnostics#counters"><code>frames_tx</code> and <code>frames_rx</code></A> counters count</td>
                <td><code>dir</code>, <code>opcode</code>, <code>seq</code>, <code>len</code></td>
              </tr>
              <tr>
                <td>the text the <A href="/library/diagnostics#logs"><code>logs</code></A> stream yields</td>
                <td>Each <A href="/native/commands/admin#log"><code>LOG</code></A> frame, at its <A href="/library/types/enums#log-level"><code>LogLevel</code></A></td>
                <td><code>device_log=true</code></td>
              </tr>
              <tr>
                <td><code>reconnected</code></td>
                <td>A recovered link</td>
                <td><code>port</code>, <code>reason</code></td>
              </tr>
              <tr>
                <td><code>device chip restarted</code></td>
                <td>A device-chip boot, before <A href="/library/lifecycle#restart">session recovery</A></td>
                <td>-</td>
              </tr>
              <tr>
                <td><code>the box released the session</code></td>
                <td>A move of <A href="/library/types/structs#stats"><code>Stats::session</code></A>, before session recovery</td>
                <td><code>session</code></td>
              </tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`// medius::transport=trace, one line per frame:
//   TRACE medius::transport: dir="tx" opcode=1 seq=7 len=4
// a box log, mirrored:
//   WARN  medius::device: mouse detached device_log=true
// a recovered link:
//   INFO  medius::device: reconnected port="/dev/ttyACM0" reason="rescan"
// a restarted device chip, and a session the box released:
//   INFO  medius::device: device chip restarted
//   INFO  medius::device: the box released the session session=3`}</code></pre>
      </DocSection>

      <DocSection id="subscriber" title="Install a subscriber" caption="Print the events to stderr">
        <p>
          Add a subscriber alongside the feature, usually{' '}
          <a href="https://docs.rs/tracing-subscriber" target="_blank" rel="noreferrer"><code>tracing-subscriber</code></a>,
          whose <a href="https://docs.rs/tracing-subscriber/latest/tracing_subscriber/fmt/index.html" target="_blank" rel="noreferrer"><code>fmt</code></a>{' '}
          subscriber writes lines to stderr. Call <code>init()</code> once before opening. Without a
          subscriber, every span and event is discarded.
        </p>
        <pre><code class="language-bash">cargo add tracing-subscriber</code></pre>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::Device;

tracing_subscriber::fmt::init();

let device = Device::find()?;
device.move_rel(10, 0)?;
// stderr carries the connect span and an INFO event, e.g.:
//   INFO  connect: medius::device: connected proto_ver=12 fw_major=3 fw_minor=6 fw_patch=0`}</code></pre>
      </DocSection>

      <DocSection id="filtering" title="Filtering" caption="EnvFilter and RUST_LOG">
        <p>
          Transport events sit below the default <code>INFO</code> floor. Lower it with a per-target{' '}
          <a href="https://docs.rs/tracing-subscriber/latest/tracing_subscriber/filter/struct.EnvFilter.html" target="_blank" rel="noreferrer"><code>EnvFilter</code></a>{' '}
          (target names in <A href="/library/features/tracing#targets">targets</A>).
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`// Code-side: medius events at DEBUG, everything else at the default.
tracing_subscriber::fmt()
    .with_env_filter("medius=debug")
    .init();

// Or at runtime, no recompile:
//   RUST_LOG=medius=debug ./your-program
//   RUST_LOG=medius::transport=trace ./your-program   # every frame`}</code></pre>
        <div class="callout callout--warning">
          <p>
            <code>medius::transport=trace</code> emits one line per frame in both directions. Use it
            for wire-level bugs.
          </p>
        </div>
      </DocSection>

      <DocSection id="json" title="JSON output" caption="Structured events">
        <p>
          The JSON formatter writes each event as one object, fields as keys. Needs{' '}
          <code>tracing-subscriber</code>'s <code>json</code> feature.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`// cargo add tracing-subscriber --features json
tracing_subscriber::fmt()
    .json()
    .with_env_filter("medius=debug")
    .init();
// one JSON line per event, e.g.:
//   {"level":"INFO","target":"medius::device","fields":{"message":"connected","proto_ver":12}}`}</code></pre>
      </DocSection>
    </>
  );
};

export default Tracing;
