import type { Component } from 'solid-js';
import { A } from '@solidjs/router';
import { PageHeader } from '../../shell/PageHeader';
import { DocSection } from '../../shell/DocSection';

const Inject: Component = () => {
  return (
    <>
      <PageHeader>
        <p>
          <A href="/library/inject#inject"><code>inject</code></A> drives every momentary input, and{' '}
          <A href="/library/inject#press"><code>press</code>, <code>release</code> and{' '}
          <code>force_release</code></A> wrap it. Each call queues one{' '}
          <A href="/native/injection#fire-and-forget">fire-and-forget</A>{' '}
          <A href="/native/commands/inject"><code>INJECT</code></A> frame. A pad's sticks and triggers are
          on <A href="/library/move">Move</A>, and motors and lights are on{' '}
          <A href="/library/output">Output</A>.
        </p>
      </PageHeader>

      <DocSection id="inject" title="inject" caption="Press or release any usage">
        <pre class="api-signature">fn inject(&self, usage: impl Into&lt;Usage&gt;, action: Action) -&gt; Result&lt;()&gt;</pre>
        <p><span class="api-badge api-badge--executed">Fire-and-forget</span></p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Parameter</th><th>Type</th><th>Description</th></tr>
            </thead>
            <tbody>
              <tr><td><code>usage</code></td><td><code>impl Into&lt;<A href="/library/types/structs#usage">Usage</A>&gt;</code></td><td>A <A href="/library/types/structs#button"><code>Button</code></A>, <A href="/library/types/structs#key"><code>Key</code></A>, <A href="/library/types/structs#media-key"><code>MediaKey</code></A>, <A href="/library/types/enums#pad-button"><code>PadButton</code></A>, <A href="/library/types/enums#pad-touch"><code>PadTouch</code></A> or <code>Usage</code>. One the clone can't report is a no-op. A keyboard light returns <A href="/library/types/errors#errors"><code>Error::UnsupportedControl</code></A>: set it with <A href="/library/output#output"><code>output</code></A>.</td></tr>
              <tr><td><code>action</code></td><td><A href="/library/types/enums#action"><code>Action</code></A></td><td>Press, soft-release or force-release.</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          A click or chord is a press then a client-timed release.{' '}
          <A href="/library/admin#reset"><code>reset</code></A> releases every override.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::{Button, Key, MediaKey, PadButton, Action};

device.inject(Button::LEFT, Action::Press)?;        // mouse button
device.inject(Key::LEFT_SHIFT, Action::Press)?;     // keyboard key
device.inject(MediaKey::VOLUME_UP, Action::Press)?; // media key
device.inject(PadButton::South, Action::Press)?;    // pad button: A on Xbox, Cross on a DualSense`}</code></pre>
        <div class="callout callout--info">
          <p>
            While a dongle or puck has no pad connected, the box discards pad buttons and fingers. The
            library <A href="/library/lifecycle#restart">sends them again</A> once the pad connects.
          </p>
        </div>
      </DocSection>

      <DocSection id="press" title="Press and release" caption="press, release, force_release">
        <pre class="api-signature">fn press(&self, usage: impl Into&lt;Usage&gt;) -&gt; Result&lt;()&gt;</pre>
        <pre class="api-signature">fn release(&self, target: impl Into&lt;ReleaseTarget&gt;) -&gt; Result&lt;()&gt;</pre>
        <pre class="api-signature">fn force_release(&self, usage: impl Into&lt;Usage&gt;) -&gt; Result&lt;()&gt;</pre>
        <p><span class="api-badge api-badge--executed">Fire-and-forget</span></p>
        <p>
          Wrappers over <A href="/library/inject#inject"><code>inject</code></A>.{' '}
          <A href="/library/types/enums#release-target"><code>ReleaseTarget</code></A> is a{' '}
          <A href="/library/types/structs#usage"><code>Usage</code></A> or an{' '}
          <A href="/library/output#release">output</A>, which <code>release</code> gives back to the game.
        </p>
        <div class="api-response-label">EFFECT</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Call</th><th>Button, key, media usage or pad button</th><th>Pad finger</th></tr></thead>
            <tbody>
              <tr><td><code>press</code></td><td>Holds it down.</td><td>Puts it down where <A href="/library/move#move-finger"><code>move_finger</code></A> set it. A real finger in that slot is lifted first.</td></tr>
              <tr><td><code>release</code></td><td>Clears the box's press or force. A press on the real device stays down.</td><td>Lifts the injected finger. A real finger still on the pad comes back as a new contact.</td></tr>
              <tr><td><code>force_release</code></td><td>Forces it up, over a press on the real device too.</td><td>Lifts it, and a real finger too.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::{Button, Key, PadButton, PadTouch};

device.press(Button::LEFT)?;          // held down
device.release(Button::LEFT)?;        // box press cleared; a hold on the real device stays
device.force_release(Key::LEFT_GUI)?; // forced up over a hold on the real device
device.press(PadButton::DpadUp)?;     // the same calls for a game pad
device.press(PadTouch::First)?;       // a finger lands on the touchpad`}</code></pre>
      </DocSection>

      <DocSection id="async" title="On AsyncDevice" caption="Same calls, still synchronous">
        <p>
          <A href="/library/features/async"><code>AsyncDevice</code></A> queues these too, with no{' '}
          <code>.await</code>. Only calls that wait for a reply are <code>async</code>.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::{Button, Key};

// async_device: medius::AsyncDevice
async_device.press(Button::LEFT)?;   // no .await; queues the frame
async_device.press(Key::ESCAPE)?;`}</code></pre>
        <div class="callout callout--info">
          <p>
            Build an <code>AsyncDevice</code> with{' '}
            <code>cargo add medius --features async</code> and{' '}
            <A href="/library/connection#async"><code>AsyncDevice::open</code></A> or{' '}
            <code>Device::into_async</code>.
          </p>
        </div>
      </DocSection>
    </>
  );
};

export default Inject;
