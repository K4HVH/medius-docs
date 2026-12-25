import type { Component } from 'solid-js';
import { A } from '@solidjs/router';
import { PageHeader } from '../../../shell/PageHeader';
import { DocSection } from '../../../shell/DocSection';
import { ByteStrip } from '../../../shell/ByteStrip';
import { Anchor } from '../../../shell/Anchor';

const Catch: Component = () => {
  return (
    <>
      <PageHeader>
        <p>
          <A href="/native/commands/catch#catch"><code>CATCH</code></A> subscribes to traffic through
          the box. The box pushes these events until unsubscribed:
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Event</th><th>Carries</th></tr>
            </thead>
            <tbody>
              <tr><td><A href="/native/commands/catch#motion-event"><code>MOTION_EVENT</code></A></td><td>native cursor motion, the wheel and pan</td></tr>
              <tr><td><A href="/native/commands/catch#usage-event"><code>USAGE_EVENT</code></A></td><td>native buttons, keys, media and fingers, and the lights the PC sets on a keyboard</td></tr>
              <tr><td><A href="/native/commands/catch#pad-event"><code>PAD_EVENT</code></A></td><td>a game pad's sticks, triggers, motion and finger positions, and what the game sends the pad</td></tr>
              <tr><td><A href="/native/commands/catch#traffic-event"><code>TRAFFIC_EVENT</code></A></td><td>bytes: vendor endpoints, control transactions, HID interfaces, what the clone emitted, bus lifecycle, and the control transfers a <A href="/native/commands/clip#items">clip</A> runs</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          A subscription is a <strong>table of <code>(class, id, dir)</code> entries</strong>,
          addressed like a <A href="/native/commands/lock"><code>LOCK</code></A>. Subscribing is{' '}
          <A href="/native/injection#fire-and-forget">fire-and-forget</A>.
        </p>
        <div class="api-response-label">TAP POINTS</div>
        <pre class="diagram">{`  real device --USB3--> HOST chip ----link----> DEVICE chip --USB1--> game PC
                        |                       |
                        | clk = 0, host chip    | clk = 1, device chip
                        |                       |
                        +- HID_IN               +- HID_OUT, every OUT direction
                        +- VEND_INTR  IN        +- CONTROL, CLIP_XFER
                        +- VEND_BULK  IN        +- EMIT   (after inject + lock)
                        +- BTN KEY MEDIA AXIS   +- BUS
                        +- PAD_BTN PAD_AXIS     +- PAD_OUT, KEY_LIGHT
                        +- PAD_MOTION PAD_TOUCH |    as the PC wrote them
                           at the merge point,  +- VEND_INTR, VEND_BULK  IN
                           before the lock scale     from RAW or a clip raw entry
                           and before injection`}</pre>
        <p>
          Addressing is the filter. The control link runs at 6&nbsp;Mbaud, and vendor bulk alone
          measures ~630&nbsp;kB/s through the box, so every class at once can't be delivered.
        </p>
      </PageHeader>

      <DocSection id="catch" title="CATCH" caption="Add or remove one subscription-table entry">
        <p>
          <code>CATCH</code> carries one table entry: address, direction, subscribe or unsubscribe,
          and how much of each packet to capture.{' '}
          <A href="/native/frame#opcodes">Opcode</A> <code>0x0B</code>.
        </p>
        <pre class="api-signature">CATCH  0x0B  ·  payload 6 bytes</pre>
        <p><span class="api-badge api-badge--executed">Fire-and-forget</span></p>
        <div class="api-response-label">PAYLOAD</div>
        <div class="table-scroll">
          <table class="byte-table">
            <thead>
              <tr><th>Offset</th><th>Field</th><th>Type</th><th>Notes</th></tr>
            </thead>
            <tbody>
              <tr><td>0</td><td><code>class</code></td><td><code>u8</code></td><td>address class (table below), or <code>0xFF</code> = every class</td></tr>
              <tr><td>1</td><td><code>id</code></td><td><code>u16</code></td><td>class-specific, or <code>0xFFFF</code> = every id in that class, little-endian</td></tr>
              <tr><td>3</td><td><code>dir</code></td><td><code>u8</code></td><td>0 <code>BOTH</code>, 1 <code>POS</code>/IN, 2 <code>NEG</code>/OUT, as in <A href="/native/commands/lock"><code>LOCK</code></A></td></tr>
              <tr><td>4</td><td><code>state</code></td><td><code>u8</code></td><td><code>1</code> = subscribe, <code>0</code> = unsubscribe</td></tr>
              <tr><td>5</td><td><code>snaplen</code></td><td><code>u8</code></td><td>bytes captured per event; <code>0</code> = the whole packet</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">ADDRESS CLASSES</div>
        <p>
          Classes 0-3 and 12-16 are the <A href="/native/commands/lock"><code>LOCK</code></A>{' '}
          classes, and 17 is <A href="/native/commands/output"><code>OUTPUT</code></A>'s. Classes 4-11
          are byte-oriented traffic.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Name</th><th>Value</th><th><code>id</code> means</th><th>With <code>id = 0xFFFF</code></th></tr>
            </thead>
            <tbody>
              <tr><td><code>BTN</code></td><td><code>0</code></td><td>button id</td><td>every button</td></tr>
              <tr><td><code>KEY</code></td><td><code>1</code></td><td>HID keyboard usage</td><td>every key and modifier</td></tr>
              <tr><td><code>MEDIA</code></td><td><code>2</code></td><td>16-bit Consumer usage</td><td>every media usage</td></tr>
              <tr><td><code>AXIS</code></td><td><code>3</code></td><td><code>TGT_X</code> / <code>TGT_Y</code> / <code>TGT_WHEEL</code> / <code>TGT_PAN</code></td><td>every axis</td></tr>
              <tr><td><code>HID_IN</code></td><td><code>4</code></td><td>interface number</td><td>every HID interface</td></tr>
              <tr><td><code>HID_OUT</code></td><td><code>5</code></td><td>endpoint number</td><td>every interrupt-OUT endpoint</td></tr>
              <tr><td><code>VEND_INTR</code></td><td><code>6</code></td><td>endpoint number</td><td>every vendor interrupt endpoint</td></tr>
              <tr><td><code>VEND_BULK</code></td><td><code>7</code></td><td>endpoint number</td><td>every vendor bulk endpoint</td></tr>
              <tr><td><code>CONTROL</code></td><td><code>8</code></td><td>endpoint number (<code>0</code> = EP0; on EP0, every class and vendor request and each standard request the clone relays)</td><td>every control endpoint</td></tr>
              <tr><td><code>EMIT</code></td><td><code>9</code></td><td>endpoint number</td><td>every emitting endpoint</td></tr>
              <tr><td><code>BUS</code></td><td><code>10</code></td><td>unused</td><td>-</td></tr>
              <tr><td><code>CLIP_XFER</code></td><td><code>11</code></td><td>endpoint number (<code>0</code> = EP0)</td><td>every control endpoint</td></tr>
              <tr><td><code>PAD_BTN</code></td><td><code>12</code></td><td><A href="/native/commands/usage#pad-buttons">pad button id</A></td><td>every pad button</td></tr>
              <tr><td><code>PAD_AXIS</code></td><td><code>13</code></td><td><A href="/native/commands/usage#pad-axes">stick axis or trigger</A></td><td>every stick axis and trigger</td></tr>
              <tr><td><code>PAD_MOTION</code></td><td><code>14</code></td><td><A href="/native/commands/usage#pad-motion">gyro or accelerometer axis</A></td><td>every motion axis</td></tr>
              <tr><td><code>PAD_TOUCH</code></td><td><code>15</code></td><td><A href="/native/commands/usage#pad-touch">finger</A>, <code>0</code> or <code>1</code></td><td>both fingers</td></tr>
              <tr><td><code>PAD_OUT</code></td><td><code>16</code></td><td><A href="/native/commands/usage#pad-outputs">motor, haptic actuator, trigger effect or light</A></td><td>everything the game sends the pad</td></tr>
              <tr><td><code>KEY_LIGHT</code></td><td><code>17</code></td><td><A href="/native/commands/usage#key-lights">LED usage</A> of a keyboard light</td><td>every light the keyboard has</td></tr>
              <tr><td><code>ANY</code></td><td><code>0xFF</code></td><td>must be <code>0xFFFF</code></td><td>every class</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">DIRECTION</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Value</th><th>Input classes (0-3, 12, 15), lights (17)</th><th>Traffic classes (4-11)</th></tr>
            </thead>
            <tbody>
              <tr><td><code>0</code> <code>BOTH</code></td><td>press and release, lit and dark</td><td>IN and OUT</td></tr>
              <tr><td><code>1</code> <code>POS</code></td><td>the press edge, a light turning on, or the <code>+</code> sign of an axis</td><td>IN: device to PC</td></tr>
              <tr><td><code>2</code> <code>NEG</code></td><td>the release edge, a light turning off, or the <code>-</code> sign of an axis</td><td>OUT: PC to device</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          Send <code>dir = 0</code> for a class that raises only a{' '}
          <A href="/native/commands/catch#pad-event"><code>PAD_EVENT</code></A> (13, 14, 16), and{' '}
          <code>snaplen = 0</code> for classes 12 to 17. Neither field has an effect there.
        </p>
        <Anchor id="pad-classes" label="PAD AND LIGHT CLASSES">
          <div class="table-scroll">
            <table class="api-params">
              <thead>
                <tr><th>Class</th><th>Event</th><th>When</th></tr>
              </thead>
              <tbody>
                <tr><td><code>PAD_BTN</code></td><td><code>USAGE_EVENT</code></td><td>a subscribed button changes</td></tr>
                <tr><td><code>PAD_AXIS</code></td><td><code>PAD_EVENT</code></td><td>a subscribed axis changes; the event carries all six</td></tr>
                <tr><td><code>PAD_MOTION</code></td><td><code>PAD_EVENT</code></td><td>every native report that carries motion</td></tr>
                <tr><td><code>PAD_TOUCH</code></td><td><code>USAGE_EVENT</code></td><td>a subscribed finger lands or lifts</td></tr>
                <tr><td><code>PAD_TOUCH</code></td><td><code>PAD_EVENT</code></td><td>a subscribed finger's contact or position changes</td></tr>
                <tr><td><code>PAD_OUT</code></td><td><code>PAD_EVENT</code></td><td>the game changes a subscribed output</td></tr>
                <tr><td><code>KEY_LIGHT</code></td><td><code>USAGE_EVENT</code></td><td>the PC turns a subscribed light on or off</td></tr>
              </tbody>
            </table>
          </div>
        </Anchor>
        <Anchor id="start" label="STARTING STATE">
          <p>
            When an entry is new to the table, the box immediately sends the state of each class it
            covers, ahead of any later event of that class. The device chip stamps it
            (<code>clk</code> <code>1</code>), and a control with no report yet reads as released, or{' '}
            <code>0</code>.
          </p>
          <div class="table-scroll">
            <table class="api-params">
              <thead>
                <tr><th>Classes</th><th>Event</th><th>Carries</th></tr>
              </thead>
              <tbody>
                <tr><td><code>BTN</code>, <code>KEY</code>, <code>MEDIA</code>, <code>PAD_BTN</code>, <code>PAD_TOUCH</code>, <code>KEY_LIGHT</code></td><td>one <A href="/native/commands/catch#usage-event"><code>USAGE_EVENT</code></A> a class, <code>dir</code> <code>0</code></td><td>the subscribed usages held now, or <code>n = 0</code> if none is</td></tr>
                <tr><td><code>PAD_AXIS</code></td><td>one <A href="/native/commands/catch#pad-event"><code>PAD_EVENT</code></A></td><td>every axis</td></tr>
                <tr><td><code>PAD_TOUCH</code></td><td>one <code>PAD_EVENT</code> a subscribed finger</td><td>its contact and position</td></tr>
                <tr><td><code>PAD_OUT</code></td><td>one <code>PAD_EVENT</code> a subscribed output</td><td>the last value the game wrote; an output it hasn't written, or a haptic actuator, sends nothing</td></tr>
                <tr><td><code>AXIS</code>, <code>PAD_MOTION</code></td><td>none</td><td>every later event carries every axis</td></tr>
                <tr><td>traffic (4-11)</td><td>none</td><td>traffic has no state</td></tr>
                <tr><td>a class the device has no control in</td><td>none</td><td>there is nothing to report</td></tr>
                <tr><td>any, from an entry already in force</td><td>none</td><td>its state was sent when it was added</td></tr>
              </tbody>
            </table>
          </div>
          <p>
            Check <code>dir</code> before treating a <code>USAGE_EVENT</code> as a press: at{' '}
            <code>0</code>, the usages it lists were already held.
          </p>
        </Anchor>
        <div class="api-response-label">SNAPLEN</div>
        <p>
          <code>snaplen</code> is per entry: one subscription can take a 64-byte report whole while
          another cuts a bulk pipe to 16. A cut capture still carries the real length in{' '}
          <A href="/native/commands/catch#traffic-event"><code>true_len</code></A>.
        </p>
        <div class="api-response-label">CAPTURE POINT</div>
        <p>
          Input classes are captured at the emission merge point <em>before</em> any{' '}
          <A href="/native/commands/lock#scale"><code>LOCK</code> scale</A> or{' '}
          <A href="/native/injection">injection</A>, so a weighed or blocked input still reports
          its full native value. A <code>PAD_OUT</code> or <code>KEY_LIGHT</code> event is what the PC
          wrote, before a <code>LOCK</code>,{' '}
          <A href="/native/commands/transform"><code>TRANSFORM</code></A> or{' '}
          <A href="/native/commands/output"><code>OUTPUT</code></A> on it.
        </p>
        <p>
          <code>EMIT</code> is what the clone emitted <em>after</em> injection, locks, and
          the suppression gate.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <p>
          Subscribe to every vendor interrupt endpoint, both directions, capturing the first 32
          bytes of each packet (<code>class = 6</code>, <code>id = 0xFFFF</code>,{' '}
          <code>snaplen = 32</code>):
        </p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '0B', name: 'TYPE' },
            { value: '00', name: 'SEQ' },
            { value: '06 00', name: 'LEN' },
            { value: '06', name: 'class' },
            { value: 'FF FF', name: 'id' },
            { value: '00', name: 'dir' },
            { value: '01', name: 'state' },
            { value: '20', name: 'snaplen' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
        <p>
          Subscribe to everything: <code>class=0xFF, id=0xFFFF, dir=BOTH, state=1</code>.
          Unsubscribe everything: the same with <code>state=0</code>, which clears the whole table
          in one frame:
        </p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '0B', name: 'TYPE' },
            { value: '01', name: 'SEQ' },
            { value: '06 00', name: 'LEN' },
            { value: 'FF', name: 'class' },
            { value: 'FF FF', name: 'id' },
            { value: '00', name: 'dir' },
            { value: '00', name: 'state' },
            { value: '00', name: 'snaplen' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
        <p>
          A blanket (<code>id = 0xFFFF</code>) stays one wildcard entry, unlike a{' '}
          <A href="/native/commands/lock#blanket"><code>LOCK</code> button, axis or pad blanket</A>,
          which expands per member. Library binding:{' '}
          <A href="/library/catch#catch-events"><code>catch_events</code></A>.
        </p>
      </DocSection>

      <DocSection id="matching" title="Table" caption="Matching, capacity, refusals">
        <p>
          Rank: an exact <code>(class, id)</code> entry, then a class blanket, then{' '}
          <code>class = 0xFF</code>. Within each, a named <code>dir</code> ranks over <code>0</code>, then
          the earlier entry wins, and the highest-ranked entry supplies the <code>snaplen</code>.
        </p>
        <pre class="diagram">{`  table (insertion order)
    #0  class = ANY        id = ALL     snaplen = 16
    #1  class = VEND_INTR  id = ALL     snaplen = 32
    #2  class = VEND_INTR  id = 3       snaplen = 0

  a 64-byte packet on vendor interrupt endpoint 3
    +- exact (class, id)?   #2  HIT  --> snaplen 0   -> all 64 bytes captured
    +- class blanket?       #1  (not reached)
    +- class = ANY?         #0  (not reached)

  the same 64-byte packet on endpoint 1
    +- exact (class, id)?       miss
    +- class blanket?       #1  HIT  --> snaplen 32  -> 32 bytes, true_len = 64
    +- class = ANY?         #0  (not reached)

  a control transaction on EP0
    +- exact (class, id)?       miss
    +- class blanket?           miss
    +- class = ANY?         #0  HIT  --> snaplen 16`}</pre>
        <div class="api-response-label">CAPACITY</div>
        <p>
          The table holds <strong>32</strong> entries. No reply. A refused entry is absent from{' '}
          <A href="/native/commands/requests#catch"><code>RESP(CATCH)</code></A>, whose header
          carries the table-full flag.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Refused when</th><th>Why</th></tr>
            </thead>
            <tbody>
              <tr><td>table already at 32 entries</td><td>nothing is evicted; the header's <code>b0</code> flag marks the refusal</td></tr>
              <tr><td>unknown <code>class</code></td><td>no tap to attach to</td></tr>
              <tr><td><code>dir</code> outside <code>0..2</code></td><td>a tap knows a value's sign or a packet's direction, so only <code>0</code>-<code>2</code> can match</td></tr>
              <tr><td><code>class = 0xFF</code> with a specific <code>id</code></td><td><code>id</code> is class-specific, so a wildcard class with a real id addresses nothing coherent</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">LIFECYCLE</div>
        <p>
          A subscription is PC-owned state, cleared by control-PC silence (the ~1&nbsp;s timeout), a{' '}
          <A href="/native/commands/admin#reset"><code>RESET</code></A>, the real device's detach, a{' '}
          <A href="/native/commands/patch#presentation">re-clone</A>, inter-chip link loss, or an
          explicit unsubscribe. Every clear except the unsubscribe moves the{' '}
          <A href="/native/commands/requests#stats"><code>session</code></A> count.
        </p>
        <p>
          The library's injection keepalive holds an open table past the silence timeout. The library
          re-asserts the whole table after the box clears it and across a control-link reconnect. The
          library's <code>RESET</code> ends the event stream.
        </p>
        <p>
          Subscribing again after a clear sends the{' '}
          <A href="/native/commands/catch#start">starting state</A> again. A usage it no longer lists was
          let go in between.
        </p>
        <p>
          The HEALTH <A href="/native/commands/requests#health"><code>CATCH_ON</code></A> bit means
          the table is non-empty.
        </p>
      </DocSection>

      <DocSection id="clocks" title="clk byte" caption="Which chip's clock stamped an event">
        <p>
          All four event frames lead with <code>ts_us</code> then <code>clk</code>. The two
          ESP32-S3s boot independently with unrelated timers, so a stamp compares only against
          another from the same domain.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th><code>clk</code></th><th>Stamped by</th><th>Classes</th></tr>
            </thead>
            <tbody>
              <tr><td><code>0</code></td><td>the <strong>host</strong> chip, in USB interrupt context, when the real device's transfer completed</td><td><code>AXIS</code>; <code>BTN</code>, <code>KEY</code>, <code>MEDIA</code> and <code>PAD_BTN</code>; <code>PAD_AXIS</code>, <code>PAD_MOTION</code> and <code>PAD_TOUCH</code>; <code>HID_IN</code>; native <code>VEND_INTR</code> and <code>VEND_BULK</code> IN</td></tr>
              <tr><td><code>1</code></td><td>the <strong>device</strong> chip, at the tap, or as it sends the event</td><td><code>HID_OUT</code>; <code>VEND_INTR</code> and <code>VEND_BULK</code> OUT; a vendor IN packet from <A href="/native/commands/raw#catch"><code>RAW</code></A> or a <A href="/native/commands/clip#items">clip raw entry</A>; <code>CONTROL</code>, <code>CLIP_XFER</code>, <code>EMIT</code> and <code>BUS</code>; <code>PAD_OUT</code> and <code>KEY_LIGHT</code>; every <A href="/native/commands/catch#start">starting state</A>; the <code>USAGE_EVENT</code> that empties a class on a bus reset or a configuration switch</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          Both clocks are box-local, unrelated to any control-PC clock.
        </p>
        <p>
          Each clock wraps every ~71.6 minutes (a 32-bit microsecond counter) and returns to zero
          when its chip reboots. A value below the previous one is therefore a wrap, a reboot, or a
          domain change.
        </p>
        <pre class="diagram">{`  clk = 0   HID_IN  ts_us = 1286497017   (host chip)
  clk = 0   HID_IN  ts_us = 1286544017   (host chip)
                            ----------
                    delta =      47000 µs / 1000 µs poll = 47 polls
                                            -> 46 polls where the device sent nothing

  clk = 1   EMIT    ts_us =  902114550   (device chip)
                    ^ smaller than the stamps above, and NOT earlier:
                      a different chip, a different epoch. Subtracting across
                      domains without the measured offset is meaningless.`}</pre>
        <div class="api-response-label">CORRELATION</div>
        <p>
          <A href="/native/commands/requests#catch"><code>RESP(CATCH)</code></A> carries a measured
          offset between the two clocks, its drift rate, and the round trip that bounds its error.
        </p>
        <p>
          Divide a gap by{' '}
          <A href="/native/commands/requests#rate"><code>RESP(RATE)</code></A>'s{' '}
          <code>poll_period_us</code> for a poll count, only if its{' '}
          <A href="/native/commands/requests#rate"><code>CHANGE_DRIVEN</code></A> flag is clear. A
          change-driven device's idle polls carry no report and can't be counted.
        </p>
      </DocSection>

      <DocSection id="motion-event" title="MOTION_EVENT" caption="One native relative-axis snapshot, box → PC">
        <p>
          While an <code>AXIS</code> subscription is active the box pushes a{' '}
          <code>MOTION_EVENT</code> for each native report whose motion changed.{' '}
          <A href="/native/frame#opcodes">Opcode</A> <code>0x0C</code>.
        </p>
        <p>
          <A href="/native/frame#seq"><code>SEQ</code></A> is a rolling per-event counter shared
          with <A href="/native/commands/catch#usage-event"><code>USAGE_EVENT</code></A>,{' '}
          <A href="/native/commands/catch#traffic-event"><code>TRAFFIC_EVENT</code></A> and{' '}
          <A href="/native/commands/catch#pad-event"><code>PAD_EVENT</code></A>, stamped as each event
          is sent, so it orders a mixed stream.
        </p>
        <p>
          <code>SEQ</code> doesn't detect drops: events drop before the stamp, so <code>SEQ</code>{' '}
          runs gapless. Losses are counted in{' '}
          <A href="/native/commands/requests#catch"><code>RESP(CATCH)</code></A>.
        </p>
        <pre class="api-signature">MOTION_EVENT  0x0C  ·  payload 13 bytes</pre>
        <p><span class="api-badge api-badge--warning">Unsolicited</span></p>
        <div class="api-response-label">PAYLOAD</div>
        <div class="table-scroll">
          <table class="byte-table">
            <thead>
              <tr><th>Offset</th><th>Field</th><th>Type</th><th>Notes</th></tr>
            </thead>
            <tbody>
              <tr><td>0</td><td><code>ts_us</code></td><td><code>u32</code></td><td>report arrival time in box microseconds, little-endian</td></tr>
              <tr><td>4</td><td><code>clk</code></td><td><code>u8</code></td><td>always <code>0</code> (host chip); see <A href="/native/commands/catch#clocks">the clk byte</A></td></tr>
              <tr><td>5</td><td><code>dx</code></td><td><code>i16</code></td><td>native X this report; + = right, little-endian</td></tr>
              <tr><td>7</td><td><code>dy</code></td><td><code>i16</code></td><td>native Y this report; + = down, little-endian</td></tr>
              <tr><td>9</td><td><code>dz</code></td><td><code>i16</code></td><td>native wheel delta this report; + = up, little-endian</td></tr>
              <tr><td>11</td><td><code>dpan</code></td><td><code>i16</code></td><td>native AC Pan (horizontal scroll) delta this report; + = right, little-endian</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          The stamp is taken when the real device's interrupt-IN transfer completes, so it is always
          the host chip's.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <p>A native +10 right, no other motion (<code>dx = 10</code>):</p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '0C', name: 'TYPE' },
            { value: '2A', name: 'SEQ' },
            { value: '0D 00', name: 'LEN' },
            { value: '40 42 0F 00', name: 'ts_us' },
            { value: '00', name: 'clk' },
            { value: '0A 00', name: 'dx' },
            { value: '00 00', name: 'dy' },
            { value: '00 00', name: 'dz' },
            { value: '00 00', name: 'dpan' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
      </DocSection>

      <DocSection id="usage-event" title="USAGE_EVENT" caption="One native held-usage snapshot, box → PC">
        <p>
          While a <code>BTN</code>, <code>KEY</code>, <code>MEDIA</code>, <code>PAD_BTN</code>,{' '}
          <code>PAD_TOUCH</code> or <code>KEY_LIGHT</code> subscription is active, the box pushes a{' '}
          <code>USAGE_EVENT</code> when that class changes, and one as its{' '}
          <A href="/native/commands/catch#start">starting state</A>.{' '}
          <A href="/native/frame#opcodes">Opcode</A> <code>0x0F</code>.
        </p>
        <p>
          The event is a class-tagged snapshot of every usage currently held, not edge deltas, so a
          dropped frame self-corrects on the next one.
        </p>
        <pre class="api-signature">USAGE_EVENT  0x0F  ·  payload 8 + 3n bytes</pre>
        <p><span class="api-badge api-badge--warning">Unsolicited</span></p>
        <div class="api-response-label">PAYLOAD</div>
        <div class="table-scroll">
          <table class="byte-table">
            <thead>
              <tr><th>Offset</th><th>Field</th><th>Type</th><th>Notes</th></tr>
            </thead>
            <tbody>
              <tr><td>0</td><td><code>ts_us</code></td><td><code>u32</code></td><td>when the report arrived, the PC wrote the light, or the box sent the starting state, in box microseconds, little-endian</td></tr>
              <tr><td>4</td><td><code>clk</code></td><td><code>u8</code></td><td><code>0</code> (host chip), or <code>1</code> (device chip) for a light, a starting state, or a class emptied by a bus reset or a configuration switch; see <A href="/native/commands/catch#clocks">the clk byte</A></td></tr>
              <tr><td>5</td><td><code>cls</code></td><td><code>u8</code></td><td>snapshot class: 0=button 1=key 2=media 12=pad button 15=pad finger 17=keyboard light, held while it's lit</td></tr>
              <tr><td>6</td><td><code>dir</code></td><td><code>u8</code></td><td>the edge that produced it: 1 <code>POS</code> the set grew, 2 <code>NEG</code> it shrank; 0 = the starting state, not an edge</td></tr>
              <tr><td>7</td><td><code>n</code></td><td><code>u8</code></td><td>number of held usages that follow; <code>0</code> when none is held</td></tr>
              <tr><td>+</td><td><code>class</code></td><td><code>u8</code></td><td>per usage: same vocabulary as <code>cls</code></td></tr>
              <tr><td>+</td><td><code>id</code></td><td><code>u16</code></td><td>held usage id (a button id, HID keycode with 0xE0-0xE7 modifiers, Consumer usage, pad button, finger or LED usage), little-endian</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">SNAPSHOT</div>
        <p>
          Each entry is 3 bytes, and the snapshot is <code>n</code> of them, all in the class{' '}
          <code>cls</code> names.
        </p>
        <p>
          Only held usages that match the table appear, so <code>n</code> is <code>0</code> once the
          last of them is released. An edge no entry in the class covers sends no event.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Cause</th><th>Classes emptied</th></tr>
            </thead>
            <tbody>
              <tr><td>the game PC resets the bus or switches the configuration</td><td><code>BTN</code>, <code>KEY</code>, <code>MEDIA</code>, <code>KEY_LIGHT</code></td></tr>
              <tr><td>a pad leaves its dongle</td><td><code>PAD_BTN</code>, <code>PAD_TOUCH</code></td></tr>
            </tbody>
          </table>
        </div>
        <p>
          A snapshot lists what is currently <em>held</em>, so the release of a usage is the
          snapshot that no longer names it. Without <code>cls</code>, "all buttons released" and
          "all keys released" are the same bytes.
        </p>
        <p>
          The box resolves each usage against its entry's direction. While another subscriber holds a
          wider entry, though, the box sends an event on both edges, and only <code>dir</code> tells
          them apart.
        </p>
        <p>
          Route by <strong>class</strong>, not by the usages present, and diff successive snapshots
          for the usages of interest. Matching on present usages misses the release edge while
          another subscription's usage is held.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <p>Left Shift held while pressing <code>A</code> (a keys snapshot, two usages both <code>class = 1</code>: Left Shift <code>id = 0xE1</code>, then A <code>id = 0x04</code>):</p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '0F', name: 'TYPE' },
            { value: '2B', name: 'SEQ' },
            { value: '0E 00', name: 'LEN' },
            { value: '40 42 0F 00', name: 'ts_us' },
            { value: '00', name: 'clk' },
            { value: '01', name: 'cls' },
            { value: '01', name: 'dir' },
            { value: '02', name: 'n' },
            { value: '01 E1 00', name: 'usage[0]' },
            { value: '01 04 00', name: 'usage[1]' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
        <p>A pad's <code>SOUTH</code> held while <code>LEFT_SHOULDER</code> goes down (both <code>class = 12</code>):</p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '0F', name: 'TYPE' },
            { value: '2C', name: 'SEQ' },
            { value: '0E 00', name: 'LEN' },
            { value: '15 CD 5B 07', name: 'ts_us' },
            { value: '00', name: 'clk' },
            { value: '0C', name: 'cls' },
            { value: '01', name: 'dir' },
            { value: '02', name: 'n' },
            { value: '0C 00 00', name: 'usage[0]' },
            { value: '0C 09 00', name: 'usage[1]' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
        <p>
          The starting state of a <code>KEY_LIGHT</code> subscription with Caps Lock lit (<code>dir = 0</code>,
          one usage, <code>class = 17</code>, <code>id = 2</code>):
        </p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '0F', name: 'TYPE' },
            { value: '30', name: 'SEQ' },
            { value: '0B 00', name: 'LEN' },
            { value: '00 09 3D 00', name: 'ts_us' },
            { value: '01', name: 'clk' },
            { value: '11', name: 'cls' },
            { value: '00', name: 'dir' },
            { value: '01', name: 'n' },
            { value: '11 02 00', name: 'usage[0]' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
      </DocSection>

      <DocSection id="pad-event" title="PAD_EVENT" caption="One game pad value, box → PC">
        <p>
          The box pushes a <code>PAD_EVENT</code> when a subscribed pad value changes, and for motion
          on every native report that carries it.{' '}
          <A href="/native/frame#opcodes">Opcode</A> <code>0x20</code>.
        </p>
        <p>
          Subscribing to axes, fingers or outputs also sends their{' '}
          <A href="/native/commands/catch#start">starting state</A>.
        </p>
        <pre class="api-signature">PAD_EVENT  0x20  ·  payload 8 to 31 bytes</pre>
        <p><span class="api-badge api-badge--warning">Unsolicited</span></p>
        <div class="api-response-label">PAYLOAD</div>
        <div class="table-scroll">
          <table class="byte-table">
            <thead>
              <tr><th>Offset</th><th>Field</th><th>Type</th><th>Notes</th></tr>
            </thead>
            <tbody>
              <tr><td>0</td><td><code>ts_us</code></td><td><code>u32</code></td><td>when the report arrived, the game wrote (class 16), or the box sent the starting state, little-endian</td></tr>
              <tr><td>4</td><td><code>clk</code></td><td><code>u8</code></td><td><code>0</code> for classes 13-15, <code>1</code> for class 16 and any starting state; see <A href="/native/commands/catch#clocks">the clk byte</A></td></tr>
              <tr><td>5</td><td><code>class</code></td><td><code>u8</code></td><td>13=pad axis 14=pad motion 15=pad finger 16=pad output</td></tr>
              <tr><td>6</td><td><code>id</code></td><td><code>u8</code></td><td><A href="/native/commands/usage#pad-axes">pad id</A> in one byte; always <code>0</code> for classes 13 and 14</td></tr>
              <tr><td>7</td><td><code>data</code></td><td>varies</td><td>set by class and id, as below</td></tr>
            </tbody>
          </table>
        </div>
        <Anchor id="pad-data" label="DATA">
          <div class="table-scroll">
            <table class="api-params">
              <thead>
                <tr><th>Class, id</th><th><code>data</code>, little-endian</th><th>Payload</th></tr>
              </thead>
              <tbody>
                <tr><td><code>13</code>, <code>0</code></td><td><code>[lx i16][ly i16][rx i16][ry i16][lt u16][rt u16]</code></td><td>19 bytes</td></tr>
                <tr><td><code>14</code>, <code>0</code></td><td><code>[gyro_x i32][gyro_y i32][gyro_z i32][accel_x i32][accel_y i32][accel_z i32]</code></td><td>31 bytes</td></tr>
                <tr><td><code>15</code>, finger</td><td><code>[down u8][x u16][y u16]</code></td><td>12 bytes</td></tr>
                <tr><td><code>16</code>, <code class="nw">0-3</code></td><td><code>[level u16][ms u16]</code></td><td>11 bytes</td></tr>
                <tr><td><code>16</code>, <code class="nw">4-5</code></td><td><code>[peak u16]</code></td><td>9 bytes</td></tr>
                <tr><td><code>16</code>, <code class="nw">6-7</code></td><td><code>[type u8][start u8][end u8][strength u8][hz u8][effect u8 x 11]</code></td><td>23 bytes</td></tr>
                <tr><td><code>16</code>, <code>8</code></td><td><code>[r u8][g u8][b u8]</code></td><td>10 bytes</td></tr>
                <tr><td><code>16</code>, <code>9</code></td><td><code>[mask u8]</code></td><td>8 bytes</td></tr>
                <tr><td><code>16</code>, <code class="nw">10-11</code></td><td><code>[level u8]</code></td><td>8 bytes</td></tr>
              </tbody>
            </table>
          </div>
          <div class="table-scroll">
            <table class="api-params">
              <thead>
                <tr><th>Field</th><th>Reads</th></tr>
              </thead>
              <tbody>
                <tr><td>sticks, triggers, motion, positions</td><td>in the units and signs the <A href="/native/commands/usage#pad-axes">pad ids</A> list, as <A href="/native/commands/move#pad-values"><code>MOVE</code></A> takes them; every axis is present, and one the pad lacks reads <code>0</code></td></tr>
                <tr><td><code>down</code></td><td><code>1</code> while the finger is on the touchpad; after it lifts, <code>x</code> and <code>y</code> keep its last position</td></tr>
                <tr><td><code>ms</code></td><td>how long the motor level lasts, with no event when it ends; <code>65535</code> = until the game changes it, and a longer time reads <code>65534</code></td></tr>
                <tr><td><code>peak</code></td><td>the loudest audio sample since the event before, <code>0</code> to <code>32768</code>; at most one event per pad report</td></tr>
                <tr><td><code>effect</code></td><td>the 11 bytes the game wrote; the five fields before it are read from them</td></tr>
              </tbody>
            </table>
          </div>
        </Anchor>
        <Anchor id="trigger-effects" label="TRIGGER EFFECTS">
          <p>
            A zone is a tenth of the trigger's travel, numbered <code>0</code> to <code>9</code> from
            rest.
          </p>
          <div class="table-scroll">
            <table class="api-params">
              <thead>
                <tr><th><code>type</code></th><th>Effect</th><th><code>start</code>, <code>end</code></th><th><code>strength</code></th><th><code>hz</code></th></tr>
              </thead>
              <tbody>
                <tr><td><code>0</code></td><td>off</td><td><code>0</code>, <code>0</code></td><td><code>0</code></td><td><code>0</code></td></tr>
                <tr><td><code>1</code></td><td>feedback</td><td>first and last zone with resistance</td><td><code class="nw">1-8</code>, the strongest zone's</td><td><code>0</code></td></tr>
                <tr><td><code>2</code></td><td>weapon</td><td>the zones the resistance starts and ends in</td><td><code class="nw">1-8</code></td><td><code>0</code></td></tr>
                <tr><td><code>3</code></td><td>vibration</td><td>first and last zone that vibrates</td><td><code class="nw">1-8</code>, the strongest zone's</td><td>frequency</td></tr>
                <tr><td><code>255</code></td><td>anything else</td><td><code>0</code>, <code>0</code></td><td><code>0</code></td><td><code>0</code></td></tr>
              </tbody>
            </table>
          </div>
        </Anchor>
        <p>Library binding: <A href="/library/catch#catch-events"><code>catch_events</code></A>.</p>
        <div class="api-response-label">EXAMPLE</div>
        <p>The sticks and triggers: left stick <code>4200, -900</code>, right stick <code>0, -1</code>, right trigger pulled fully:</p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '20', name: 'TYPE' },
            { value: '2D', name: 'SEQ' },
            { value: '13 00', name: 'LEN' },
            { value: 'E8 03 00 00', name: 'ts_us' },
            { value: '00', name: 'clk' },
            { value: '0D', name: 'class' },
            { value: '00', name: 'id' },
            { value: '68 10', name: 'lx' },
            { value: '7C FC', name: 'ly' },
            { value: '00 00', name: 'rx' },
            { value: 'FF FF', name: 'ry' },
            { value: '00 00', name: 'lt' },
            { value: 'FF FF', name: 'rt' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
        <p>The game sets the heavy motor to full strength until it changes it:</p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '20', name: 'TYPE' },
            { value: '2E', name: 'SEQ' },
            { value: '0B 00', name: 'LEN' },
            { value: 'A0 0F 00 00', name: 'ts_us' },
            { value: '01', name: 'clk' },
            { value: '10', name: 'class' },
            { value: '00', name: 'id' },
            { value: 'FF FF', name: 'level' },
            { value: 'FF FF', name: 'ms' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
        <p>The game sets a feedback effect on the right trigger, zones <code>3</code> to <code>9</code> at strength <code>8</code>:</p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '20', name: 'TYPE' },
            { value: '2F', name: 'SEQ' },
            { value: '17 00', name: 'LEN' },
            { value: 'FF FF FF FF', name: 'ts_us' },
            { value: '01', name: 'clk' },
            { value: '10', name: 'class' },
            { value: '07', name: 'id' },
            { value: '01', name: 'type' },
            { value: '03', name: 'start' },
            { value: '09', name: 'end' },
            { value: '08', name: 'strength' },
            { value: '00', name: 'hz' },
            { value: '21 F8 03 00 FE FF 3F 00 00 00 00', name: 'effect' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
      </DocSection>

      <DocSection id="traffic-event" title="TRAFFIC_EVENT" caption="Byte-oriented class traffic, box → PC">
        <p>
          One frame type carries every{' '}
          <A href="/native/commands/catch#catch">traffic class</A>, 4-11.{' '}
          <A href="/native/frame#opcodes">Opcode</A> <code>0x16</code>.
        </p>
        <pre class="api-signature">TRAFFIC_EVENT  0x16  ·  payload 12 + n bytes</pre>
        <p><span class="api-badge api-badge--warning">Unsolicited</span></p>
        <div class="api-response-label">PAYLOAD</div>
        <div class="table-scroll">
          <table class="byte-table">
            <thead>
              <tr><th>Offset</th><th>Field</th><th>Type</th><th>Notes</th></tr>
            </thead>
            <tbody>
              <tr><td>0</td><td><code>ts_us</code></td><td><code>u32</code></td><td>when the tap fired, little-endian</td></tr>
              <tr><td>4</td><td><code>clk</code></td><td><code>u8</code></td><td>stamping chip's clock; see <A href="/native/commands/catch#clocks">the clk byte</A></td></tr>
              <tr><td>5</td><td><code>class</code></td><td><code>u8</code></td><td>the <A href="/native/commands/catch#catch">address class</A></td></tr>
              <tr><td>6</td><td><code>id</code></td><td><code>u16</code></td><td>endpoint number or interface number, little-endian</td></tr>
              <tr><td>8</td><td><code>dir</code></td><td><code>u8</code></td><td><code>1</code> = IN (device to PC), <code>2</code> = OUT (PC to device), <code>0</code> for <code>BUS</code>, which is not a transfer</td></tr>
              <tr><td>9</td><td><code>flags</code></td><td><code>u8</code></td><td>class-specific, as below</td></tr>
              <tr><td>10</td><td><code>true_len</code></td><td><code>u16</code></td><td>packet length <em>before</em> truncation (by <code>snaplen</code> or the 172-byte control data-stage cap), little-endian; <code>65535</code> for a control transfer of ≥65535 bytes</td></tr>
              <tr><td>12</td><td><code>bytes</code></td><td><code>u8[]</code></td><td>up to <code>snaplen</code> bytes; the frame <A href="/native/frame#layout"><code>LEN</code></A> gives how many arrived</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">TRUNCATION</div>
        <pre class="diagram">{`  frame LEN = 12 + 16   ->  16 bytes arrived
  true_len  = 64        ->  the packet was 64 bytes
                            ------------------------
                            48 bytes were cut by snaplen, not absent from the wire

  frame LEN = 12 + 4    ->  4 bytes arrived
  true_len  = 4         ->  the packet really was 4 bytes long`}</pre>
        <div class="api-response-label">FLAGS BY CLASS</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Class</th><th><code>flags</code></th></tr>
            </thead>
            <tbody>
              <tr><td><code>HID_IN</code>, <code>EMIT</code></td><td>b1 zero-length packet (on a HID endpoint, also one that ended the report after the event's bytes); b7 <A href="/native/commands/catch#rules"><code>RULE</code></A></td></tr>
              <tr><td><code>HID_OUT</code>, <code>VEND_INTR</code></td><td>b1 zero-length packet, b7 <code>RULE</code></td></tr>
              <tr><td><code>VEND_BULK</code></td><td>b0 end-of-transfer, b1 zero-length packet, b7 <code>RULE</code></td></tr>
              <tr><td><code>CONTROL</code></td><td>b0-b1 the <A href="/native/commands/catch#handshake">handshake</A> the game PC received: <code>0</code> OK, <code>1</code> STALL, <code>2</code> NAK; b7 <code>RULE</code></td></tr>
              <tr><td><code>CLIP_XFER</code></td><td>how the transfer ended: <A href="/native/commands/transfer#transfer-resp"><code>TRANSFER_RESP</code></A>'s <A href="/native/commands/transfer#status">status</A>, <code>0xFE</code> NO_ANSWER when no answer came in 4&nbsp;s</td></tr>
              <tr><td><code>BUS</code></td><td>the event kind (table below)</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">ZERO-LENGTH PACKETS</div>
        <p>
          An event is one packet, except a <code>HID_IN</code> or <code>EMIT</code> event on a HID
          endpoint. That event carries a report of ≤64 bytes whole, however many packets it took. A
          longer report comes a packet at a time.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Device sends</th><th>Events</th></tr></thead>
            <tbody>
              <tr><td>a report it ends with a zero-length packet</td><td>one event carrying the report's bytes, b1 set: the PC's read ends only at the zero-length packet</td></tr>
              <tr><td>a zero-length packet alone, its answer to a poll it had nothing for</td><td>one event of no bytes, b1 set, in <code>HID_IN</code> as it came and in <code>EMIT</code> as the PC took it</td></tr>
              <tr><td>a zero-length packet whose poll went to a report from the box</td><td>its <code>HID_IN</code> event, and no <code>EMIT</code> event</td></tr>
              <tr><td>a zero-length packet answering a poll the PC missed: what the real device sent before it still waits for the PC</td><td>its <code>HID_IN</code> event, and no <code>EMIT</code> event</td></tr>
            </tbody>
          </table>
        </div>
        <pre class="diagram">{`  the device sends            HID_IN              the PC takes               EMIT

  [ 32 ] [ ZLP ]      -->  32 bytes, b1     [ 32 ] [ ZLP ]         -->  32 bytes, b1
  [ 32 ] [ 32 ]       -->  64 bytes         [ 32 ] [ 32 ]          -->  64 bytes
  [ ZLP ]             -->   0 bytes, b1     [ ZLP ]                -->   0 bytes, b1
  [ ZLP ]             -->   0 bytes, b1     a report of the box's  -->  its bytes (b1 if it ends in one)

  vendor endpoint: one event a packet, so [ 64 ] [ ZLP ] is 64 bytes, then 0 bytes with b1`}</pre>
        <div class="api-response-label">CONTROL EVENTS</div>
        <p>
          <code>CONTROL</code> carries one event per transaction, not per stage, raised when it ends:{' '}
          <code>bytes</code> is <code>[setup 8][data ...]</code> and <code>dir</code> is the data
          stage's direction.
        </p>
        <p>
          The event is the transaction as the game PC received it, the same on every control endpoint.
          Every request that reaches the{' '}
          <A href="/native/commands/rewrite#endpoint-0">rewrite table</A> raises one: on endpoint 0, the
          class and vendor requests and the standard requests the clone relays. A request served from
          the box's value cache raises one too.
        </p>
        <pre class="diagram">{`  bytes = A1 01 00 01 00 00 08 00   01 00 00 00 00 00 00 00
          '------ setup (8) ------'   '---- data stage -------'
          HID GET_REPORT(Input)       dir = 1 (IN), flags = 0 (completed OK)`}</pre>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Part</th><th>Carries</th></tr>
            </thead>
            <tbody>
              <tr><td>setup</td><td>The 8 setup bytes, from byte 0 of <code>bytes</code>.</td></tr>
              <tr><td>IN data</td><td>The reply the PC received: after a <code>REPLY_PATCH</code> or <code>REPLY_REPLACE</code> <A href="/native/commands/rewrite#actions">rule</A>, or an <code>ANSWER</code>'s payload.</td></tr>
              <tr><td>OUT data</td><td>The data stage the PC sent, before a <code>PATCH</code> or <code>REPLACE</code> rule rewrote it for the real device.</td></tr>
              <tr><td>b0-b1</td><td>The handshake the PC got, below.</td></tr>
            </tbody>
          </table>
        </div>
        <Anchor id="handshake" label="HANDSHAKE">
          <div class="table-scroll">
            <table class="api-params">
              <thead>
                <tr><th>Value</th><th>Handshake</th><th>When</th></tr>
              </thead>
              <tbody>
                <tr><td><code>0</code></td><td>OK</td><td>the transaction completed</td></tr>
                <tr><td><code>1</code></td><td>STALL</td><td>the real device STALLed it, or a <code>STALL</code> rule refused it</td></tr>
                <tr><td><code>2</code></td><td>NAK</td><td>the real device left it unanswered; it failed on the real device's bus; a <code>NAK</code> rule refused it; the PC abandoned it before the real device finished; a SET_INTERFACE on its interface, a configuration change or a suspend ended it; or the box had no room to pass a step of it on</td></tr>
              </tbody>
            </table>
          </div>
        </Anchor>
        <div class="api-response-label">EVENT TIMING</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Transaction</th><th>Event</th></tr>
            </thead>
            <tbody>
              <tr><td>one the PC abandoned</td><td>when the PC's next SETUP on that endpoint replaces it, or 250-300 ms after the PC stopped polling it, whichever comes first</td></tr>
              <tr><td>one ended by a SET_INTERFACE on its interface, a configuration change or a suspend</td><td>at once</td></tr>
              <tr><td>one with a step the box had no room to pass on</td><td>at once</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">NO EVENT</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Transaction</th><th>Why</th></tr>
            </thead>
            <tbody>
              <tr><td>a standard request the clone serves itself on endpoint 0: <code>GET_DESCRIPTOR</code> for what the box kept, <code>SET_ADDRESS</code>, <code>SET_CONFIGURATION</code> and the rest</td><td>it never reaches the rewrite table; a configuration or interface change still raises a <code>BUS</code> event</td></tr>
              <tr><td>one a bus reset cut short</td><td>it never completed</td></tr>
              <tr><td>one whose SETUP the box had no room to take</td><td>it never reached the relay: the game PC sees NAKs until it gives up</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">CLIP_XFER EVENTS</div>
        <p>
          <code>CLIP_XFER</code> carries one event per control transfer a{' '}
          <A href="/native/commands/clip#items">clip</A> sent to the real device, in{' '}
          <code>CONTROL</code>'s shape: <code>bytes</code> is <code>[setup 8][data]</code>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Part</th><th>Carries</th></tr>
            </thead>
            <tbody>
              <tr><td>setup</td><td>The 8 setup bytes, from byte 0 of <code>bytes</code>.</td></tr>
              <tr><td>data</td><td>The reply as <A href="/native/commands/transfer#transfer-resp"><code>TRANSFER_RESP</code></A> carries it: the IN data stage, or what the real device sent where the status stage was due. Empty on a host-to-device request with a data stage.</td></tr>
              <tr><td><code>flags</code></td><td>The <A href="/native/commands/transfer#status">status</A>, <code>0xFE</code> NO_ANSWER when no answer came in 4&nbsp;s.</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          Only a transfer the box sent raises an event. The rest are counted in{' '}
          <A href="/native/commands/requests#clip"><code>RESP(CLIP)</code></A>.
        </p>
        <Anchor id="bus-kinds" label="BUS EVENT KINDS">
          <p>
            <code>BUS</code> carries <code>[a][b]</code> in <code>bytes</code> with the kind in{' '}
            <code>flags</code>, and <code>true_len</code> is the operand count.
          </p>
          <p>
            The same events drive <A href="/native/commands/requests#health">HEALTH</A> bits and{' '}
            <A href="/native/commands/requests#stats">STATS</A> counters. Here they carry a timestamp
            and their place in the stream.
          </p>
          <div class="table-scroll">
            <table class="api-params">
              <thead>
                <tr><th>Kind</th><th>Meaning</th><th><code>a</code>, <code>b</code></th></tr>
              </thead>
              <tbody>
                <tr><td><code>0</code></td><td><code>RESET</code></td><td>-</td></tr>
                <tr><td><code>1</code></td><td><code>SUSPEND</code></td><td>-</td></tr>
                <tr><td><code>2</code></td><td><code>RESUME</code></td><td>-</td></tr>
                <tr><td><code>3</code></td><td><code>CONFIGURED</code></td><td>configuration index</td></tr>
                <tr><td><code>4</code></td><td><code>DECONFIGURED</code></td><td>-</td></tr>
                <tr><td><code>5</code></td><td><code>SET_INTERFACE</code></td><td>interface, alternate setting</td></tr>
                <tr><td><code>6</code></td><td><code>DEV_ATTACHED</code></td><td>-</td></tr>
                <tr><td><code>7</code></td><td><code>DEV_DETACHED</code></td><td>-</td></tr>
                <tr><td><code>8</code></td><td><code>CLONE_UP</code></td><td>-</td></tr>
                <tr><td><code>9</code></td><td><code>CLONE_DOWN</code></td><td>-</td></tr>
              </tbody>
            </table>
          </div>
        </Anchor>
        <p>
          The box suspends the real device on <code>SUSPEND</code> and resumes it on{' '}
          <code>RESUME</code>. A device the PC armed for remote wakeup wakes the PC through the clone.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <p>
          A 64-byte vendor interrupt report arriving IN on endpoint <code>3</code>, captured
          under a <code>snaplen = 16</code> entry (16 bytes present, so payload{' '}
          <code>LEN = 28</code>):
        </p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '16', name: 'TYPE' },
            { value: '3C', name: 'SEQ' },
            { value: '1C 00', name: 'LEN' },
            { value: '40 42 0F 00', name: 'ts_us' },
            { value: '00', name: 'clk' },
            { value: '06', name: 'class' },
            { value: '03 00', name: 'id' },
            { value: '01', name: 'dir' },
            { value: '00', name: 'flags' },
            { value: '40 00', name: 'true_len' },
            { value: '04 01 12 00 ... (16 bytes)', name: 'bytes: 16 of 64, so the rest was cut' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
        <p>
          A <code>SET_INTERFACE</code> bus event on interface 1, alternate setting 2 (two operand
          bytes, so payload <code>LEN = 14</code>):
        </p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '16', name: 'TYPE' },
            { value: '3D', name: 'SEQ' },
            { value: '0E 00', name: 'LEN' },
            { value: '41 42 0F 00', name: 'ts_us' },
            { value: '01', name: 'clk' },
            { value: '0A', name: 'class' },
            { value: '00 00', name: 'id' },
            { value: '00', name: 'dir' },
            { value: '05', name: 'flags' },
            { value: '02 00', name: 'true_len' },
            { value: '01', name: 'a=iface' },
            { value: '02', name: 'b=alt' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
        <p>
          A <code>SET_REPORT</code> on EP0 that a <code>STALL</code> rule refused:{' '}
          <code>flags = 0x81</code>, <code>RULE</code> with handshake <code>1</code> (STALL), and the
          two data bytes the PC sent (payload <code>LEN = 22</code>):
        </p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '16', name: 'TYPE' },
            { value: '3E', name: 'SEQ' },
            { value: '16 00', name: 'LEN' },
            { value: '42 42 0F 00', name: 'ts_us' },
            { value: '01', name: 'clk' },
            { value: '08', name: 'class' },
            { value: '00 00', name: 'id' },
            { value: '02', name: 'dir' },
            { value: '81', name: 'flags' },
            { value: '0A 00', name: 'true_len' },
            { value: '21 09 00 02 00 00 02 00', name: 'setup' },
            { value: '01 00', name: 'data' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
      </DocSection>

      <DocSection id="rules" title="Rules and taps" caption="Tap positions around the rewrite table">
        <p>
          Flags bit 7, <code>RULE</code>, marks a packet a{' '}
          <A href="/native/commands/rewrite">rewrite rule</A> acted on at the event's class:
          changed its bytes, dropped it, answered it or refused it. A <code>PASS</code>, or a{' '}
          <code>PATCH</code> that changed no byte, leaves the bit clear.
        </p>
        <pre class="diagram">{`  packet
     |
     +--> tap: HID_IN, HID_OUT, vendor OUT    the bytes as they arrived
     v
  [ rewrite table ]                           RULE set when the rule acts
     |
     +--> tap: vendor IN, EMIT                the bytes delivered
     v
  game PC or real device`}</pre>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Class</th><th>Bytes</th><th><code>RULE</code> set when</th></tr>
            </thead>
            <tbody>
              <tr><td><code>HID_IN</code></td><td>the native report as it arrived</td><td>a rule then changed or dropped it</td></tr>
              <tr><td><code>HID_OUT</code>, <code>VEND_INTR</code> / <code>VEND_BULK</code> OUT</td><td>what the PC sent</td><td>a rule then changed or dropped it on its way to the real device</td></tr>
              <tr><td><code>VEND_INTR</code> / <code>VEND_BULK</code> IN</td><td>what the PC receives</td><td>a rule changed it; a packet a rule drops raises no event</td></tr>
              <tr><td><code>EMIT</code></td><td>the emitted report</td><td>a rule changed the report, or a report merged into it. Never on a vendor endpoint, whose rules act at <code>VEND_INTR</code> and <code>VEND_BULK</code>. A dropped report raises no event</td></tr>
              <tr><td><code>CONTROL</code></td><td>the transaction the PC received, on every control endpoint</td><td>a rule rewrote its data, answered it or refused it</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          <code>CLIP_XFER</code> carries a transfer status in its flags byte and never{' '}
          <code>RULE</code>: a clip's transfer runs past every rule.
        </p>
      </DocSection>

      <DocSection id="delivery" title="Delivery" caption="Best-effort, ranked, and counted per entry">
        <p>
          Events drain through strict-priority queues.
        </p>
        <pre class="diagram">{`  BTN KEY MEDIA AXIS BUS
  PAD_BTN PAD_AXIS
  PAD_MOTION PAD_TOUCH
  PAD_OUT KEY_LIGHT         -->  [ queue 0 ]  --+
  HID_IN HID_OUT                                |
  VEND_INTR EMIT            -->  [ queue 1 ]  --+--->  control link, 6 Mbaud
  CONTROL CLIP_XFER         -->  [ queue 2 ]  --+
  VEND_BULK                 -->  [ queue 3 ]  --+

  strict priority: each queue drains fully before the next`}</pre>
        <p>
          Under a busy mouse, bulk can go undrained indefinitely: the control link can't carry bulk
          plus input.
        </p>
        <p>
          Under back-pressure the box drops events, so the stream never delays reports to the game
          PC. Every drop is counted{' '}
          <em>per entry</em> in{' '}
          <A href="/native/commands/requests#catch"><code>RESP(CATCH)</code></A>.
        </p>
      </DocSection>
    </>
  );
};

export default Catch;
