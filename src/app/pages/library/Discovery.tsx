import type { Component } from 'solid-js';
import { A } from '@solidjs/router';
import { PageHeader } from '../../shell/PageHeader';
import { DocSection } from '../../shell/DocSection';

const Discovery: Component = () => {
  return (
    <>
      <PageHeader id="discovery-overview">
        <p>
          <A href="/library/connection#open"><code>find</code></A> opens the first match. These calls
          list every box and open one by a stable{' '}
          <A href="/library/discovery#identity">identity</A>, or by the kind of device it clones.
        </p>
        <p>
          See also: <A href="/library/connection">connecting</A>,{' '}
          <A href="/library/guides/connection#choosing-a-port">choosing a port</A>, and the box{' '}
          <A href="/native/connection#handshake">handshake</A>.
        </p>
      </PageHeader>

      <DocSection id="list" title="list" caption="Enumerate every connected box">
        <pre class="api-signature">fn list() -&gt; Vec&lt;BoxInfo&gt;</pre>
        <p><span class="api-badge api-badge--responded">Blocks</span></p>
        <p>
          Returns one <A href="/library/types/structs#box-info"><code>BoxInfo</code></A> per connected
          box: its <A href="/library/types/structs#version"><code>Version</code></A> (protocol, MAC,
          name) and its cloned{' '}
          <A href="/library/types/structs#device-info"><code>DeviceInfo</code></A>. A box that doesn't
          speak <A href="/library/connection#zero-config"><code>PROTO_VER</code></A> has{' '}
          <code>device</code> <code>None</code>, so a box that needs a firmware update still shows
          up. Open it with <A href="/library/update#open-for-update"><code>open_for_update</code></A>{' '}
          to update it. On Linux, a box whose port another process holds open is left out. A box on
          firmware before 3.4.0 runs its control link at 4&nbsp;Mbaud and isn't listed: open it by
          its port with <A href="/library/update#open-for-update"><code>open_for_update</code></A>.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::Device;

for b in Device::list() {
    // id(): MAC hex; name(): readable label; a DeviceInfo displays as "VVVV:PPPP product".
    match &b.device {
        Some(d) => println!("{}  {}  {}  {}", b.id(), b.name(), d, b.port.path),
        None => println!("{}  {}  protocol {}: update its firmware", b.id(), b.name(), b.version.proto_ver),
    }
}`}</code></pre>
      </DocSection>

      <DocSection id="open-by-id" title="open_by_id" caption="Open the box with a given identity">
        <pre class="api-signature">fn open_by_id(id: &amp;str) -&gt; Result&lt;Device&gt;</pre>
        <p><span class="api-badge api-badge--responded">Blocks</span></p>
        <p>
          Opens the box whose identity matches <code>id</code>: the device chip's MAC hex (
          <A href="/library/types/structs#version"><code>Version::mac_hex</code></A>) or the CH343{' '}
          <A href="/library/types/structs#port-info">serial</A>. Returns{' '}
          <A href="/library/types/errors"><code>Error::BadProtoVer</code></A> if that box speaks
          another protocol, or <A href="/library/types/errors"><code>Error::NotFound</code></A> if no
          box matches. When none matches and another process holds a box's port, it returns{' '}
          <A href="/library/types/errors"><code>Error::PortBusy</code></A> naming the holder.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::{Device, Error};

// the MAC hex printed by Device::list(), stable across replugs:
match Device::open_by_id("123456789abc") {
    Ok(device) => device.move_rel(10, 0)?,
    Err(Error::BadProtoVer { got }) => println!("that box speaks protocol {got}: update its firmware"),
    Err(e) => return Err(e),
}`}</code></pre>
      </DocSection>

      <DocSection id="find-mouse-box" title="find_mouse_box" caption="Open the first box cloning a mouse">
        <pre class="api-signature">fn find_mouse_box() -&gt; Result&lt;Device&gt;</pre>
        <p><span class="api-badge api-badge--responded">Blocks</span></p>
        <p>
          Opens the first box whose clone's{' '}
          <A href="/library/types/enums#device-kind"><code>DeviceKind</code></A> is a mouse. If no box
          clones a mouse, a connected box on another protocol (its clone unread) gives{' '}
          <A href="/library/types/errors"><code>Error::BadProtoVer</code></A>. With neither, it returns{' '}
          <A href="/library/types/errors"><code>Error::NotFound</code></A>, or{' '}
          <A href="/library/types/errors"><code>Error::PortBusy</code></A> when another process holds
          a box's port.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::Device;

let mouse_box = Device::find_mouse_box()?;
mouse_box.move_rel(10, 0)?;`}</code></pre>
      </DocSection>

      <DocSection id="find-keyboard-box" title="find_keyboard_box" caption="Open the first box cloning a keyboard">
        <pre class="api-signature">fn find_keyboard_box() -&gt; Result&lt;Device&gt;</pre>
        <p><span class="api-badge api-badge--responded">Blocks</span></p>
        <p>
          <A href="/library/discovery#find-mouse-box"><code>find_mouse_box</code></A> for a keyboard
          clone, with the same errors.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::{Device, Key};

let kbd_box = Device::find_keyboard_box()?;
kbd_box.press(Key::A)?;`}</code></pre>
      </DocSection>

      <DocSection id="find-pad-box" title="find_pad_box" caption="Open the first box cloning a game pad">
        <pre class="api-signature">fn find_pad_box() -&gt; Result&lt;Device&gt;</pre>
        <p><span class="api-badge api-badge--responded">Blocks</span></p>
        <p>
          <A href="/library/discovery#find-mouse-box"><code>find_mouse_box</code></A> for a game pad
          clone, with the same errors. A mouse or keyboard that also presents a pad reads as a mouse
          or keyboard, so find that one with{' '}
          <A href="/library/discovery#find-where"><code>find_where</code></A>.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::{Device, PadStick};

let pad_box = Device::find_pad_box()?;
pad_box.move_stick(PadStick::Right, 4200, 0)?;`}</code></pre>
      </DocSection>

      <DocSection id="find-where" title="find_where" caption="Open the first box matching a predicate">
        <pre class="api-signature">fn find_where(pred: impl Fn(&amp;BoxInfo) -&gt; bool) -&gt; Result&lt;Device&gt;</pre>
        <p><span class="api-badge api-badge--responded">Blocks</span></p>
        <p>
          The general form of the <code>find_*_box</code> helpers. Opens the first box whose{' '}
          <A href="/library/types/structs#box-info"><code>BoxInfo</code></A> satisfies <code>pred</code>,
          preferring one that speaks <code>PROTO_VER</code>. A match on another protocol returns{' '}
          <A href="/library/types/errors"><code>Error::BadProtoVer</code></A>, and no match returns{' '}
          <A href="/library/types/errors"><code>Error::NotFound</code></A>, or{' '}
          <A href="/library/types/errors"><code>Error::PortBusy</code></A> when another process holds
          a box's port.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::Device;

// the box cloning a Logitech device (device is None on a box on another protocol):
let device = Device::find_where(|b| b.device.as_ref().is_some_and(|d| d.vid == 0x046D))?;`}</code></pre>
      </DocSection>

      <DocSection id="identity" title="Identity & reconnect" caption="Same physical box across replugs">
        <p>
          A box's identity is its device chip's base MAC (
          <A href="/library/types/structs#version"><code>Version::mac_hex</code></A>) plus the CH343{' '}
          adapter's serial. Serial paths renumber on replug, but the identity doesn't, so{' '}
          <A href="/library/discovery#open-by-id"><code>open_by_id</code></A> re-finds the same box.
        </p>
        <p>
          Opening a box ties <A href="/library/lifecycle#reconnect"><code>reconnect</code></A> to that
          identity. An automatic reconnect re-finds the <em>same</em> physical box across renumbered
          ports. It never adopts a different box, nor this box once it speaks another protocol.
        </p>
      </DocSection>

      <DocSection id="async" title="On AsyncDevice" caption="Same discovery, awaitable device_info">
        <pre class="api-signature">fn AsyncDevice::list() -&gt; Vec&lt;BoxInfo&gt;</pre>
        <pre class="api-signature">fn AsyncDevice::open_by_id(id: &amp;str) -&gt; Result&lt;AsyncDevice&gt;</pre>
        <pre class="api-signature">fn AsyncDevice::find_mouse_box() -&gt; Result&lt;AsyncDevice&gt;</pre>
        <pre class="api-signature">fn AsyncDevice::find_keyboard_box() -&gt; Result&lt;AsyncDevice&gt;</pre>
        <pre class="api-signature">fn AsyncDevice::find_pad_box() -&gt; Result&lt;AsyncDevice&gt;</pre>
        <p><span class="api-badge api-badge--responded">Blocks</span></p>
        <p>
          <A href="/library/features/async"><code>AsyncDevice</code></A> mirrors the discovery
          constructors. Like their <A href="/library/connection#async"><code>Device</code></A>{' '}
          counterparts, they block on reading each box and on the handshake.{' '}
          <A href="/library/requests#device-info"><code>device_info</code></A> is the awaitable query.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::AsyncDevice;

let device = AsyncDevice::find_mouse_box()?; // blocks on the handshake
let info = futures::executor::block_on(device.device_info())?; // awaits the reply`}</code></pre>
      </DocSection>
    </>
  );
};

export default Discovery;
