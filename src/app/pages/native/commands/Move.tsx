import type { Component } from 'solid-js';
import { A } from '@solidjs/router';
import { PageHeader } from '../../../shell/PageHeader';
import { DocSection } from '../../../shell/DocSection';
import { ByteStrip } from '../../../shell/ByteStrip';

const Move: Component = () => {
  return (
    <>
      <PageHeader>
        <p>
          <A href="/native/commands/move#move"><code>MOVE</code></A> moves one control, picked by a{' '}
          <code>motion</code> byte. A mouse axis moves by a delta. A{' '}
          <A href="/native/gamepads">game pad</A> control moves to a value, which stays until the
          next <code>MOVE</code> for it.{' '}
          <A href="/native/injection#fire-and-forget">Fire-and-forget</A>.
        </p>
        <p>
          The momentary inputs (buttons, keys, media, a finger down or up) use{' '}
          <A href="/native/commands/inject#inject"><code>INJECT</code></A>, and a pad's motors and
          lights use <A href="/native/commands/output#output"><code>OUTPUT</code></A>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th><code>motion</code></th><th>Control</th><th>Moves</th><th>Carries</th><th>Payload</th></tr></thead>
            <tbody>
              <tr><td><code>0</code></td><td><A href="/native/commands/move#move">cursor</A> (X, Y)</td><td>by a delta</td><td><code>dx</code>, <code>dy</code> (i16)</td><td>6 bytes</td></tr>
              <tr><td><code>1</code></td><td><A href="/native/commands/move#wheel">wheel</A></td><td>by a delta</td><td><code>dz</code> (i16)</td><td>4 bytes</td></tr>
              <tr><td><code>2</code></td><td><A href="/native/commands/move#pan">pan</A> (AC Pan)</td><td>by a delta</td><td><code>dpan</code> (i16)</td><td>4 bytes</td></tr>
              <tr><td><code>3</code></td><td><A href="/native/commands/move#stick">left stick</A></td><td>to a value</td><td><code>x</code>, <code>y</code> (i32)</td><td>10 bytes</td></tr>
              <tr><td><code>4</code></td><td><A href="/native/commands/move#stick">right stick</A></td><td>to a value</td><td><code>x</code>, <code>y</code> (i32)</td><td>10 bytes</td></tr>
              <tr><td><code>5</code></td><td><A href="/native/commands/move#trigger">left trigger</A></td><td>to a value</td><td><code>v</code> (i32)</td><td>6 bytes</td></tr>
              <tr><td><code>6</code></td><td><A href="/native/commands/move#trigger">right trigger</A></td><td>to a value</td><td><code>v</code> (i32)</td><td>6 bytes</td></tr>
              <tr><td><code>7</code></td><td><A href="/native/commands/move#gyro">gyro</A></td><td>to a value</td><td><code>x</code>, <code>y</code>, <code>z</code> (i32)</td><td>14 bytes</td></tr>
              <tr><td><code>8</code></td><td><A href="/native/commands/move#accel">accelerometer</A></td><td>to a value</td><td><code>x</code>, <code>y</code>, <code>z</code> (i32)</td><td>14 bytes</td></tr>
              <tr><td><code>9</code></td><td><A href="/native/commands/move#finger">first finger</A></td><td>to a position</td><td><code>x</code>, <code>y</code> (u16)</td><td>6 bytes</td></tr>
              <tr><td><code>10</code></td><td><A href="/native/commands/move#finger">second finger</A></td><td>to a position</td><td><code>x</code>, <code>y</code> (u16)</td><td>6 bytes</td></tr>
            </tbody>
          </table>
        </div>
      </PageHeader>

      <DocSection id="move" title="MOVE" caption="Cursor motion">
        <p>
          With <code>motion = 0</code>, <code>MOVE</code> shifts the cursor by a relative amount,
          not to a screen position. It adds to native motion, so the emitted report carries both.{' '}
          <A href="/native/frame#opcodes">Opcode</A> <code>0x01</code>.
        </p>
        <pre class="api-signature">MOVE  0x01  ·  cursor payload 6 bytes</pre>
        <p><span class="api-badge api-badge--executed">Fire-and-forget</span></p>
        <div class="api-response-label">PAYLOAD (cursor, motion = 0)</div>
        <div class="table-scroll">
          <table class="byte-table">
            <thead>
              <tr><th>Offset</th><th>Field</th><th>Type</th><th>Notes</th></tr>
            </thead>
            <tbody>
              <tr><td>0</td><td><code>motion</code></td><td><code>u8</code></td><td><code>0</code> = cursor</td></tr>
              <tr><td>1</td><td><code>dx</code></td><td><code>i16</code></td><td>horizontal step; +x = right, little-endian</td></tr>
              <tr><td>3</td><td><code>dy</code></td><td><code>i16</code></td><td>vertical step; +y = down, little-endian</td></tr>
              <tr><td>5</td><td><code>flags</code></td><td><code>u8</code></td><td><A href="/native/commands/move#flags">riding</A> override, <code>0</code> for a plain move</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">GUARANTEES</div>
        <pre class="diagram">{`exact   net move = the sum of every delta sent
range   full i16 per axis, no clamp
signs   +x right, +y down (screen-style), +z wheel up
paced   a large move drains across frames; nothing is dropped`}</pre>
        <p>
          The box carries any remainder in its{' '}
          <A href="/native/injection#state">accumulator</A>.{' '}
          <A href="/native/commands/admin#reset"><code>RESET</code></A> zeroes it. Library binding:{' '}
          <A href="/library/move#move-rel"><code>move_rel</code></A>.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <p>Cursor <code>dx = 100</code>, <code>dy = 0</code> (<code>motion = 0</code>):</p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '01', name: 'TYPE' },
            { value: '00', name: 'SEQ' },
            { value: '06 00', name: 'LEN' },
            { value: '00', name: 'motion' },
            { value: '64 00', name: 'dx' },
            { value: '00 00', name: 'dy' },
            { value: '00', name: 'flags' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
      </DocSection>

      <DocSection id="wheel" title="MOVE (wheel)" caption="Vertical scroll">
        <p>
          With <code>motion = 1</code>, <code>MOVE</code> scrolls the wheel by a relative amount.
        </p>
        <pre class="api-signature">MOVE  0x01  ·  wheel payload 4 bytes</pre>
        <p><span class="api-badge api-badge--executed">Fire-and-forget</span></p>
        <div class="api-response-label">PAYLOAD (wheel, motion = 1)</div>
        <div class="table-scroll">
          <table class="byte-table">
            <thead>
              <tr><th>Offset</th><th>Field</th><th>Type</th><th>Notes</th></tr>
            </thead>
            <tbody>
              <tr><td>0</td><td><code>motion</code></td><td><code>u8</code></td><td><code>1</code> = wheel</td></tr>
              <tr><td>1</td><td><code>dz</code></td><td><code>i16</code></td><td>scroll steps; + = up, - = down, little-endian</td></tr>
              <tr><td>3</td><td><code>flags</code></td><td><code>u8</code></td><td>riding override, <code>0</code> for a plain move</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EFFECT</div>
        <p>
          The box adds <code>dz</code> to its{' '}
          <A href="/native/injection#state">accumulator</A> and drains it across{' '}
          <A href="/native/frame">frames</A> with carry, no clamp.{' '}
          <A href="/native/commands/admin#reset"><code>RESET</code></A> clears it. Library binding:{' '}
          <A href="/library/move#wheel"><code>wheel</code></A>.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <p>Wheel <code>dz = 1</code>, one step up (<code>motion = 1</code>):</p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '01', name: 'TYPE' },
            { value: '00', name: 'SEQ' },
            { value: '04 00', name: 'LEN' },
            { value: '01', name: 'motion' },
            { value: '01 00', name: 'dz' },
            { value: '00', name: 'flags' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
      </DocSection>

      <DocSection id="pan" title="MOVE (pan)" caption="Horizontal scroll (AC Pan)">
        <p>
          With <code>motion = 2</code>, <code>MOVE</code> drives AC Pan (horizontal scroll,
          Consumer usage <code>0x0238</code>) by a relative amount.
        </p>
        <pre class="api-signature">MOVE  0x01  ·  pan payload 4 bytes</pre>
        <p><span class="api-badge api-badge--executed">Fire-and-forget</span></p>
        <div class="api-response-label">PAYLOAD (pan, motion = 2)</div>
        <div class="table-scroll">
          <table class="byte-table">
            <thead>
              <tr><th>Offset</th><th>Field</th><th>Type</th><th>Notes</th></tr>
            </thead>
            <tbody>
              <tr><td>0</td><td><code>motion</code></td><td><code>u8</code></td><td><code>2</code> = pan</td></tr>
              <tr><td>1</td><td><code>dpan</code></td><td><code>i16</code></td><td>pan steps; + = right, - = left, little-endian</td></tr>
              <tr><td>3</td><td><code>flags</code></td><td><code>u8</code></td><td>riding override, <code>0</code> for a plain move</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EFFECT</div>
        <p>
          The box adds <code>dpan</code> to its{' '}
          <A href="/native/injection#state">accumulator</A> and drains it across{' '}
          <A href="/native/frame">frames</A> with carry, no clamp, as for the wheel.{' '}
          <A href="/native/commands/admin#reset"><code>RESET</code></A> clears it. Pan is{' '}
          <A href="/native/commands/lock">lockable</A> in any direction and{' '}
          <A href="/native/commands/catch#motion-event">catchable</A> as a motion event's fourth
          axis.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <p>Pan <code>dpan = 1</code>, one step right (<code>motion = 2</code>):</p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '01', name: 'TYPE' },
            { value: '00', name: 'SEQ' },
            { value: '04 00', name: 'LEN' },
            { value: '02', name: 'motion' },
            { value: '01 00', name: 'dpan' },
            { value: '00', name: 'flags' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
      </DocSection>

      <DocSection id="stick" title="MOVE (stick)" caption="Left or right stick">
        <p>
          With <code>motion = 3</code> or <code>4</code>, <code>MOVE</code> sets a stick's X and Y,
          which the box adds to the native stick.
        </p>
        <pre class="api-signature">MOVE  0x01  ·  stick payload 10 bytes</pre>
        <p><span class="api-badge api-badge--executed">Fire-and-forget</span></p>
        <div class="api-response-label">PAYLOAD (stick, motion = 3 or 4)</div>
        <div class="table-scroll">
          <table class="byte-table">
            <thead>
              <tr><th>Offset</th><th>Field</th><th>Type</th><th>Notes</th></tr>
            </thead>
            <tbody>
              <tr><td>0</td><td><code>motion</code></td><td><code>u8</code></td><td><code>3</code> = left stick, <code>4</code> = right stick</td></tr>
              <tr><td>1</td><td><code>x</code></td><td><code>i32</code></td><td><code>-65535</code> to <code>65535</code>; +x = right, little-endian</td></tr>
              <tr><td>5</td><td><code>y</code></td><td><code>i32</code></td><td><code>-65535</code> to <code>65535</code>; +y = down, little-endian</td></tr>
              <tr><td>9</td><td><code>flags</code></td><td><code>u8</code></td><td><A href="/native/commands/move#flags"><code>NOW</code></A> or <code>0</code></td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EFFECT</div>
        <p>
          A native stick reads <code>-32768</code> to <code>32767</code>, so <code>x = 65535</code>{' '}
          keeps it fully right wherever the player has it.{' '}
          <A href="/native/commands/move#pad-values">Pad values</A> has the rules. Library binding:{' '}
          <A href="/library/move#move-stick"><code>move_stick</code></A>.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <p>Right stick <code>12000</code> right and <code>4000</code> up of where the player has it (<code>motion = 4</code>):</p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '01', name: 'TYPE' },
            { value: '00', name: 'SEQ' },
            { value: '0A 00', name: 'LEN' },
            { value: '04', name: 'motion' },
            { value: 'E0 2E 00 00', name: 'x' },
            { value: '60 F0 FF FF', name: 'y' },
            { value: '00', name: 'flags' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
      </DocSection>

      <DocSection id="trigger" title="MOVE (trigger)" caption="Left or right trigger">
        <p>
          With <code>motion = 5</code> or <code>6</code>, <code>MOVE</code> sets how far a trigger is
          pulled, which the box adds to the native pull.
        </p>
        <pre class="api-signature">MOVE  0x01  ·  trigger payload 6 bytes</pre>
        <p><span class="api-badge api-badge--executed">Fire-and-forget</span></p>
        <div class="api-response-label">PAYLOAD (trigger, motion = 5 or 6)</div>
        <div class="table-scroll">
          <table class="byte-table">
            <thead>
              <tr><th>Offset</th><th>Field</th><th>Type</th><th>Notes</th></tr>
            </thead>
            <tbody>
              <tr><td>0</td><td><code>motion</code></td><td><code>u8</code></td><td><code>5</code> = left trigger, <code>6</code> = right trigger</td></tr>
              <tr><td>1</td><td><code>v</code></td><td><code>i32</code></td><td><code>-65535</code> to <code>65535</code>; + = pulled further, little-endian</td></tr>
              <tr><td>5</td><td><code>flags</code></td><td><code>u8</code></td><td><A href="/native/commands/move#flags"><code>NOW</code></A> or <code>0</code></td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EFFECT</div>
        <p>
          A native trigger reads <code>0</code> to <code>65535</code>, so <code>65535</code> keeps it
          fully pulled and <code>-65535</code> keeps it at rest, wherever the player has it.
          Library binding: <A href="/library/move#move-trigger"><code>move_trigger</code></A>.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <p>Right trigger fully pulled (<code>motion = 6</code>):</p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '01', name: 'TYPE' },
            { value: '00', name: 'SEQ' },
            { value: '06 00', name: 'LEN' },
            { value: '06', name: 'motion' },
            { value: 'FF FF 00 00', name: 'v' },
            { value: '00', name: 'flags' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
      </DocSection>

      <DocSection id="gyro" title="MOVE (gyro)" caption="Rate of turn">
        <p>
          With <code>motion = 7</code>, <code>MOVE</code> sets a rate of turn on the three gyro axes,
          which the box adds to what the pad's sensor reads.
        </p>
        <pre class="api-signature">MOVE  0x01  ·  gyro payload 14 bytes</pre>
        <p><span class="api-badge api-badge--executed">Fire-and-forget</span></p>
        <div class="api-response-label">PAYLOAD (gyro, motion = 7)</div>
        <div class="table-scroll">
          <table class="byte-table">
            <thead>
              <tr><th>Offset</th><th>Field</th><th>Type</th><th>Notes</th></tr>
            </thead>
            <tbody>
              <tr><td>0</td><td><code>motion</code></td><td><code>u8</code></td><td><code>7</code> = gyro</td></tr>
              <tr><td>1</td><td><code>x</code></td><td><code>i32</code></td><td>thousandths of a degree a second, little-endian</td></tr>
              <tr><td>5</td><td><code>y</code></td><td><code>i32</code></td><td>as <code>x</code></td></tr>
              <tr><td>9</td><td><code>z</code></td><td><code>i32</code></td><td>as <code>x</code></td></tr>
              <tr><td>13</td><td><code>flags</code></td><td><code>u8</code></td><td><A href="/native/commands/move#flags"><code>NOW</code></A> or <code>0</code></td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EFFECT</div>
        <p>
          The sum is clamped to what the sensor's field can hold. The axes and their signs are{' '}
          <A href="/native/commands/usage#pad-motion">SDL3's</A>. Library binding:{' '}
          <A href="/library/move#move-gyro"><code>move_gyro</code></A>.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <p>Turning left at 30 degrees a second (<code>y = 30000</code>):</p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '01', name: 'TYPE' },
            { value: '00', name: 'SEQ' },
            { value: '0E 00', name: 'LEN' },
            { value: '07', name: 'motion' },
            { value: '00 00 00 00', name: 'x' },
            { value: '30 75 00 00', name: 'y' },
            { value: '00 00 00 00', name: 'z' },
            { value: '00', name: 'flags' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
      </DocSection>

      <DocSection id="accel" title="MOVE (accelerometer)" caption="Acceleration">
        <p>
          With <code>motion = 8</code>, <code>MOVE</code> sets an acceleration on the three
          accelerometer axes, which the box adds to what the pad's sensor reads.
        </p>
        <pre class="api-signature">MOVE  0x01  ·  accelerometer payload 14 bytes</pre>
        <p><span class="api-badge api-badge--executed">Fire-and-forget</span></p>
        <div class="api-response-label">PAYLOAD (accelerometer, motion = 8)</div>
        <div class="table-scroll">
          <table class="byte-table">
            <thead>
              <tr><th>Offset</th><th>Field</th><th>Type</th><th>Notes</th></tr>
            </thead>
            <tbody>
              <tr><td>0</td><td><code>motion</code></td><td><code>u8</code></td><td><code>8</code> = accelerometer</td></tr>
              <tr><td>1</td><td><code>x</code></td><td><code>i32</code></td><td>millionths of g, little-endian</td></tr>
              <tr><td>5</td><td><code>y</code></td><td><code>i32</code></td><td>as <code>x</code></td></tr>
              <tr><td>9</td><td><code>z</code></td><td><code>i32</code></td><td>as <code>x</code></td></tr>
              <tr><td>13</td><td><code>flags</code></td><td><code>u8</code></td><td><A href="/native/commands/move#flags"><code>NOW</code></A> or <code>0</code></td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EFFECT</div>
        <p>
          The sensor reads gravity as well, so a pad lying flat has about <code>1000000</code> on Y
          before the value is added. Library binding:{' '}
          <A href="/library/move#move-accel"><code>move_accel</code></A>.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <p>Half a g to the right (<code>x = 500000</code>):</p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '01', name: 'TYPE' },
            { value: '00', name: 'SEQ' },
            { value: '0E 00', name: 'LEN' },
            { value: '08', name: 'motion' },
            { value: '20 A1 07 00', name: 'x' },
            { value: '00 00 00 00', name: 'y' },
            { value: '00 00 00 00', name: 'z' },
            { value: '00', name: 'flags' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
      </DocSection>

      <DocSection id="finger" title="MOVE (finger)" caption="Finger position on the touchpad">
        <p>
          With <code>motion = 9</code> or <code>10</code>, <code>MOVE</code> sets where the injected
          finger is. <A href="/native/commands/inject#pad-finger"><code>INJECT</code></A> puts it
          down and lifts it.
        </p>
        <pre class="api-signature">MOVE  0x01  ·  finger payload 6 bytes</pre>
        <p><span class="api-badge api-badge--executed">Fire-and-forget</span></p>
        <div class="api-response-label">PAYLOAD (finger, motion = 9 or 10)</div>
        <div class="table-scroll">
          <table class="byte-table">
            <thead>
              <tr><th>Offset</th><th>Field</th><th>Type</th><th>Notes</th></tr>
            </thead>
            <tbody>
              <tr><td>0</td><td><code>motion</code></td><td><code>u8</code></td><td><code>9</code> = first finger, <code>10</code> = second finger</td></tr>
              <tr><td>1</td><td><code>x</code></td><td><code>u16</code></td><td><code>0</code> = left edge, <code>65535</code> = right edge, little-endian</td></tr>
              <tr><td>3</td><td><code>y</code></td><td><code>u16</code></td><td><code>0</code> = top edge, <code>65535</code> = bottom edge, little-endian</td></tr>
              <tr><td>5</td><td><code>flags</code></td><td><code>u8</code></td><td><A href="/native/commands/move#flags"><code>NOW</code></A> or <code>0</code></td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EFFECT</div>
        <p>
          A <code>MOVE</code> while the finger is down moves it. While it's up, the position waits for
          the next press. Library binding:{' '}
          <A href="/library/move#move-finger"><code>move_finger</code></A>.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <p>First finger at X <code>30000</code>, Y <code>20000</code> (<code>motion = 9</code>):</p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '01', name: 'TYPE' },
            { value: '00', name: 'SEQ' },
            { value: '06 00', name: 'LEN' },
            { value: '09', name: 'motion' },
            { value: '30 75', name: 'x' },
            { value: '20 4E', name: 'y' },
            { value: '00', name: 'flags' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
      </DocSection>

      <DocSection id="pad-values" title="Pad values" caption="Rules the pad motions share">
        <p>
          A stick, trigger, gyro, accelerometer or finger keeps its value until the next{' '}
          <code>MOVE</code> for it, or until the box{' '}
          <A href="/native/injection#safety">clears injection</A>.
        </p>
        <div class="api-response-label">RULES</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Name</th><th>Box action</th></tr></thead>
            <tbody>
              <tr><td>newest value</td><td>A new value replaces the last one, with no queue.</td></tr>
              <tr><td>handing back</td><td>A value of <code>0</code> adds nothing, so the control reads native again. A finger's <code>0, 0</code> is a position, the top left corner. It's where the finger is until a <code>MOVE</code> sets it, and again after an injection clear.</td></tr>
              <tr><td>with native</td><td>The value is added to what <A href="/native/commands/lock#pad"><code>LOCK</code></A> and <A href="/native/commands/transform#order"><code>TRANSFORM</code></A> left, then clamped to the field's range. A finger's position is the injected finger's alone.</td></tr>
              <tr><td>replacing native</td><td>With <code>LOCK</code> at <code>0</code> on the control, the value is the whole value. A locked stick with a value of <code>0</code> sits at its centre.</td></tr>
              <tr><td>one report</td><td>One <code>MOVE</code> sets a whole control, so a stick's X and Y reach the PC in one report. Two controls take two frames, which can land in two reports. A <A href="/native/commands/clip#moves">clip entry</A> puts several in one.</td></tr>
              <tr><td>spreading</td><td>By default a change is <A href="/native/commands/option#spread">spread</A> over several reports. <A href="/native/commands/move#flags"><code>NOW</code></A> puts it whole in the next one.</td></tr>
              <tr><td>range</td><td>A stick or trigger value past <code>±65535</code> is taken as <code>±65535</code>.</td></tr>
              <tr><td>reading back</td><td>No reply lists the values. <A href="/native/commands/requests#health"><code>INJECT_ON</code></A> says whether any but <code>0</code> is in force, and the position of a finger that's up doesn't set it.</td></tr>
              <tr><td>missing control</td><td>A <code>MOVE</code> for a control the pad lacks does nothing. Read <A href="/native/commands/requests#caps"><code>CAPS</code></A> first.</td></tr>
              <tr><td>no pad connected</td><td>While a dongle or puck has no pad connected (<A href="/native/commands/requests#health"><code>PAD_ATT</code></A> clear), a <code>MOVE</code> is discarded, uncounted. The box moves the <A href="/native/commands/requests#stats"><code>session</code></A> count when a pad connects after that, so send the values again.</td></tr>
              <tr><td>ignored</td><td>A frame shorter than its motion's payload, or with a <code>motion</code> above <code>10</code>.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">TIMING</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Case</th><th>A new value is emitted</th></tr></thead>
            <tbody>
              <tr><td>a pad that reports continuously</td><td>In the next native report.</td></tr>
              <tr><td>a pad that reports on change</td><td>In a report the box adds, no sooner than the pad's report interval after the report before.</td></tr>
              <tr><td>a pad the game PC hasn't started</td><td>Once the PC starts the pad. Until then the value waits.</td></tr>
              <tr><td>a control handed back while the game PC is suspended</td><td>In the first report after the PC resumes.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EXAMPLE</div>
        <p>Hand the right stick back (<code>x</code> and <code>y</code> at <code>0</code>):</p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '01', name: 'TYPE' },
            { value: '00', name: 'SEQ' },
            { value: '0A 00', name: 'LEN' },
            { value: '04', name: 'motion' },
            { value: '00 00 00 00', name: 'x' },
            { value: '00 00 00 00', name: 'y' },
            { value: '00', name: 'flags' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
      </DocSection>

      <DocSection id="flags" title="MOVE flags" caption="Per-command override of riding and spreading">
        <p>
          The <code>flags</code> byte overrides{' '}
          <A href="/native/commands/option#move-ride">movement riding</A> and{' '}
          <A href="/native/commands/option#spread">spreading</A> for this command only.
        </p>
        <pre class="api-signature">MOVE  0x01  ·  flags at offset 3, 5, 9 or 13, the last byte</pre>
        <div class="api-response-label">FLAGS</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Bit</th><th>Name</th><th>On a mouse axis</th><th>On a pad control</th></tr></thead>
            <tbody>
              <tr><td><code>0x01</code></td><td><code>NOW</code></td><td>The delta is emitted on the next mouse report, native or the box's, without waiting for a native cursor-motion report. Motion held for a ride stays in its <A href="/native/injection#state">accumulator</A>.</td><td>The value isn't spread. The pad's next report carries it whole.</td></tr>
              <tr><td><code>0x02</code></td><td><code>FLUSH</code></td><td>Emit the motion already held for a ride, ignoring the ride window.</td><td>No effect: a pad value never waits for a ride.</td></tr>
              <tr><td><code>0x04</code></td><td><code>DISCARD</code></td><td>Drop the motion already held for a ride.</td><td>No effect.</td></tr>
              <tr><td><code>0x06</code></td><td>both</td><td>The frame is refused.</td><td>The frame is refused.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EFFECT</div>
        <p>
          The box discards or flushes first, then adds the delta. Library bindings:{' '}
          <A href="/library/move#move-rel-now"><code>move_rel_now</code></A>,{' '}
          <A href="/library/move#flush-motion"><code>flush_motion</code></A>,{' '}
          <A href="/library/move#discard-motion"><code>discard_motion</code></A>, and the pad's{' '}
          <A href="/library/move#pad-now"><code>_now</code> forms</A>.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <p>Flush held motion with no delta (<code>flags = 0x02</code>):</p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '01', name: 'TYPE' },
            { value: '00', name: 'SEQ' },
            { value: '06 00', name: 'LEN' },
            { value: '00', name: 'motion' },
            { value: '00 00', name: 'dx' },
            { value: '00 00', name: 'dy' },
            { value: '02', name: 'flags' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
      </DocSection>
    </>
  );
};

export default Move;
