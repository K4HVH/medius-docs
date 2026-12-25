import type { Component } from 'solid-js';
import { A } from '@solidjs/router';
import { PageHeader } from '../../../shell/PageHeader';
import { DocSection } from '../../../shell/DocSection';
import { ByteStrip } from '../../../shell/ByteStrip';

const Inject: Component = () => {
  return (
    <>
      <PageHeader>
        <p>
          <A href="/native/commands/inject#inject"><code>INJECT</code></A> sets a momentary input on
          top of native input: a mouse <A href="/native/commands/inject#button">button</A>, a
          keyboard <A href="/native/commands/inject#key">key</A> or modifier, a{' '}
          <A href="/native/commands/inject#media">media</A> key, a{' '}
          <A href="/native/commands/inject#pad-button">pad button</A>, or a{' '}
          <A href="/native/commands/inject#pad-finger">finger</A> on a pad's touchpad, tagged by a{' '}
          <code>class</code> byte.
        </p>
        <p>
          The cursor, wheel and pan, and a pad's sticks, triggers, motion and finger positions use{' '}
          <A href="/native/commands/move#move"><code>MOVE</code></A>. A pad's motors and lights, and a
          keyboard's lights, use <A href="/native/commands/output#output"><code>OUTPUT</code></A>.
        </p>
      </PageHeader>

      <DocSection id="inject" title="INJECT" caption="Momentary-usage override">
        <p>
          <code>INJECT</code> sets a per-usage <A href="/native/injection#state">override</A>, a held
          level layered over native input.{' '}
          <A href="/native/frame#opcodes">Opcode</A> <code>0x03</code>.
        </p>
        <pre class="api-signature">INJECT  0x03  ·  payload 4 bytes</pre>
        <p><span class="api-badge api-badge--executed">Fire-and-forget</span></p>
        <div class="api-response-label">PAYLOAD</div>
        <div class="table-scroll">
          <table class="byte-table">
            <thead>
              <tr><th>Offset</th><th>Field</th><th>Type</th><th>Notes</th></tr>
            </thead>
            <tbody>
              <tr><td>0</td><td><code>class</code></td><td><code>u8</code></td><td>0=button 1=key 2=media 12=pad button 15=pad finger (the input kind)</td></tr>
              <tr><td>1</td><td><code>id</code></td><td><code>u16</code></td><td>usage within the class, little-endian (see below)</td></tr>
              <tr><td>3</td><td><code>action</code></td><td><code>u8</code></td><td>0=soft-release 1=press 2=force-release</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">CLASSES</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Name</th><th>Value</th><th><code>id</code> is</th></tr>
            </thead>
            <tbody>
              <tr><td><A href="/native/commands/inject#button">button</A></td><td><code>0</code></td><td>a semantic <A href="/native/commands/usage#buttons">button id</A> (0=Left .. 4=Side2, then numeric to the declared count)</td></tr>
              <tr><td><A href="/native/commands/inject#key">key</A></td><td><code>1</code></td><td>a <A href="/native/commands/usage#keycodes">HID keyboard usage</A> (0xE0-0xE7 = modifier)</td></tr>
              <tr><td><A href="/native/commands/inject#media">media</A></td><td><code>2</code></td><td>a 16-bit <A href="/native/commands/usage#consumer">Consumer usage</A></td></tr>
              <tr><td><A href="/native/commands/inject#pad-button">pad button</A></td><td><code>12</code></td><td>a <A href="/native/commands/usage#pad-buttons">pad button id</A></td></tr>
              <tr><td><A href="/native/commands/inject#pad-finger">pad finger</A></td><td><code>15</code></td><td>a <A href="/native/commands/usage#pad-touch">pad finger id</A> (0=first, 1=second)</td></tr>
            </tbody>
          </table>
        </div>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Action</th><th>Value</th><th>Effect</th></tr>
            </thead>
            <tbody>
              <tr><td>press</td><td><code>1</code></td><td>Force the usage active regardless of native state.</td></tr>
              <tr><td>soft-release</td><td><code>0</code></td><td>Drop the override (press or force-release). A hold on the real device stays active.</td></tr>
              <tr><td>force-release</td><td><code>2</code></td><td>Force the usage inactive, masking a hold on the real device too. A soft-release lifts it.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EMITTED STATE</div>
        <p>The releases differ only while the same input is held on the real device:</p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Action</th><th>Not held</th><th>Held</th></tr>
            </thead>
            <tbody>
              <tr><td><code>press</code></td><td>active</td><td>active</td></tr>
              <tr><td><code>soft-release</code></td><td>inactive</td><td>active (native bit relayed)</td></tr>
              <tr><td><code>force-release</code></td><td>inactive</td><td>inactive (masks native)</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">RULES</div>
        <pre class="diagram">{`additive   layers over native input at the same merge point as
           MOVE; never evicts it
no click   no firmware click or chord; send a press, then a
           client-timed soft-release
RESET      releases every override at once`}</pre>
        <div class="callout callout--warning">
          <p>
            If the cloned device can't report a usage, injecting it changes no report field. Check{' '}
            <A href="/native/commands/requests#caps"><code>CAPS</code></A> first.
          </p>
          <p>
            While a dongle or puck has no pad connected (<A href="/native/commands/requests#health"><code>HEALTH</code></A>{' '}
            <code>PAD_ATT</code> clear), a pad button or finger is discarded and not counted. When a pad
            next connects, the <A href="/native/commands/requests#stats"><code>session</code></A> count
            moves: send what you hold again.
          </p>
        </div>
        <p>Library binding: <A href="/library/inject#inject"><code>inject</code></A>.</p>
      </DocSection>

      <DocSection id="button" title="class = button" caption="Mouse button override">
        <p>
          With <code>class = 0</code>, <code>id</code> is a semantic{' '}
          <A href="/native/commands/usage#buttons">button id</A>: 0=Left, 1=Right, 2=Middle,
          3=Side1, 4=Side2, then numeric ids up to the{' '}
          <A href="/native/commands/requests#caps"><code>CAPS</code></A> count. The five named ids are
          bound to the mouse's buttons at clone time. The override sets that button's bit in the
          emitted report.
        </p>
        <p>
          Injecting a declared but unwired button is descriptor-faithful: the box drives every
          declared button. An id past the declared count reaches no report field, like an unmapped
          key.
        </p>
        <p>
          Library bindings:{' '}
          <A href="/library/inject#inject"><code>inject</code> / <code>press</code> / <code>release</code> / <code>force_release</code></A>.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <p>Press Left: <code>class</code> <code>0x00</code>, <code>id</code> <code>0x0000</code>, <code>action</code> <code>0x01</code>:</p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '03', name: 'TYPE' },
            { value: '00', name: 'SEQ' },
            { value: '04 00', name: 'LEN' },
            { value: '00', name: 'class' },
            { value: '00 00', name: 'id' },
            { value: '01', name: 'action' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
      </DocSection>

      <DocSection id="key" title="class = key" caption="Keyboard key and modifier override">
        <p>
          With <code>class = 1</code>, <code>id</code> is a{' '}
          <A href="/native/commands/usage#keycodes">HID keyboard usage</A>.{' '}
          <code>0xE0</code>-<code>0xE7</code> fold into the modifier byte. Anything else fills a
          keycode slot (or sets its NKRO bit) in the emitted report.
        </p>
        <p>
          Native keys keep their slots, so injection never evicts them. Past the
          board's rollover limit, the box emits <code>ErrorRollOver</code>, as the board does. A keycode
          the cloned board can't report is a no-op. Library bindings:{' '}
          <A href="/library/inject#inject"><code>inject</code> / <code>press</code> / <code>release</code> / <code>force_release</code></A>.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <p>Press <code>A</code>: <code>class</code> <code>0x01</code>, <code>id</code> <code>0x0004</code>, <code>action</code> <code>0x01</code>:</p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '03', name: 'TYPE' },
            { value: '00', name: 'SEQ' },
            { value: '04 00', name: 'LEN' },
            { value: '01', name: 'class' },
            { value: '04 00', name: 'id' },
            { value: '01', name: 'action' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
      </DocSection>

      <DocSection id="media" title="class = media" caption="Media key override">
        <p>
          With <code>class = 2</code>, <code>id</code> is a 16-bit{' '}
          <A href="/native/commands/usage#consumer">Consumer usage</A> (e.g. 0xCD Play/Pause, 0xE9
          Volume Up), merged onto the cloned keyboard's Consumer report.
        </p>
        <p>
          Has an effect only if the board declares a Consumer collection (the{' '}
          <A href="/native/commands/requests#caps"><code>CAPS</code></A> <code>CONSUMER</code>{' '}
          flag). Library bindings:{' '}
          <A href="/library/inject#inject"><code>inject</code> / <code>press</code> / <code>release</code> / <code>force_release</code></A>.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <p>Press Volume Up: <code>class</code> <code>0x02</code>, <code>id</code> <code>0x00E9</code>, <code>action</code> <code>0x01</code>:</p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '03', name: 'TYPE' },
            { value: '00', name: 'SEQ' },
            { value: '04 00', name: 'LEN' },
            { value: '02', name: 'class' },
            { value: 'E9 00', name: 'id' },
            { value: '01', name: 'action' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
      </DocSection>

      <DocSection id="pad-button" title="class = pad button" caption="Game pad button override">
        <p>
          With <code>class = 12</code>, <code>id</code> is a{' '}
          <A href="/native/commands/usage#pad-buttons">pad button id</A>, the same on every kind of{' '}
          <A href="/native/gamepads">game pad</A>.
        </p>
        <p>
          A press and the release after it reach the PC in separate reports. Library bindings:{' '}
          <A href="/library/inject#inject"><code>inject</code> / <code>press</code> / <code>release</code> / <code>force_release</code></A>.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <p>Press <code>SOUTH</code> (A, cross): <code>class</code> <code>0x0C</code>, <code>id</code> <code>0x0000</code>, <code>action</code> <code>0x01</code>:</p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '03', name: 'TYPE' },
            { value: '00', name: 'SEQ' },
            { value: '04 00', name: 'LEN' },
            { value: '0C', name: 'class' },
            { value: '00 00', name: 'id' },
            { value: '01', name: 'action' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
      </DocSection>

      <DocSection id="pad-finger" title="class = pad finger" caption="Finger on the touchpad">
        <p>
          With <code>class = 15</code>, <code>id</code> is a{' '}
          <A href="/native/commands/usage#pad-touch">pad finger id</A>.{' '}
          <A href="/native/commands/move#finger"><code>MOVE</code></A> sets where the finger is and
          moves it while it's down.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Action</th><th>Injected finger</th><th>Real finger in that slot</th></tr>
            </thead>
            <tbody>
              <tr><td><code>press</code></td><td>Goes down where <code>MOVE</code> set it (<code>0,0</code>, the top left, until one has).</td><td>Lifted first.</td></tr>
              <tr><td><code>soft-release</code></td><td>Lifts.</td><td>Comes back as a new contact.</td></tr>
              <tr><td><code>force-release</code></td><td>Lifts.</td><td>Lifted as well.</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          Library bindings:{' '}
          <A href="/library/inject#inject"><code>inject</code> / <code>press</code> / <code>release</code> / <code>force_release</code></A>.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <p>Put the first finger down: <code>class</code> <code>0x0F</code>, <code>id</code> <code>0x0000</code>, <code>action</code> <code>0x01</code>:</p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '03', name: 'TYPE' },
            { value: '00', name: 'SEQ' },
            { value: '04 00', name: 'LEN' },
            { value: '0F', name: 'class' },
            { value: '00 00', name: 'id' },
            { value: '01', name: 'action' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
      </DocSection>
    </>
  );
};

export default Inject;
