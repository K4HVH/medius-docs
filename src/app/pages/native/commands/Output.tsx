import type { Component } from 'solid-js';
import { A } from '@solidjs/router';
import { PageHeader } from '../../../shell/PageHeader';
import { DocSection } from '../../../shell/DocSection';
import { ByteStrip } from '../../../shell/ByteStrip';

const Output: Component = () => {
  return (
    <>
      <PageHeader>
        <p>
          <A href="/native/commands/output#output"><code>OUTPUT</code></A> sets a{' '}
          <A href="/native/gamepads">game pad</A>'s motors, trigger effects and lights, or a
          keyboard's lights. The value replaces the game's until it's released.{' '}
          <A href="/native/injection#fire-and-forget">Fire-and-forget</A>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Control</th><th><code>class</code></th><th><code>id</code></th><th>Carries</th><th>Payload</th></tr>
            </thead>
            <tbody>
              <tr><td><A href="/native/commands/output#motors">motors</A></td><td><code>16</code></td><td><code class="nw">0-3</code></td><td><code>level</code> (u16)</td><td>6 bytes</td></tr>
              <tr><td><A href="/native/commands/output#effects">trigger effects</A></td><td><code>16</code></td><td><code class="nw">6-7</code></td><td><code>type</code>, <code>start</code>, <code>end</code>, <code>strength</code>, <code>hz</code> (u8)</td><td>9 bytes</td></tr>
              <tr><td><A href="/native/commands/output#lights">pad lights</A></td><td><code>16</code></td><td><code class="nw">8-11</code></td><td>a colour, a mask, a mode or a level (u8)</td><td>5 or 7 bytes</td></tr>
              <tr><td><A href="/native/commands/output#key-lights">keyboard lights</A></td><td><code>17</code></td><td><code class="nw">1-63</code></td><td><code>on</code> (u8)</td><td>5 bytes</td></tr>
            </tbody>
          </table>
        </div>
      </PageHeader>

      <DocSection id="output" title="OUTPUT" caption="Set or release one output">
        <p>
          <code>OUTPUT</code> sets one output on the real device or hands it back to the game.{' '}
          <A href="/native/frame#opcodes">Opcode</A> <code>0x1F</code>.
        </p>
        <pre class="api-signature">OUTPUT  0x1F  ·  payload 4 to 9 bytes</pre>
        <p><span class="api-badge api-badge--executed">Fire-and-forget</span></p>
        <div class="api-response-label">PAYLOAD</div>
        <div class="table-scroll">
          <table class="byte-table">
            <thead>
              <tr><th>Offset</th><th>Field</th><th>Type</th><th>Notes</th></tr>
            </thead>
            <tbody>
              <tr><td>0</td><td><code>class</code></td><td><code>u8</code></td><td>16=pad output 17=keyboard light</td></tr>
              <tr><td>1</td><td><code>id</code></td><td><code>u16</code></td><td><A href="/native/commands/usage#pad-outputs">pad output id</A> or <A href="/native/commands/usage#key-lights">keyboard light id</A>, little-endian</td></tr>
              <tr><td>3</td><td><code>action</code></td><td><code>u8</code></td><td>0=release 1=set</td></tr>
              <tr><td>4</td><td><code>data</code></td><td>varies</td><td>the value to set, fixed by class and id; a release has none</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">ACTIONS</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Name</th><th>Value</th><th>Effect</th></tr>
            </thead>
            <tbody>
              <tr><td>release</td><td><code>0</code></td><td>The device gets the game's last value back: <code>0</code>, off or dark if the game never wrote one. A light the game blinks or fades goes back to its pattern.</td></tr>
              <tr><td>set</td><td><code>1</code></td><td>The device gets this value until another <code>OUTPUT</code> changes or releases it, or the box <A href="/native/injection#safety">clears injection</A>.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">RULES</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Name</th><th>Box action</th></tr>
            </thead>
            <tbody>
              <tr><td>the game's writes</td><td>The value set replaces them, with any <A href="/native/commands/lock#pad"><code>LOCK</code></A> scale or <A href="/native/commands/transform#transform"><code>TRANSFORM</code></A> on them. <A href="/native/commands/catch#pad-classes"><code>CATCH</code></A> still reports what the game writes.</td></tr>
              <tr><td><A href="/native/commands/raw#raw"><code>RAW</code></A></td><td>An <code>OUTPUT</code> and a <code>RAW</code> packet that set the same motor or light conflict. The device follows whichever reached it last.</td></tr>
              <tr><td>a bus reset</td><td>When the game PC resets the bus, every output counts as never written until the PC writes it again. An <code>OUTPUT</code> stays in force.</td></tr>
              <tr><td>reading back</td><td>No reply lists the values. <A href="/native/commands/requests#health"><code>INJECT_ON</code></A> is set while one is in force.</td></tr>
              <tr><td>missing output</td><td>An <code>OUTPUT</code> for a motor or light the device lacks does nothing. <A href="/native/commands/requests#caps"><code>CAPS</code></A> <code>pad_out</code> and <code>key_lights</code> list the ones it has.</td></tr>
              <tr><td>no pad connected</td><td>While a dongle or puck has no pad connected (<A href="/native/commands/requests#health"><code>PAD_ATT</code></A> clear), a pad <code>OUTPUT</code> is discarded and not counted. When a pad next connects, the <A href="/native/commands/requests#stats"><code>session</code></A> count moves: send the values again.</td></tr>
              <tr><td>refused</td><td>A frame is refused whole if its class, id, action or length isn't on this page, or if an effect or a mute mode is out of range. The haptic actuators (<code>16</code>, <code class="nw">4-5</code>) play the pad's audio, so they have no level to set.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EFFECT</div>
        <p>
          The box's status LEDs use <A href="/native/commands/led#led"><code>LED</code></A>. Library
          bindings: <A href="/library/output#output"><code>output</code></A> and{' '}
          <A href="/library/output#release"><code>release</code></A>.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <p>Hand the heavy motor back to the game (<code>action = 0</code>):</p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '1F', name: 'TYPE' },
            { value: '00', name: 'SEQ' },
            { value: '04 00', name: 'LEN' },
            { value: '10', name: 'class' },
            { value: '00 00', name: 'id' },
            { value: '00', name: 'action' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
      </DocSection>

      <DocSection id="motors" title="OUTPUT (motors)" caption="Rumble (class = 16, id = 0 to 3)">
        <p>
          With <code>id = 0</code> to <code>3</code>, <code>OUTPUT</code> sets how hard one motor
          runs.
        </p>
        <pre class="api-signature">OUTPUT  0x1F  ·  motor payload 6 bytes</pre>
        <p><span class="api-badge api-badge--executed">Fire-and-forget</span></p>
        <div class="api-response-label">PAYLOAD (motor, action = 1)</div>
        <div class="table-scroll">
          <table class="byte-table">
            <thead>
              <tr><th>Offset</th><th>Field</th><th>Type</th><th>Notes</th></tr>
            </thead>
            <tbody>
              <tr><td>0</td><td><code>class</code></td><td><code>u8</code></td><td><code>16</code> = pad output</td></tr>
              <tr><td>1</td><td><code>id</code></td><td><code>u16</code></td><td>0=heavy motor 1=light motor 2=left trigger motor 3=right trigger motor, little-endian</td></tr>
              <tr><td>3</td><td><code>action</code></td><td><code>u8</code></td><td><code>1</code> = set</td></tr>
              <tr><td>4</td><td><code>level</code></td><td><code>u16</code></td><td><code>0</code> = still, <code>65535</code> = full strength, little-endian</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EFFECT</div>
        <p>
          A <code>level</code> of <code>0</code> keeps the motor still, whatever the game writes.
          Library binding: <A href="/library/output#output"><code>output</code></A>.
        </p>
        <div class="api-response-label">MOTOR STOP</div>
        <p>
          The box stops every motor for 1 s, whatever the game writes, ahead of a{' '}
          <A href="/native/commands/admin#reboot"><code>REBOOT</code></A> and when the clone goes down
          with the pad still connected (an <A href="/native/commands/update">update</A>, a{' '}
          <A href="/native/commands/patch#presentation">re-clone</A>).
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <p>The heavy motor at just under half strength (<code>level = 30000</code>):</p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '1F', name: 'TYPE' },
            { value: '00', name: 'SEQ' },
            { value: '06 00', name: 'LEN' },
            { value: '10', name: 'class' },
            { value: '00 00', name: 'id' },
            { value: '01', name: 'action' },
            { value: '30 75', name: 'level' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
      </DocSection>

      <DocSection id="effects" title="OUTPUT (trigger effects)" caption="Adaptive triggers (class = 16, id = 6 or 7)">
        <p>
          With <code>id = 6</code> or <code>7</code>, <code>OUTPUT</code> sets the resistance or
          vibration a trigger gives the player's finger.
        </p>
        <pre class="api-signature">OUTPUT  0x1F  ·  trigger effect payload 9 bytes</pre>
        <p><span class="api-badge api-badge--executed">Fire-and-forget</span></p>
        <div class="api-response-label">PAYLOAD (trigger effect, action = 1)</div>
        <div class="table-scroll">
          <table class="byte-table">
            <thead>
              <tr><th>Offset</th><th>Field</th><th>Type</th><th>Notes</th></tr>
            </thead>
            <tbody>
              <tr><td>0</td><td><code>class</code></td><td><code>u8</code></td><td><code>16</code> = pad output</td></tr>
              <tr><td>1</td><td><code>id</code></td><td><code>u16</code></td><td>6=left trigger 7=right trigger, little-endian</td></tr>
              <tr><td>3</td><td><code>action</code></td><td><code>u8</code></td><td><code>1</code> = set</td></tr>
              <tr><td>4</td><td><code>type</code></td><td><code>u8</code></td><td>which effect (table below)</td></tr>
              <tr><td>5</td><td><code>start</code></td><td><code>u8</code></td><td>first <A href="/native/commands/catch#trigger-effects">zone</A> of the trigger's travel</td></tr>
              <tr><td>6</td><td><code>end</code></td><td><code>u8</code></td><td>last zone</td></tr>
              <tr><td>7</td><td><code>strength</code></td><td><code>u8</code></td><td>how strong</td></tr>
              <tr><td>8</td><td><code>hz</code></td><td><code>u8</code></td><td>frequency in Hz</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EFFECTS</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th><code>type</code></th><th>Effect</th><th><code>start</code></th><th><code>end</code></th><th><code>strength</code></th><th><code>hz</code></th></tr>
            </thead>
            <tbody>
              <tr><td><code>0</code></td><td>off</td><td>unused</td><td>unused</td><td>unused</td><td>unused</td></tr>
              <tr><td><code>1</code></td><td>feedback: resistance in every zone from <code>start</code> to <code>end</code></td><td><code class="nw">0-9</code></td><td><code class="nw">0-9</code>, at or after <code>start</code></td><td><code class="nw">1-8</code></td><td>unused</td></tr>
              <tr><td><code>2</code></td><td>weapon: resistance that starts in zone <code>start</code> and ends in zone <code>end</code></td><td><code class="nw">2-7</code></td><td>after <code>start</code>, up to <code>8</code></td><td><code class="nw">1-8</code></td><td>unused</td></tr>
              <tr><td><code>3</code></td><td>vibration in every zone from <code>start</code> to <code>end</code></td><td><code class="nw">0-9</code></td><td><code class="nw">0-9</code>, at or after <code>start</code></td><td><code class="nw">1-8</code></td><td><code class="nw">1-255</code></td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EFFECT</div>
        <p>
          Type <code>0</code> keeps the trigger free of any effect the game writes. Library binding:{' '}
          <A href="/library/output#trigger-effect"><code>TriggerEffect</code></A>.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <p>A weapon effect on the right trigger, zones <code>2</code> to <code>5</code> at strength <code>8</code>:</p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '1F', name: 'TYPE' },
            { value: '00', name: 'SEQ' },
            { value: '09 00', name: 'LEN' },
            { value: '10', name: 'class' },
            { value: '07 00', name: 'id' },
            { value: '01', name: 'action' },
            { value: '02', name: 'type' },
            { value: '02', name: 'start' },
            { value: '05', name: 'end' },
            { value: '08', name: 'strength' },
            { value: '00', name: 'hz' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
      </DocSection>

      <DocSection id="lights" title="OUTPUT (pad lights)" caption="Colour, player, mute and guide lights (class = 16, id = 8 to 11)">
        <p>
          With <code>id = 8</code> to <code>11</code>, <code>OUTPUT</code> sets one of the pad's
          lights.
        </p>
        <pre class="api-signature">OUTPUT  0x1F  ·  colour payload 7 bytes, other lights 5 bytes</pre>
        <p><span class="api-badge api-badge--executed">Fire-and-forget</span></p>
        <div class="api-response-label">PAYLOAD (light, action = 1)</div>
        <div class="table-scroll">
          <table class="byte-table">
            <thead>
              <tr><th>Offset</th><th>Field</th><th>Type</th><th>Notes</th></tr>
            </thead>
            <tbody>
              <tr><td>0</td><td><code>class</code></td><td><code>u8</code></td><td><code>16</code> = pad output</td></tr>
              <tr><td>1</td><td><code>id</code></td><td><code>u16</code></td><td>which light (table below), little-endian</td></tr>
              <tr><td>3</td><td><code>action</code></td><td><code>u8</code></td><td><code>1</code> = set</td></tr>
              <tr><td>4</td><td><code>data</code></td><td><code>u8</code> x 1 or 3</td><td>set by the light (table below)</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">VALUES</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Light</th><th><code>id</code></th><th><code>data</code></th><th>Meaning</th></tr>
            </thead>
            <tbody>
              <tr><td>Colour</td><td><code>8</code></td><td><code>[r u8][g u8][b u8]</code></td><td>Red, green and blue, each <code>0</code> to <code>255</code>.</td></tr>
              <tr><td>Player lights</td><td><code>9</code></td><td><code>[mask u8]</code></td><td>One bit a light, <code>b0</code> the first. A pad that lights one at a time shows the lowest one set.</td></tr>
              <tr><td>Mute light</td><td><code>10</code></td><td><code>[mode u8]</code></td><td><code>0</code> off, <code>1</code> on, <code>2</code> pulsing.</td></tr>
              <tr><td>Guide light</td><td><code>11</code></td><td><code>[level u8]</code></td><td>Brightness, <code>0</code> = off.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EFFECT</div>
        <p>
          The light shows this value, whatever the game writes. Library binding:{' '}
          <A href="/library/output#output"><code>output</code></A>.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <p>The light bar red (<code>id = 8</code>):</p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '1F', name: 'TYPE' },
            { value: '00', name: 'SEQ' },
            { value: '07 00', name: 'LEN' },
            { value: '10', name: 'class' },
            { value: '08 00', name: 'id' },
            { value: '01', name: 'action' },
            { value: 'FF', name: 'r' },
            { value: '00', name: 'g' },
            { value: '00', name: 'b' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
        <p>The first and third player lights on (<code>id = 9</code>, <code>mask = 0x05</code>):</p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '1F', name: 'TYPE' },
            { value: '00', name: 'SEQ' },
            { value: '05 00', name: 'LEN' },
            { value: '10', name: 'class' },
            { value: '09 00', name: 'id' },
            { value: '01', name: 'action' },
            { value: '05', name: 'mask' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
      </DocSection>

      <DocSection id="key-lights" title="OUTPUT (keyboard lights)" caption="Num Lock, Caps Lock and other lights (class = 17)">
        <p>
          With <code>class = 17</code>, <code>OUTPUT</code> lights or darkens one of a keyboard's
          lights.
        </p>
        <pre class="api-signature">OUTPUT  0x1F  ·  keyboard light payload 5 bytes</pre>
        <p><span class="api-badge api-badge--executed">Fire-and-forget</span></p>
        <div class="api-response-label">PAYLOAD (keyboard light, action = 1)</div>
        <div class="table-scroll">
          <table class="byte-table">
            <thead>
              <tr><th>Offset</th><th>Field</th><th>Type</th><th>Notes</th></tr>
            </thead>
            <tbody>
              <tr><td>0</td><td><code>class</code></td><td><code>u8</code></td><td><code>17</code> = keyboard light</td></tr>
              <tr><td>1</td><td><code>id</code></td><td><code>u16</code></td><td><A href="/native/commands/usage#key-lights">HID LED usage</A>, little-endian</td></tr>
              <tr><td>3</td><td><code>action</code></td><td><code>u8</code></td><td><code>1</code> = set</td></tr>
              <tr><td>4</td><td><code>on</code></td><td><code>u8</code></td><td>0=dark 1=lit</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EFFECT</div>
        <p>
          Only the light changes: Caps Lock itself stays as the PC has it. Library binding:{' '}
          <A href="/library/output#output"><code>output</code></A>.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <p>Caps Lock lit (<code>id = 2</code>):</p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '1F', name: 'TYPE' },
            { value: '00', name: 'SEQ' },
            { value: '05 00', name: 'LEN' },
            { value: '11', name: 'class' },
            { value: '02 00', name: 'id' },
            { value: '01', name: 'action' },
            { value: '01', name: 'on' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
      </DocSection>
    </>
  );
};

export default Output;
