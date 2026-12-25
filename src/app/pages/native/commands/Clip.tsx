import type { Component } from 'solid-js';
import { A } from '@solidjs/router';
import { PageHeader } from '../../../shell/PageHeader';
import { DocSection } from '../../../shell/DocSection';
import { ByteStrip } from '../../../shell/ByteStrip';
import { Anchor } from '../../../shell/Anchor';

const Clip: Component = () => {
  return (
    <>
      <PageHeader>
        <p>
          A clip is a ring of per-frame entries on the box. The box drains one entry per native frame
          into the same <A href="/native/injection#state">injection state</A> that{' '}
          <A href="/native/commands/inject"><code>INJECT</code></A>,{' '}
          <A href="/native/commands/move"><code>MOVE</code></A> and{' '}
          <A href="/native/commands/output"><code>OUTPUT</code></A> feed.
        </p>
        <p>
          Playback is box-clocked, independent of host send timing.
        </p>
        <p>
          Like <A href="/native/commands/inject"><code>INJECT</code></A>, a clip is{' '}
          <A href="/native/injection#state">additive</A>. One clip mixes mouse motion, buttons,
          keyboard, media and game pad input with the real device's motors, trigger effects and
          lights, each routed to the matching interface.
        </p>
        <p>
          A clip plays on any clone. Anything in an entry for a control the clone lacks is discarded.
        </p>
        <Anchor id="tick" label="TICK">
          <div class="table-scroll">
            <table class="api-params">
              <thead>
                <tr><th>Clone</th><th>One tick is</th></tr>
              </thead>
              <tbody>
                <tr><td>mouse</td><td>The mouse's native frame.</td></tr>
                <tr><td>game pad (<A href="/native/commands/requests#device-info"><code>primary_kind</code></A> <code>3</code>)</td><td>The pad's report interval, so consecutive entries land in consecutive reports.</td></tr>
                <tr><td>any other</td><td>The rate <A href="/native/commands/option#emit"><code>OPTION(EMIT)</code></A> fixes, or 1&nbsp;ms if it fixes none.</td></tr>
              </tbody>
            </table>
          </div>
        </Anchor>
        <p>
          <A href="/native/commands/requests#clip"><code>QUERY(CLIP)</code></A> reads back ring depth,
          playback state, settings and packet triggers.{' '}
          <A href="/native/commands/requests#clip-triggers"><code>QUERY(CLIP_TRIGGERS)</code></A> reads
          the triggers on controls and bus events.
        </p>
        <div class="api-response-label">MODES</div>
        <p>
          The <code>retain</code> flag on{' '}
          <A href="/native/commands/clip#set"><code>CLIP_SET</code></A> picks the mode.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Mode</th><th>Ring</th><th>Replay</th><th>Suits</th></tr>
            </thead>
            <tbody>
              <tr>
                <td>streaming <em>(default)</em></td>
                <td>Each entry is freed as it plays, so the host appends to the tail while the head drains.</td>
                <td>None. An emptied ring underruns.</td>
                <td>Open-ended or generated input.</td>
              </tr>
              <tr>
                <td>retained</td>
                <td>Entries survive playback.</td>
                <td><code>START</code>, <code>RESTART</code> or <code>loop</code> without re-appending, once the clip is appended whole and marked <A href="/native/commands/clip#ctrl"><code>FINALIZE</code></A>d.</td>
                <td>A fixed macro replayed on a trigger.</td>
              </tr>
            </tbody>
          </table>
        </div>
        <pre class="diagram">{`control PC                     box  (drains one entry per tick)
      |                       +-------------------------------------------+
      |  CLIP_APPEND [e0][e1] |  ring [e0][e1][e2][e3][e4] ...            |
      | --------------------> |    |                                      |
      |  CLIP_SET loop/retain |    | one entry / tick                     |
      |  CLIP_TRIGGER bind    |    v                                      |
      |  CLIP_CTRL START      |  injection state --> mouse    report      |
      | --------------------> |                  --> keyboard report      |
      |                       |                  --> media    report      |
      |                       |                  --> pad      report      |
      |                       |                  --> real device outputs  |
      |  QUERY(CLIP)          |                                           |
      | --------------------> |  ring depth + state + settings            |
      | <-------------------- |                                           |
      |                       +-------------------------------------------+
                box-clocked: host does no per-frame timing`}</pre>
        <div class="table-scroll">
        <table class="api-params">
          <thead><tr><th>Opcode</th><th>Command</th><th>Direction</th><th>Does</th></tr></thead>
          <tbody>
            <tr><td><code>0x12</code></td><td><A href="/native/commands/clip#append"><code>CLIP_APPEND</code></A></td><td>PC→box</td><td>append a batch of entries to the ring</td></tr>
            <tr><td><code>0x13</code></td><td><A href="/native/commands/clip#ctrl"><code>CLIP_CTRL</code></A></td><td>PC→box</td><td>drive the playback engine (start, stop, pause, ...)</td></tr>
            <tr><td><code>0x14</code></td><td><A href="/native/commands/clip#set"><code>CLIP_SET</code></A></td><td>PC→box</td><td>set a clip setting (auto-lock, loop, retain, ride)</td></tr>
            <tr><td><code>0x15</code></td><td><A href="/native/commands/clip#trigger"><code>CLIP_TRIGGER</code></A></td><td>PC→box</td><td>bind a control, a bus event or a matched packet to an engine verb</td></tr>
          </tbody>
        </table>
        </div>
      </PageHeader>

      <DocSection id="entries" title="Entry format" caption="CLIP_APPEND bytes">
        <p>
          A clip is a byte stream of variable-length entries, little-endian. The first byte of each entry is
          a tag: <code>0x00</code> is a <code>gap run</code>, any other value is a{' '}
          <code>content tick</code>'s flags.
        </p>
        <div class="api-response-label">GAP RUN</div>
        <div class="table-scroll">
          <table class="byte-table">
            <thead>
              <tr><th>Offset</th><th>Field</th><th>Type</th><th>Notes</th></tr>
            </thead>
            <tbody>
              <tr><td>0</td><td><code>tag</code></td><td><code>u8</code></td><td><code>0x00</code></td></tr>
              <tr><td>1</td><td><code>count</code></td><td><code>u16</code></td><td><A href="/native/commands/clip#tick">ticks</A> the clip changes nothing for, little-endian</td></tr>
            </tbody>
          </table>
        </div>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Real device during a gap</th><th>Clone emits</th></tr>
            </thead>
            <tbody>
              <tr><td>still</td><td>Nothing. Each poll from the PC gets a NAK, USB's "no data" reply.</td></tr>
              <tr><td>reporting (a pad that reports continuously always is)</td><td>Its native reports, with what the clip holds in them.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">CONTENT TICK</div>
        <p>
          Motion, edges, raw reports, control transfers, pad values and outputs applied on one frame.{' '}
          <code>flags</code> selects which fields follow.
        </p>
        <div class="table-scroll">
          <table class="byte-table">
            <thead>
              <tr><th>Offset</th><th>Field</th><th>Type</th><th>Present when</th></tr>
            </thead>
            <tbody>
              <tr><td>0</td><td><code>flags</code></td><td><code>u8</code></td><td>always; OR of the bits below</td></tr>
              <tr><td>+</td><td><code>dx</code>, <code>dy</code></td><td><code>i16 x 2</code></td><td><code>flags &amp; XY (0x01)</code>, per-frame cursor delta</td></tr>
              <tr><td>+</td><td><code>wheel</code></td><td><code>i16</code></td><td><code>flags &amp; WHEEL (0x02)</code>, per-frame delta</td></tr>
              <tr><td>+</td><td><code>pan</code></td><td><code>i16</code></td><td><code>flags &amp; PAN (0x08)</code>, per-frame delta</td></tr>
              <tr><td>+</td><td><code>n</code></td><td><code>u8</code></td><td><code>flags &amp; EDGES (0x04)</code>, edge count (1-8)</td></tr>
              <tr><td>+</td><td><code>edges</code></td><td><code>n x 4 bytes</code></td><td>each edge is <code>[class u8][id u16][action u8]</code></td></tr>
              <tr><td>+</td><td><code>n</code></td><td><code>u8</code></td><td><code>flags &amp; RAW (0x10)</code>, raw item count (1-8)</td></tr>
              <tr><td>+</td><td><code>raw</code></td><td><code>n items</code></td><td>each a <A href="/native/commands/clip#items">raw item</A></td></tr>
              <tr><td>+</td><td><code>n</code></td><td><code>u8</code></td><td><code>flags &amp; XFER (0x20)</code>, transfer item count (≥1)</td></tr>
              <tr><td>+</td><td><code>xfer</code></td><td><code>n items</code></td><td>each a <A href="/native/commands/clip#items">transfer item</A></td></tr>
              <tr><td>+</td><td><code>n</code></td><td><code>u8</code></td><td><code>flags &amp; MOVES (0x40)</code>, pad value count (1-16)</td></tr>
              <tr><td>+</td><td><code>moves</code></td><td><code>n items</code></td><td>each a <A href="/native/commands/clip#moves">pad value</A></td></tr>
              <tr><td>+</td><td><code>n</code></td><td><code>u8</code></td><td><code>flags &amp; OUTPUTS (0x80)</code>, output count (1-16)</td></tr>
              <tr><td>+</td><td><code>outputs</code></td><td><code>n items</code></td><td>each an <A href="/native/commands/clip#outputs">output</A></td></tr>
            </tbody>
          </table>
        </div>
        <p>
          The fields follow in the table's order. An entry is ≤512 bytes, one{' '}
          <A href="/native/commands/clip#append"><code>CLIP_APPEND</code></A> payload.
        </p>
        <p>
          An invalid entry faults the clip when playback reaches it: a count out of range, a length
          &gt;512 bytes, or a pad value or output the box would refuse as a command.
        </p>
        <div class="api-response-label">EDGES</div>
        <p>
          An edge reuses <A href="/native/commands/inject#inject"><code>INJECT</code></A>'s tuple, so
          one clip drives every input class.
        </p>
        <div class="api-response-label">CLASS</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Name</th><th>Value</th><th><code>id</code> is</th></tr>
            </thead>
            <tbody>
              <tr><td>button</td><td><code>0</code></td><td>a <A href="/native/commands/usage#buttons">button id</A> (0=Left .. 4=Side2)</td></tr>
              <tr><td>key</td><td><code>1</code></td><td>a <A href="/native/commands/usage#keycodes">HID keycode</A> (0xE0-0xE7 = modifier)</td></tr>
              <tr><td>media</td><td><code>2</code></td><td>a 16-bit <A href="/native/commands/usage#consumer">Consumer usage</A></td></tr>
              <tr><td>pad button</td><td><code>12</code></td><td>a <A href="/native/commands/usage#pad-buttons">pad button id</A></td></tr>
              <tr><td>pad finger</td><td><code>15</code></td><td>a <A href="/native/commands/usage#pad-touch">finger</A>, <code>0</code> or <code>1</code></td></tr>
            </tbody>
          </table>
        </div>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Action</th><th>Value</th><th>Effect</th></tr>
            </thead>
            <tbody>
              <tr><td>soft-release</td><td><code>0</code></td><td>Drop the override. A hold on the real device stays active.</td></tr>
              <tr><td>press</td><td><code>1</code></td><td>Force the usage active.</td></tr>
              <tr><td>force-release</td><td><code>2</code></td><td>Force the usage inactive, masking a hold on the real device too.</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          An edge stays until a later tick or an <code>INJECT</code> changes it, or the clip{' '}
          <A href="/native/commands/clip#release">lets go</A>.
        </p>
        <Anchor id="moves" label="PAD VALUES">
          <p>
            An item is a <A href="/native/commands/move#pad-values"><code>MOVE</code></A> pad motion
            without its <code>flags</code>, applied on its tick as if with <code>NOW</code>, so it's never
            spread. The value stays until a later entry or a <code>MOVE</code> changes it, or the clip{' '}
            <A href="/native/commands/clip#release">lets go</A>.
          </p>
          <div class="table-scroll">
            <table class="api-params">
              <thead>
                <tr><th><code>motion</code></th><th>Control</th><th>Fields after <code>motion</code></th><th>Item</th></tr>
              </thead>
              <tbody>
                <tr><td><code class="nw">3 / 4</code></td><td><A href="/native/commands/move#stick">left / right stick</A></td><td><code>x i32</code>, <code>y i32</code></td><td>9 bytes</td></tr>
                <tr><td><code class="nw">5 / 6</code></td><td><A href="/native/commands/move#trigger">left / right trigger</A></td><td><code>v i32</code></td><td>5 bytes</td></tr>
                <tr><td><code>7</code></td><td><A href="/native/commands/move#gyro">gyro</A></td><td><code>x i32</code>, <code>y i32</code>, <code>z i32</code></td><td>13 bytes</td></tr>
                <tr><td><code>8</code></td><td><A href="/native/commands/move#accel">accelerometer</A></td><td><code>x i32</code>, <code>y i32</code>, <code>z i32</code></td><td>13 bytes</td></tr>
                <tr><td><code class="nw">9 / 10</code></td><td><A href="/native/commands/move#finger">first / second finger's position</A></td><td><code>x u16</code>, <code>y u16</code></td><td>5 bytes</td></tr>
              </tbody>
            </table>
          </div>
        </Anchor>
        <Anchor id="outputs" label="OUTPUTS">
          <p>
            An item is an <A href="/native/commands/output#output"><code>OUTPUT</code></A> payload,{' '}
            <code>[class u8][id u16][action u8]</code> and then the value, and acts as that command on
            its tick. Items follow back to back, so each one's length comes from what it sets.
          </p>
          <div class="table-scroll">
            <table class="api-params">
              <thead>
                <tr><th>Item</th><th>Class and <code>id</code></th><th>Length</th></tr>
              </thead>
              <tbody>
                <tr><td>a release (<code>action = 0</code>)</td><td>any output</td><td>4 bytes</td></tr>
                <tr><td><A href="/native/commands/output#motors">motor</A></td><td><code>16</code>, <code class="nw">0-3</code></td><td>6 bytes</td></tr>
                <tr><td><A href="/native/commands/output#effects">trigger effect</A></td><td><code>16</code>, <code class="nw">6-7</code></td><td>9 bytes</td></tr>
                <tr><td><A href="/native/commands/output#lights">colour</A></td><td><code>16</code>, <code>8</code></td><td>7 bytes</td></tr>
                <tr><td><A href="/native/commands/output#lights">player, mute or guide light</A></td><td><code>16</code>, <code class="nw">9-11</code></td><td>5 bytes</td></tr>
                <tr><td><A href="/native/commands/output#key-lights">keyboard light</A></td><td><code>17</code>, <code class="nw">1-63</code></td><td>5 bytes</td></tr>
              </tbody>
            </table>
          </div>
        </Anchor>
        <div class="api-response-label">COMBINED TICK</div>
        <p>
          Several flag bits stack their fields in one tick: a move, a pan and a press on the same
          frame, in one report.
        </p>
        <pre class="diagram">{`0D 0A 00 FC FF 02 00 01 00 00 00 01
   flags=XY|PAN|EDGES   dx=+10 dy=-4   pan=+2   n=1   edge[class=0 button, id=0 Left, action=1 press]`}</pre>
        <div class="api-response-label">PLAYBACK ORDER</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Frame</th><th>Entry</th><th>Clone emits</th></tr>
            </thead>
            <tbody>
              <tr><td><code>0</code></td><td>motion</td><td>cursor moves</td></tr>
              <tr><td><code>1</code></td><td>Left press</td><td>left button down</td></tr>
              <tr><td><code>2-4</code></td><td>gap 3</td><td>nothing from the clip; left stays down</td></tr>
              <tr><td><code>5</code></td><td>Left release</td><td>left button up</td></tr>
              <tr><td><code>6</code></td><td>motion</td><td>cursor moves</td></tr>
              <tr><td><code>7</code></td><td>key <code>A</code> press</td><td><code>A</code> down</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EXAMPLE ENTRIES</div>
        <p>Move up-right, press <code>A</code>, then 5 ticks with no change:</p>
        <pre class="diagram">{`01 0A 00 F6 FF        flags=XY,   dx=+10  dy=-10
04 01 01 04 00 01     flags=EDGES n=1  edge[class=1 key, id=0x04 'A', action=1 press]
00 05 00              tag=gap,    count=5`}</pre>
        <p>
          On a pad: tick 1 presses <code>LEFT_SHOULDER</code>, pulls the right trigger fully and sets
          the heavy motor to 30000. Ticks 2 to 13 change nothing, and tick 14 lets all three go.
        </p>
        <pre class="diagram">{`C4 01 0C 09 00 01  01 06 FF FF 00 00  01 10 00 00 01 30 75
   flags=EDGES|MOVES|OUTPUTS   n=1  edge[class=12, id=9, action=1 press]
                               n=1  move[motion=6, v=65535]
                               n=1  output[class=16, id=0, action=1 set, level=30000]
00 0C 00
   tag=gap, count=12
C4 01 0C 09 00 00  01 06 00 00 00 00  01 10 00 00 00
   flags=EDGES|MOVES|OUTPUTS   n=1  edge[class=12, id=9, action=0 soft-release]
                               n=1  move[motion=6, v=0]
                               n=1  output[class=16, id=0, action=0 release]`}</pre>
      </DocSection>

      <DocSection id="items" title="Raw and transfer items" caption="Raw reports and control transfers on a content tick">
        <p>
          A raw item is <A href="/native/commands/raw#raw"><code>RAW</code></A>'s payload with its length,
          and a transfer item is{' '}
          <A href="/native/commands/transfer#transfer"><code>TRANSFER</code></A>'s payload without{' '}
          <code>timeout_ms</code>. Both need{' '}
          <A href="/native/commands/option#imperfect"><code>OPTION(IMPERFECT)</code></A>, checked as
          the tick plays. With the opt-in off, the item is discarded and counted in{' '}
          <A href="/native/commands/requests#clip"><code>gated</code></A>.
        </p>
        <div class="api-response-label">RAW ITEM</div>
        <div class="table-scroll">
          <table class="byte-table">
            <thead>
              <tr><th>Offset</th><th>Field</th><th>Type</th><th>Notes</th></tr>
            </thead>
            <tbody>
              <tr><td>0</td><td><code>ep_num</code></td><td><code>u8</code></td><td>cloned endpoint number</td></tr>
              <tr><td>1</td><td><code>dir</code></td><td><code>u8</code></td><td><code>1</code> = IN, onto cloned IN endpoint <code>ep_num</code>; <code>2</code> = OUT, relayed to the real device</td></tr>
              <tr><td>2</td><td><code>len</code></td><td><code>u16</code></td><td>length of <code>bytes</code>, little-endian</td></tr>
              <tr><td>4</td><td><code>bytes</code></td><td><code>u8[]</code></td><td>report, verbatim; sent in entry order, ahead of the tick's report</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">TRANSFER ITEM</div>
        <div class="table-scroll">
          <table class="byte-table">
            <thead>
              <tr><th>Offset</th><th>Field</th><th>Type</th><th>Notes</th></tr>
            </thead>
            <tbody>
              <tr><td>0</td><td><code>ep</code></td><td><code>u8</code></td><td><code>0</code> = EP0, or a control endpoint the real device declares</td></tr>
              <tr><td>1</td><td><code>setup</code></td><td><code>u8[8]</code></td><td>setup packet</td></tr>
              <tr><td>9</td><td><code>data</code></td><td><code>u8[]</code></td><td>OUT data: <code>wLength</code> bytes when bit 7 of the first setup byte (the request type) is clear, absent when it is set</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          The box queues transfers (1&nbsp;KiB) and runs them one at a time, giving the real device 4&nbsp;s
          to answer each. Each result arrives as a{' '}
          <A href="/native/commands/catch#traffic-event"><code>CLIP_XFER</code></A> event, in drain
          order.
        </p>
        <div class="api-response-label">TRANSFER QUEUE</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Event</th><th>Effect</th></tr>
            </thead>
            <tbody>
              <tr><td><code>PAUSE</code>, the natural end</td><td>still run</td></tr>
              <tr><td><code>STOP</code>, <code>RESTART</code>, <code>CLEAR</code>, a fault, a <A href="/native/commands/clip#ctrl">hard stop</A></td><td>dropped</td></tr>
              <tr><td>a <code>0xFE</code> NO_ANSWER status that took ≥250&nbsp;ms</td><td>those behind it dropped into <code>xfer_errs</code></td></tr>
              <tr><td><code>OPTION(IMPERFECT)</code> turned off</td><td>dropped, each counted in <code>gated</code></td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">NATIVE STATE</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Report</th><th>On release</th></tr>
            </thead>
            <tbody>
              <tr><td>a raw IN item on the mouse, keyboard or media report the box injects into</td><td>emitted once in its native state, if that differs from the raw bytes outside the relative fields</td></tr>
              <tr><td>a raw IN item on any other report</td><td>stays as sent, as after a <A href="/native/commands/raw#raw"><code>RAW</code></A> command</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          The clip <A href="/native/commands/clip#release">releases</A> its held input on{' '}
          <code>STOP</code>, its natural end, a loop wrap,{' '}
          <code>RESTART</code>, <code>CLEAR</code>, a fault and a hard stop. A native report or a later
          raw report emitted first replaces the raw bytes.
        </p>
        <div class="api-response-label">EXAMPLE ENTRIES</div>
        <p>
          One raw report OUT on endpoint 2, then a <code>SET_REPORT</code> with two bytes of OUT data
          on EP0.
        </p>
        <pre class="diagram">{`10 01 02 02 03 00 A1 B2 C3
   flags=RAW   n=1   item[ep_num=2, dir=2 OUT, len=3, bytes=A1 B2 C3]
20 01 00 21 09 00 03 00 00 02 00 04 01
   flags=XFER  n=1   item[ep=0, setup=21 09 00 03 00 00 02 00 (wLength=2), data=04 01]`}</pre>
      </DocSection>

      <DocSection id="append" title="CLIP_APPEND" caption="Fill the ring">
        <p>
          Appends whole <A href="/native/commands/clip#entries">entries</A> to the ring's tail: while
          stopped to preload, or while playing (streaming mode) to top up.{' '}
          <A href="/native/frame#opcodes">Opcode</A> <code>0x12</code>.
        </p>
        <pre class="api-signature">CLIP_APPEND  0x12  ·  payload = one or more whole entries</pre>
        <p><span class="api-badge api-badge--executed">Fire-and-forget</span></p>
        <div class="api-response-label">PAYLOAD</div>
        <div class="table-scroll">
          <table class="byte-table">
            <thead>
              <tr><th>Offset</th><th>Field</th><th>Type</th><th>Notes</th></tr>
            </thead>
            <tbody>
              <tr><td>0</td><td><code>entries</code></td><td><code>bytes</code></td><td>a whole number of <A href="/native/commands/clip#entries">entries</A>, back to back (up to the 512-byte frame limit)</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">DROP DETECTION</div>
        <p>
          The frame <A href="/native/frame#seq"><code>SEQ</code></A> counts appends, so a lost one shows
          as a gap.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Frame</th><th>Box action</th></tr>
            </thead>
            <tbody>
              <tr><td>the first append after boot, <code>CLEAR</code> or a <A href="/native/commands/clip#ctrl">hard stop</A></td><td>Takes any <code>SEQ</code>, and counts from it.</td></tr>
              <tr><td>each append after it</td><td>Expects the last append's <code>SEQ</code> plus one, <code>255</code> wrapping to <code>0</code>. Frames of other types between two appends don't count.</td></tr>
              <tr><td><code>START</code>, <code>RESTART</code>, <code>STOP</code> or the clip's end</td><td>Keeps the count.</td></tr>
              <tr><td>an append with any other <code>SEQ</code></td><td>Marks the clip <code>faulted</code> in <A href="/native/commands/requests#clip"><code>QUERY(CLIP)</code></A>. Send <code>CLEAR</code>, then rebuild.</td></tr>
              <tr><td>an append to a <A href="/native/commands/clip#ctrl"><code>FINALIZE</code></A>d clip, or with nothing cloned</td><td>Discarded and not counted.</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          Send <code>CLEAR</code> before a program's first append. The box keeps the last program's count
          for 1 s after its final frame.
        </p>
        <p>
          Pack whole entries per frame. Never split one entry across two appends.
        </p>
        <div class="api-response-label">FLOW CONTROL</div>
        <p>
          An append that doesn't fit the ring is dropped whole and faults the clip, never written as a
          partial entry.
        </p>
        <p>
          Keep an append under{' '}
          <A href="/native/commands/requests#clip"><code>QUERY(CLIP)</code></A>'s <code>free</code> bytes.
          In streaming mode the head drains while the host appends to the tail, so{' '}
          <code>free</code> recovers as it plays. The ring is 64 KB with PSRAM and 8 KB without.
          Never assume a size.
        </p>
        <pre class="diagram">{`  the ring, read by QUERY(CLIP):

       free                        buffered (total)
  +----------------+----------------------------------------+
  |    (append     | [e5][e6][e7][e8][e9] ...               | --> drained
  |    here, <=    |     buffered, not yet played           |     1 / frame
  |    free)       |                                        |
  +----------------+----------------------------------------+
   append > free  -->  dropped whole + clip faulted`}</pre>
        <p>
          Library binding: <A href="/library/clip#builder"><code>ClipBuilder</code></A> +{' '}
          <A href="/library/clip#handle"><code>append</code></A>, which splits a large clip into whole-entry
          frames.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <p>Append one content tick, cursor <code>dx = 10</code> (a 5-byte entry, so <code>LEN = 5</code>):</p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '12', name: 'TYPE' },
            { value: '00', name: 'SEQ' },
            { value: '05 00', name: 'LEN' },
            { value: '01', name: 'flags' },
            { value: '0A 00', name: 'dx' },
            { value: '00 00', name: 'dy' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
        <p>
          <code>SEQ</code> is the append sequence. <code>flags</code>, <code>dx</code> and <code>dy</code> are
          the one XY content tick.
        </p>
      </DocSection>

      <DocSection id="ctrl" title="CLIP_CTRL" caption="Drive the playback engine">
        <p>
          One byte of <code>op</code> selects an engine verb. Settings live on{' '}
          <A href="/native/commands/clip#set"><code>CLIP_SET</code></A>.{' '}
          <A href="/native/frame#opcodes">Opcode</A> <code>0x13</code>.
        </p>
        <pre class="api-signature">CLIP_CTRL  0x13  ·  payload [op u8]</pre>
        <p><span class="api-badge api-badge--executed">Fire-and-forget</span></p>
        <div class="api-response-label">PAYLOAD</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>op</th><th>Name</th><th>Effect</th></tr>
            </thead>
            <tbody>
              <tr><td><code>0</code></td><td><code>START</code></td><td>play from the ring head, applying the <code>autolock</code> setting; resumes a paused clip, and does nothing on an empty ring</td></tr>
              <tr><td><code>1</code></td><td><code>STOP</code></td><td>halt playback; a retained clip keeps its entries, a streaming one drops them</td></tr>
              <tr><td><code>2</code></td><td><code>PAUSE</code></td><td>freeze the playhead; what the clip pressed or set stays, and its cursor, wheel and pan motion stops</td></tr>
              <tr><td><code>3</code></td><td><code>RESUME</code></td><td>continue a paused clip</td></tr>
              <tr><td><code>4</code></td><td><code>RESTART</code></td><td>play from the head (retained clip)</td></tr>
              <tr><td><code>5</code></td><td><code>TOGGLE</code></td><td>start if stopped, stop if playing, resume if paused</td></tr>
              <tr><td><code>6</code></td><td><code>CLEAR</code></td><td>stop and empty the ring, lifting a fault or a <code>FINALIZE</code></td></tr>
              <tr><td><code>7</code></td><td><code>FINALIZE</code></td><td>mark a retained clip complete: it ends or loops after its last entry, and refuses appends until <code>CLEAR</code>. A streaming clip ignores it</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          Ops <code>0</code>-<code>5</code> (<code>START</code> through <code>TOGGLE</code>) double as the{' '}
          <code>action</code> byte a <A href="/native/commands/clip#trigger"><code>CLIP_TRIGGER</code></A> fires
          on a control, a bus event or a <A href="/native/commands/clip#packet-triggers">matched packet</A>.{' '}
          <code>CLEAR</code> and <code>FINALIZE</code> are host-only.
        </p>
        <div class="api-response-label">STATE</div>
        <p>
          <A href="/native/commands/requests#clip"><code>QUERY(CLIP)</code></A> reports one of four states.
          An op changes it at once, so a query sent after <code>START</code> reads <code>playing</code>{' '}
          until the clip ends.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Value</th><th>State</th><th>Means</th></tr></thead>
            <tbody>
              <tr><td><code>0</code></td><td><code>idle</code></td><td>not playing; ring may hold a retained clip</td></tr>
              <tr><td><code>1</code></td><td><code>playing</code></td><td>draining one entry per frame</td></tr>
              <tr><td><code>2</code></td><td><code>paused</code></td><td>frozen mid-clip by <code>PAUSE</code>, keeping what it pressed or set</td></tr>
              <tr><td><code>3</code></td><td><code>faulted</code></td><td>a <code>SEQ</code> gap, an overflow or an <A href="/native/commands/clip#entries">invalid entry</A> broke the stream; <code>CLEAR</code> and rebuild</td></tr>
            </tbody>
          </table>
        </div>
        <Anchor id="end" label="AFTER THE LAST ENTRY">
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Clip</th><th>Box action</th></tr></thead>
              <tbody>
                <tr><td>streaming, or retained with no <code>FINALIZE</code></td><td>Underruns: stays <code>playing</code>, keeping what it pressed or set, until an append refills it or an op stops it.</td></tr>
                <tr><td>finalized</td><td>Ends: <code>idle</code>, ready to play again from the head.</td></tr>
                <tr><td>finalized, with <A href="/native/commands/clip#set"><code>loop</code></A> set</td><td><A href="/native/commands/clip#release">Lets go</A> and replays from the head, still <code>playing</code>.</td></tr>
              </tbody>
            </table>
          </div>
        </Anchor>
        <div class="api-response-label">STOPS ON</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Event</th><th>Ring</th><th>Settings, triggers</th></tr></thead>
            <tbody>
              <tr><td><code>STOP</code></td><td>kept if retained, else emptied</td><td>kept</td></tr>
              <tr><td>a finalized clip's end</td><td>kept</td><td>kept</td></tr>
              <tr><td>a fault</td><td>no use until <code>CLEAR</code></td><td>kept</td></tr>
              <tr><td><code>CLEAR</code></td><td>emptied</td><td>kept</td></tr>
              <tr><td>a hard stop: 1 s of control-PC <A href="/native/injection#safety">silence</A>, <A href="/native/commands/admin#reset"><code>RESET</code></A>, the real device unplugging, the inter-chip link dropping, a <A href="/native/commands/patch#presentation">re-clone</A></td><td>emptied</td><td>cleared</td></tr>
            </tbody>
          </table>
        </div>
        <Anchor id="release" label="RELEASED CONTROLS">
          <p>
            Each stop ends the clip's <A href="/native/commands/clip#autolock">auto-lock</A>. On a stop,
            a loop wrap or a <code>RESTART</code>, each control the clip changed goes back to what the
            control PC last asked for.
          </p>
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Control</th><th>Goes back to</th></tr></thead>
              <tbody>
                <tr><td>a button, key, media usage or finger</td><td>What the last <A href="/native/commands/inject"><code>INJECT</code></A> on it set: one the control PC holds comes back pressed. Without one, or after a soft-release, it follows the native state.</td></tr>
                <tr><td>a pad control's value</td><td>What the last <A href="/native/commands/move#pad-values"><code>MOVE</code></A> on it set. Without one, <code>0</code>, or <code>0,0</code> for a finger's position.</td></tr>
                <tr><td>an output</td><td>What the last <A href="/native/commands/output"><code>OUTPUT</code></A> on it set. Without one, what the game PC writes.</td></tr>
                <tr><td>any of them, on a hard stop</td><td>The native state, or what the game PC writes to an output. The box clears every <code>INJECT</code>, pad value and <code>OUTPUT</code> the control PC sent too, and moves the <A href="/native/commands/requests#stats"><code>session</code></A> count.</td></tr>
              </tbody>
            </table>
          </div>
        </Anchor>
        <p>Library binding: <A href="/library/clip"><code>Device::clip()</code></A>.</p>
        <div class="api-response-label">EXAMPLE</div>
        <p>Start playback (<code>op = 0</code>, a single-byte payload so <code>LEN = 1</code>):</p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '13', name: 'TYPE' },
            { value: '00', name: 'SEQ' },
            { value: '01 00', name: 'LEN' },
            { value: '00', name: 'op' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
      </DocSection>

      <DocSection id="set" title="CLIP_SET" caption="Set a clip setting">
        <p>
          Sets one clip setting, <A href="/native/commands/option">OPTION</A>-shaped. A setting holds
          until changed or cleared by a <A href="/native/commands/clip#ctrl">hard stop</A>.{' '}
          <A href="/native/commands/requests#clip"><code>QUERY(CLIP)</code></A> reads them all back.{' '}
          <A href="/native/frame#opcodes">Opcode</A> <code>0x14</code>.
        </p>
        <pre class="api-signature">CLIP_SET  0x14  ·  payload [id u8][value u8]</pre>
        <p><span class="api-badge api-badge--executed">Fire-and-forget</span></p>
        <div class="api-response-label">PAYLOAD</div>
        <div class="table-scroll">
          <table class="byte-table">
            <thead>
              <tr><th>Offset</th><th>Field</th><th>Type</th><th>Notes</th></tr>
            </thead>
            <tbody>
              <tr><td>0</td><td><code>id</code></td><td><code>u8</code></td><td>setting (table below)</td></tr>
              <tr><td>1</td><td><code>value</code></td><td><code>u8</code></td><td>new value</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">SETTINGS</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>id</th><th>Setting</th><th>value</th><th>Effect</th></tr>
            </thead>
            <tbody>
              <tr><td><code>0</code></td><td><code>autolock</code></td><td>class bitmask</td><td>the native-input classes <code>START</code> locks while playing (below)</td></tr>
              <tr><td><code>1</code></td><td><code>loop</code></td><td><code>0</code> / <code>1</code></td><td>a finalized clip replays from the head instead of ending</td></tr>
              <tr><td><code>2</code></td><td><code>retain</code></td><td><code>0</code> / <code>1</code></td><td>keep entries after playing so <code>START</code> / <code>RESTART</code> can replay them; ignored while the ring holds entries, so set it before the first append</td></tr>
              <tr><td><code>3</code></td><td><code>ride</code></td><td><code>0</code> / <code>1</code></td><td>the clip's motion waits to ride a native report; <code>0</code> (the default) plays it on the box's clock (below)</td></tr>
            </tbody>
          </table>
        </div>
        <Anchor id="autolock" label="AUTO-LOCK">
          <p>
            The box reads <code>autolock</code> as playback starts, so a change while playing applies
            after a stop and a start. Until the clip <A href="/native/commands/clip#ctrl">stops</A>, the
            locks show in <A href="/native/commands/requests#locks"><code>RESP(LOCKS)</code></A>. A{' '}
            <A href="/native/commands/lock"><code>LOCK</code></A> the host sent stays as it was.
          </p>
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Bit</th><th>Mask</th><th>Locks</th></tr></thead>
              <tbody>
                <tr><td><code>b0</code></td><td><code>0x01</code></td><td>the X and Y cursor axes</td></tr>
                <tr><td><code>b1</code></td><td><code>0x02</code></td><td>the wheel and pan</td></tr>
                <tr><td><code>b2</code></td><td><code>0x04</code></td><td>every mouse button</td></tr>
                <tr><td><code>b3</code></td><td><code>0x08</code></td><td>every keyboard key</td></tr>
                <tr><td><code>b4</code></td><td><code>0x10</code></td><td>every media usage</td></tr>
                <tr><td><code>b5</code></td><td><code>0x20</code></td><td>every pad button</td></tr>
                <tr><td><code>b6</code></td><td><code>0x40</code></td><td>the pad's sticks and triggers</td></tr>
                <tr><td><code>b7</code></td><td><code>0x80</code></td><td>the pad's motion sensors and fingers</td></tr>
                <tr><td>all</td><td><code>0xFF</code></td><td>every class above; <code>0</code> locks nothing</td></tr>
              </tbody>
            </table>
          </div>
        </Anchor>
        <div class="api-response-label">RIDE</div>
        <p>
          A clip's motion bypasses <A href="/native/commands/option#move-ride">movement riding</A> by
          default, so it plays on the box's clock. <code>ride</code> puts it back on the ride:
          additive to native motion, and dropped while the mouse is still.
        </p>
        <p>
          While <A href="/native/commands/option#render">rendering</A> is on with a profile armed, a
          clip's cursor motion is rendered like a <A href="/native/commands/move"><code>MOVE</code></A>{' '}
          with no flag and rides the same way. <code>ride</code> then applies to the wheel and pan
          alone. Edges stay on the clip tick, ahead of the rendered motion.
        </p>
        <p>
          Library binding: <A href="/library/clip#handle"><code>set_autolock</code></A>,{' '}
          <A href="/library/clip#handle"><code>set_loop</code></A>,{' '}
          <A href="/library/clip#handle"><code>set_retain</code></A>,{' '}
          <A href="/library/clip#handle"><code>set_ride</code></A>.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <p>Turn looping on (<code>id = 1</code>, <code>value = 1</code>, so <code>LEN = 2</code>):</p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '14', name: 'TYPE' },
            { value: '00', name: 'SEQ' },
            { value: '02 00', name: 'LEN' },
            { value: '01', name: 'id' },
            { value: '01', name: 'value' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
      </DocSection>

      <DocSection id="trigger" title="CLIP_TRIGGER" caption="Bind a control, a bus event or a matched packet to an engine verb">
        <p>
          Runs a <A href="/native/commands/clip#ctrl"><code>CLIP_CTRL</code></A> verb when a control
          changes, a bus event happens or a packet matches. The box runs it with no host round trip, so
          even the first emitted report is box-timed.
        </p>
        <p>
          The <code>class</code> byte picks the kind: a binding on a control or a bus event, or a{' '}
          <A href="/native/commands/clip#packet-triggers">packet trigger</A> on a traffic class.{' '}
          <A href="/native/frame#opcodes">Opcode</A> <code>0x15</code>.
        </p>
        <pre class="api-signature">CLIP_TRIGGER  0x15  ·  payload 6 bytes, 10 with a level</pre>
        <p><span class="api-badge api-badge--executed">Fire-and-forget</span></p>
        <div class="api-response-label">PAYLOAD</div>
        <div class="table-scroll">
          <table class="byte-table">
            <thead>
              <tr><th>Offset</th><th>Field</th><th>Type</th><th>Notes</th></tr>
            </thead>
            <tbody>
              <tr><td>0</td><td><code>class</code></td><td><code>u8</code></td><td>control class or <code>BUS</code> (below)</td></tr>
              <tr><td>1</td><td><code>id</code></td><td><code>u16</code></td><td>control or event within the class, little-endian; <code>0xFFFF</code> = any, on a switch</td></tr>
              <tr><td>3</td><td><code>edge</code></td><td><code>u8</code></td><td>firing edge (below); <code>0</code> = both, on a switch</td></tr>
              <tr><td>4</td><td><code>action</code></td><td><code>u8</code></td><td>the <A href="/native/commands/clip#ctrl"><code>CLIP_CTRL</code></A> op to fire, <code>0</code>-<code>5</code></td></tr>
              <tr><td>5</td><td><code>flags</code></td><td><code>u8</code></td><td>bit0 present, bit1 consume, bit2 <code>RUN</code> (below)</td></tr>
              <tr><td>6</td><td><code>level</code></td><td><code>i32</code></td><td>a value, pad output or motion only, little-endian, never <code>0</code>; its sign picks the side</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">CLASS</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Name</th><th>Value</th><th><code>id</code> is</th><th>Kind</th></tr></thead>
            <tbody>
              <tr><td>button</td><td><code>0</code></td><td>a <A href="/native/commands/usage#buttons">button id</A></td><td>switch</td></tr>
              <tr><td>key</td><td><code>1</code></td><td>a <A href="/native/commands/usage#keycodes">HID keycode</A></td><td>switch</td></tr>
              <tr><td>media</td><td><code>2</code></td><td>a <A href="/native/commands/usage#consumer">Consumer usage</A></td><td>switch</td></tr>
              <tr><td>axis</td><td><code>3</code></td><td>0=X, 1=Y, 2=wheel, 3=pan</td><td>motion</td></tr>
              <tr><td>bus event</td><td><code>10</code></td><td>the event's <A href="/native/commands/catch#bus-kinds">kind</A></td><td>bus event</td></tr>
              <tr><td>pad button</td><td><code>12</code></td><td>a <A href="/native/commands/usage#pad-buttons">pad button id</A></td><td>switch</td></tr>
              <tr><td>pad axis</td><td><code>13</code></td><td>a <A href="/native/commands/usage#pad-axes">stick axis or trigger</A></td><td>value</td></tr>
              <tr><td>pad motion</td><td><code>14</code></td><td>a <A href="/native/commands/usage#pad-motion">gyro or accelerometer axis</A></td><td>value</td></tr>
              <tr><td>pad finger</td><td><code>15</code></td><td><code class="nw">0-1</code>, a <A href="/native/commands/usage#pad-touch">finger</A> on the touchpad</td><td>switch</td></tr>
              <tr><td>finger position</td><td><code>15</code></td><td><code class="nw">2-5</code>, one <A href="/native/commands/usage#pad-touch">axis of a finger's position</A></td><td>value</td></tr>
              <tr><td>pad output</td><td><code>16</code></td><td>a <A href="/native/commands/usage#pad-outputs">pad output id</A></td><td>pad output</td></tr>
              <tr><td>keyboard light</td><td><code>17</code></td><td>an <A href="/native/commands/usage#key-lights">LED usage</A></td><td>switch</td></tr>
              <tr><td>any</td><td><code>0xFF</code></td><td><code>0xFFFF</code>, any switch</td><td>switch</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EDGE</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Kind</th><th><code>LEN</code></th><th>Fires on <code>edge = 1</code></th><th>Fires on <code>edge = 2</code></th></tr></thead>
            <tbody>
              <tr><td>switch</td><td>6</td><td>the press, or the light turning on</td><td>the release, or the light turning off</td></tr>
              <tr><td>value</td><td>10</td><td>the value going past <code>level</code></td><td>the value coming back</td></tr>
              <tr><td>pad output</td><td>10</td><td>its number (below) going past <code>level</code></td><td>its number coming back</td></tr>
              <tr><td>motion</td><td>10</td><td>a native report of <code>level</code> counts or more, in the direction of its sign</td><td>refused</td></tr>
              <tr><td>bus event</td><td>6</td><td>the event</td><td>the event</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          A <code>level</code> of 16000 means 16000 and up, and -16000 means -16000 and down. As in{' '}
          <A href="/native/commands/transform#level"><code>TRANSFORM</code></A>, a value has come back
          once it's under 15/16 of the level.
        </p>
        <div class="api-response-label">PAD OUTPUT NUMBERS</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th><code>id</code></th><th>Output</th><th>Its number</th></tr></thead>
            <tbody>
              <tr><td><code class="nw">0-3</code></td><td>motor</td><td>the level</td></tr>
              <tr><td><code class="nw">4-5</code></td><td>haptic actuator</td><td>the loudest audio sample</td></tr>
              <tr><td><code class="nw">6-7</code></td><td>trigger effect</td><td>the strength</td></tr>
              <tr><td><code>8</code></td><td>colour</td><td>the brightest of red, green and blue</td></tr>
              <tr><td><code>9</code></td><td>player lights</td><td>the mask</td></tr>
              <tr><td><code>10</code></td><td>mute light</td><td>the mode</td></tr>
              <tr><td><code>11</code></td><td>guide light</td><td>the brightness</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">FLAGS</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Bit</th><th>Mask</th><th>Effect</th></tr></thead>
            <tbody>
              <tr><td><code>b0</code></td><td><code>0x01</code></td><td>present: set to add or replace the binding, clear to remove it</td></tr>
              <tr><td><code>b1</code></td><td><code>0x02</code></td><td>consume: hide the control, so it reads as untouched (below). A bus event refuses it</td></tr>
              <tr><td><code>b2</code></td><td><code>0x04</code></td><td><code>RUN</code>, for motion: fire on the first of several native reports in a row that reach <code>level</code>. Without <code>RUN</code>, each one fires</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">CONSUME</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Control</th><th>Hidden from</th><th>Until</th></tr></thead>
            <tbody>
              <tr><td>switch</td><td>the PC</td><td>the user lets go</td></tr>
              <tr><td>value</td><td>the PC</td><td>it comes back from <code>level</code></td></tr>
              <tr><td>motion, on that axis</td><td>the PC</td><td>the next native report, judged by the motion in it</td></tr>
              <tr><td>pad output</td><td>the pad, which gets <code>0</code> or off</td><td>its number comes back from <code>level</code></td></tr>
              <tr><td>keyboard light</td><td>the keyboard, which gets dark</td><td>the PC turns the light off</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">KINDS</div>
        <pre class="diagram">{`  class 0..3, 10, 12..17, 0xFF              class 4..9
  a control or a bus event                  a packet on a traffic surface
  native input, pad outputs, lights, bus    HID_IN, HID_OUT, VEND_INTR, VEND_BULK, CONTROL, EMIT
          |                                         |
          v                                         v
  [ 32 bindings ]                           [ 8 packet triggers ]
    key (class, id, edge, level's sign)       key (class, id, dir, mlen, match, mask)
    the most specific acts on a switch        the most specific acts on the packet
          |                                         |
          +------------> one CLIP_CTRL op <---------+
                         0 START .. 5 TOGGLE, run on the box`}</pre>
        <div class="api-response-label">RULES</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Name</th><th>Behaviour</th></tr>
            </thead>
            <tbody>
              <tr><td>replace</td><td>A frame with the same key replaces that binding, so a second level on the same side of 0 replaces the first.</td></tr>
              <tr><td>remove</td><td>The same key with <code>present</code> clear removes the binding. Sent as 6 bytes, without <code>level</code>, it removes the bindings on both sides of 0.</td></tr>
              <tr><td>clear all</td><td><code>class = 0xFF</code>, <code>id = 0xFFFF</code>, <code>edge = 0</code> and <code>flags = 0</code> wipe every binding and every packet trigger.</td></tr>
              <tr><td>already past</td><td>A binding set while its control is down, or past <code>level</code>, first runs after the control has come back.</td></tr>
              <tr><td>rank</td><td>One binding acts on each edge of a switch: an exact class and <code>id</code> over the wildcards, then one edge over both.</td></tr>
              <tr><td>attach and clone events</td><td>A clip started on <code>DEV_ATTACHED</code>, <code>DEV_DETACHED</code>, <code>CLONE_UP</code> or <code>CLONE_DOWN</code> ends at once: the change of clone clears the clip and every trigger.</td></tr>
              <tr><td>several at once</td><td>The actions one report fires run in the order their bindings were set.</td></tr>
              <tr><td>consumed switch</td><td>The press installs a lock on the usage, separate from the auto-lock and any <A href="/native/commands/lock"><code>LOCK</code></A>, and it outlives <code>STOP</code>.</td></tr>
              <tr><td><code>edge = 2</code></td><td>A binding on a release stores the consume flag and never acts on it.</td></tr>
              <tr><td>already locked</td><td>If either edge of the usage is locked when it's pressed, consume is skipped. The input passes again if that lock goes while the user still holds the usage.</td></tr>
              <tr><td>refused</td><td>A length, <code>edge</code> or flag its kind doesn't take, a <code>level</code> of <code>0</code>, an <code>id</code> out of range or an <code>action</code> &gt;5 is never stored.</td></tr>
              <tr><td>full</td><td>A new key past 32 bindings is dropped.</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          Preload the ring (and{' '}
          <A href="/native/commands/clip#ctrl"><code>FINALIZE</code></A> it for a replayable macro)
          before binding.
        </p>
        <div class="api-response-label">EFFECT</div>
        <p>
          No reply.{' '}
          <A href="/native/commands/requests#clip-triggers"><code>QUERY(CLIP_TRIGGERS)</code></A> reads
          the bindings back. Library binding:{' '}
          <A href="/library/clip#handle"><code>bind</code></A>,{' '}
          <A href="/library/clip#handle"><code>unbind</code></A>,{' '}
          <A href="/library/clip#handle"><code>unbind_past</code></A>,{' '}
          <A href="/library/clip#handle"><code>clear_triggers</code></A>.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <p>
          Bind the <code>A</code> key's press to <code>START</code> (<code>class = 1</code>,{' '}
          <code>id = 0x04</code>, <code>edge = 1</code> press, <code>action = 0</code> start,{' '}
          <code>flags = 0x01</code> present):
        </p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '15', name: 'TYPE' },
            { value: '00', name: 'SEQ' },
            { value: '06 00', name: 'LEN' },
            { value: '01', name: 'class' },
            { value: '04 00', name: 'id' },
            { value: '01', name: 'edge' },
            { value: '00', name: 'action' },
            { value: '01', name: 'flags' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
        <p>
          Start on a pad's <code>SOUTH</code> and keep that press from the game (<code>class = 12</code>,{' '}
          <code>id = 0</code>, <code>flags = 0x03</code> present and consume):
        </p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '15', name: 'TYPE' },
            { value: '01', name: 'SEQ' },
            { value: '06 00', name: 'LEN' },
            { value: '0C', name: 'class' },
            { value: '00 00', name: 'id' },
            { value: '01', name: 'edge' },
            { value: '00', name: 'action' },
            { value: '03', name: 'flags' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
        <p>
          Start as the right trigger goes past halfway (<code>class = 13</code>, <code>id = 5</code>,{' '}
          <code>edge = 1</code>, <code>level = 32768</code>, so <code>LEN = 10</code>):
        </p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '15', name: 'TYPE' },
            { value: '02', name: 'SEQ' },
            { value: '0A 00', name: 'LEN' },
            { value: '0D', name: 'class' },
            { value: '05 00', name: 'id' },
            { value: '01', name: 'edge' },
            { value: '00', name: 'action' },
            { value: '01', name: 'flags' },
            { value: '00 80 00 00', name: 'level' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
        <p>
          Start or stop on a scroll up, once for each run of reports that carry it (<code>class = 3</code>,{' '}
          <code>id = 2</code> wheel, <code>action = 5</code> toggle, <code>flags = 0x05</code> present
          and <code>RUN</code>, <code>level = 1</code>):
        </p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '15', name: 'TYPE' },
            { value: '03', name: 'SEQ' },
            { value: '0A 00', name: 'LEN' },
            { value: '03', name: 'class' },
            { value: '02 00', name: 'id' },
            { value: '01', name: 'edge' },
            { value: '05', name: 'action' },
            { value: '05', name: 'flags' },
            { value: '01 00 00 00', name: 'level' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
      </DocSection>

      <DocSection id="packet-triggers" title="Packet triggers" caption="CLIP_TRIGGER with a traffic class">
        <p>
          A traffic class in the <code>class</code> byte makes a packet trigger. A packet on that
          surface whose head matches runs the verb. The match follows the six bytes every binding
          has.{' '}
          <A href="/native/frame#opcodes">Opcode</A> <code>0x15</code>.
        </p>
        <pre class="api-signature">CLIP_TRIGGER  0x15  ·  packet payload 8 + 2 x mlen bytes</pre>
        <p><span class="api-badge api-badge--executed">Fire-and-forget</span></p>
        <div class="api-response-label">PAYLOAD</div>
        <div class="table-scroll">
        <table class="byte-table">
          <thead>
            <tr><th>Offset</th><th>Field</th><th>Type</th><th>Notes</th></tr>
          </thead>
          <tbody>
            <tr><td>0</td><td><code>class</code></td><td><code>u8</code></td><td>traffic class, <code>4</code>-<code>9</code> (below)</td></tr>
            <tr><td>1</td><td><code>id</code></td><td><code>u16</code></td><td>class address as in <A href="/native/commands/catch#catch"><code>CATCH</code></A>, little-endian; <code>0xFFFF</code> = any</td></tr>
            <tr><td>3</td><td><code>dir</code></td><td><code>u8</code></td><td>packet direction: <code>0</code> both, <code>1</code> IN, <code>2</code> OUT</td></tr>
            <tr><td>4</td><td><code>action</code></td><td><code>u8</code></td><td>the <A href="/native/commands/clip#ctrl"><code>CLIP_CTRL</code></A> op to fire, <code>0</code>-<code>5</code></td></tr>
            <tr><td>5</td><td><code>flags</code></td><td><code>u8</code></td><td>bit0 present, bit1 consume, bit2 <code>RUN</code> (below)</td></tr>
            <tr><td>6</td><td><code>slen</code></td><td><code>u8</code></td><td>selector length: below <code>mlen</code> with <code>RUN</code>, <code>0</code> without</td></tr>
            <tr><td>7</td><td><code>mlen</code></td><td><code>u8</code></td><td>match length, <code>0</code>-<code>16</code>; <code>0</code> takes every packet on the address</td></tr>
            <tr><td>8</td><td><code>match</code></td><td><code>u8[]</code></td><td><code>mlen</code> head bytes to compare</td></tr>
            <tr><td>8+mlen</td><td><code>mask</code></td><td><code>u8[]</code></td><td><code>mlen</code> mask bytes: a packet matches when each head byte ANDed with its mask byte equals the match byte; bytes past the mask are ignored</td></tr>
          </tbody>
        </table>
        </div>
        <div class="api-response-label">SURFACES</div>
        <div class="table-scroll">
        <table class="api-params">
          <thead><tr><th>Class</th><th>Value</th><th>Carries</th><th>Head</th></tr></thead>
          <tbody>
            <tr><td><code>HID_IN</code></td><td><code>4</code></td><td>IN</td><td>the native report as it arrived, ahead of any rewrite</td></tr>
            <tr><td><code>HID_OUT</code></td><td><code>5</code></td><td>OUT</td><td>a report the PC writes to the real device</td></tr>
            <tr><td><code>VEND_INTR</code></td><td><code>6</code></td><td>IN, OUT</td><td>a relayed vendor interrupt packet</td></tr>
            <tr><td><code>VEND_BULK</code></td><td><code>7</code></td><td>IN, OUT</td><td>a relayed vendor bulk packet</td></tr>
            <tr><td><code>CONTROL</code></td><td><code>8</code></td><td>IN, OUT</td><td>a control request: the 8 setup bytes, then the first 8 OUT data bytes</td></tr>
            <tr><td><code>EMIT</code></td><td><code>9</code></td><td>IN</td><td>an emitted report, the clip's frames included; a clip's <A href="/native/commands/clip#items">raw items</A> pass unmatched</td></tr>
          </tbody>
        </table>
        </div>
        <div class="api-response-label">FLAGS</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Bit</th><th>Mask</th><th>Effect</th></tr></thead>
            <tbody>
              <tr><td><code>b0</code></td><td><code>0x01</code></td><td>present: set to add or replace the trigger, clear to remove it</td></tr>
              <tr><td><code>b1</code></td><td><code>0x02</code></td><td>consume: drop every packet the trigger is the most specific match for, as a <code>DROP</code> <A href="/native/commands/rewrite">rewrite rule</A> would, before a rule sees it</td></tr>
              <tr><td><code>b2</code></td><td><code>0x04</code></td><td><code>RUN</code>: run the verb on the first of a run of matching packets. Without <code>RUN</code>, a trigger runs the verb on every packet it is the most specific match for</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          The key is <code>(class, id, dir, mlen, match, mask)</code>. The same key overwrites, and
          the same key with <code>present</code> clear removes. The box holds 8 packet triggers,
          with 112 match bytes between them, beside the 32 bindings.
        </p>
        <div class="api-response-label">PACKET PATH</div>
        <pre class="diagram">{`  packet at a surface
        |
        v
  [ packet triggers ]   read the bytes as they arrived; only the most specific one acts
        |     |
        |     +--> the top-ranked trigger's verb, run on the frame clock's next tick
        |     +--> consume: the packet stops here
        v
  [ rewrite table ]     sees the packet next, and applies the top-ranked rule
        |
        v
  delivered             to the game PC (IN) or the real device (OUT)`}</pre>
        <div class="api-response-label">RULES</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Name</th><th>Behaviour</th></tr>
            </thead>
            <tbody>
              <tr><td>surfaces</td><td>A trigger sees a packet at every surface a <A href="/native/commands/rewrite">rewrite rule</A> does, ahead of it. The two are independent: one packet can run a verb and then match a rule.</td></tr>
              <tr><td>rank</td><td>Only the most specific trigger a packet matches acts on it, ranked in the rewrite table's order: an exact <code>id</code> over <code>0xFFFF</code>, more masked bits over fewer, a named <code>dir</code> over both, then the earlier one. One verb runs per packet.</td></tr>
              <tr><td>tick</td><td>The verb runs on the frame clock's next tick, within one frame of the matching packet (1&nbsp;ms at the default pace). A verb that starts the clip plays its first entry on that tick.</td></tr>
              <tr><td>consume</td><td>A consumed <code>HID_IN</code> report is the whole report, so a release edge in it is emitted with the next report. Consuming needs <A href="/native/commands/option#imperfect"><code>OPTION(IMPERFECT)</code></A>. Turning the opt-in off removes the consuming triggers. A trigger that only watches works with the opt-in off.</td></tr>
              <tr><td>catch</td><td><A href="/native/commands/catch#traffic-event"><code>CATCH</code></A> reports a consumed <code>HID_IN</code> or OUT packet, whose taps sit ahead of the triggers. A consumed vendor IN packet or emitted report goes unreported.</td></tr>
              <tr><td>run</td><td>With <code>RUN</code>, a device that repeats a held state every poll fires once per hold. The release is a second trigger matching the released bytes. The first <code>slen</code> match bytes select the stream within the address (a report ID) and the rest are the condition. A packet that fails the selector leaves the run as it was.</td></tr>
              <tr><td>first packet</td><td>A run starts on the first matching packet the trigger sees. A trigger whose condition already holds when it is set fires on the next packet. A trigger matching the at-rest bytes of a device that reports every poll therefore fires once, when it is set.</td></tr>
              <tr><td>shadowed</td><td>A trigger a more specific one outranks still tracks its run, so removing that trigger mid-hold fires nothing.</td></tr>
              <tr><td>re-send</td><td>An identical re-send keeps the run and the count. An overwrite starts both again, and a bus reset or a configuration change starts every run again.</td></tr>
              <tr><td>hits</td><td>Each trigger counts the packets it matched as the top-ranked trigger, saturating at 65535, read back in <A href="/native/commands/requests#clip"><code>QUERY(CLIP)</code></A>. An outranked trigger's count stays still while it tracks its run.</td></tr>
              <tr><td>lifetime</td><td>Packet triggers are clip config: soft state, cleared with the rest of it on a <A href="/native/commands/clip#ctrl">hard stop</A>.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">REFUSED</div>
        <p>
          A refused frame is dropped whole, with no reply, and leaves the set unchanged: a new key
          isn't added and an existing key keeps its trigger. Compare what{' '}
          <code>QUERY(CLIP)</code> reads back with what was sent.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Frame</th><th>Why</th></tr>
            </thead>
            <tbody>
              <tr><td>shorter than <code>8 + 2 x mlen</code>, <code>mlen</code> &gt;16, <code>dir</code> &gt;2, <code>action</code> &gt;5, a reserved flag bit</td><td>Malformed.</td></tr>
              <tr><td>a ninth trigger, or match bytes past the pool of 112</td><td>The set is full.</td></tr>
              <tr><td>consume with <code>OPTION(IMPERFECT)</code> off</td><td>Consuming is dropping traffic.</td></tr>
              <tr><td>consume on <code>CONTROL</code></td><td>A control transfer always runs to completion.</td></tr>
              <tr><td><code>RUN</code> on <code>CONTROL</code>, with <code>id = 0xFFFF</code>, or with <code>dir = 0</code></td><td>A run is over one stream: a report class, a concrete <code>id</code> and a concrete <code>dir</code>.</td></tr>
              <tr><td><code>RUN</code> with <code>slen</code> at or above <code>mlen</code>, or <code>slen</code> above <code>0</code> without <code>RUN</code></td><td>The bytes past the selector are the condition.</td></tr>
              <tr><td><code>RUN</code> whose condition bytes have no masked bit</td><td>Every packet of the stream would meet it, so the run would never end.</td></tr>
              <tr><td>a match bit outside its mask</td><td>No packet can match it.</td></tr>
              <tr><td><code>dir = 2</code> on <code>HID_IN</code> or <code>EMIT</code>, <code>dir = 1</code> on <code>HID_OUT</code></td><td>The class never carries that direction.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EFFECT</div>
        <p>
          No reply. Library binding:{' '}
          <A href="/library/clip#packet-triggers"><code>bind_packet</code></A>,{' '}
          <A href="/library/clip#packet-triggers"><code>unbind_packet</code></A>,{' '}
          <A href="/library/clip#handle"><code>clear_triggers</code></A>.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <p>
          Bind <code>HID_IN</code> interface 2, IN, to <code>START</code>, with consume and{' '}
          <code>RUN</code> (<code>flags = 0x07</code>): report ID <code>0x07</code> is the selector
          (<code>slen = 1</code>) and bit 5 of the next byte is the condition, so{' '}
          <code>LEN = 12</code>.
        </p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '15', name: 'TYPE' },
            { value: '00', name: 'SEQ' },
            { value: '0C 00', name: 'LEN' },
            { value: '04', name: 'class' },
            { value: '02 00', name: 'id' },
            { value: '01', name: 'dir' },
            { value: '00', name: 'action' },
            { value: '07', name: 'flags' },
            { value: '01', name: 'slen' },
            { value: '02', name: 'mlen' },
            { value: '07 20', name: 'match' },
            { value: 'FF 20', name: 'mask' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
        <p>To remove the same trigger, keep the key and zero <code>action</code>, <code>flags</code> and <code>slen</code>.</p>
        <pre class="diagram">{`04 02 00 01 00 00 00 02 07 20 FF 20
   class=4 HID_IN   id=2   dir=1 IN   action=0   flags=0   slen=0   mlen=2   match=07 20   mask=FF 20`}</pre>
      </DocSection>
    </>
  );
};

export default Clip;
