import type { Component } from 'solid-js';
import { A } from '@solidjs/router';
import { PageHeader } from '../../../shell/PageHeader';
import { DocSection } from '../../../shell/DocSection';
import { ByteStrip } from '../../../shell/ByteStrip';
import { Anchor } from '../../../shell/Anchor';

const Lock: Component = () => {
  return (
    <>
      <PageHeader>
        <p>
          <A href="/native/commands/lock#lock"><code>LOCK</code></A> sets how much of one native
          input the box emits. <A href="/native/injection">Injection</A> drives that input at
          full strength regardless of scale.
        </p>
        <pre class="diagram">{` -255   min     <==    2.55×, reversed
 -100   invert  <--    all of it, the other way round
    0   block   --X    nothing reaches the PC
   40           -.->   40 of every 100 counts, carried across reports
  100   pass    -->    all of it, byte for byte
  255   max     ==>    2.55×, clamped to the field's declared range

  injection     -->    full strength whatever the scale`}</pre>
        <p>
          A relative direction weighs a native value against the{' '}
          <A href="/native/commands/lock#bearing">bearing</A>, in one of two{' '}
          <A href="/native/commands/lock#geometry">geometries</A>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Class</th><th>Value</th><th><code>id</code> is</th></tr>
            </thead>
            <tbody>
              <tr><td>button</td><td><code>0</code></td><td>a <A href="/native/commands/usage#buttons">button id</A> (0=Left .. 4=Side2, then numeric to the declared count)</td></tr>
              <tr><td>key</td><td><code>1</code></td><td>a <A href="/native/commands/usage#keycodes">HID keyboard usage</A> (0xE0-0xE7 = modifier)</td></tr>
              <tr><td>media</td><td><code>2</code></td><td>a 16-bit <A href="/native/commands/usage#consumer">Consumer usage</A></td></tr>
              <tr><td>axis</td><td><code>3</code></td><td>0=X, 1=Y, 2=wheel, 3=pan (the sign is the direction)</td></tr>
              <tr><td>pad button, axis, motion, finger, output</td><td><code class="nw">12-16</code></td><td>a <A href="/native/commands/usage#pad-buttons">pad id</A> (<A href="/native/commands/lock#pad">what each class accepts</A>)</td></tr>
            </tbody>
          </table>
        </div>
      </PageHeader>

      <DocSection id="lock" title="LOCK" caption="Block, pass, or amplify">
        <p>
          A momentary usage shares{' '}
          <A href="/native/commands/inject#inject"><code>INJECT</code></A>'s{' '}
          <code>(class, id)</code> space, so a button locks like a key.{' '}
          <A href="/native/frame#opcodes">Opcode</A> <code>0x0A</code>.
        </p>
        <pre class="api-signature">LOCK  0x0A  ·  payload 6 bytes</pre>
        <p><span class="api-badge api-badge--executed">Fire-and-forget</span></p>
        <div class="api-response-label">PAYLOAD</div>
        <div class="table-scroll">
          <table class="byte-table">
            <thead>
              <tr><th>Offset</th><th>Field</th><th>Type</th><th>Notes</th></tr>
            </thead>
            <tbody>
              <tr><td>0</td><td><code>class</code></td><td><code>u8</code></td><td>input class (<A href="/native/commands/lock">table above</A>)</td></tr>
              <tr><td>1</td><td><code>id</code></td><td><code>u16</code></td><td>input within the class, little-endian; <code>0xFFFF</code> = a <A href="/native/commands/lock#blanket">blanket</A></td></tr>
              <tr><td>3</td><td><code>direction</code></td><td><code>u8</code></td><td>sign or edge, <A href="/native/commands/lock#direction"><code>0-4</code></A></td></tr>
              <tr><td>4</td><td><code>scale</code></td><td><code>i16</code></td><td>percent of the native value kept, little-endian, <A href="/native/commands/lock#scale"><code>-255 to 255</code></A></td></tr>
            </tbody>
          </table>
        </div>

        <Anchor id="scale" label="SCALE">
          <div class="table-scroll">
            <table class="api-params">
              <thead>
                <tr><th>Name</th><th>Value</th><th>Effect</th></tr>
              </thead>
              <tbody>
                <tr><td>min</td><td><code>-255</code></td><td>2.55×, reversed. Anything negative reverses what it keeps.</td></tr>
                <tr><td>invert</td><td><code>-100</code></td><td>All of the native value, reversed: an exact inversion.</td></tr>
                <tr><td>block</td><td><code>0</code></td><td>None of the native value is emitted.</td></tr>
                <tr><td>pass</td><td><code>100</code></td><td>All of the native value, byte for byte.</td></tr>
                <tr><td>max</td><td><code>255</code></td><td>2.55×. Anything above <code>100</code> amplifies.</td></tr>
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
                <tr><td>combine</td><td>A delta picks up one fixed-sign scale and one relative scale, multiplied. A <code>0</code> in either blocks.</td></tr>
                <tr><td>carry</td><td>A mouse's native delta at 1 kHz is almost always <code>+/-1</code>, so the dropped fraction is banked per axis and sign: <code>40</code> on a run of <code>-1</code> emits <code>0 0 -1 0 -1</code>. A pad's controls report levels, so each report is weighed alone.</td></tr>
                <tr><td>saturate</td><td>A weighed value clamps to the field's declared range, never wraps, and forfeits the fraction it could not carry.</td></tr>
                <tr><td>one bit</td><td>A button, key, media usage, pad button or pad finger locks below <code>100</code> and passes at <code>100</code>. The box stores that, not the number sent.</td></tr>
                <tr><td>sign</td><td>A negative reverses what it keeps: the magnitude is weighed and the result flipped, so <code>-100</code> is an inversion with no rounding. A negative on a momentary usage (one bit, nothing to reverse) is refused.</td></tr>
                <tr><td>direction</td><td>The slot is picked from the sign of the delta <em>before</em> the weigh, so a directional negative does not loop: <code>-100</code> on <code>positive</code> sends rightward motion left and leaves leftward motion alone.</td></tr>
                <tr><td>order</td><td>A scale takes effect before anything sent after it, a <A href="/native/commands/clip#set">clip's auto-lock</A> included. Once a later command's effect is emitted, no native input passes at the old scale.</td></tr>
              </tbody>
            </table>
          </div>
          <div class="callout callout--warning">
            <p>
              Weighing runs before injected motion drains. A gain that fills an axis leaves injected
              motion no room. The injected motion is held, not dropped, and is emitted in one report
              once room opens.
            </p>
            <p>
              The threshold is the field's declared maximum divided by the gain. At <code>255</code>{' '}
              on an 8-bit axis, the field fills at a native delta of <code>50</code> and clamps
              from <code>51</code>.
            </p>
            <p>
              <A href="/native/commands/option#move-ride"><code>MOVE_RIDE</code></A> doesn't bound
              the hold: a moved report re-opens the ride window, and riding never gates the immediate{' '}
              <A href="/native/injection#state">accumulator</A>.
            </p>
          </div>
        </Anchor>

        <Anchor id="direction" label="DIRECTION">
          <div class="table-scroll">
            <table class="api-params">
              <thead>
                <tr><th>Name</th><th>Value</th><th>Axis</th><th>Button, key, media</th></tr>
              </thead>
              <tbody>
                <tr><td>both</td><td><code>0</code></td><td>Both signs.</td><td>Press and release.</td></tr>
                <tr><td>positive</td><td><code>1</code></td><td>Positive sign only (<code>+</code>).</td><td>Press only (<code>0 to 1</code>).</td></tr>
                <tr><td>negative</td><td><code>2</code></td><td>Negative sign only (<code>-</code>).</td><td>Release only (<code>1 to 0</code>).</td></tr>
                <tr><td>with</td><td><code>3</code></td><td>The sign the box is <A href="/native/commands/lock#bearing">injecting</A>.</td><td>Refused on a button or key. Media locks the whole usage, as <code>0</code> would.</td></tr>
                <tr><td>against</td><td><code>4</code></td><td>The sign opposing the injected one.</td><td>Refused on a button or key. Media locks the whole usage, as <code>0</code> would.</td></tr>
              </tbody>
            </table>
          </div>
          <p>
            A lock that blocks the press releases a button or key already held when it is set. It reads
            released until the unlock, then pressed again if still held. A lock on the release alone
            keeps a held one down. The box emits the change at once.
          </p>
          <p>
            Media has no sign and no edge, so{' '}
            <A href="/native/commands/requests#locks"><code>RESP(LOCKS)</code></A> always reports
            its direction as <code>0</code>. Every shipped client refuses <code>3</code> and{' '}
            <code>4</code> on every momentary class.
          </p>
          <p>
            On an axis, <code>0</code> writes the scale to the two fixed-sign slots and a pass to the
            relative pair. A <code>both</code> of 50 then means 50%, bearing or not.
            An unlock clears all four.
          </p>
        </Anchor>

        <Anchor id="blanket" label="BLANKET">
          <p>An <code>id</code> of <code>0xFFFF</code> addresses the whole class in one command.</p>
          <div class="table-scroll">
            <table class="api-params">
              <thead>
                <tr><th>Class</th><th>Covers</th><th>Direction</th><th>Reads back as</th></tr>
              </thead>
              <tbody>
                <tr><td>button</td><td>Every button the real device declares.</td><td>As a named button.</td><td>One entry per button and edge, under the button's id.</td></tr>
                <tr><td>key</td><td>Every keyboard usage.</td><td>Honoured: <code>1</code> blocks press edges, <code>2</code> release edges, <code>0</code> both.</td><td>One entry per blocked edge, id <code>0xFFFF</code>.</td></tr>
                <tr><td>media</td><td>Every Consumer usage.</td><td>Ignored.</td><td>One entry, id <code>0xFFFF</code>, direction <code>0</code>.</td></tr>
                <tr><td>axis</td><td>X, Y, the wheel, and pan.</td><td>As a named axis.</td><td>One entry per axis and direction, under the axis's id.</td></tr>
                <tr><td>pad <span class="nw">(12-16)</span></td><td>Each id of the class that takes the frame. The rest are skipped, so direction <code>2</code> on class <code>13</code> writes the four stick axes.</td><td>As a named id.</td><td>One entry per id and direction, under the id.</td></tr>
              </tbody>
            </table>
          </div>
          <div class="table-scroll">
            <table class="api-params">
              <thead>
                <tr><th>Blanket</th><th>Storage</th></tr>
              </thead>
              <tbody>
                <tr><td>button, axis, pad</td><td>Expanded on arrival, so a later command on one member overwrites only that member.</td></tr>
                <tr><td>key, media</td><td>One flag. A per-usage unlock doesn't lift it.</td></tr>
              </tbody>
            </table>
          </div>
        </Anchor>

        <Anchor id="pad" label="GAME PADS">
          <div class="table-scroll">
            <table class="api-params">
              <thead>
                <tr><th>Class</th><th><code>id</code></th><th>Direction</th><th>Scale</th><th>Weighs</th></tr>
              </thead>
              <tbody>
                <tr><td><code>12</code> pad button</td><td>a <A href="/native/commands/usage#pad-buttons">button</A></td><td><code class="nw">0-2</code></td><td><code>0</code> to <code>255</code>, &lt;100 locks</td><td>The press and release edges.</td></tr>
                <tr><td><code>13</code> pad axis</td><td><code class="nw">0-3</code>, sticks</td><td><code class="nw">0-4</code></td><td><code>-255</code> to <code>255</code></td><td>The distance from the stick's centre.</td></tr>
                <tr><td><code>13</code> pad axis</td><td><code class="nw">4-5</code>, triggers</td><td><code>0</code>, <code>1</code>, <code>3</code>, <code>4</code></td><td><code>0</code> to <code>255</code></td><td>The pull.</td></tr>
                <tr><td><code>14</code> pad motion</td><td><code class="nw">0-5</code></td><td><code class="nw">0-4</code></td><td><code>-255</code> to <code>255</code></td><td>The sensor's value.</td></tr>
                <tr><td><code>15</code> pad finger</td><td><code class="nw">0-1</code></td><td><code class="nw">0-2</code></td><td><code>0</code> to <code>255</code>, &lt;100 locks</td><td>The contact. A blocked release leaves the finger down where it was.</td></tr>
                <tr><td><code>16</code> pad output</td><td><code class="nw">0-3</code>, motors</td><td><code>0</code>, <code>1</code></td><td><code>0</code> to <code>255</code></td><td>The level the game set, never one an <A href="/native/commands/output#motors"><code>OUTPUT</code></A> set. A new scale reaches a motor that's already running, with no new write from the game.</td></tr>
                <tr><td><code>16</code> pad output</td><td><code class="nw">4-5</code>, haptics</td><td><code>0</code>, <code>1</code></td><td><code>0</code> to <code>255</code></td><td>Each audio sample of that actuator, rumble a game plays as audio included. A motor's scale doesn't reach it.</td></tr>
              </tbody>
            </table>
          </div>
          <p>
            A frame outside this table writes nothing. A <code>0</code> holds a stick at its centre or
            a trigger at rest, and a <A href="/native/commands/move#pad-values"><code>MOVE</code></A>{' '}
            then sets the whole value.
          </p>
        </Anchor>

        <Anchor id="clearing" label="CLEARS ON">
          <pre class="diagram">{`unlock      the matching unlock (scale = 100); direction 0 clears
            all four slots of that target
silence     ~1 s with no control-PC frame
RESET       a RESET command
link loss   the inter-chip link drops
detach      the real device goes away
re-clone    the box binds a device again`}</pre>
          <p>
            A keepalive holds a lock past 1 s of quiet.{' '}
            <A href="/native/injection#safety">Injection</A> auto-clears on the same events.
          </p>
          <p>Every clear here except the unlock moves the <A href="/native/commands/requests#stats"><code>session</code></A> count.</p>
        </Anchor>

        <div class="api-response-label">EFFECT</div>
        <p>
          Scales are PC-owned and invisible to the game PC.{' '}
          <A href="/native/commands/requests#locks"><code>QUERY(LOCKS)</code></A> reads the active
          set. The HEALTH{' '}
          <A href="/native/commands/requests#health"><code>LOCK_ON</code></A> bit is set while
          any scale differs from a full pass.
        </p>
        <p>
          Library bindings:{' '}
          <A href="/library/lock#scale"><code>scale</code></A>,{' '}
          <A href="/library/lock#lock"><code>lock</code></A>,{' '}
          <A href="/library/lock#unlock"><code>unlock</code></A>, and{' '}
          <A href="/library/lock#lock-all"><code>scale_all</code></A>. <code>scale_all</code> sends
          this frame for buttons, keys, media and the pad classes, and per-axis frames for X, Y and
          the wheel.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <p>Block the wheel's negative (scroll-down) sign: <code>class = 3</code> (axis), <code>id = 2</code> (wheel), <code>direction = 2</code>, <code>scale = 0</code>:</p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '0A', name: 'TYPE' },
            { value: '00', name: 'SEQ' },
            { value: '06 00', name: 'LEN' },
            { value: '03', name: 'class' },
            { value: '02 00', name: 'id' },
            { value: '02', name: 'dir' },
            { value: '00 00', name: 'scale' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
        <p>
          Keep 40% of leftward motion while the bearing on X is positive: <code>direction = 4</code>{' '}
          (against), <code>scale = 40</code>. A native <code>-10</code> is then emitted as{' '}
          <code>-4</code>, and as <code>-10</code> again once the bearing lapses:
        </p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '0A', name: 'TYPE' },
            { value: '01', name: 'SEQ' },
            { value: '06 00', name: 'LEN' },
            { value: '03', name: 'class' },
            { value: '00 00', name: 'id' },
            { value: '04', name: 'dir' },
            { value: '28 00', name: 'scale' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
        <p>
          Invert X on both signs: <code>scale = -100</code>, which is <code>0xFF9C</code>{' '}
          little-endian.
        </p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '0A', name: 'TYPE' },
            { value: '02', name: 'SEQ' },
            { value: '06 00', name: 'LEN' },
            { value: '03', name: 'class' },
            { value: '00 00', name: 'id' },
            { value: '00', name: 'dir' },
            { value: '9C FF', name: 'scale' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
        <p>
          Keep 40% of a pad's right stick X while it opposes the value <code>MOVE</code> set:{' '}
          <code>class = 13</code>, <code>id = 2</code>, <code>direction = 4</code> (against):
        </p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '0A', name: 'TYPE' },
            { value: '03', name: 'SEQ' },
            { value: '06 00', name: 'LEN' },
            { value: '0D', name: 'class' },
            { value: '02 00', name: 'id' },
            { value: '04', name: 'dir' },
            { value: '28 00', name: 'scale' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
      </DocSection>

      <DocSection id="bearing" title="Bearing" caption="Current injected direction">
        <p>
          <code>with</code> and <code>against</code> weigh a native delta by its sign relative
          to the bearing. The box reads the bearing at the{' '}
          <A href="/native/injection">merge point</A>, where pending injection and the arriving
          report are both present.
        </p>
        <pre class="diagram">{`  MOVE(+10)        MOVE(+10)                          idle
      |                |
      v                v
  ----+----------------+---------------------------------------> t
      |<-- restarted ->|<------ window ------->|
       bearing +X       bearing +X               no bearing`}</pre>
        <div class="api-response-label">LIFETIME</div>
        <p>
          Each axis has a separate bearing and deadline, set by{' '}
          <A href="/native/commands/option#bearing"><code>OPTION(BEARING)</code></A>. A window of{' '}
          <code>0</code> holds no bearing, so <code>with</code> and <code>against</code> stop
          weighing without being cleared.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Event</th><th>Bearing</th></tr>
            </thead>
            <tbody>
              <tr><td>An injected delta on that axis, from a <A href="/native/commands/move#move"><code>MOVE</code></A> on either <A href="/native/injection#state">accumulator</A> or from a <A href="/native/commands/clip#entries">clip</A></td><td>Set, and the deadline restarted. A zero component leaves that axis unchanged.</td></tr>
              <tr><td>Injected motion still owed on that axis, held for a ride or queued behind a slow <A href="/native/commands/option#emit">emit</A> gate</td><td>Keeps restarting the deadline, and points at the net pending delta rather than the last one sent.</td></tr>
              <tr><td>The window elapses</td><td>That axis has no bearing. Both relative directions stop applying, and the axis passes at its fixed-sign scale alone.</td></tr>
              <tr><td><A href="/native/commands/move#flags"><code>MOVE</code> with <code>DISCARD</code></A></td><td>Cleared, then set again by the command's delta. Only a zero-delta discard leaves the axis without a bearing.</td></tr>
              <tr><td>Motion held for a ride goes stale</td><td>Cleared with the held motion, on the next native motion report that would have carried it.</td></tr>
              <tr><td>A change to <A href="/native/commands/option#move-ride"><code>OPTION(MOVE_RIDE)</code></A></td><td>Cleared, along with the held motion.</td></tr>
              <tr><td>A change to <A href="/native/commands/option#bearing"><code>OPTION(BEARING)</code></A></td><td>Cleared, and the banked <A href="/native/commands/lock#scale">carry</A> with it.</td></tr>
              <tr><td><A href="/native/commands/admin#reset"><code>RESET</code></A>, ~1 s of control-PC silence, link loss, detach</td><td>Cleared with the rest of the PC-owned state.</td></tr>
            </tbody>
          </table>
        </div>
        <Anchor id="pad-bearing" label="ON A GAME PAD">
          <p>
            The bearing of a stick axis, trigger or motion axis is the sign of the value that{' '}
            <A href="/native/commands/move#pad-values"><code>MOVE</code></A> set.
          </p>
          <div class="table-scroll">
            <table class="api-params">
              <thead>
                <tr><th>Value</th><th>Bearing</th></tr>
              </thead>
              <tbody>
                <tr><td>Non-zero</td><td>Stands, however short the window.</td></tr>
                <tr><td>Set back to <code>0</code></td><td>Stands for one more window.</td></tr>
                <tr><td>Positive, on a trigger</td><td><code>against</code> never applies: a native pull is never negative.</td></tr>
                <tr><td>In force across a change to <A href="/native/commands/option#move-ride"><code>OPTION(MOVE_RIDE)</code></A> or <A href="/native/commands/option#bearing"><code>OPTION(BEARING)</code></A></td><td>Kept. A new window of <code>0</code> stops both relative directions.</td></tr>
                <tr><td>A motor's, set by <A href="/native/commands/output#motors"><code>OUTPUT</code></A></td><td>None. The value replaces the game's level, so there's nothing to weigh.</td></tr>
              </tbody>
            </table>
          </div>
        </Anchor>
      </DocSection>

      <DocSection id="geometry" title="Geometry" caption="Per axis, or projected onto the bearing">
        <p>
          Set by <A href="/native/commands/option#bearing"><code>OPTION(BEARING)</code></A>. The two
          modes agree while only one bearing component is nonzero, and differ once both are.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Mode</th><th>Value</th><th>Weighs</th></tr>
            </thead>
            <tbody>
              <tr><td>per axis</td><td><code>0</code></td><td>Each axis against its bearing, independently.</td></tr>
              <tr><td>vector</td><td><code>1</code></td><td>Only the motion along the injected direction.</td></tr>
            </tbody>
          </table>
        </div>
        <pre class="diagram">{`the bearing is down-right at 45 degrees, the real device moves straight right

        o----------->  h   (+12, 0)
         \\         /   across b  (+6, -6)  untouched by with / against
          \\       /
           \\     /
            \\   /
             \\ /
              +        along b   (+6, +6)  weighed by with / against`}</pre>
        <p>
          In vector mode, the relative pair addresses the XY bearing as a whole. The box applies the
          lower of the X and Y scales to both.
        </p>
        <p>
          <A href="/native/commands/requests#locks"><code>RESP(LOCKS)</code></A> reports that
          effective scale on both axes. Replaying a readback as commands lowers the higher stored byte
          to match.
        </p>
        <p>
          On a pad, vector mode projects each stick's X and Y onto the X and Y that <code>MOVE</code>{' '}
          set for it. The wheel, pan and every other pad control are never projected: each weighs against
          its bearing.
        </p>
        <div class="api-response-label">TWO STAGES</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Stage</th><th>Reads</th><th>Acts on</th></tr>
            </thead>
            <tbody>
              <tr><td>1. project</td><td>The relative pair, one number for both axes.</td><td>The part along the bearing. What survives is written back to both axes.</td></tr>
              <tr><td>2. weigh</td><td>Each axis's fixed pair, chosen by the sign now in the field.</td><td>What stage 1 left, not the delta the report carried.</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          A fixed-sign scale governs what is emitted, so it covers the across part as well as the
          native delta. Only the relative pair is redistributed. The fixed pair is
          per axis in both modes.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <pre class="diagram">{`  bearing +X +Y
  LOCK(axis X, with, 0)  LOCK(axis Y, with, 0)   the bearing's relative scale is 0
  LOCK(axis Y, negative, 0)                      Y's negative sign is blocked

                          X     Y
  native                +12     0   straight right, nothing on Y
  stage 1  along b       +6    +6   scaled by 0, so it goes
           across b      +6    -6   left alone, and is all that remains
           leaves        +6    -6
  stage 2  scale        100     0   on the sign now in each field
  emitted                +6     0`}</pre>
        <p>
          In per-axis mode, stage 2 would leave Y alone, since the report carried nothing there. With a scale
          of <code>200</code> instead of the block, the same <code>-6</code> is emitted as{' '}
          <code>-12</code>.
        </p>
      </DocSection>
    </>
  );
};

export default Lock;
