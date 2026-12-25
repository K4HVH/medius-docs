import type { Component } from 'solid-js';
import { A } from '@solidjs/router';
import { PageHeader } from '../../shell/PageHeader';
import { DocSection } from '../../shell/DocSection';
import { ByteStrip } from '../../shell/ByteStrip';

const Frame: Component = () => {
  return (
    <>
      <PageHeader id="layout">
        <p>
          Every message, both directions, has this shape.
        </p>
        <pre class="api-signature">[SOF 0xA5][TYPE u8][SEQ u8][LEN u16 LE][PAYLOAD 0..512][CRC16 u16 LE]</pre>
        <div class="table-scroll">
          <table class="byte-table">
            <thead>
              <tr><th>Field</th><th>Bytes</th><th>Notes</th></tr>
            </thead>
            <tbody>
              <tr><td><code>SOF</code></td><td>1</td><td>start-of-frame marker, always <code>0xA5</code></td></tr>
              <tr><td><code>TYPE</code></td><td>1</td><td>opcode</td></tr>
              <tr><td><code>SEQ</code></td><td>1</td><td>per-frame sequence number</td></tr>
              <tr><td><code>LEN</code></td><td>2</td><td>payload byte count, little-endian</td></tr>
              <tr><td><code>PAYLOAD</code></td><td>0-512</td><td>command or reply data</td></tr>
              <tr><td><code>CRC16</code></td><td>2</td><td>checksum over the frame body</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          Max frame 519 bytes. Multi-byte numbers are little-endian: 16-bit{' '}
          <code>100</code> is <code>64 00</code>.
        </p>
      </PageHeader>

      <DocSection id="seq" title="Sequence numbers" caption="Reply matching">
        <p>
          <code>SEQ</code> is a one-byte, caller-set counter per frame, typically incrementing and
          wrapping at 255.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Command</th><th>Role</th></tr>
            </thead>
            <tbody>
              <tr><td>Ordinary commands</td><td>Dropped-frame detection only.</td></tr>
              <tr><td><A href="/native/commands/clip#append"><code>CLIP_APPEND</code></A></td><td>One more than the last append's. A gap faults the clip.</td></tr>
              <tr><td><A href="/native/commands/requests#requests"><code>QUERY</code></A></td><td>Copied onto the <A href="/native/commands/requests#resp"><code>RESP</code></A>, pairing each reply with its request when several are outstanding. The <A href="/native/connection#hello">hello</A> uses 0, so number queries from 1.</td></tr>
              <tr><td><A href="/native/commands/transfer#transfer"><code>TRANSFER</code></A></td><td>Copied onto every chunk of the <A href="/native/commands/transfer#transfer-resp"><code>TRANSFER_RESP</code></A>.</td></tr>
              <tr><td><A href="/native/commands/update#update"><code>UPDATE</code></A></td><td>An <A href="/native/commands/update#resp"><code>UPDATE_RESP</code></A> matches its request by the echoed op. <code>DATA</code> acknowledgements carry a rolling <code>SEQ</code>, since one covers a whole window of chunks.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="opcodes" title="Opcodes" caption="TYPE byte">
        <p>
          An unrecognised opcode is ignored.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Opcode</th><th>Name</th><th>Direction</th><th>Payload</th><th>Reply</th></tr>
            </thead>
            <tbody>
              <tr><td><code>0x01</code></td><td><A href="/native/commands/move#move"><code>MOVE</code></A></td><td>PC→box</td><td>4-14 bytes</td><td>none</td></tr>
              <tr><td><code>0x02</code></td><td>reserved</td><td>-</td><td>-</td><td>-</td></tr>
              <tr><td><code>0x03</code></td><td><A href="/native/commands/inject#inject"><code>INJECT</code></A></td><td>PC→box</td><td>4 bytes</td><td>none</td></tr>
              <tr><td><code>0x04</code></td><td><A href="/native/commands/admin#reset"><code>RESET</code></A></td><td>PC→box</td><td>1 byte</td><td>none</td></tr>
              <tr><td><code>0x05</code></td><td><A href="/native/commands/requests#requests"><code>QUERY</code></A></td><td>PC→box</td><td>1 or 2 bytes</td><td><A href="/native/commands/requests#resp"><code>RESP</code></A></td></tr>
              <tr><td><code>0x06</code></td><td><A href="/native/commands/requests#resp"><code>RESP</code></A></td><td>box→PC</td><td>varies</td><td>none</td></tr>
              <tr><td><code>0x07</code></td><td><A href="/native/commands/admin#reboot"><code>REBOOT</code></A></td><td>PC→box</td><td>1 byte</td><td>none</td></tr>
              <tr><td><code>0x08</code></td><td><A href="/native/commands/admin#log"><code>LOG</code></A></td><td>box→PC</td><td>varies</td><td>none</td></tr>
              <tr><td><code>0x09</code></td><td><A href="/native/commands/led#led"><code>LED</code></A></td><td>PC→box</td><td>3 bytes</td><td>none</td></tr>
              <tr><td><code>0x0A</code></td><td><A href="/native/commands/lock#lock"><code>LOCK</code></A></td><td>PC→box</td><td>6 bytes</td><td>none</td></tr>
              <tr><td><code>0x0B</code></td><td><A href="/native/commands/catch#catch"><code>CATCH</code></A></td><td>PC→box</td><td>6 bytes</td><td>none</td></tr>
              <tr><td><code>0x0C</code></td><td><A href="/native/commands/catch#motion-event"><code>MOTION_EVENT</code></A></td><td>box→PC</td><td>13 bytes</td><td>none</td></tr>
              <tr><td><code>0x0D</code></td><td>reserved</td><td>-</td><td>-</td><td>-</td></tr>
              <tr><td><code>0x0E</code></td><td>reserved</td><td>-</td><td>-</td><td>-</td></tr>
              <tr><td><code>0x0F</code></td><td><A href="/native/commands/catch#usage-event"><code>USAGE_EVENT</code></A></td><td>box→PC</td><td>varies</td><td>none</td></tr>
              <tr><td><code>0x10</code></td><td>reserved</td><td>-</td><td>-</td><td>-</td></tr>
              <tr><td><code>0x11</code></td><td><A href="/native/commands/option#option"><code>OPTION</code></A></td><td>PC→box</td><td>varies</td><td>none</td></tr>
              <tr><td><code>0x12</code></td><td><A href="/native/commands/clip#append"><code>CLIP_APPEND</code></A></td><td>PC→box</td><td>varies</td><td>none</td></tr>
              <tr><td><code>0x13</code></td><td><A href="/native/commands/clip#ctrl"><code>CLIP_CTRL</code></A></td><td>PC→box</td><td>1 byte</td><td>none</td></tr>
              <tr><td><code>0x14</code></td><td><A href="/native/commands/clip#set"><code>CLIP_SET</code></A></td><td>PC→box</td><td>3 bytes</td><td>none</td></tr>
              <tr><td><code>0x15</code></td><td><A href="/native/commands/clip#trigger"><code>CLIP_TRIGGER</code></A></td><td>PC→box</td><td>6-40 bytes</td><td>none</td></tr>
              <tr><td><code>0x16</code></td><td><A href="/native/commands/catch#traffic-event"><code>TRAFFIC_EVENT</code></A></td><td>box→PC</td><td>varies</td><td>none</td></tr>
              <tr><td><code>0x17</code></td><td><A href="/native/commands/update#update"><code>UPDATE</code></A></td><td>PC→box</td><td>2-508 bytes</td><td><A href="/native/commands/update#resp"><code>UPDATE_RESP</code></A></td></tr>
              <tr><td><code>0x18</code></td><td><A href="/native/commands/update#resp"><code>UPDATE_RESP</code></A></td><td>box→PC</td><td>7 bytes</td><td>none</td></tr>
              <tr><td><code>0x19</code></td><td><A href="/native/commands/raw#raw"><code>RAW</code></A></td><td>PC→box</td><td>2-512 bytes</td><td>none</td></tr>
              <tr><td><code>0x1A</code></td><td><A href="/native/commands/transfer#transfer"><code>TRANSFER</code></A></td><td>PC→box</td><td>11-512 bytes</td><td><A href="/native/commands/transfer#transfer-resp"><code>TRANSFER_RESP</code></A></td></tr>
              <tr><td><code>0x1B</code></td><td><A href="/native/commands/transfer#transfer-resp"><code>TRANSFER_RESP</code></A></td><td>box→PC</td><td>6-454 bytes</td><td>none</td></tr>
              <tr><td><code>0x1C</code></td><td><A href="/native/commands/rewrite#rewrite"><code>REWRITE</code></A></td><td>PC→box</td><td>9-510 bytes</td><td>none</td></tr>
              <tr><td><code>0x1D</code></td><td><A href="/native/commands/patch#patch"><code>PATCH</code></A></td><td>PC→box</td><td>1-510 bytes</td><td>none</td></tr>
              <tr><td><code>0x1E</code></td><td><A href="/native/commands/transform#transform"><code>TRANSFORM</code></A></td><td>PC→box</td><td>8 or 16 bytes</td><td>none</td></tr>
              <tr><td><code>0x1F</code></td><td><A href="/native/commands/output#output"><code>OUTPUT</code></A></td><td>PC→box</td><td>4-9 bytes</td><td>none</td></tr>
              <tr><td><code>0x20</code></td><td><A href="/native/commands/catch#pad-event"><code>PAD_EVENT</code></A></td><td>box→PC</td><td>8-31 bytes</td><td>none</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          Retired numbers are never reused. <code>0x02</code> was <code>WHEEL</code>, now{' '}
          <A href="/native/commands/move#move"><code>MOVE</code></A> (motion-tagged).{' '}
          <code>0x0D</code> and <code>0x0E</code> were <code>KEY</code> and <code>CONSUMER</code>, now{' '}
          <A href="/native/commands/inject#inject"><code>INJECT</code></A> (class-tagged).{' '}
          <code>0x10</code> was <code>CONS_EVENT</code>, now the class-tagged{' '}
          <A href="/native/commands/catch#usage-event"><code>USAGE_EVENT</code></A>.
        </p>
      </DocSection>

      <DocSection id="crc" title="Checksum" caption="Rejecting corrupted frames">
        <p>
          The last two bytes are a <a href="https://en.wikipedia.org/wiki/Cyclic_redundancy_check" target="_blank" rel="noreferrer">CRC16-CCITT</a> checksum over{' '}
          <code>TYPE | SEQ | LEN | PAYLOAD</code>, stored little-endian. On a mismatch the box
          drops the frame with no reply and resyncs at the next <code>0xA5</code>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Parameter</th><th>Value</th></tr>
            </thead>
            <tbody>
              <tr><td>Polynomial</td><td><code>0x1021</code></td></tr>
              <tr><td>Initial value</td><td><code>0xFFFF</code></td></tr>
              <tr><td>Bit reflection</td><td>None</td></tr>
              <tr><td>Final XOR</td><td>None</td></tr>
            </tbody>
          </table>
        </div>
        <pre><code class="language-python">{`def crc16_ccitt(data):
    crc = 0xFFFF
    for b in data:
        crc ^= b << 8
        for _ in range(8):
            crc = ((crc << 1) ^ 0x1021) & 0xFFFF if crc & 0x8000 else (crc << 1) & 0xFFFF
    return crc

def encode_frame(type, seq, payload):
    body = bytes([type, seq]) + len(payload).to_bytes(2, "little") + payload
    crc = crc16_ccitt(body)
    return bytes([0xA5]) + body + crc.to_bytes(2, "little")`}</code></pre>
      </DocSection>

      <DocSection id="reading" title="Reading frames" caption="Damaged and cut frames">
        <p>
          The box also sends <A href="/native/commands/admin#log"><code>LOG</code></A> frames while no program has the port
          open, so the first bytes you read can be part of a frame.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Bytes read</th><th>Next step</th></tr>
            </thead>
            <tbody>
              <tr><td>Bytes before an <code>0xA5</code></td><td>Skip them.</td></tr>
              <tr><td>A <code>LEN</code> past 512, or a failed checksum</td><td>Read again from the byte after that <code>0xA5</code>. The bytes its <code>LEN</code> covered can hold whole frames.</td></tr>
              <tr><td>Part of a frame, then nothing for 50 ms</td><td>The rest was lost. Read again from the byte after that <code>0xA5</code>.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="example" title="Example MOVE frame">
        <p>
          A cursor <A href="/native/commands/move#move"><code>MOVE</code></A> of{' '}
          <code>dx = 100</code>, <code>dy = 0</code>.
        </p>
        <ul>
          <li>Opcode <code>0x01</code>.</li>
          <li>Payload: <code>motion</code> (<code>00</code> = cursor), 16-bit <code>dx</code> and <code>dy</code> (<code>64 00</code>, <code>00 00</code>), then <code>flags</code> (<code>00</code>).</li>
          <li><code>LEN</code> is <code>06 00</code>.</li>
        </ul>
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
            { value: '6D 9E', name: 'CRC16' },
          ]}
        />
        <p>
          The CRC is the little-endian <code>crc16_ccitt</code> of{' '}
          <code>01 00 06 00 00 64 00 00 00 00</code>. The other examples show <code>lo hi</code> in
          its place: compute it.
        </p>
      </DocSection>
    </>
  );
};

export default Frame;
