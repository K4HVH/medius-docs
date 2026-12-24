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
          motor. The clone emits only values the real device could, since every result is clamped to the
          destination's declared range, so <code>TRANSFORM</code> needs no{' '}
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
              <tr><td><code>0</code></td><td><code>REMAP</code></td><td>the destination gets the source, and the source reads as untouched: a switch up, a number <code>0</code></td></tr>
              <tr><td><code>1</code></td><td><code>SWAP</code></td><td>two remaps, one each way, between two controls of one <A href="/native/commands/transform#kinds">kind</A></td></tr>
              <tr><td><code>2</code></td><td><code>COPY</code></td><td>the destination gets the source, and the source stays</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          To weigh a control, or reverse it in place, use{' '}
          <A href="/native/commands/lock#scale"><code>LOCK</code></A>.
        </p>
      </PageHeader>

      <DocSection id="transform" title="TRANSFORM" caption="Install, overwrite, or remove one entry">
        <p>
          <code>TRANSFORM</code> writes one entry of a 32-entry table.{' '}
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
              <tr><td>1</td><td><code>sclass</code></td><td><code>u8</code></td><td>source class, one of the <A href="/native/commands/transform#kinds">kinds</A></td></tr>
              <tr><td>2</td><td><code>sid</code></td><td><code>u16</code></td><td>source id within the class, little-endian</td></tr>
              <tr><td>4</td><td><code>dclass</code></td><td><code>u8</code></td><td>destination class</td></tr>
              <tr><td>5</td><td><code>did</code></td><td><code>u16</code></td><td>destination id, little-endian</td></tr>
              <tr><td>7</td><td><code>state</code></td><td><code>u8</code></td><td>0=remove 1=set (add or overwrite)</td></tr>
              <tr><td>8</td><td><code>level</code></td><td><code>i32</code></td><td>16-byte form only: where a number counts as <A href="/native/commands/transform#level">down</A>, little-endian</td></tr>
              <tr><td>12</td><td><code>amount</code></td><td><code>i32</code></td><td>16-byte form only: a factor, or how far a switch moves the destination (<A href="/native/commands/transform#amount">amount</A>), little-endian</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">ENTRIES</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>To</th><th>Send</th></tr>
            </thead>
            <tbody>
              <tr><td>add an entry</td><td><code>state = 1</code>. An entry is named by its source, its destination and the sign of its <code>level</code>, so one pair can hold an entry for each side.</td></tr>
              <tr><td>change an entry</td><td>The same name again. The new op, <code>level</code> and <code>amount</code> replace the old.</td></tr>
              <tr><td>remove a pair</td><td>The 8-byte form with <code>state = 0</code>. Every entry with that source and destination goes, and <code>op</code> is ignored.</td></tr>
              <tr><td>remove one side</td><td>The 16-byte form with <code>state = 0</code> and a <code>level</code> of that sign.</td></tr>
              <tr><td>clear the table</td><td>The 8-byte form with <code>state = 0</code>, both classes <code>0xFF</code> and both ids <code>0xFFFF</code>.</td></tr>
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
              <tr><td><code>op</code> above <code>2</code>, or a payload of any length but 8 or 16</td><td>there is no such form</td></tr>
              <tr><td><code>PAD_OUT</code> <code class="nw">4-9</code> at either end</td><td>a haptic actuator has no level to set, and a trigger effect, the colour and the player lights hold more than one number</td></tr>
              <tr><td>a <code>SWAP</code> between two <A href="/native/commands/transform#kinds">kinds</A></td><td>both ways share one <code>amount</code>, so both controls are of one kind</td></tr>
              <tr><td>the 8-byte form on a <A href="/native/commands/transform#forms">pair that needs 16</A></td><td>the pair has no ×1</td></tr>
              <tr><td>a <code>level</code> or <code>amount</code> of <code>0</code> where the pair uses it</td><td>a <code>level</code> of <code>0</code> names no side, and an <code>amount</code> of <code>0</code> moves nothing</td></tr>
              <tr><td>anything but <code>0</code> in a field the pair doesn't use</td><td>the pair can't do what the frame asks</td></tr>
              <tr><td>source and destination are the same control</td><td>use the <A href="/native/commands/lock#scale">lock</A> to weigh a control in place</td></tr>
              <tr><td>a control the clone lacks</td><td>the entry could never act. For a key, any keyboard will do, and for a media usage any Consumer collection</td></tr>
              <tr><td>table already at 32 entries</td><td>nothing is evicted; the readback's full flag marks the refusal</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EFFECT</div>
        <p>
          No reply. A refused entry is absent from{' '}
          <A href="/native/commands/requests#transforms"><code>RESP(TRANSFORMS)</code></A>, which
          also carries the full flag. The <code>TRANSFORM_ON</code>{' '}
          <A href="/native/commands/requests#health">health</A> bit follows the table.
        </p>
        <p>
          Library bindings:{' '}
          <A href="/library/transform#transform"><code>transform</code></A> and its{' '}
          <A href="/library/transform#helpers">helpers</A>.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <p>
          Swap X and Y: <code>op = 1</code>, source <code>(axis 3, id 0)</code>, dest{' '}
          <code>(axis 3, id 1)</code>, in the 8-byte form:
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
            { value: '00', name: 'SEQ' },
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
          <code>DPAD_UP</code> tilts the left stick halfway up: <code>op = 0</code> (remap), source{' '}
          <code>(pad button 12, id 11)</code>, dest <code>(pad axis 13, id 1)</code>,{' '}
          <code>amount = -16384</code>:
        </p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '1E', name: 'TYPE' },
            { value: '00', name: 'SEQ' },
            { value: '10 00', name: 'LEN' },
            { value: '00', name: 'op' },
            { value: '0C', name: 'sclass' },
            { value: '0B 00', name: 'sid' },
            { value: '0D', name: 'dclass' },
            { value: '01 00', name: 'did' },
            { value: '01', name: 'state' },
            { value: '00 00 00 00', name: 'level' },
            { value: '00 C0 FF FF', name: 'amount' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
      </DocSection>

      <DocSection id="kinds" title="Kinds of control" caption="Switch, value, motion">
        <p>
          Any control in this table can drive any other. What an entry does depends on the kind at each
          end.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Kind</th><th><code>class</code></th><th>Controls</th><th>What an entry reads</th></tr>
            </thead>
            <tbody>
              <tr><td>switch</td><td><code>0</code></td><td><A href="/native/commands/usage#buttons">mouse button</A></td><td>down or up</td></tr>
              <tr><td>switch</td><td><code>1</code></td><td><A href="/native/commands/usage#keycodes">key</A></td><td>down or up</td></tr>
              <tr><td>switch</td><td><code>2</code></td><td><A href="/native/commands/usage#consumer">media usage</A></td><td>down or up</td></tr>
              <tr><td>switch</td><td><code>12</code></td><td><A href="/native/commands/usage#pad-buttons">pad button</A></td><td>down or up</td></tr>
              <tr><td>switch</td><td><code>15</code></td><td><A href="/native/commands/usage#pad-touch">finger contact</A>, ids <code class="nw">0-1</code></td><td>down or up</td></tr>
              <tr><td>switch</td><td><code>17</code></td><td><A href="/native/commands/usage#key-lights">keyboard light</A></td><td>lit or dark</td></tr>
              <tr><td>value</td><td><code>13</code></td><td><A href="/native/commands/usage#pad-axes">stick axis or trigger</A></td><td>the position</td></tr>
              <tr><td>value</td><td><code>14</code></td><td><A href="/native/commands/usage#pad-motion">gyro or accelerometer axis</A></td><td>the sensor's value</td></tr>
              <tr><td>value</td><td><code>15</code></td><td><A href="/native/commands/usage#pad-touch">finger position</A>, ids <code class="nw">2-5</code></td><td>the offset from the touchpad's centre</td></tr>
              <tr><td>value</td><td><code>16</code></td><td><A href="/native/commands/usage#pad-outputs">motor, mute light or guide light</A>, ids <code class="nw">0-3</code>, <code>10</code> and <code>11</code></td><td>the number the game wrote</td></tr>
              <tr><td>motion</td><td><code>3</code></td><td>axis: <code>0</code> X, <code>1</code> Y, <code>2</code> wheel, <code>3</code> pan</td><td>counts in one native report</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="pairs" title="What each pair does" caption="By the kind of source and destination">
        <p>
          <code>level</code> says where a number counts as down, and <code>amount</code> how far the
          destination goes.
        </p>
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
        <Anchor id="amount" label="AMOUNT">
          <div class="table-scroll">
            <table class="api-params">
              <thead>
                <tr><th>Case</th><th><code>amount</code></th></tr>
              </thead>
              <tbody>
                <tr><td>from a switch</td><td>The destination's value, or its speed in counts a second, while the source is down.</td></tr>
                <tr><td>everywhere else</td><td>A factor in 65536ths: <code>65536</code> is ×1, <code>32768</code> is ×0.5 and <code>-65536</code> is ×1 reversed.</td></tr>
                <tr><td>raw numbers</td><td>The factor multiplies the numbers as they are, so at ×1 a stick at <code>32767</code> sets a trigger to halfway.</td></tr>
                <tr><td><code>SWAP</code></td><td>One <code>amount</code> applies both ways.</td></tr>
                <tr><td>fractions</td><td>Into motion, a fraction of a count carries to the next report. Into a value, the result is rounded to the nearest.</td></tr>
                <tr><td>motion to a value</td><td>Counts a second are the mean over the last 8 ms, or over two native report periods if that's longer.</td></tr>
              </tbody>
            </table>
          </div>
        </Anchor>
        <Anchor id="level" label="LEVEL">
          <div class="table-scroll">
            <table class="api-params">
              <thead>
                <tr><th>Case</th><th>Behaviour</th></tr>
              </thead>
              <tbody>
                <tr><td><code>level = 16000</code></td><td>Down at <code>16000</code> and above. Up again once under <code>15000</code>, 15/16 of the level.</td></tr>
                <tr><td><code>level = -16000</code></td><td>Down at <code>-16000</code> and below. Up again once nearer <code>0</code> than <code>-15000</code>.</td></tr>
                <tr><td><code>REMAP</code></td><td>Takes away only that side of the source. The other side is relayed.</td></tr>
                <tr><td>from motion</td><td>Counts the way of the sign add up, and counts the other way come off, down to <code>0</code>. Up to 32 presses wait their turn.</td></tr>
              </tbody>
            </table>
          </div>
        </Anchor>
        <Anchor id="forms" label="PAYLOAD FORMS">
          <div class="table-scroll">
            <table class="api-params">
              <thead>
                <tr><th>Form</th><th>Pairs</th><th>Meaning</th></tr>
              </thead>
              <tbody>
                <tr><td>8 bytes</td><td>switch to switch, value to value, motion to motion</td><td>×1</td></tr>
                <tr><td>16 bytes</td><td>every pair</td><td><code>level</code> and <code>amount</code> as sent, with <code>0</code> in the one the pair doesn't use</td></tr>
              </tbody>
            </table>
          </div>
        </Anchor>
        <div class="api-response-label">EXAMPLES</div>
        <p>The first four entries together turn the left stick into the D-pad.</p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Effect</th><th><code>op</code></th><th>Source</th><th>Destination</th><th><code>level</code></th><th><code>amount</code></th></tr>
            </thead>
            <tbody>
              <tr><td>left on the stick is <code>DPAD_LEFT</code></td><td><code>REMAP</code></td><td><code class="nw">13, 0</code></td><td><code class="nw">12, 13</code></td><td><code class="nw">-16000</code></td><td><code>0</code></td></tr>
              <tr><td>right is <code>DPAD_RIGHT</code></td><td><code>REMAP</code></td><td><code class="nw">13, 0</code></td><td><code class="nw">12, 14</code></td><td><code class="nw">16000</code></td><td><code>0</code></td></tr>
              <tr><td>up is <code>DPAD_UP</code></td><td><code>REMAP</code></td><td><code class="nw">13, 1</code></td><td><code class="nw">12, 11</code></td><td><code class="nw">-16000</code></td><td><code>0</code></td></tr>
              <tr><td>down is <code>DPAD_DOWN</code></td><td><code>REMAP</code></td><td><code class="nw">13, 1</code></td><td><code class="nw">12, 12</code></td><td><code class="nw">16000</code></td><td><code>0</code></td></tr>
              <tr><td>the <code>Side1</code> button scrolls up 20 counts a second</td><td><code>REMAP</code></td><td><code class="nw">0, 3</code></td><td><code class="nw">3, 2</code></td><td><code>0</code></td><td><code>20</code></td></tr>
              <tr><td>each wheel step up presses Space</td><td><code>REMAP</code></td><td><code class="nw">3, 2</code></td><td><code class="nw">1, 0x2C</code></td><td><code>1</code></td><td><code>0</code></td></tr>
            </tbody>
          </table>
        </div>
        <p>
          The first entry: <code>op = 0</code> (remap), source <code>(pad axis 13, id 0)</code>, dest{' '}
          <code>(pad button 12, id 13)</code>, <code>level = -16000</code>:
        </p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '1E', name: 'TYPE' },
            { value: '00', name: 'SEQ' },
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
        <pre class="diagram">{`  native LEFTX   0    -9000   -16000   -15500   -14000    9000
  DPAD_LEFT      up    up      down     down     up       up
  LEFTX emitted  0     0       0        0        0        9000`}</pre>
      </DocSection>

      <DocSection id="cross" title="Across interfaces" caption="A button driving a key, a key driving a light">
        <p>
          The destination can sit on another interface of the device. The box emits it there, as for{' '}
          <A href="/native/commands/inject#key"><code>INJECT</code></A>.
        </p>
        <div class="api-response-label">HELD, NOT LATCHED</div>
        <pre class="diagram">{`  native button      ____----------________-----____
  key on the clone   ____----------________-----____

  a switch follows its source's state in every report`}</pre>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Case</th><th>Behaviour</th></tr>
            </thead>
            <tbody>
              <tr><td>a missed release, or a configuration switch</td><td>The next report settles it. No key is left down with nothing pressed.</td></tr>
              <tr><td>a finger as the destination</td><td>It goes down where <A href="/native/commands/move#pad-values"><code>MOVE</code></A> last set it, or at the touchpad's centre if none has.</td></tr>
              <tr><td>buttons split across two mouse collections</td><td>A button counts as down while either collection reports it.</td></tr>
              <tr><td>a configuration switch takes one of the controls away</td><td>The entry does nothing and leaves its source alone until the control is back.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EXAMPLE</div>
        <p>
          The <code>Side1</code> button drives the <code>a</code> key: <code>op = 0</code> (remap), source{' '}
          <code>(button 0, id 3)</code>, dest <code>(key 1, id 0x04)</code>:
        </p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '1E', name: 'TYPE' },
            { value: '00', name: 'SEQ' },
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
          The weigh runs first, then every entry reads what it left. The order of the entries doesn't
          matter.
        </p>
        <pre class="diagram">{`  native report
       |
       +-- 1  LOCK        weighs each control on its sign and bearing
       |
       +-- 2  TRANSFORM   every entry reads the value LOCK left,
       |                  never another entry's result
       |
       +-- 3  render      the model is handed the transformed, weighed delta
       |
       +-- 4  inject      adds to whatever the table left
       |
       v
  emitted report`}</pre>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Stage</th><th>Reads</th><th>Acts on</th></tr>
            </thead>
            <tbody>
              <tr><td><A href="/native/commands/lock"><code>LOCK</code></A></td><td>the native value</td><td>a lock applies on the sign the real device reported, not where the value ends up, so a swap never moves a lock with it</td></tr>
              <tr><td><code>TRANSFORM</code></td><td>the native value after <code>LOCK</code></td><td>what the entries give a destination is added to its native value; a switch is down while the native control or any entry holds it</td></tr>
              <tr><td><A href="/native/commands/option#render">rendering</A></td><td>the transformed, weighed cursor delta</td><td>the model gets the numbers the clone would have emitted, so a scale changes what it renders, not what it corrects</td></tr>
              <tr><td><A href="/native/injection">injection</A></td><td>nothing the table wrote</td><td>injected motion and a <A href="/native/commands/move#pad-values">pad value</A> are added after the pass, and an <A href="/native/commands/output#output"><code>OUTPUT</code></A> replaces its result; a press and an entry on one switch never release each other</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">CHAINS</div>
        <pre class="diagram">{`  remap A -> B
  remap B -> C

  native A down  ->  B down, C up
  native B down  ->  C down, B up`}</pre>
        <div class="api-response-label">CATCH</div>
        <p>
          <A href="/native/commands/catch#catch"><code>CATCH</code></A> input classes tap the
          native report before either pass, so they report the native value.{' '}
          <code>EMIT</code> carries what the clone emitted.
        </p>
      </DocSection>

      <DocSection id="clearing" title="Lifecycle" caption="PC-owned session state">
        <div class="api-response-label">CLEARS ON</div>
        <pre class="diagram">{`remove      a TRANSFORM with state = 0 that names the entry
clear       state 0 with both classes 0xFF and both ids 0xFFFF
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
          Once an entry goes, nothing it held stays down, and its source reaches the game PC again.
        </p>
      </DocSection>
    </>
  );
};

export default Transform;
