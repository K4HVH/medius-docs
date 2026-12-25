import type { Component } from 'solid-js';
import { A } from '@solidjs/router';
import { PageHeader } from '../../shell/PageHeader';
import { DocSection } from '../../shell/DocSection';

const Lifecycle: Component = () => {
  return (
    <>
      <PageHeader>
        <p>The library holds overrides past the box's <A href="/native/injection#safety">silence-timeout clear</A>, and restores them after a dropped link or when the box drops them.</p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Call</th><th>Does</th></tr></thead>
            <tbody>
              <tr><td><A href="/library/guides/connection#keepalive"><code>keepalive</code></A> (automatic)</td><td>Holds an override past the silence timeout.</td></tr>
              <tr><td><A href="/library/lifecycle#reapply"><code>reapply</code></A></td><td>Re-sends the held overrides so the box matches the library.</td></tr>
              <tr><td><A href="/library/lifecycle#reconnect"><code>reconnect</code></A></td><td>Rescans, reopens the port, and restores held state after a dropped link.</td></tr>
              <tr><td><A href="/library/lifecycle#restart">session recovery</A> (automatic)</td><td>After a device-chip restart or a session release, re-sends held state once the box has a clone again. Does the same when a pad connects to its dongle or puck.</td></tr>
            </tbody>
          </table>
        </div>
      </PageHeader>

      <DocSection id="reapply" title="reapply" caption="Re-send held overrides">

        <pre class="api-signature">fn reapply(&self) -&gt; Result&lt;()&gt;</pre>
        <p>
          <span class="api-badge api-badge--executed">Fire-and-forget</span>
        </p>

        <p>
          Sends one frame for each override below, lock, catch subscription, rewrite rule and transform the
          library holds.{' '}
          <A href="/library/lifecycle#reconnect"><code>reconnect</code></A> does the same after a drop.
        </p>

        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::Button;

device.press(Button::LEFT)?;
device.reapply()?; // re-assert the held override, e.g. after a box reset`}</code></pre>

        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`// The no-op case: reset clears every override, so reapply sends nothing.
device.reset()?;
device.reapply()?;`}</code></pre>

        <div class="api-response-label">OVERRIDES</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Held</th><th>Set by</th><th>Ended by</th></tr></thead>
            <tbody>
              <tr><td>press or forced release of a <A href="/library/types/structs#usage"><code>Usage</code></A></td><td><A href="/library/inject#press"><code>press</code></A>, <A href="/library/inject#press"><code>force_release</code></A></td><td><A href="/library/inject#press"><code>release</code></A></td></tr>
              <tr><td>pad value</td><td><A href="/library/move#move-stick"><code>move_stick</code></A> and the other pad moves</td><td>the same move at <code>0</code></td></tr>
              <tr><td>finger position</td><td><A href="/library/move#move-finger"><code>move_finger</code></A></td><td>the same call at <code>0, 0</code></td></tr>
              <tr><td>motor, trigger effect or light</td><td><A href="/library/output#output"><code>output</code></A></td><td><A href="/library/output#release"><code>release</code></A></td></tr>
            </tbody>
          </table>
        </div>
        <p>
          <A href="/library/admin#reset"><code>reset</code></A> ends them all.
        </p>
      </DocSection>

      <DocSection id="reconnect" title="reconnect" caption="Rescan, reopen the port, and restore held state">

        <pre class="api-signature">fn reconnect(&self) -&gt; Result&lt;()&gt;</pre>
        <p><span class="api-badge api-badge--responded">Blocks</span></p>

        <p>
          The reader thread reconnects by itself on any read error. It retries after 100&nbsp;ms, then at
          up to 2&nbsp;s apart, until the box is back. Call this only to force a rescan.
        </p>
        <p>
          It blocks while it rescans, reopens the port and matches the box's MAC from its version reply.
          It errors if the box can't be found or opened.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Call or stream</th><th>While the link is down</th></tr></thead>
            <tbody>
              <tr><td>a command or query</td><td>Returns <A href="/library/types/errors"><code>Error::Io</code></A>. Call it again once the link is back.</td></tr>
              <tr><td>a release, unlock or removal</td><td>Returns <A href="/library/types/errors"><code>Error::Io</code></A>, and is sent on the reconnect.</td></tr>
              <tr><td>a query already sent</td><td>Returns <A href="/library/types/errors"><code>Error::QueryTimeout</code></A>.</td></tr>
              <tr><td>an open <A href="/library/catch#catch-events">event</A>, <A href="/library/catch#input-events">input</A> or <A href="/library/diagnostics#logs">log</A> stream</td><td>Stays open with nothing arriving, and carries on after the reconnect.</td></tr>
            </tbody>
          </table>
        </div>
        <p>On each call:</p>
        <ol>
          <li>
            Rescans for the box by <A href="/native/transport">USB identity</A>: vendor ID{' '}
            <code>0x1A86</code>, product ID <code>0x55D3</code>.
          </li>
          <li>
            Reopens the port. A box on another protocol, as after a reflash, returns{' '}
            <A href="/library/types/errors"><code>Error::BadProtoVer</code></A> and stays
            disconnected.
          </li>
          <li>
            Re-applies held overrides, as{' '}
            <A href="/library/lifecycle#reapply"><code>reapply</code></A> does. If the box's{' '}
            <A href="/native/connection#hello">hello</A> arrives during the rescan, the box booted
            while the link was down. It then gets held state through{' '}
            <A href="/library/lifecycle#restart">session recovery</A>.
          </li>
          <li>Bumps the reconnect counter.</li>
        </ol>

        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`// After an unplug and replug, force a rescan and confirm it.
let before = device.counters().reconnects;
device.reconnect()?;
let after = device.counters().reconnects;
assert!(after > before);`}</code></pre>

        <div class="callout callout--info">
          <p>
            <code>reconnects</code> is a{' '}
            <A href="/library/diagnostics#counters">diagnostics</A> counter.
          </p>
        </div>
      </DocSection>

      <DocSection id="restart" title="Session recovery" caption="Re-sending what the box dropped">
        <p>
          The box drops what a host set in two cases: when its device chip boots, and when it
          releases the session without a boot (counted in{' '}
          <A href="/library/types/structs#stats"><code>Stats::session</code></A>). The library notices
          both, waits for a clone and re-sends what it holds.{' '}
          <A href="/library/diagnostics#counters"><code>restarts</code></A> counts only the boots.
        </p>
        <pre class="diagram">{`  box                                                    library
  boots    ---- RESP(VERSION), SEQ 0 ----------------->  a hello it did not ask for: a restart
  release  <--- QUERY(STATS) --------------------------  on the keepalive
           ---- RESP(STATS) -------------------------->  session moved: a release
           <--- QUERY(CAPS), repeated -----------------  until a HID interface is bound,
           ---- RESP(CAPS) --------------------------->  or, with none,
           <--- QUERY(DEVICE_INFO) --------------------  until a device is cloned
           ---- RESP(DEVICE_INFO) -------------------->
           <--- MOVE, INJECT, OUTPUT, LOCK, CATCH -----  } the held state
           <--- REWRITE, TRANSFORM --------------------  }
           <--- CLIP_SET, CLIP_TRIGGER ----------------  the clip's settings and triggers
           <--- QUERY(CLIP) ---------------------------
           ---- RESP(CLIP) --------------------------->  an empty ring: the loaded clip is lost
                                                         restarts += 1, for a restart only`}</pre>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Trigger</th><th>Detected by</th></tr></thead>
            <tbody>
              <tr><td>A device-chip restart</td><td>An unasked <A href="/native/connection#hello">ready hello</A> from the box after the handshake.</td></tr>
              <tr><td>A session release: a <code>RESET</code> the library did not send, the inter-chip link dropping, the real device detaching, a re-clone (<A href="/library/advanced/patch#apply-patch"><code>apply_patch</code></A>, <A href="/library/advanced/patch#clear-patch"><code>clear_patch</code></A>, an <A href="/library/options#allow-imperfect-clones">opt-in</A> toggle that re-presents the clone, another real device), a configuration switch by the game PC that takes away the mouse, keyboard, consumer control or pad, a pad dropping off its dongle or puck, control-PC silence, the opt-in turned off</td><td><code>Stats::session</code> moving. The keepalive reads it each tick while anything is held, and every 20 ms for 5 s after <code>apply_patch</code>, <code>clear_patch</code> or <code>allow_imperfect_clones</code>.</td></tr>
              <tr><td>A pad connecting to its dongle or puck, if the box discarded input while none was connected</td><td><code>Stats::session</code> moving.</td></tr>
              <tr><td>The library's <A href="/library/admin#reset"><code>reset</code></A></td><td>Counted by the box. The library holds nothing after it, so nothing is re-sent.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Held state</th><th>After a recovery</th></tr></thead>
            <tbody>
              <tr><td>Held presses, pad values, outputs, locks and scales, catch subscriptions, rewrite rules, transforms</td><td>Re-sent once the clone is up: at once if it stayed up, or after a detach, when a device is cloned again.</td></tr>
              <tr><td>Held pad buttons, fingers, values and outputs, with no pad on the dongle or puck</td><td>Discarded by the box, then re-sent when a pad connects.</td></tr>
              <tr><td>Clip settings, control triggers and packet triggers</td><td>Re-sent.</td></tr>
              <tr><td>Rewrite rules and consuming packet triggers, after <code>allow_imperfect_clones(false)</code></td><td>Dropped by the library as the box drops them.</td></tr>
              <tr><td>A loaded clip</td><td>Gone with the ring. <A href="/library/clip#lost"><code>ClipHandle::lost</code></A> reports it.</td></tr>
              <tr><td>An <A href="/library/led#led">LED</A> override</td><td>Not held, so not re-sent: call <code>led</code> again.</td></tr>
              <tr><td><A href="/library/options">Options</A> and <A href="/library/advanced/patch">patch sets</A></td><td>Kept in the box's NVS.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::{Axis, ClipBuilder, Device, Direction};

let device = Device::find()?;
let clip = device.clip();
let mut burst = ClipBuilder::new();
burst.move_by(4, 0);
device.scale(Axis::X, Direction::Both, 40)?;
clip.append(&burst)?;

let before = device.query_stats()?.session;
device.allow_imperfect_clones(true)?;
device.apply_patch()?;          // a re-clone: the box releases the session
// ... the library re-sends the scale once the new clone is up ...
if device.query_stats()?.session != before && clip.lost() {
    clip.append(&burst)?;       // the caller reloads the ring
}`}</code></pre>
      </DocSection>

      <DocSection id="async" title="On AsyncDevice" caption="reapply and reconnect, still direct">

        <p>
          <A href="/library/features/async"><code>AsyncDevice</code></A> exposes{' '}
          <code>reapply</code> and <code>reconnect</code> directly, with the same signatures.{' '}
          <code>reapply</code> fires and forgets; <code>reconnect</code> blocks.
        </p>

        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::AsyncDevice;

let device = AsyncDevice::open("/dev/ttyACM0")?;
device.reapply()?;     // re-assert held overrides
device.reconnect()?;   // blocks: rescan + reopen`}</code></pre>

        <div class="callout callout--info">
          <p>
            <code>into_inner</code> and <code>into_async</code> switch between the two views. The full
            async surface is on <A href="/library/features/async">async</A>.
          </p>
        </div>
      </DocSection>
    </>
  );
};

export default Lifecycle;
