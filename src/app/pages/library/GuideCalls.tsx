import type { Component } from 'solid-js';
import { A } from '@solidjs/router';
import { PageHeader } from '../../shell/PageHeader';
import { DocSection } from '../../shell/DocSection';

const GuideCalls: Component = () => {
  return (
    <>
      <PageHeader id="call-kinds">
        <p>
          Every <A href="/library/connection"><code>Device</code></A> method is one of three kinds,
          tagged with a badge on the <A href="/library">API pages</A>.
        </p>

        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Badge</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><span class="api-badge api-badge--executed">Fire-and-forget</span></td><td>Writes one frame, returns once the bytes are out, no reply.</td></tr>
              <tr><td><span class="api-badge api-badge--responded">Blocks</span></td><td>Sends a <A href="/native/commands/requests#requests"><code>QUERY</code></A> and waits for the correlated <A href="/native/commands/requests#resp"><code>RESP</code></A>.</td></tr>
              <tr><td><span class="api-badge api-badge--executed">No round-trip</span></td><td>Reads state the library already holds; can't fail on the link.</td></tr>
            </tbody>
          </table>
        </div>

        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`device.move_rel(100, -50)?;      // fire-and-forget: one frame out, no reply
let v = device.query_version()?; // blocks: waits for the box to reply
let c = device.counters();       // no round-trip: local snapshot, nothing on the wire`}</code></pre>
      </PageHeader>

      <DocSection id="why-async" title="Async queries" caption="Methods that await a reply">
        <p>
          With the <A href="/library/features/async"><code>async</code></A> feature, the methods below are{' '}
          <code>async fn</code>s on <code>AsyncDevice</code>. Every other method stays synchronous.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Method</th><th>Awaits</th></tr></thead>
            <tbody>
              <tr><td>the queries, listed on <A href="/library/requests#async">Requests</A></td><td>The <A href="/native/commands/requests#resp"><code>RESP</code></A>.</td></tr>
              <tr><td><A href="/library/advanced/transfer#async"><code>transfer</code></A>, <A href="/library/advanced/transfer#async"><code>transfer_timeout</code></A></td><td>The real device's reply.</td></tr>
              <tr><td><A href="/library/advanced/rewrite#async"><code>set_rewrite</code></A>, <A href="/library/advanced/patch#async"><code>apply_patch</code></A></td><td>The box's imperfect-clone opt-in state.</td></tr>
              <tr><td><A href="/library/advanced/raw#async"><code>raw</code></A></td><td>Nothing: the future is ready at once.</td></tr>
              <tr><td>the <A href="/library/update#async">update</A> calls</td><td>The end of the call, which runs on a separate thread.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="block-on" title="Futures without a runtime" caption="futures::executor::block_on">
        <p>
          <a href="https://docs.rs/futures/latest/futures/executor/fn.block_on.html" target="_blank" rel="noreferrer"><code>block_on</code></a>{' '}
          runs one future to completion on the current thread, with no async runtime.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use futures::executor::block_on;
use medius::Device;

let device = Device::find()?.into_async();
let v = block_on(device.query_version())?;
println!("{v}");`}</code></pre>
        <div class="callout callout--info">
          <p>
            Inside an async <code>main</code>, <code>.await</code> the same future instead. It runs
            unchanged under{' '}
            <a href="https://tokio.rs" target="_blank" rel="noreferrer"><code>tokio</code></a>,{' '}
            <a href="https://crates.io/crates/async-std" target="_blank" rel="noreferrer"><code>async-std</code></a>, or{' '}
            <a href="https://crates.io/crates/smol" target="_blank" rel="noreferrer"><code>smol</code></a>.
          </p>
        </div>
      </DocSection>

      <DocSection id="timeouts" title="Query timeout" caption="Default timeout and QueryTimeout">
        <p>
          A query, sync or async, waits{' '}
          <A href="/library/connection#zero-config"><code>DEFAULT_QUERY_TIMEOUT</code></A> (1&nbsp;s),
          then returns <code>Err(Error::QueryTimeout)</code>.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`match device.query_health() {
    Ok(h) => println!("{h:?}"),
    Err(medius::Error::QueryTimeout) => eprintln!("no reply in time"),
    Err(e) => return Err(e),
}`}</code></pre>
        <div class="callout callout--info">
          <p>
            <code>QueryTimeout</code> is a query past its deadline; <code>NoReply</code> is a silent
            handshake. Both are on <A href="/library/types/errors">Errors</A>.
          </p>
        </div>
      </DocSection>

      <DocSection id="smooth-motion" title="Smooth motion" caption="Subdivide the delta, pace the steps">
        <p>
          <A href="/library/move#move-rel"><code>move_rel</code></A> applies its delta at once. To
          spread it over time, send smaller steps ~1&nbsp;ms apart.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use std::thread::sleep;
use std::time::Duration;

// ~400 counts right over 200 steps (~200 ms at 1 kHz).
for _ in 0..200 {
    device.move_rel(2, 0)?;
    sleep(Duration::from_millis(1));
}`}</code></pre>
        <div class="callout callout--warning">
          <p>
            The library applies no rate limit: a loop with no sleep queues frames faster than 6 Mbaud
            drains.
          </p>
        </div>
      </DocSection>

      <DocSection id="clicking" title="Clicks" caption="Press, wait, release">
        <p>
          A click is <A href="/library/inject#inject"><code>press</code></A>, a wait, then{' '}
          <A href="/library/inject#inject"><code>release</code></A>, which clears only the box's override.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use std::{thread, time::Duration};
use medius::Button;

device.press(Button::LEFT)?;
thread::sleep(Duration::from_millis(20));
device.release(Button::LEFT)?;`}</code></pre>
        <p>
          <A href="/library/admin#reset"><code>reset</code></A> drops every override at once.{' '}
          <A href="/library/lifecycle#reapply"><code>reapply</code></A> re-asserts a held press on
          reconnect.
        </p>
      </DocSection>
    </>
  );
};

export default GuideCalls;
