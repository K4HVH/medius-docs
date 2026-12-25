import type { Component } from 'solid-js';
import { A } from '@solidjs/router';
import { PageHeader } from '../../../shell/PageHeader';
import { DocSection } from '../../../shell/DocSection';

const Frames: Component = () => {
  return (
    <>
      <PageHeader id="frames">
        <p>
          Low-level types for inspecting raw <A href="/native/frame">frame</A> traffic:{' '}
          <code>FrameType</code> is the <code>TYPE</code> byte and <code>DecodedFrame</code> is one
          parsed frame.
        </p>
      </PageHeader>
      <DocSection id="frame-type" title="FrameType" caption="Each frame's TYPE byte">
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr>
                <th>Variant</th>
                <th>Opcode</th>
                <th>Meaning</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><code>Move</code></td>
                <td><code>0x01</code></td>
                <td>Cursor, wheel or pan motion, or a pad control's value, tagged by what moves (PC to box).</td>
              </tr>
              <tr>
                <td><code>Inject</code></td>
                <td><code>0x03</code></td>
                <td>Class-tagged override of a button, key, media usage, pad button or pad finger (PC to box).</td>
              </tr>
              <tr>
                <td><code>Reset</code></td>
                <td><code>0x04</code></td>
                <td>Release the session state a host set, and with its flag erase the box's stored settings (PC to box).</td>
              </tr>
              <tr>
                <td><code>Query</code></td>
                <td><code>0x05</code></td>
                <td>Request a state snapshot (PC to box).</td>
              </tr>
              <tr>
                <td><code>Resp</code></td>
                <td><code>0x06</code></td>
                <td>Reply to a query, with the request's seq echoed (box to PC).</td>
              </tr>
              <tr>
                <td><code>RebootDl</code></td>
                <td><code>0x07</code></td>
                <td>Reboot a chip to download or run (PC to box).</td>
              </tr>
              <tr>
                <td><code>Log</code></td>
                <td><code>0x08</code></td>
                <td>Unsolicited box diagnostics (box to PC).</td>
              </tr>
              <tr>
                <td><code>Led</code></td>
                <td><code>0x09</code></td>
                <td>Drive a status LED (PC to box).</td>
              </tr>
              <tr>
                <td><code>Lock</code></td>
                <td><code>0x0A</code></td>
                <td>Scale a native input, or what the game sends a pad's motor: block, pass, amplify or reverse (PC to box).</td>
              </tr>
              <tr>
                <td><code>Catch</code></td>
                <td><code>0x0B</code></td>
                <td>Add or remove one subscription-table entry (PC to box).</td>
              </tr>
              <tr>
                <td><code>MotionEvent</code></td>
                <td><code>0x0C</code></td>
                <td>An unsolicited relative-axis catch event, dx/dy/dz/pan (box to PC).</td>
              </tr>
              <tr>
                <td><code>UsageEvent</code></td>
                <td><code>0x0F</code></td>
                <td>An unsolicited snapshot of the usages held, or lights lit, in one class (box to PC).</td>
              </tr>
              <tr>
                <td><code>Option</code></td>
                <td><code>0x11</code></td>
                <td>Set a persistent box option by id, e.g. imperfect-clone opt-in or movement riding (PC to box).</td>
              </tr>
              <tr>
                <td><code>ClipAppend</code></td>
                <td><code>0x12</code></td>
                <td>Append buffered-clip entries to the box's clip ring; seq = append seq (PC to box).</td>
              </tr>
              <tr>
                <td><code>ClipCtrl</code></td>
                <td><code>0x13</code></td>
                <td>Drive clip playback: start, stop, pause, resume, restart, toggle, clear, finalize (PC to box).</td>
              </tr>
              <tr>
                <td><code>ClipSet</code></td>
                <td><code>0x14</code></td>
                <td>Set one clip setting: auto-lock, loop, retain, or ride (PC to box).</td>
              </tr>
              <tr>
                <td><code>ClipTrigger</code></td>
                <td><code>0x15</code></td>
                <td>Bind a native control, an output, a bus event or a matched packet to a clip engine verb (PC to box).</td>
              </tr>
              <tr>
                <td><code>TrafficEvent</code></td>
                <td><code>0x16</code></td>
                <td>An unsolicited byte-oriented catch event: HID, vendor, control, emit, or bus (box to PC).</td>
              </tr>
              <tr>
                <td><code>Update</code></td>
                <td><code>0x17</code></td>
                <td>Stage or activate firmware on either chip (PC to box).</td>
              </tr>
              <tr>
                <td><code>UpdateResp</code></td>
                <td><code>0x18</code></td>
                <td>The reply to one update op (box to PC).</td>
              </tr>
              <tr>
                <td><code>Raw</code></td>
                <td><code>0x19</code></td>
                <td>Raw bytes on a cloned endpoint (PC to box).</td>
              </tr>
              <tr>
                <td><code>Transfer</code></td>
                <td><code>0x1A</code></td>
                <td>One control transfer against the real device (PC to box).</td>
              </tr>
              <tr>
                <td><code>TransferResp</code></td>
                <td><code>0x1B</code></td>
                <td>One chunk of the reply to a <code>Transfer</code> (box to PC).</td>
              </tr>
              <tr>
                <td><code>Rewrite</code></td>
                <td><code>0x1C</code></td>
                <td>Add, overwrite or remove one rewrite rule (PC to box).</td>
              </tr>
              <tr>
                <td><code>Patch</code></td>
                <td><code>0x1D</code></td>
                <td>Store, apply or clear a descriptor patch (PC to box).</td>
              </tr>
              <tr>
                <td><code>Transform</code></td>
                <td><code>0x1E</code></td>
                <td>Add, overwrite or remove one transform (PC to box).</td>
              </tr>
              <tr>
                <td><code>Output</code></td>
                <td><code>0x1F</code></td>
                <td>Set or end a pad's motor, trigger effect or light, or a keyboard's light (PC to box).</td>
              </tr>
              <tr>
                <td><code>PadEvent</code></td>
                <td><code>0x20</code></td>
                <td>An unsolicited game pad catch event: axes, motion, a finger, or an output (box to PC).</td>
              </tr>
            </tbody>
          </table>
        </div>

      </DocSection>
      <DocSection id="decoded-frame" title="DecodedFrame" caption="One parsed frame">
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr>
                <th>Field</th>
                <th>Type</th>
                <th>Description</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><code>ty</code></td>
                <td><code>FrameType</code></td>
                <td>The frame's opcode.</td>
              </tr>
              <tr>
                <td><code>seq</code></td>
                <td><code>u8</code></td>
                <td>The sequence byte; a reply echoes the request's value.</td>
              </tr>
              <tr>
                <td><code>payload</code></td>
                <td><code>Vec&lt;u8&gt;</code></td>
                <td>The raw payload bytes, already CRC-checked.</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-rust">{`use medius::{FrameType, DecodedFrame};

// Byte -> variant is fallible; an unknown opcode is an Err.
assert_eq!(FrameType::try_from(0x06), Ok(FrameType::Resp));
assert!(FrameType::try_from(0xFF).is_err());

// Variant -> byte always works.
assert_eq!(u8::from(FrameType::Log), 0x08);

// Read a decoded frame by field: a MOTION_EVENT at ts_us=1000, host chip clock, carrying dx=5, dy=-5, dz=1, pan=0.
let frame = DecodedFrame { ty: FrameType::MotionEvent, seq: 7, payload: vec![0xE8, 3, 0, 0, 0, 5, 0, 0xFB, 0xFF, 1, 0, 0, 0] };
println!("{:?} seq={} {} bytes", frame.ty, frame.seq, frame.payload.len());`}</code></pre>

        <div class="callout callout--info">
          <p>
            The wire layout is on the <A href="/native/frame">frame</A> page.{' '}
            <A href="/library/requests">Requests</A> and{' '}
            <A href="/library/diagnostics">Diagnostics</A> cover everyday work.
          </p>
        </div>
      </DocSection>
    </>
  );
};

export default Frames;
