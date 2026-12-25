import type { Component } from 'solid-js';
import { A } from '@solidjs/router';
import { PageHeader } from '../../../shell/PageHeader';
import { DocSection } from '../../../shell/DocSection';
import { ByteStrip } from '../../../shell/ByteStrip';
import { Anchor } from '../../../shell/Anchor';

const Option: Component = () => {
  return (
    <>
      <PageHeader>
        <p>
          One command (opcode <code>0x11</code>) sets every box-level toggle. An <code>id</code> byte
          picks the option, and the rest is its value. All persist in NVS, restore at boot, and are{' '}
          <A href="/native/injection#fire-and-forget">fire-and-forget</A>. An unknown id is ignored.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Option</th><th><code>id</code></th><th>Does</th><th>Factory default</th></tr>
            </thead>
            <tbody>
              <tr>
                <td><A href="/native/commands/option#imperfect"><code>IMPERFECT</code></A></td>
                <td><code>0</code></td>
                <td>Clone a device the box can't clone faithfully, and admit the advanced control layer</td>
                <td>off</td>
              </tr>
              <tr>
                <td><A href="/native/commands/option#move-ride"><code>MOVE_RIDE</code></A></td>
                <td><code>1</code></td>
                <td>Inject motion only on a native motion report</td>
                <td>off</td>
              </tr>
              <tr>
                <td><A href="/native/commands/option#emit"><code>EMIT</code></A></td>
                <td><code>2</code></td>
                <td>Injection pace and wire rate</td>
                <td>learnt, no forced rate</td>
              </tr>
              <tr>
                <td><A href="/native/commands/option#name"><code>NAME</code></A></td>
                <td><code>3</code></td>
                <td>Human-readable box name</td>
                <td>Medius-XXXX</td>
              </tr>
              <tr>
                <td><A href="/native/commands/option#bearing"><code>BEARING</code></A></td>
                <td><code>4</code></td>
                <td>What with and against are measured against</td>
                <td>20 ms, per axis</td>
              </tr>
              <tr>
                <td><A href="/native/commands/option#render"><code>RENDER</code></A></td>
                <td><code>5</code></td>
                <td>Motion rendering texture</td>
                <td>de-spiked, injected only</td>
              </tr>
              <tr>
                <td><A href="/native/commands/option#spread"><code>SPREAD</code></A></td>
                <td><code>6</code></td>
                <td>Injected motion spread over time</td>
                <td>one command interval</td>
              </tr>
              <tr>
                <td><A href="/native/commands/option#exact-poll"><code>EXACT_POLL</code></A></td>
                <td><code>7</code></td>
                <td>How the box polls the real device</td>
                <td>on</td>
              </tr>
            </tbody>
          </table>
        </div>
      </PageHeader>

      <DocSection id="option" title="OPTION" caption="One generic, persistent option">
        <p>
          <code>OPTION</code> carries an <code>id</code> byte then an id-specific value.{' '}
          <A href="/native/frame#opcodes">Opcode</A>{' '}
          <code>0x11</code>.
        </p>
        <pre class="api-signature">OPTION  0x11  ·  payload 1 + value bytes</pre>
        <p><span class="api-badge api-badge--executed">Fire-and-forget</span></p>
        <div class="api-response-label">PAYLOAD</div>
        <div class="table-scroll">
          <table class="byte-table">
            <thead>
              <tr><th>Offset</th><th>Field</th><th>Type</th><th>Notes</th></tr>
            </thead>
            <tbody>
              <tr><td>0</td><td><code>id</code></td><td><code>u8</code></td><td>option</td></tr>
              <tr><td>1..</td><td><code>value</code></td><td><code>varies</code></td><td>id-specific, delimited by the frame <code>LEN</code></td></tr>
            </tbody>
          </table>
        </div>
        <p>
          No reply. Read any value back with{' '}
          <A href="/native/commands/requests#options"><code>QUERY(OPTIONS, id)</code></A>.
        </p>
      </DocSection>

      <DocSection id="imperfect" title="IMPERFECT" caption="Clone anyway, and admit the advanced control layer">
        <pre class="api-signature">id 0  ·  [allow u8]</pre>
        <div class="api-response-label">ALLOW</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Value</th><th>Effect</th></tr></thead>
            <tbody>
              <tr><td><code>0</code></td><td>Faithful-only: refuse a device the box can't clone faithfully <em>(default)</em></td></tr>
              <tr><td><code>1</code></td><td>Clone the device anyway (every interface the box can serve byte-faithful), and admit the gated commands below</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">GATES</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Item</th><th>Opt-in off</th></tr>
            </thead>
            <tbody>
              <tr><td>a device the box can't clone faithfully</td><td>Refused: no clone appears.</td></tr>
              <tr><td>a forced rate, <A href="/native/commands/option#emit"><code>EMIT</code></A>'s <code>force_hz</code></td><td>Not applied.</td></tr>
              <tr><td><A href="/native/commands/rewrite#rewrite"><code>REWRITE</code></A></td><td>Discarded, except the whole-table clear. Turning the opt-in off clears the table.</td></tr>
              <tr><td><A href="/native/commands/patch#patch"><code>PATCH</code></A></td><td>Stored, not served. <code>APPLY</code> is ignored. Turning the opt-in off presents a patched clone again without its set.</td></tr>
              <tr><td><A href="/native/commands/transfer#transfer"><code>TRANSFER</code></A></td><td>Replied with status <code>0xFC</code>.</td></tr>
              <tr><td><A href="/native/commands/raw#raw"><code>RAW</code></A>, and a clip's raw and transfer items</td><td>Discarded. Turning the opt-in off drops queued clip transfers.</td></tr>
              <tr><td>a <A href="/native/commands/clip#packet-triggers">clip packet trigger</A> that consumes</td><td>Refused. Turning the opt-in off removes the ones the box holds.</td></tr>
            </tbody>
          </table>
        </div>
        <Anchor id="audio" label="AUDIO AND VIDEO">
          <div class="table-scroll">
            <table class="api-params">
              <thead>
                <tr><th>Isochronous endpoints</th><th>Opt-in off</th><th>Opt-in on</th></tr>
              </thead>
              <tbody>
                <tr><td>≤2 of them IN, with packets of ≤416 bytes, in and out together. Some larger ones fit too, such as a DualSense's (196 in, 392 out)</td><td>Cloned, every packet relayed.</td><td>The same.</td></tr>
                <tr><td>&gt;2 of them IN, packets too large for the box (a webcam's), or &gt;6 isochronous and other IN endpoints live at once</td><td>Refused.</td><td>Cloned, with all the audio and video silent.</td></tr>
                <tr><td>One numbered ≥7</td><td>Refused.</td><td>Cloned, with that endpoint silent.</td></tr>
              </tbody>
            </table>
          </div>
        </Anchor>
        <div class="callout callout--info">
          <p>
            A device the box can't clone faithfully has any of these: &gt;4 IN endpoints live at once;
            &gt;6 HID interfaces; configurations the box did not capture; a vendor bulk endpoint; audio
            that doesn't fit; a setting carrying more endpoint descriptors than it declares (what fits is
            cloned, the rest left undriven); a report descriptor truncated or never captured.
          </p>
          <p>
            A device with any other endpoint numbered ≥7, or &gt;64 bytes wide, is never cloned.
          </p>
          <p>
            The{' '}
            <a href="https://www.espressif.com/en/products/socs" target="_blank" rel="noreferrer">ESP32</a>-S3
            has four transmit FIFOs for IN endpoints other than endpoint 0. Those endpoints can be
            numbered up to 6, and a control endpoint above 0 counts as one.
          </p>
          <p>
            With more live at once, the endpoints the box binds as mouse, keyboard and media keep a FIFO
            each. The rest share the remaining FIFOs, so a report on a shared one can go ≥1 poll late
            while every shared FIFO is in use.
          </p>
          <p>
            If a device the box can't clone faithfully is attached, or a forced rate is pending,
            changing this option reboots the device chip to re-clone. Otherwise, the clone is presented
            again when the change alters the <A href="/native/commands/patch#presentation">patch set</A>{' '}
            it serves.
          </p>
        </div>
        <p>
          Read{' '}
          <A href="/native/commands/requests#options"><code>QUERY(OPTIONS, 0)</code></A> (opt-in plus
          the over-capacity and imperfect-clone flags) · Library{' '}
          <A href="/library/options#allow-imperfect-clones"><code>allow_imperfect_clones</code></A>.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <p>Opt in (<code>allow = 1</code>):</p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '11', name: 'TYPE' },
            { value: '00', name: 'SEQ' },
            { value: '02 00', name: 'LEN' },
            { value: '00', name: 'id' },
            { value: '01', name: 'allow' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
      </DocSection>

      <DocSection id="move-ride" title="MOVE_RIDE" caption="Inject motion only on a native motion report">
        <pre class="api-signature">id 1  ·  [timeout u16 LE] ms</pre>
        <div class="api-response-label">TIMEOUT</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Value</th><th>Effect</th></tr></thead>
            <tbody>
              <tr><td><code>0</code></td><td>Off: injected motion is emitted on native reports and the box's reports alike <em>(default)</em></td></tr>
              <tr><td><code>N</code> ms</td><td>Injected cursor and wheel motion rides only a native motion report seen within <code>N</code> ms. No synthetic motion frame. Motion left unridden is dropped (never dumped on the next move)</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          Injected motion keeps native report density.
        </p>
        <div class="callout callout--warning">
          <p>
            While on, pure idle injection (moving the cursor while the real device is still) stops
            working: motion waits for a native motion report and is dropped if none comes.
          </p>
          <p>
            Button, key, media and game pad injection are unaffected. A move can opt out per command with
            the <A href="/native/commands/move#flags"><code>MOVE</code> flags</A>.
          </p>
          <p>
            Changing the value drops any motion held for a ride and clears the standing{' '}
            <A href="/native/commands/lock#bearing">bearing</A>. Every{' '}
            <code>with</code> / <code>against</code> scale stops applying at that instant.
          </p>
        </div>
        <p>
          Read{' '}
          <A href="/native/commands/requests#options"><code>QUERY(OPTIONS, 1)</code></A> · Library{' '}
          <A href="/library/options#set-movement-riding"><code>set_movement_riding</code></A>.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <p>Turn it on with a 20 ms window (<code>timeout = 0x0014</code>):</p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '11', name: 'TYPE' },
            { value: '00', name: 'SEQ' },
            { value: '03 00', name: 'LEN' },
            { value: '01', name: 'id' },
            { value: '14 00', name: 'timeout' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
      </DocSection>

      <DocSection id="emit" title="EMIT" caption="Injection pace and wire rate">
        <pre class="api-signature">id 2  ·  [mode u8][rate_hz u16 LE][force_hz u16 LE]</pre>
        <p>
          Every <code>OPTION(EMIT)</code> writes all three fields. Resend the ones to keep.
        </p>
        <div class="api-response-label">MODE</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Value</th><th>Name</th><th><code>rate_hz</code></th><th>Emit paced to</th></tr></thead>
            <tbody>
              <tr><td><code>0</code></td><td>Learnt <em>(default)</em></td><td>n/a</td><td>The measured native report rate</td></tr>
              <tr><td><code>1</code></td><td>Interval</td><td>n/a</td><td>The cloned mouse's declared poll rate (its <code>bInterval</code>)</td></tr>
              <tr><td><code>2</code></td><td>Fixed</td><td>target Hz</td><td><code>rate_hz</code>, snapped to <code>1000/n</code></td></tr>
            </tbody>
          </table>
        </div>
        <div class="callout callout--info">
          <p>
            Fixed snaps to <code>1000/n</code> Hz and caps at 1 kHz, so 1000, 500, 333 and 250 are exact
            (<code>0</code> means 1000).
          </p>
          <p>The pace is a ceiling. The box emits only while injection is pending.</p>
        </div>
        <div class="api-response-label">FORCE_HZ</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Value</th><th>Effect</th></tr></thead>
            <tbody>
              <tr><td><code>0</code> <em>(default)</em></td><td>Serves the captured descriptor and polls the real device at the interval it declared</td></tr>
              <tr><td>target Hz</td><td>Writes a power-of-two <code>bInterval</code> onto every HID interrupt-IN endpoint of the served descriptor: 1000/<code>force_hz</code> ms rounded to the nearest millisecond, then down to a power of two (600 Hz gives 500 Hz). Polls the real device at that same interval</td></tr>
            </tbody>
          </table>
        </div>
        <div class="callout callout--warning">
          <p>
            A forced rate applies only with{' '}
            <A href="/native/commands/option#imperfect"><code>IMPERFECT</code></A> on, because the
            descriptor stops matching the real device. Changing the resolved interval re-clones the
            box: the device chip reboots, and queries time out for a few seconds.
          </p>
          <p>
            Vendor interfaces, interrupt-OUT and isochronous endpoints keep the captured value. A
            low-speed clone cannot express an interval &lt;10 ms, and only powers of two are offered.
            Its floor is therefore <code>bInterval</code> 16, and any request &gt;62 Hz resolves to
            62.
          </p>
        </div>
        <p>
          An unknown <code>mode</code> discards the <strong>whole</strong> command,{' '}
          <code>force_hz</code> included, with no reply.
        </p>
        <p>
          Read{' '}
          <A href="/native/commands/requests#options"><code>QUERY(OPTIONS, 2)</code></A> (the stored
          fields, the rate in effect, and what the clone advertises) · Library{' '}
          <A href="/library/options#set-emit-pace"><code>set_emit_pace</code></A>.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <p>
          A fixed 1 kHz ceiling with the wire rate forced to 1 kHz (<code>mode = 2</code>,{' '}
          <code>rate_hz = 0x03E8</code>, <code>force_hz = 0x03E8</code>):
        </p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '11', name: 'TYPE' },
            { value: '00', name: 'SEQ' },
            { value: '06 00', name: 'LEN' },
            { value: '02', name: 'id' },
            { value: '02', name: 'mode' },
            { value: 'E8 03', name: 'rate_hz' },
            { value: 'E8 03', name: 'force_hz' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
      </DocSection>

      <DocSection id="name" title="NAME" caption="Human-readable box name">
        <pre class="api-signature">id 3  ·  [name ascii 1..32]  (0 bytes = clear)</pre>
        <div class="api-response-label">VALUE</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Bytes</th><th>Effect</th></tr></thead>
            <tbody>
              <tr><td><code>1..32</code> printable ASCII</td><td>Sets the name to those bytes.</td></tr>
              <tr><td><code>0</code> (the <code>id</code> alone)</td><td>Clears the name, reverting to the MAC-derived <code>Medius-XXXX</code> default.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="callout callout--info">
          <p>
            The name pairs with the box{' '}
            <A href="/native/commands/requests#version">MAC</A> and persists in NVS with no reboot.
            Read it as the ASCII tail of <A href="/native/commands/requests#version"><code>RESP(VERSION)</code></A>{' '}
            after the MAC, not through{' '}
            <A href="/native/commands/requests#options"><code>QUERY(OPTIONS)</code></A>.
          </p>
        </div>
        <p>
          Read it back on{' '}
          <A href="/native/commands/requests#version"><code>RESP(VERSION)</code></A> · Library{' '}
          <A href="/library/options#set-name"><code>set_name</code></A>.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <p>Name the box "Loki" (<code>id = 3</code>, ascii <code>4C 6F 6B 69</code>):</p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '11', name: 'TYPE' },
            { value: '00', name: 'SEQ' },
            { value: '05 00', name: 'LEN' },
            { value: '03', name: 'id' },
            { value: '4C 6F 6B 69', name: 'name ascii' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
      </DocSection>
      <DocSection id="bearing" title="BEARING" caption="What with and against are measured against">
        <pre class="api-signature">id 4  ·  [window u16 LE] ms  [mode u8]</pre>
        <div class="api-response-label">WINDOW</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Value</th><th>Effect</th></tr></thead>
            <tbody>
              <tr><td><code>0</code></td><td>No bearing is ever held, so <code>with</code> and <code>against</code> are inert whatever their scale</td></tr>
              <tr><td><code>N</code> ms</td><td>An axis keeps the direction of its last injected delta for <code>N</code> ms <em>(default 20)</em></td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">MODE</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Value</th><th><A href="/native/commands/lock#geometry">Geometry</A></th></tr></thead>
            <tbody>
              <tr><td><code>0</code></td><td>Per axis <em>(default)</em></td></tr>
              <tr><td><code>1</code></td><td>Vector</td></tr>
              <tr><td><code>2</code> or above</td><td>Unknown: the whole command is dropped, window included, with no reply</td></tr>
            </tbody>
          </table>
        </div>
        <div class="callout callout--warning">
          <p>
            A write that changes either field drops the standing{' '}
            <A href="/native/commands/lock#bearing">bearing</A> and the banked{' '}
            <A href="/native/commands/lock#scale">carry</A> on every mouse interface. With a{' '}
            <code>with</code> / <code>against</code> scale live, the drop is a visible step in the
            emitted motion. Set the geometry before the scales, not between reports.
          </p>
        </div>
        <p>
          A <A href="/native/commands/lock#pad-bearing">game pad's bearing</A> comes from the values{' '}
          <A href="/native/commands/move#pad-values"><code>MOVE</code></A> set, and a write here keeps
          it.
        </p>
        <p>
          Read{' '}
          <A href="/native/commands/requests#options"><code>QUERY(OPTIONS, 4)</code></A> · Library{' '}
          <A href="/library/options#set-bearing"><code>set_bearing</code></A>.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <p>A 20 ms window in vector mode (<code>window = 0x0014</code>, <code>mode = 1</code>):</p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '11', name: 'TYPE' },
            { value: '00', name: 'SEQ' },
            { value: '04 00', name: 'LEN' },
            { value: '04', name: 'id' },
            { value: '14 00', name: 'window' },
            { value: '01', name: 'mode' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
      </DocSection>
      <DocSection id="render" title="RENDER" caption="Motion rendering texture">
        <pre class="api-signature">id 5  ·  [mode u8][full u8]</pre>
        <p>
          Every <code>OPTION(RENDER)</code> writes both fields. Resend the one to keep.
        </p>
        <div class="api-response-label">MODE</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Value</th><th>Name</th><th>Effect</th></tr></thead>
            <tbody>
              <tr><td><code>0</code></td><td>Off</td><td>Renderer off. The box emits the paced fill.</td></tr>
              <tr><td><code>1</code></td><td>Stock</td><td>The model's bit-exact triangular smoother. Its first report carries twice the steady delta.</td></tr>
              <tr><td><code>2</code></td><td>De-spiked <em>(default)</em></td><td>The same smoother, ramping up to the steady delta over 8 ms from the first report.</td></tr>
              <tr><td><code>3</code></td><td>Unsmoothed</td><td>No smoother. The model receives the raw injection.</td></tr>
            </tbody>
          </table>
        </div>
        <pre class="diagram">{`one injected correction, drained over ~12 ms  (| = a report, . = an idle ms)

  mode = 0     | | | | | | | | | | | |      even fill at the paced rate
  mode > 0     | | . | . . | | . | . |      the native on/off texture`}</pre>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Aspect</th><th><code>mode = 0</code></th><th><code>mode &gt; 0</code></th></tr></thead>
            <tbody>
              <tr><td>Per-report delta</td><td>The accumulator, split to fit the field</td><td>Shaped by the model, summing to the same total</td></tr>
              <tr><td>Model</td><td>None</td><td><a href="https://github.com/optima-manent/ABCurves" target="_blank" rel="noreferrer">ABCurves</a> (MIT), fit live per device</td></tr>
              <tr><td>Before a profile arms</td><td>Emits at once</td><td>Emits the paced fill, then switches over</td></tr>
            </tbody>
          </table>
        </div>
        <Anchor id="full" label="FULL">
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Value</th><th>Effect</th></tr></thead>
              <tbody>
                <tr><td><code>0</code> <em>(default)</em></td><td>Renders injected motion only. Native cursor delta is relayed byte for byte.</td></tr>
                <tr><td><code>1</code></td><td>Renders both: native cursor delta is taken out of the relayed report and joins injection as one stream through the model.</td></tr>
              </tbody>
            </table>
          </div>
        </Anchor>
        <div class="callout callout--warning">
          <p>
            Rendering adds the smoother's group delay: 4 ms at <code>mode = 1</code>, 2.7 ms at{' '}
            <code>mode = 2</code>, none at <code>mode = 3</code>. With <code>full</code> at <code>1</code>,
            native motion gets that delay plus 1 ms.
          </p>
          <p>
            Per axis, a rendered report carries at most what the clone's cursor field holds (a bound
            never &lt;127 counts). The model carries anything past that as debt into later reports.
          </p>
        </div>
        <div class="callout callout--info">
          <p>
            The <A href="/native/commands/option#emit">pace</A> caps the rendered rate. The model's
            debt carries what the cap coalesces. Buttons, the wheel and every other field are relayed
            at native timing in both modes: the model renders cursor motion only.
          </p>
          <p>
            A <A href="/native/commands/move"><code>MOVE</code></A> carrying any flag takes the plain
            paced path instead: <code>NOW</code>, <code>FLUSH</code> and <code>DISCARD</code> each fix
            exact timing, which the renderer otherwise sets.{' '}
            <A href="/native/commands/clip">Clip</A> cursor motion renders like a <code>MOVE</code>{' '}
            with no flag.
          </p>
          <p>
            Under <code>full</code>, the rendered stream ignores{' '}
            <A href="/native/commands/option#move-ride"><code>MOVE_RIDE</code></A>. Riding would hold
            native motion and drop what it never rides out. A clip's stream ignores it too.
          </p>
          <p>
            The profile is built from native reports and never persisted. Every boot starts without
            one, and the profile arms from a window of native motion. <code>full</code> renders nothing
            while <code>mode</code> is <code>0</code>, with no model in the path.
          </p>
        </div>
        <p>
          A <code>mode</code> above 3 or a <code>full</code> above 1 discards the{' '}
          <strong>whole</strong> command, with no reply.
        </p>
        <p>
          Read{' '}
          <A href="/native/commands/requests#options"><code>QUERY(OPTIONS, 5)</code></A> (both stored
          fields, and whether a profile has armed) · Library{' '}
          <A href="/library/options#set-render"><code>set_render</code></A>.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <p>
          De-spiked, rendering native motion too (<code>mode = 2</code>,{' '}
          <code>full = 1</code>):
        </p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '11', name: 'TYPE' },
            { value: '00', name: 'SEQ' },
            { value: '03 00', name: 'LEN' },
            { value: '05', name: 'id' },
            { value: '02', name: 'mode' },
            { value: '01', name: 'full' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
      </DocSection>
      <DocSection id="spread" title="SPREAD" caption="Injected motion spread over time">
        <pre class="api-signature">id 6  ·  [percent u16 LE]</pre>
        <p>
          A host loop slower than the native report rate sends deltas worth several native reports.
          The percent is the share of the command interval over which the box releases each delta.
        </p>
        <div class="api-response-label">PERCENT</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Value</th><th>Effect</th></tr></thead>
            <tbody>
              <tr><td><code>0</code></td><td>The whole delta is emitted on the next report.</td></tr>
              <tr><td><code>1..99</code></td><td>Released across that share of the interval, with the rounding remainder at the end of the share.</td></tr>
              <tr><td><code>100</code> <em>(default)</em></td><td>Released evenly across one whole command interval.</td></tr>
              <tr><td><code>101..65535</code></td><td>Released over longer than the interval. Each command arrives on a remainder, so the box carries a standing backlog.</td></tr>
            </tbody>
          </table>
        </div>
        <pre class="diagram">{`a 250 Hz host on a 1000 Hz native rate: one MOVE of 8 every 4 ms, 12 ms of wire

  ms             0  1  2  3  4  5  6  7  8  9 10 11
  percent = 0    8  .  .  .  8  .  .  .  8  .  .  .    one report per command, 4× the delta
  percent = 100  2  2  2  2  2  2  2  2  2  2  2  2    a report every ms at the native magnitude`}</pre>
        <p>
          The box learns the interval as the most common gap between{' '}
          <A href="/native/commands/move"><code>MOVE</code></A> arrivals. A burst doesn't move it, a
          rate change is followed, and nothing is spread until the box has one.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Program sends</th><th>Interval</th><th>With <code>percent = 100</code></th></tr></thead>
            <tbody>
              <tr><td>125 a second</td><td>8 ms</td><td>Spread. The motion arrives up to 8 ms later than with a percent of <code>0</code>.</td></tr>
              <tr><td>30 a second</td><td>33 ms</td><td>Spread. The motion arrives up to 33 ms later, unless the <code>MOVE</code> carries <A href="/native/commands/move#flags"><code>NOW</code></A> or the percent is <code>0</code>.</td></tr>
              <tr><td>25 a second or fewer</td><td>past the longest the box learns, 39.75 ms</td><td>Not spread. Each change is emitted whole on the next report.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Aspect</th><th><code>percent = 0</code></th><th><code>percent = 100</code></th></tr></thead>
            <tbody>
              <tr><td>Delivered total</td><td>Exact</td><td>Exact</td></tr>
              <tr><td>Added latency</td><td>None</td><td>Half the interval on average (~4 ms at 125 Hz)</td></tr>
              <tr><td>Reports per command</td><td>One</td><td>Up to one per report the box emits in the interval, and never more than the delta's count</td></tr>
              <tr><td>Wheel motion</td><td>Not spread</td><td>Not spread: a detent is one unit</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          A loop at the native report rate keeps each command whole. The command waits in a short
          queue and is emitted alone on one report, no later than the first report after its interval
          ends. A delta smaller than its interval's report count can't be split one count per report.
          It is emitted once, part way through.
        </p>
        <div class="api-response-label">GAME PADS</div>
        <p>
          A <A href="/native/commands/move#pad-values"><code>MOVE</code> to a pad control</A> is
          spread too. The control goes in a straight line from what the pad last showed, and ends on
          the exact value.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Case</th><th>Behaviour</th></tr></thead>
            <tbody>
              <tr><td>interval</td><td>Learnt separately for each <A href="/native/commands/move"><code>motion</code></A>, so a trigger set 30 times a second doesn't slow a stick set 125 times a second. Learning takes 16 commands. Until then each value is emitted whole.</td></tr>
              <tr><td>a pad that reports on change</td><td>The box skips a step of &lt;64 units, except the last, and a step too small to change the pad's report.</td></tr>
              <tr><td>a finger</td><td>Spread only while it's down.</td></tr>
              <tr><td><A href="/native/commands/option#render"><code>RENDER</code></A></td><td>Never applies to a pad.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="callout callout--info">
          <p>
            A mouse <A href="/native/commands/move"><code>MOVE</code></A> carrying any flag is not
            spread: <code>NOW</code>, <code>FLUSH</code> and <code>DISCARD</code> each fix exact
            timing. <code>FLUSH</code> and <code>DISCARD</code> also act on any still-waiting part of
            an earlier delta, so they mean the same at any percent.
          </p>
          <p>
            A pad <code>MOVE</code> carrying <code>NOW</code> is not spread, nor is anything a{' '}
            <A href="/native/commands/clip">clip</A> plays or an{' '}
            <A href="/native/commands/output"><code>OUTPUT</code></A> sets.
          </p>
          <p>
            <code>SPREAD</code> and <A href="/native/commands/option#render"><code>RENDER</code></A>{' '}
            compose independently. Under <code>full</code> rendering, only injected motion is spread.
            Native motion already arrives at the native report rate.
          </p>
        </div>
        <p>
          Read{' '}
          <A href="/native/commands/requests#options"><code>QUERY(OPTIONS, 6)</code></A> (the percent,
          and the interval in effect for the cursor) · Library{' '}
          <A href="/library/options#set-spread"><code>set_spread</code></A>.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <p>One whole command interval (<code>percent = 0x0064</code>):</p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '11', name: 'TYPE' },
            { value: '00', name: 'SEQ' },
            { value: '03 00', name: 'LEN' },
            { value: '06', name: 'id' },
            { value: '64 00', name: 'percent' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
      </DocSection>

      <DocSection id="exact-poll" title="EXACT_POLL" caption="How the box polls the real device">
        <pre class="api-signature">id 7  ·  [on u8]</pre>
        <div class="api-response-label">ON</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Value</th><th>Effect</th></tr></thead>
            <tbody>
              <tr><td><code>0</code></td><td>The box polls the real device every frame without waiting for the PC, on fixed 1 ms frames. A device's audio loses or repeats a packet each time those frames drift 1 ms against the PC's (every 50 s at 20 ppm).</td></tr>
              <tr><td><code>1</code> <em>(default)</em></td><td>The box polls the real device in step with the PC's reads.</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          The change applies at once, with no reboot. Turn it off if clicks arrive late.
        </p>
        <p>
          Read{' '}
          <A href="/native/commands/requests#options"><code>QUERY(OPTIONS, 7)</code></A> · Library{' '}
          <A href="/library/options#set-exact-polling"><code>set_exact_polling</code></A>.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <p>Off (<code>on = 0</code>):</p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '11', name: 'TYPE' },
            { value: '00', name: 'SEQ' },
            { value: '02 00', name: 'LEN' },
            { value: '07', name: 'id' },
            { value: '00', name: 'on' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
      </DocSection>


    </>
  );
};

export default Option;
