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
          <A href="/native/commands/output#output"><code>OUTPUT</code></A> sets a motor, trigger effect
          or light on the real device. The value replaces the PC's until it's released.{' '}
          <A href="/native/injection#fire-and-forget">Fire-and-forget</A>.
        </p>
        <p>
          The box's status LEDs use <A href="/native/commands/led#led"><code>LED</code></A>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Output</th><th><code>class</code></th><th><code>id</code></th><th>Fields</th><th>Payload</th></tr>
            </thead>
            <tbody>
              <tr><td><A href="/native/commands/output#motors">motor</A></td><td><code>16</code></td><td><code class="nw">0-3</code></td><td><code>level</code> (u16)</td><td>6 bytes</td></tr>
              <tr><td><A href="/native/commands/output#effects">trigger effect</A></td><td><code>16</code></td><td><code class="nw">6-7</code></td><td><code>type</code>, <code>start</code>, <code>end</code>, <code>strength</code>, <code>hz</code> (u8)</td><td>9 bytes</td></tr>
              <tr><td><A href="/native/commands/output#lights">colour light</A></td><td><code>16</code></td><td><code>8</code></td><td><code>r</code>, <code>g</code>, <code>b</code> (u8)</td><td>7 bytes</td></tr>
              <tr><td><A href="/native/commands/output#lights">player, mute, guide light</A></td><td><code>16</code></td><td><code class="nw">9-11</code></td><td><code>value</code> (u8)</td><td>5 bytes</td></tr>
              <tr><td><A href="/native/commands/output#key-lights">keyboard light</A></td><td><code>17</code></td><td><code class="nw">1-63</code></td><td><code>on</code> (u8)</td><td>5 bytes</td></tr>
            </tbody>
          </table>
        </div>
      </PageHeader>

      <DocSection id="output" title="OUTPUT" caption="Set or release one output">
        <p>
          <code>OUTPUT</code> holds one output at a value, or gives it back to the PC.{' '}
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
              <tr><td>0</td><td><code>class</code></td><td><code>u8</code></td><td>16=controller output 17=keyboard light</td></tr>
              <tr><td>1</td><td><code>id</code></td><td><code>u16</code></td><td><A href="/native/commands/usage#pad-outputs">controller output id</A> or <A href="/native/commands/usage#key-lights">keyboard light id</A>, little-endian</td></tr>
              <tr><td>3</td><td><code>action</code></td><td><code>u8</code></td><td>0=release 1=set</td></tr>
              <tr><td>4</td><td><code>fields</code></td><td>varies</td><td>the value to set, by class and id; a release has none</td></tr>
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
              <tr><td>set</td><td><code>1</code></td><td>Hold the output at this value, whatever the PC writes.</td></tr>
              <tr><td>release</td><td><code>0</code></td><td>Return the output to the last value the PC wrote, or to <code>0</code>, off or dark if it wrote none.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EFFECT</div>
        <p>
          A haptic (<code>id = 4</code> or <code>5</code>) plays the PC's audio, so no value can be
          set. Library bindings: <A href="/library/output#output"><code>output</code></A>,{' '}
          <A href="/library/output#release"><code>release</code></A>.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <p>Give the heavy motor back to the PC (<code>action = 0</code>):</p>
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

      <DocSection id="motors" title="OUTPUT (motors)" caption="Motor levels">
        <p>
          With <code>class = 16</code> and <code>id = 0</code> to <code>3</code>, <code>OUTPUT</code>{' '}
          runs one motor.
        </p>
        <pre class="api-signature">OUTPUT  0x1F  ·  motor payload 6 bytes</pre>
        <p><span class="api-badge api-badge--executed">Fire-and-forget</span></p>
        <div class="api-response-label">PAYLOAD (motor, id = 0 to 3)</div>
        <div class="table-scroll">
          <table class="byte-table">
            <thead>
              <tr><th>Offset</th><th>Field</th><th>Type</th><th>Notes</th></tr>
            </thead>
            <tbody>
              <tr><td>0</td><td><code>class</code></td><td><code>u8</code></td><td><code>16</code> = controller output</td></tr>
              <tr><td>1</td><td><code>id</code></td><td><code>u16</code></td><td>0=heavy 1=light 2=left trigger 3=right trigger, little-endian</td></tr>
              <tr><td>3</td><td><code>action</code></td><td><code>u8</code></td><td><code>1</code> = set</td></tr>
              <tr><td>4</td><td><code>level</code></td><td><code>u16</code></td><td><code>0</code> = still, <code>65535</code> = full strength, little-endian</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EFFECT</div>
        <p>
          The other motors stay at the PC's levels. Library binding:{' '}
          <A href="/library/output#output"><code>output</code></A> with a{' '}
          <A href="/library/types/enums#pad-motor"><code>PadMotor</code></A>.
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

      <DocSection id="effects" title="OUTPUT (trigger effects)" caption="Resistance and vibration in a trigger">
        <p>
          With <code>class = 16</code> and <code>id = 6</code> or <code>7</code>, <code>OUTPUT</code>{' '}
          sets how a trigger resists or vibrates.
        </p>
        <pre class="api-signature">OUTPUT  0x1F  ·  trigger effect payload 9 bytes</pre>
        <p><span class="api-badge api-badge--executed">Fire-and-forget</span></p>
        <div class="api-response-label">PAYLOAD (trigger effect, id = 6 or 7)</div>
        <div class="table-scroll">
          <table class="byte-table">
            <thead>
              <tr><th>Offset</th><th>Field</th><th>Type</th><th>Notes</th></tr>
            </thead>
            <tbody>
              <tr><td>0</td><td><code>class</code></td><td><code>u8</code></td><td><code>16</code> = controller output</td></tr>
              <tr><td>1</td><td><code>id</code></td><td><code>u16</code></td><td>6=left trigger 7=right trigger, little-endian</td></tr>
              <tr><td>3</td><td><code>action</code></td><td><code>u8</code></td><td><code>1</code> = set</td></tr>
              <tr><td>4</td><td><code>type</code></td><td><code>u8</code></td><td>which effect, listed below</td></tr>
              <tr><td>5</td><td><code>start</code></td><td><code>u8</code></td><td>first zone, a tenth of the pull each, <code>0</code> at rest</td></tr>
              <tr><td>6</td><td><code>end</code></td><td><code>u8</code></td><td>last zone</td></tr>
              <tr><td>7</td><td><code>strength</code></td><td><code>u8</code></td><td><code>1</code> to <code>8</code></td></tr>
              <tr><td>8</td><td><code>hz</code></td><td><code>u8</code></td><td>vibration only, <code>1</code> to <code>255</code></td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">TYPES</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Name</th><th>Value</th><th>Effect</th><th>Zones</th></tr>
            </thead>
            <tbody>
              <tr><td>off</td><td><code>0</code></td><td>The trigger moves freely.</td><td>unused</td></tr>
              <tr><td>feedback</td><td><code>1</code></td><td>Resists from <code>start</code> to <code>end</code>.</td><td><code>0</code> to <code>9</code>, <code>start ≤ end</code></td></tr>
              <tr><td>weapon</td><td><code>2</code></td><td>Resists from <code>start</code> and gives way at <code>end</code>.</td><td><code>2</code> to <code>8</code>, <code>start &lt; end</code></td></tr>
              <tr><td>vibration</td><td><code>3</code></td><td>Vibrates from <code>start</code> to <code>end</code>.</td><td><code>0</code> to <code>9</code>, <code>start ≤ end</code></td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EFFECT</div>
        <p>
          A field outside its range refuses the frame. Library binding:{' '}
          <A href="/library/output#output"><code>output</code></A> with a{' '}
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

      <DocSection id="lights" title="OUTPUT (controller lights)" caption="Colour, player, mute and guide lights">
        <p>
          With <code>class = 16</code> and <code>id = 8</code> to <code>11</code>, <code>OUTPUT</code>{' '}
          sets one of a controller's lights.
        </p>
        <pre class="api-signature">OUTPUT  0x1F  ·  colour payload 7 bytes, other lights 5 bytes</pre>
        <p><span class="api-badge api-badge--executed">Fire-and-forget</span></p>
        <div class="api-response-label">PAYLOAD (controller light, id = 8 to 11)</div>
        <div class="table-scroll">
          <table class="byte-table">
            <thead>
              <tr><th>Offset</th><th>Field</th><th>Type</th><th>Notes</th></tr>
            </thead>
            <tbody>
              <tr><td>0</td><td><code>class</code></td><td><code>u8</code></td><td><code>16</code> = controller output</td></tr>
              <tr><td>1</td><td><code>id</code></td><td><code>u16</code></td><td>which light (table below), little-endian</td></tr>
              <tr><td>3</td><td><code>action</code></td><td><code>u8</code></td><td><code>1</code> = set</td></tr>
              <tr><td>4</td><td><code>value</code></td><td><code>u8</code> x 1 or 3</td><td>by light (table below)</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">LIGHTS</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Name</th><th><code>id</code></th><th><code>value</code></th></tr>
            </thead>
            <tbody>
              <tr><td>colour</td><td><code>8</code></td><td><code>r</code>, <code>g</code>, <code>b</code>, one byte each</td></tr>
              <tr><td>player</td><td><code>9</code></td><td>one bit a light, <code>b0</code> the first; a controller that lights one at a time shows the lowest set</td></tr>
              <tr><td>mute</td><td><code>10</code></td><td>0=off 1=on 2=pulsing</td></tr>
              <tr><td>guide</td><td><code>11</code></td><td>brightness, <code>0</code> = off</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EFFECT</div>
        <p>
          Library binding: <A href="/library/output#output"><code>output</code></A> with a{' '}
          <A href="/library/types/enums#pad-light"><code>PadLight</code></A>.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <p>Colour set to red (<code>id = 8</code>):</p>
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
        <p>The first and third player lights on (<code>id = 9</code>, <code>value = 0x05</code>):</p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '1F', name: 'TYPE' },
            { value: '00', name: 'SEQ' },
            { value: '05 00', name: 'LEN' },
            { value: '10', name: 'class' },
            { value: '09 00', name: 'id' },
            { value: '01', name: 'action' },
            { value: '05', name: 'value' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
      </DocSection>

      <DocSection id="key-lights" title="OUTPUT (keyboard lights)" caption="Num Lock, Caps Lock and other lights">
        <p>
          With <code>class = 17</code>, <code>OUTPUT</code> lights or darkens one of a keyboard's
          lights.
        </p>
        <pre class="api-signature">OUTPUT  0x1F  ·  keyboard light payload 5 bytes</pre>
        <p><span class="api-badge api-badge--executed">Fire-and-forget</span></p>
        <div class="api-response-label">PAYLOAD (keyboard light, class = 17)</div>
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
          <A href="/library/output#output"><code>output</code></A> with a{' '}
          <A href="/library/types/enums#key-light"><code>KeyLight</code></A>.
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
