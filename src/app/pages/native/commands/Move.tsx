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
          <code>motion</code> byte. A mouse axis takes a delta. A controller's controls take a value, held until
          the next <code>MOVE</code> for it. A <A href="/native/commands/lock#lock"><code>LOCK</code></A> at{' '}
          <code>0</code> makes that value the whole value.{' '}
          <A href="/native/injection#fire-and-forget">Fire-and-forget</A>.
        </p>
        <p>
          The momentary inputs (buttons, keys, media, fingers) use{' '}
          <A href="/native/commands/inject#inject"><code>INJECT</code></A>. Motors and lights use{' '}
          <A href="/native/commands/output#output"><code>OUTPUT</code></A>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th><code>motion</code></th><th>Control</th><th>Takes</th><th>Fields</th><th>Payload</th></tr></thead>
            <tbody>
              <tr><td><code>0</code></td><td><A href="/native/commands/move#move">cursor</A> (X, Y)</td><td>delta</td><td><code>dx</code>, <code>dy</code> (i16)</td><td>6 bytes</td></tr>
              <tr><td><code>1</code></td><td><A href="/native/commands/move#wheel">wheel</A></td><td>delta</td><td><code>dz</code> (i16)</td><td>4 bytes</td></tr>
              <tr><td><code>2</code></td><td><A href="/native/commands/move#pan">pan</A> (AC Pan)</td><td>delta</td><td><code>dpan</code> (i16)</td><td>4 bytes</td></tr>
              <tr><td><code>3</code></td><td><A href="/native/commands/move#stick">left stick</A></td><td>value</td><td><code>x</code>, <code>y</code> (i32)</td><td>10 bytes</td></tr>
              <tr><td><code>4</code></td><td><A href="/native/commands/move#stick">right stick</A></td><td>value</td><td><code>x</code>, <code>y</code> (i32)</td><td>10 bytes</td></tr>
              <tr><td><code>5</code></td><td><A href="/native/commands/move#trigger">left trigger</A></td><td>value</td><td><code>v</code> (i32)</td><td>6 bytes</td></tr>
              <tr><td><code>6</code></td><td><A href="/native/commands/move#trigger">right trigger</A></td><td>value</td><td><code>v</code> (i32)</td><td>6 bytes</td></tr>
              <tr><td><code>7</code></td><td><A href="/native/commands/move#gyro">gyro</A></td><td>value</td><td><code>x</code>, <code>y</code>, <code>z</code> (i32)</td><td>14 bytes</td></tr>
              <tr><td><code>8</code></td><td><A href="/native/commands/move#gyro">accelerometer</A></td><td>value</td><td><code>x</code>, <code>y</code>, <code>z</code> (i32)</td><td>14 bytes</td></tr>
              <tr><td><code>9</code></td><td><A href="/native/commands/move#finger">first finger</A></td><td>position</td><td><code>x</code>, <code>y</code> (u16)</td><td>6 bytes</td></tr>
              <tr><td><code>10</code></td><td><A href="/native/commands/move#finger">second finger</A></td><td>position</td><td><code>x</code>, <code>y</code> (u16)</td><td>6 bytes</td></tr>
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
          With <code>motion = 3</code> or <code>4</code>, <code>MOVE</code> holds a stick at a value, added
          to the native one.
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
              <tr><td>9</td><td><code>flags</code></td><td><code>u8</code></td><td><A href="/native/commands/move#flags">spreading</A> override, <code>0</code> for a plain move</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EFFECT</div>
        <p>
          The sum is clamped to the stick's range, so <code>x = 65535</code> is fully right wherever the
          native stick is. <code>0, 0</code> or{' '}
          <A href="/native/commands/admin#reset"><code>RESET</code></A> gives the stick back. Library
          binding: <A href="/library/move#move-stick"><code>move_stick</code></A>.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <p>Right stick <code>12000</code> right and <code>4000</code> up (<code>motion = 4</code>):</p>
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
          With <code>motion = 5</code> or <code>6</code>, <code>MOVE</code> holds a trigger at a pull,
          added to the native one.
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
              <tr><td>5</td><td><code>flags</code></td><td><code>u8</code></td><td><A href="/native/commands/move#flags">spreading</A> override, <code>0</code> for a plain move</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EFFECT</div>
        <p>
          The sum is clamped to the trigger's range, so <code>-65535</code> is at rest however far the
          native trigger is pulled. <code>0</code> or{' '}
          <A href="/native/commands/admin#reset"><code>RESET</code></A> gives the trigger back. Library
          binding: <A href="/library/move#move-trigger"><code>move_trigger</code></A>.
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

      <DocSection id="gyro" title="MOVE (gyro, accelerometer)" caption="Motion sensors">
        <p>
          With <code>motion = 7</code> or <code>8</code>, <code>MOVE</code> holds a controller's gyro or
          accelerometer at a value, added to the native one.
        </p>
        <pre class="api-signature">MOVE  0x01  ·  gyro or accelerometer payload 14 bytes</pre>
        <p><span class="api-badge api-badge--executed">Fire-and-forget</span></p>
        <div class="api-response-label">PAYLOAD (gyro, accelerometer, motion = 7 or 8)</div>
        <div class="table-scroll">
          <table class="byte-table">
            <thead>
              <tr><th>Offset</th><th>Field</th><th>Type</th><th>Notes</th></tr>
            </thead>
            <tbody>
              <tr><td>0</td><td><code>motion</code></td><td><code>u8</code></td><td><code>7</code> = gyro, <code>8</code> = accelerometer</td></tr>
              <tr><td>1</td><td><code>x</code></td><td><code>i32</code></td><td>gyro: thousandths of a degree a second; accelerometer: millionths of g; little-endian</td></tr>
              <tr><td>5</td><td><code>y</code></td><td><code>i32</code></td><td>as <code>x</code></td></tr>
              <tr><td>9</td><td><code>z</code></td><td><code>i32</code></td><td>as <code>x</code></td></tr>
              <tr><td>13</td><td><code>flags</code></td><td><code>u8</code></td><td><A href="/native/commands/move#flags">spreading</A> override, <code>0</code> for a plain move</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EFFECT</div>
        <p>
          The native accelerometer includes gravity: about <code>1000000</code> on Y with the controller flat.{' '}
          <A href="/native/commands/usage#pad-motion">Usage ids</A> has the axes. Library bindings:{' '}
          <A href="/library/move#move-gyro"><code>move_gyro</code></A>,{' '}
          <A href="/library/move#move-accel"><code>move_accel</code></A>.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <p>Turning left at 30 degrees a second (<code>motion = 7</code>, <code>y = 30000</code>):</p>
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

      <DocSection id="finger" title="MOVE (finger)" caption="Finger position on the touchpad">
        <p>
          With <code>motion = 9</code> or <code>10</code>, <code>MOVE</code> places a finger on the
          touchpad, for <A href="/native/commands/inject#pad-finger"><code>INJECT</code></A> to put down
          and lift.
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
              <tr><td>5</td><td><code>flags</code></td><td><code>u8</code></td><td><A href="/native/commands/move#flags">spreading</A> override, <code>0</code> for a plain move</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EFFECT</div>
        <p>
          A finger that's down moves there, and one that's up goes down there on its next press. Library
          binding: <A href="/library/move#move-finger"><code>move_finger</code></A>.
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
            <thead><tr><th>Bit</th><th>Name</th><th>Effect</th></tr></thead>
            <tbody>
              <tr><td><code>0x01</code></td><td><code>NOW</code></td><td>A delta is emitted on the next mouse report, native or the box's, without waiting for a native cursor-motion report. A controller value is emitted whole in the next report.</td></tr>
              <tr><td><code>0x02</code></td><td><code>FLUSH</code></td><td>Emit the motion already held for a ride, ignoring the ride window.</td></tr>
              <tr><td><code>0x04</code></td><td><code>DISCARD</code></td><td>Drop the motion already held for a ride.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EFFECT</div>
        <p>
          Order: discard, flush, then the move. <code>FLUSH</code> and <code>DISCARD</code> together
          refuse the frame. Any flag skips spreading. Injected motion lands in one of two{' '}
          <A href="/native/injection#state">accumulators</A>, so a <code>NOW</code> delta is emitted
          without the motion held for a ride. Library bindings:{' '}
          <A href="/library/move#move-rel-now"><code>move_rel_now</code></A>,{' '}
          <A href="/library/move#flush-motion"><code>flush_motion</code></A>,{' '}
          <A href="/library/move#discard-motion"><code>discard_motion</code></A>.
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
