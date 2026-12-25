import type { Component } from 'solid-js';
import { A } from '@solidjs/router';
import { PageHeader } from '../../../shell/PageHeader';
import { DocSection } from '../../../shell/DocSection';
import { ByteStrip } from '../../../shell/ByteStrip';
import { Anchor } from '../../../shell/Anchor';

const Transform: Component = () => {
  return (
    <>
      <PageHeader>
        <p>
          <A href="/native/commands/transform#transform"><code>TRANSFORM</code></A> gives one control
          of the device to another: a mouse button to a key, a stick to the D-pad, a trigger to a
          motor. The value is clamped to the destination's declared range, so the clone emits only
          values the real device could. Unlike the rewrite/raw/patch layer, it needs no{' '}
          <A href="/native/commands/option#imperfect">imperfect-clone opt-in</A>.
        </p>
        <pre class="diagram">{`  native report --> LOCK --> [ TRANSFORM ] --> render --> inject --> emit
                                   |
                                   +-- remap   A ------> B
                                   +-- swap    A <-----> B
                                   +-- copy    A --+---> B
                                                   +---> A`}</pre>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>op</th><th>Name</th><th>Effect</th></tr>
            </thead>
            <tbody>
              <tr><td><code>0</code></td><td><code>REMAP</code></td><td>give the destination the source, and clear the source</td></tr>
              <tr><td><code>1</code></td><td><code>SWAP</code></td><td>exchange two controls: a remap each way</td></tr>
              <tr><td><code>2</code></td><td><code>COPY</code></td><td>give the destination the source, and leave the source</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          To weigh a control, or reverse it, use{' '}
          <A href="/native/commands/lock#scale"><code>LOCK</code></A>, whose percent is signed.
        </p>
        <p>
          <A href="/native/commands/requests#transforms"><code>QUERY(TRANSFORMS)</code></A> reads the
          installed table back.
        </p>
      </PageHeader>

      <DocSection id="transform" title="TRANSFORM" caption="Install, overwrite, or remove one entry">
        <p>
          An entry is keyed by its <code>(source, dest)</code> and the sign of its <code>level</code>.
          Setting an entry whose key exists overwrites it.{' '}
          <A href="/native/frame#opcodes">Opcode</A> <code>0x1E</code>.
        </p>
        <pre class="api-signature">TRANSFORM  0x1E  ·  payload 8 or 16 bytes</pre>
        <p><span class="api-badge api-badge--executed">Fire-and-forget</span></p>
        <div class="api-response-label">PAYLOAD</div>
        <div class="table-scroll">
          <table class="byte-table">
            <thead>
              <tr><th>Offset</th><th>Field</th><th>Type</th><th>Notes</th></tr>
            </thead>
            <tbody>
              <tr><td>0</td><td><code>op</code></td><td><code>u8</code></td><td>operation (<A href="/native/commands/transform">table above</A>)</td></tr>
              <tr><td>1</td><td><code>sclass</code></td><td><code>u8</code></td><td>source <A href="/native/commands/transform#kinds">class</A></td></tr>
              <tr><td>2</td><td><code>sid</code></td><td><code>u16</code></td><td>source id within the class, little-endian</td></tr>
              <tr><td>4</td><td><code>dclass</code></td><td><code>u8</code></td><td>destination class</td></tr>
              <tr><td>5</td><td><code>did</code></td><td><code>u16</code></td><td>destination id, little-endian</td></tr>
              <tr><td>7</td><td><code>state</code></td><td><code>u8</code></td><td><code>1</code> set (add or overwrite), <code>0</code> remove the keyed entry</td></tr>
              <tr><td>8</td><td><code>level</code></td><td><code>i32</code></td><td>where a number counts as <A href="/native/commands/transform#level">down</A>, little-endian (16-byte form)</td></tr>
              <tr><td>12</td><td><code>amount</code></td><td><code>i32</code></td><td>a <A href="/native/commands/transform#level">factor</A>, or what a switch gives, little-endian (16-byte form)</td></tr>
            </tbody>
          </table>
        </div>

        <Anchor id="weighing" label="SCALED">
          <p>
            The <A href="/native/commands/lock#scale">weigh</A> runs first, and the transform moves
            what the weigh kept.
          </p>
          <pre class="diagram">{`  LOCK(X, both, -50)      keep half of X, reversed
  TRANSFORM(swap, X, Y)   and put what is left on Y

  native X = +10  ->  weighed -5  ->  emitted on Y`}</pre>
        </Anchor>

        <div class="api-response-label">REFUSALS</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Refused when</th><th>Why</th></tr>
            </thead>
            <tbody>
              <tr><td><code>op</code> above <code>2</code></td><td>only remap, swap and copy exist</td></tr>
              <tr><td>a haptic as the destination, or in a swap</td><td>it plays the game's audio, and nothing sets an audio stream</td></tr>
              <tr><td>the 8-byte form between two <A href="/native/commands/transform#kinds">kinds</A></td><td>it carries no <code>level</code> or <code>amount</code></td></tr>
              <tr><td>a <code>level</code> or <code>amount</code> of <code>0</code> where the <A href="/native/commands/transform#pairs">pair</A> uses it, or not <code>0</code> where it doesn't</td><td>the entry couldn't do what the frame asks</td></tr>
              <tr><td>source and destination are the same control</td><td>a move needs two; to weigh a control in place, use the <A href="/native/commands/lock#scale">lock</A></td></tr>
              <tr><td>a control the clone doesn't declare</td><td>the box stores no unreachable address; re-send after a re-clone</td></tr>
              <tr><td>table already at 32 entries</td><td>nothing is evicted; the readback's full flag marks the refusal</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EFFECT</div>
        <p>
          Every entry reads what <code>LOCK</code> left, never another entry's result, so their order
          doesn't matter. What several entries give one control adds up.
        </p>
        <p>
          No reply. A refused entry is absent from{' '}
          <A href="/native/commands/requests#transforms"><code>RESP(TRANSFORMS)</code></A>, which
          also carries the full flag. The <code>TRANSFORM_ON</code>{' '}
          <A href="/native/commands/requests#health">health</A> bit follows the table.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <p>
          Swap X and Y: <code>op = 1</code>, source <code>(axis 3, id 0)</code>, dest{' '}
          <code>(axis 3, id 1)</code>, <code>state = 1</code>:
        </p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '1E', name: 'TYPE' },
            { value: '00', name: 'SEQ' },
            { value: '08 00', name: 'LEN' },
            { value: '01', name: 'op' },
            { value: '03', name: 'sclass' },
            { value: '00 00', name: 'sid' },
            { value: '03', name: 'dclass' },
            { value: '01 00', name: 'did' },
            { value: '01', name: 'state' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
        <p>
          The right trigger also drives the heavy motor: <code>op = 2</code> (copy), source{' '}
          <code>(pad axis 13, id 5)</code>, dest <code>(pad output 16, id 0)</code>:
        </p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '1E', name: 'TYPE' },
            { value: '01', name: 'SEQ' },
            { value: '08 00', name: 'LEN' },
            { value: '02', name: 'op' },
            { value: '0D', name: 'sclass' },
            { value: '05 00', name: 'sid' },
            { value: '10', name: 'dclass' },
            { value: '00 00', name: 'did' },
            { value: '01', name: 'state' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
        <p>
          Library bindings:{' '}
          <A href="/library/transform#transform"><code>transform</code></A>,{' '}
          <A href="/library/transform#helpers"><code>transform_swap</code></A>,{' '}
          <A href="/library/transform#helpers"><code>transform_remap</code></A>, and{' '}
          <A href="/library/transform#helpers"><code>transform_copy</code></A>.
        </p>
      </DocSection>

      <DocSection id="kinds" title="Kinds of control" caption="Switch, value, motion">
        <p>What an entry does depends on the kind of control at each end.</p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Kind</th><th>Controls</th><th>Classes</th><th>Reads as</th></tr>
            </thead>
            <tbody>
              <tr><td>switch</td><td>mouse button, key, media usage, controller button, finger, keyboard light</td><td><code>0</code>, <code>1</code>, <code>2</code>, <code>12</code>, <code>15</code> (ids <code class="nw">0-1</code>), <code>17</code></td><td>down or up, lit or dark</td></tr>
              <tr><td>value</td><td>stick, trigger, gyro, accelerometer, finger position, motor, haptic, trigger effect, controller light</td><td><code>13</code>, <code>14</code>, <code>15</code> (ids <code class="nw">2-5</code>), <code>16</code></td><td>its <A href="/native/commands/usage">value</A></td></tr>
              <tr><td>motion</td><td>X, Y, wheel, pan</td><td><code>3</code></td><td>counts in one native report</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="pairs" title="Pairs" caption="Result by kind of source and destination">
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Source</th><th>To a switch</th><th>To a value</th><th>To motion</th></tr>
            </thead>
            <tbody>
              <tr><td>switch</td><td>down while the source is</td><td><code>amount</code> while down</td><td><code>amount</code> counts a second while down</td></tr>
              <tr><td>value</td><td>down while past <code>level</code></td><td>source × <code>amount</code></td><td>source × <code>amount</code> counts a second</td></tr>
              <tr><td>motion</td><td>one press for each <code>level</code> counts</td><td>counts a second × <code>amount</code></td><td>source × <code>amount</code></td></tr>
            </tbody>
          </table>
        </div>
        <Anchor id="level" label="LEVEL AND AMOUNT">
          <div class="table-scroll">
            <table class="api-params">
              <thead>
                <tr><th>Field</th><th>Case</th><th>Meaning</th></tr>
              </thead>
              <tbody>
                <tr><td><code>level</code></td><td>from a value</td><td>Down at <code>level</code> and past it, up again under 15/16 of it.</td></tr>
                <tr><td><code>level</code></td><td>from motion</td><td>The counts that make one press.</td></tr>
                <tr><td><code>level</code></td><td>its sign</td><td>The side or direction it reads. A remap leaves the other side on the source.</td></tr>
                <tr><td><code>amount</code></td><td>from a switch</td><td>The value, or the counts a second, that the switch gives.</td></tr>
                <tr><td><code>amount</code></td><td>from a value or motion</td><td>A factor in 65536ths: <code>65536</code> is ×1, <code>-32768</code> is ×0.5 reversed. The 8-byte form is ×1.</td></tr>
                <tr><td>both</td><td>in a swap</td><td>Each way takes the field it uses. Between a value and motion, the way back takes the factor's inverse.</td></tr>
              </tbody>
            </table>
          </div>
        </Anchor>
        <p>
          A trigger effect keeps the game's type and zones at the new strength, or resists over the
          whole pull if the game set none. A colour keeps the game's hue at the new brightness, or is
          white if the game's is black.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Remap</th><th>Source</th><th>Destination</th><th><code>level</code></th><th><code>amount</code></th></tr>
            </thead>
            <tbody>
              <tr><td>left on the left stick is <code>DPAD_LEFT</code></td><td><code class="nw">13, 0</code></td><td><code class="nw">12, 13</code></td><td><code class="nw">-16000</code></td><td><code>0</code></td></tr>
              <tr><td><code>DPAD_UP</code> tilts the left stick halfway up</td><td><code class="nw">12, 11</code></td><td><code class="nw">13, 1</code></td><td><code>0</code></td><td><code class="nw">-16384</code></td></tr>
              <tr><td>turning the controller tilts the right stick the same way</td><td><code class="nw">14, 1</code></td><td><code class="nw">13, 2</code></td><td><code>0</code></td><td><code class="nw">-32768</code></td></tr>
              <tr><td><code>Side1</code> scrolls up 20 counts a second</td><td><code class="nw">0, 3</code></td><td><code class="nw">3, 2</code></td><td><code>0</code></td><td><code>20</code></td></tr>
              <tr><td>each wheel step up presses Space</td><td><code class="nw">3, 2</code></td><td><code class="nw">1, 0x2C</code></td><td><code>1</code></td><td><code>0</code></td></tr>
            </tbody>
          </table>
        </div>
        <p>The first row as a frame (<code>level = -16000</code>):</p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '1E', name: 'TYPE' },
            { value: '02', name: 'SEQ' },
            { value: '10 00', name: 'LEN' },
            { value: '00', name: 'op' },
            { value: '0D', name: 'sclass' },
            { value: '00 00', name: 'sid' },
            { value: '0C', name: 'dclass' },
            { value: '0D 00', name: 'did' },
            { value: '01', name: 'state' },
            { value: '80 C1 FF FF', name: 'level' },
            { value: '00 00 00 00', name: 'amount' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
      </DocSection>

      <DocSection id="cross" title="Across interfaces" caption="A mouse button driving a key">
        <p>
          The destination can sit on another interface of the device. The box emits it there, as for{' '}
          <A href="/native/commands/inject#key"><code>INJECT</code></A>.
        </p>
        <div class="api-response-label">HELD, NOT LATCHED</div>
        <pre class="diagram">{`  native button      ____----------________-----____
  key on the clone   ____----------________-----____`}</pre>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Case</th><th>Behaviour</th></tr>
            </thead>
            <tbody>
              <tr><td>a missed release</td><td>The destination follows the next report, so nothing stays held.</td></tr>
              <tr><td>buttons split across two mouse collections</td><td>A button counts as down while either collection reports it.</td></tr>
              <tr><td>a configuration switch takes a control away</td><td>The entry does nothing and leaves its source uncleared until the control is back.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EXAMPLE</div>
        <p>
          <code>Side1</code> drives the <code>a</code> key: <code>op = 0</code> (remap), source{' '}
          <code>(button 0, id 3)</code>, dest <code>(key 1, id 0x04)</code>:
        </p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '1E', name: 'TYPE' },
            { value: '03', name: 'SEQ' },
            { value: '08 00', name: 'LEN' },
            { value: '00', name: 'op' },
            { value: '00', name: 'sclass' },
            { value: '03 00', name: 'sid' },
            { value: '01', name: 'dclass' },
            { value: '04 00', name: 'did' },
            { value: '01', name: 'state' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
      </DocSection>

      <DocSection id="order" title="Pipeline order" caption="Locks, transforms, rendering, injection">
        <p>
          The weigh runs first, and the transform moves what the weigh left. Everything downstream
          reads the control where the table put it.
        </p>
        <pre class="diagram">{`  native report
       |
       +-- 1  LOCK        weighs each control on its sign and bearing
       |
       +-- 2  TRANSFORM   every entry moves what the weigh left
       |
       +-- 3  render      the model is handed the transformed, weighed delta
       |
       +-- 4  inject      adds to what the table left
       |
       v
  emitted report`}</pre>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Stage</th><th>Reads</th><th>Acts on</th></tr>
            </thead>
            <tbody>
              <tr><td><A href="/native/commands/lock"><code>LOCK</code></A></td><td>the native control</td><td>a lock applies on the sign the real device reported, not where the value ends up, so a swap never moves a lock with it</td></tr>
              <tr><td><A href="/native/commands/option#render">rendering</A></td><td>the transformed, weighed cursor delta</td><td>the model gets the numbers the clone would have emitted, so a scale changes what it renders, not what it corrects</td></tr>
              <tr><td><A href="/native/injection">injection</A></td><td>nothing the table wrote</td><td>injected input is added after the pass, so a remap that cleared a control doesn't remove it; an <A href="/native/commands/output#output"><code>OUTPUT</code></A> replaces what the table left</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">CATCH</div>
        <p>
          <A href="/native/commands/catch#catch"><code>CATCH</code></A> input classes tap the
          native report before either pass, so they report the native value.{' '}
          <code>EMIT</code> carries what the clone emitted.
        </p>
      </DocSection>

      <DocSection id="clearing" title="Lifecycle" caption="PC-owned session state">
        <div class="api-response-label">CLEARS ON</div>
        <pre class="diagram">{`remove      a TRANSFORM with state = 0 and the entry's (source, dest);
            a level removes that side alone
clear       state 0 with both classes 0xFF and both ids 0xFFFF, a blanket
silence     ~1 s with no control-PC frame
RESET       a RESET command
link loss   the inter-chip link drops
detach      the real device goes away
re-clone    the box binds a device again`}</pre>
        <p>
          Any valid frame resets the silence timer, so a keepalive keeps the table. The library
          re-asserts the whole table after the box clears it and across a control-link reconnect,
          as for <A href="/native/commands/lock"><code>LOCK</code></A>.
        </p>
        <p>Every clear here except remove and clear moves the <A href="/native/commands/requests#stats"><code>session</code></A> count.</p>
        <div class="api-response-label">RELEASE</div>
        <p>
          Removing an entry releases whatever it held down, and its source reaches the game PC again.
        </p>
      </DocSection>
    </>
  );
};

export default Transform;
