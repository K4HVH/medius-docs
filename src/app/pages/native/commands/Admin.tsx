import type { Component } from 'solid-js';
import { A } from '@solidjs/router';
import { PageHeader } from '../../../shell/PageHeader';
import { DocSection } from '../../../shell/DocSection';
import { ByteStrip } from '../../../shell/ByteStrip';

const Admin: Component = () => {
  return (
    <>
      <PageHeader>
        <p>
          Three box-management <A href="/native/frame">frames</A>:{' '}
          <A href="/native/commands/admin#reset"><code>RESET</code></A>,{' '}
          <A href="/native/commands/admin#reboot"><code>REBOOT</code></A>, and{' '}
          <A href="/native/commands/admin#log"><code>LOG</code></A>.
        </p>
      </PageHeader>

      <DocSection id="reset" title="RESET" caption="Back to passthrough">
        <p>
          <code>RESET</code> drops all injection and returns the box to passthrough.{' '}
          <A href="/native/frame#opcodes">Opcode</A> <code>0x04</code>.
        </p>
        <pre class="api-signature">RESET  0x04  ·  payload 1 byte</pre>
        <p><span class="api-badge api-badge--executed">Fire-and-forget</span></p>
        <div class="api-response-label">PAYLOAD</div>
        <p>
          A flags byte. <code>0x00</code> is the plain release below.
        </p>
        <div class="api-response-label">FLAGS</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Bit</th><th>Name</th><th>Effect</th></tr></thead>
            <tbody>
              <tr><td><code>0x01</code></td><td><code>NVS</code></td><td>Also erases the persistent store and reboots. The box comes back at defaults, under the MAC-derived name.</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          Any other bit refuses the whole frame, release included. A frame with no payload does
          nothing: the byte is required, like every command's payload.
        </p>
        <div class="api-response-label">EFFECT</div>
        <p>
          Releases all PC-owned state in one frame: both{' '}
          <A href="/native/injection#state">accumulators</A>, every{' '}
          <A href="/native/commands/inject"><code>INJECT</code></A> override, every{' '}
          <A href="/native/commands/move#pad-values">pad value</A>, every{' '}
          <A href="/native/commands/output"><code>OUTPUT</code></A>, every{' '}
          <A href="/native/commands/lock"><code>LOCK</code></A> scale and the{' '}
          <A href="/native/commands/lock#bearing">bearing</A>, the{' '}
          <A href="/native/commands/catch"><code>CATCH</code></A> subscription table, the{' '}
          <A href="/native/commands/rewrite#lifecycle">rewrite rules</A>, the{' '}
          <A href="/native/commands/transform#clearing">transforms</A>, the loaded{' '}
          <A href="/native/commands/clip"><code>clip</code></A>, and any{' '}
          <A href="/native/commands/led"><code>LED</code></A> override.
        </p>
        <p>
          The emitted report is then byte-identical to passthrough. A second <code>RESET</code> is a no-op.
          The <A href="/native/injection#safety">safety auto-clear</A> performs the same release.
          Library binding:{' '}
          <A href="/library/admin#reset"><code>reset</code></A>.
        </p>
        <div class="api-response-label">NVS FLAG</div>
        <p>
          The release runs first. The box then erases the <code>nvs</code>{' '}
          <A href="/native/commands/update">partition</A> and reboots. The erase loses the box name, every{' '}
          <A href="/library/options">option</A>, and everything learned about devices seen,
          including any <A href="/native/commands/patch">descriptor patch set</A>. Settings load
          into RAM at boot, so the reboot restores the defaults.
        </p>
        <p>
          The clone re-enumerates on the game PC. The control port stays enumerated, so queries time
          out until the box replies again. Library binding: <A href="/library/admin#factory-reset"><code>factory_reset</code></A>.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <p>Plain release, then with the flag:</p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '04', name: 'TYPE' },
            { value: '00', name: 'SEQ' },
            { value: '01 00', name: 'LEN' },
            { value: '00', name: 'flags' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '04', name: 'TYPE' },
            { value: '00', name: 'SEQ' },
            { value: '01 00', name: 'LEN' },
            { value: '01', name: 'flags' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
      </DocSection>

      <DocSection id="reboot" title="REBOOT" caption="Restart a chip">
        <p>
          <code>REBOOT</code> restarts one of the two chips, mainly into ROM download mode (the
          built-in bootloader that accepts new firmware) for{' '}
          <A href="/native/flashing">flashing</A>.{' '}
          <A href="/native/frame#opcodes">Opcode</A> <code>0x07</code>.
        </p>
        <pre class="api-signature">REBOOT  0x07  ·  payload 1 byte</pre>
        <p><span class="api-badge api-badge--executed">Fire-and-forget</span></p>
        <div class="api-response-label">PAYLOAD</div>
        <div class="table-scroll">
          <table class="byte-table">
            <thead>
              <tr><th>Offset</th><th>Field</th><th>Type</th><th>Notes</th></tr>
            </thead>
            <tbody>
              <tr><td>0</td><td><code>target</code></td><td><code>u8</code></td><td>which chip and mode (see below)</td></tr>
            </tbody>
          </table>
        </div>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Target</th><th>Value</th><th>Effect</th></tr>
            </thead>
            <tbody>
              <tr><td>device download</td><td><code>0</code></td><td>Device chip enters ROM download, then flash over the <A href="/native/transport">CH343 link</A>.</td></tr>
              <tr><td>host download</td><td><code>1</code></td><td>Device chip relays a download reboot to the host chip. Flash the host chip over USB3.</td></tr>
              <tr><td>device run</td><td><code>2</code></td><td>Device chip reboots to run firmware.</td></tr>
              <tr><td>host run</td><td><code>3</code></td><td>Device chip relays a run reboot to the host chip.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EFFECT</div>
        <p>
          Reboot-to-run (<code>2</code> or <code>3</code>) is the board's only software cold-reboot:{' '}
          <A href="/native/transport#usb-identity">DTR and RTS</A> don't reset it. No reply. Library binding:{' '}
          <A href="/library/admin#reboot"><code>reboot</code></A>.
        </p>
        <p>
          Ahead of any of them, the box stops a game pad's motors for 1 s, whatever the game writes.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <p><code>target = 2</code> (device chip to run):</p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '07', name: 'TYPE' },
            { value: '00', name: 'SEQ' },
            { value: '01 00', name: 'LEN' },
            { value: '02', name: 'target' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
      </DocSection>

      <DocSection id="log" title="LOG" caption="Device diagnostics">
        <p>
          <code>LOG</code> is unsolicited diagnostic text, in place of an ASCII console.{' '}
          <A href="/native/frame#opcodes">Opcode</A> <code>0x08</code>.
        </p>
        <pre class="api-signature">LOG  0x08  ·  box → PC</pre>
        <p><span class="api-badge api-badge--warning">Unsolicited</span></p>
        <div class="api-response-label">PAYLOAD</div>
        <div class="table-scroll">
          <table class="byte-table">
            <thead>
              <tr><th>Offset</th><th>Field</th><th>Type</th><th>Notes</th></tr>
            </thead>
            <tbody>
              <tr><td>0</td><td><code>level</code></td><td><code>u8</code></td><td>severity (see below)</td></tr>
              <tr><td>1..</td><td><code>text</code></td><td><code>UTF-8</code></td><td>log line, not NUL-terminated, length = <code>LEN - 1</code></td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">LEVELS</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Value</th><th>Level</th></tr>
            </thead>
            <tbody>
              <tr><td><code>0</code></td><td>error</td></tr>
              <tr><td><code>1</code></td><td>warn</td></tr>
              <tr><td><code>2</code></td><td>info</td></tr>
              <tr><td><code>3</code></td><td>debug</td></tr>
              <tr><td><code>4</code></td><td>verbose</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EFFECT</div>
        <p>
          Sent once a control PC has sent a frame since boot, and a connecting host gets the kept lines
          below first, oldest first. The box's other outbound frames are{' '}
          <A href="/native/commands/requests#resp"><code>RESP</code></A>,{' '}
          <A href="/native/commands/transfer#transfer-resp"><code>TRANSFER_RESP</code></A>,{' '}
          <A href="/native/commands/update#resp"><code>UPDATE_RESP</code></A>, and the catch events{' '}
          <A href="/native/commands/catch#motion-event"><code>MOTION_EVENT</code></A>,{' '}
          <A href="/native/commands/catch#usage-event"><code>USAGE_EVENT</code></A>,{' '}
          <A href="/native/commands/catch#traffic-event"><code>TRAFFIC_EVENT</code></A> and{' '}
          <A href="/native/commands/catch#pad-event"><code>PAD_EVENT</code></A>. Library
          binding: <A href="/library/diagnostics#logs"><code>logs</code></A>.
        </p>
        <div class="api-response-label">KEPT LINES</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Frame received</th><th>What the box does</th></tr>
            </thead>
            <tbody>
              <tr><td>The first since boot, or <code>QUERY(VERSION)</code> after ≥10 s with no frame</td><td>Marks the lines logged since the frame before it, every line since boot for the first</td></tr>
              <tr><td>The first ≥300 ms after that</td><td>Sends the marked lines, oldest first, ahead of newer ones</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          The box keeps its newest 16 KB of lines (3.75 KB without PSRAM), and a host that closes the port
          within 300 ms of its handshake gets none of them. Where lines made room for newer ones, a warn line{' '}
          <code>log: N lines not kept</code> comes first.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <p><code>level = 2</code> (info), text <code>hi</code> (<code>68 69</code>):</p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '08', name: 'TYPE' },
            { value: '00', name: 'SEQ' },
            { value: '03 00', name: 'LEN' },
            { value: '02', name: 'level' },
            { value: '68 69', name: 'text' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
      </DocSection>
    </>
  );
};

export default Admin;
