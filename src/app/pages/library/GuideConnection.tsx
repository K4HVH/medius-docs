import type { Component } from 'solid-js';
import { A } from '@solidjs/router';
import { PageHeader } from '../../shell/PageHeader';
import { DocSection } from '../../shell/DocSection';

const GuideConnection: Component = () => {
  return (
    <>
      <PageHeader id="choosing-a-port">
        <p>
          <A href="/library/connection#open"><code>find</code></A> opens the first match. With several
          boxes, <code>find_medius</code> lists every match as a{' '}
          <A href="/library/types/structs#port-info"><code>PortInfo</code></A> (<code>path</code>,{' '}
          <code>vid</code>, <code>pid</code>, <code>serial</code>) without opening any. Then{' '}
          <A href="/library/connection#open"><code>open</code></A> the chosen one.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::{Device, find_medius};

let ports = find_medius();
for port in &ports {
    println!("{} (vid={:#06x} pid={:#06x})", port.path, port.vid, port.pid);
}

// open one (here, the first):
let port = ports.first().ok_or(medius::Error::NotFound)?;
let dev = Device::open(&port.path)?;`}</code></pre>
      </PageHeader>

      <DocSection id="threading" title="Threading and Clone" caption="Share one connection across threads">
        <p>
          <A href="/library/connection"><code>Device</code></A> is <code>Send + Sync</code> and clones
          cheaply (an <a href="https://doc.rust-lang.org/std/sync/struct.Arc.html" target="_blank" rel="noreferrer"><code>Arc</code></a> inside).
          One connection serves any number of threads, and every clone shares the open port.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use std::thread;

let worker = device.clone();
let handle = thread::spawn(move || {
    worker.move_rel(10, 0)
});
handle.join().unwrap()?;`}</code></pre>
      </DocSection>

      <DocSection id="concurrency" title="Concurrent queries" caption="join and cloning across tasks">
        <p>
          <A href="/library/features/async"><code>AsyncDevice</code></A> clones the same way across
          tasks.{' '}
          <a href="https://docs.rs/futures/latest/futures/future/fn.join.html" target="_blank" rel="noreferrer"><code>futures::future::join</code></a>{' '}
          awaits queries together.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`let (v, h) = futures::future::join(
    device.query_version(),
    device.query_health(),
).await;
let v = v?;
let h = h?;
println!("{v}, link_up={}", h.link_up);`}</code></pre>
        <div class="callout callout--info">
          <p>
            Only calls that wait for a reply need <code>.await</code>. The rest stay synchronous on either handle.
          </p>
        </div>
      </DocSection>

      <DocSection id="keepalive" title="Keepalive and holds" caption="Holds past the silence window">
        <p>
          If no frame arrives for the{' '}
          <A href="/native/injection#safety">silence window</A>, the box clears every injected input,
          pending move and output.
        </p>
        <p>
          A <code>Device</code> keeps overrides past the window. While anything is held, its
          background thread (<code>medius-keepalive</code>) sends{' '}
          <A href="/native/commands/requests#stats"><code>QUERY(STATS)</code></A> every{' '}
          <code>DEFAULT_KEEPALIVE_CADENCE</code> (500 ms). Each tick also re-sends held catch
          subscriptions, rewrite rules and transforms.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>State</th><th>Behaviour</th></tr>
            </thead>
            <tbody>
              <tr><td>Override held</td><td>Keepalive thread runs. The reply's <A href="/library/types/structs#stats"><code>session</code></A> counter shows whether the box needs held state again.</td></tr>
              <tr><td>Clip held</td><td>Keepalive thread runs while a <A href="/library/clip#clip">clip</A> is loaded (from <code>append</code> to <code>clear</code>), a clip setting is off its default, or a trigger of either kind is bound.</td></tr>
              <tr><td>Idle</td><td>No <code>QUERY(STATS)</code> ticks. A <A href="/library/lifecycle#restart">device-chip restart</A> still starts a recovery: <code>QUERY(CAPS)</code> every 50 ms (every 500 ms after the first 5 s) until the box has a clone, then one <code>QUERY(STATS)</code> and one <code>QUERY(CLIP)</code>.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::Button;

device.press(Button::LEFT)?;

// The keepalive thread sends QUERY(STATS), so the hold outlasts
// the 1000 ms silence window.
std::thread::sleep(std::time::Duration::from_secs(5));

device.reset()?;`}</code></pre>
        <p>
          An <em>override</em> is a control the box keeps as you set it, with{' '}
          <A href="/library/inject#inject"><code>press</code></A>,{' '}
          <A href="/library/inject#inject"><code>force_release</code></A>, a{' '}
          <A href="/library/move#move-stick">pad move</A> or{' '}
          <A href="/library/output"><code>output</code></A>. The library keeps a copy.
          After a dropped link, <A href="/library/lifecycle#reapply"><code>reapply</code></A> and{' '}
          <A href="/library/lifecycle#reconnect"><code>reconnect</code></A> restore it. After a
          device-chip restart or a <A href="/library/lifecycle#restart">released session</A>, the
          library restores it itself.
        </p>
      </DocSection>

      <DocSection id="release" title="Releasing the device" caption="Drop the handle; no close() call">
        <p>
          Dropping the last{' '}
          <A href="/library/guides/connection#threading"><code>Arc</code>-backed handle</A> runs its{' '}
          <a href="https://doc.rust-lang.org/std/ops/trait.Drop.html" target="_blank" rel="noreferrer"><code>Drop</code></a>{' '}
          and tears the connection down.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Step</th><th>Effect</th></tr>
            </thead>
            <tbody>
              <tr><td>Signal</td><td>Sets the stop flag the reader and keepalive threads watch.</td></tr>
              <tr><td>Join</td><td>Waits for both threads to exit.</td></tr>
              <tr><td>Close</td><td>Releases the serial port as the transport drops.</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          To return the box to passthrough at once, call <A href="/library/admin#reset"><code>reset</code></A> before drop.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`device.reset()?;   // passthrough now, not after the silence window
drop(device);      // tears down threads and closes the port`}</code></pre>
      </DocSection>
    </>
  );
};

export default GuideConnection;
