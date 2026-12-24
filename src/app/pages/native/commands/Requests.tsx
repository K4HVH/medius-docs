import type { Component } from 'solid-js';
import { A } from '@solidjs/router';
import { PageHeader } from '../../../shell/PageHeader';
import { DocSection } from '../../../shell/DocSection';
import { Anchor } from '../../../shell/Anchor';
import { ByteStrip } from '../../../shell/ByteStrip';

const Requests: Component = () => {
  return (
    <>
      <PageHeader>
        <p>
          <A href="/native/commands/requests#requests"><code>QUERY</code></A> gets one{' '}
          <A href="/native/commands/requests#resp"><code>RESP</code></A>. The{' '}
          <code>what</code> selector picks the state.
        </p>
      </PageHeader>

      <DocSection id="requests" title="QUERY" caption="Ask the box for state">
        <p>
          <code>QUERY</code> asks for one piece of state, named by its <code>what</code> byte.{' '}
          <A href="/native/frame#opcodes">Opcode</A> <code>0x05</code>.
        </p>
        <pre class="api-signature">QUERY  0x05  ·  payload 1 byte (2 for OPTIONS, REWRITE_ENTRY and PATCH_ENTRY)</pre>
        <p><span class="api-badge api-badge--responded">Returns RESP</span></p>
        <div class="api-response-label">PAYLOAD</div>
        <div class="table-scroll">
          <table class="byte-table">
            <thead>
              <tr><th>Offset</th><th>Field</th><th>Type</th><th>Notes</th></tr>
            </thead>
            <tbody>
              <tr><td>0</td><td><code>what</code></td><td><code>u8</code></td><td>state to read (below)</td></tr>
              <tr><td>1</td><td><code>id</code></td><td><code>u8</code></td><td>option (<code>what = 9</code>), rule (<code>13</code>) or patch (<code>15</code>); omitted otherwise</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">SELECTORS</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th><code>what</code></th><th>Reads</th><th>Reply</th></tr>
            </thead>
            <tbody>
              <tr><td><code>0</code></td><td>Firmware version.</td><td><A href="/native/commands/requests#version"><code>VERSION</code></A></td></tr>
              <tr><td><code>1</code></td><td>Box health.</td><td><A href="/native/commands/requests#health"><code>HEALTH</code></A></td></tr>
              <tr><td><code>2</code></td><td>Cloned device's USB identity, kind, and product.</td><td><A href="/native/commands/requests#device-info"><code>DEVICE_INFO</code></A></td></tr>
              <tr><td><code>3</code></td><td>Whole-device capabilities (mouse, keyboard, game pad).</td><td><A href="/native/commands/requests#caps"><code>CAPS</code></A></td></tr>
              <tr><td><code>4</code></td><td>Native report rate.</td><td><A href="/native/commands/requests#rate"><code>RATE</code></A></td></tr>
              <tr><td><code>5</code></td><td>Delivery and telemetry counters.</td><td><A href="/native/commands/requests#stats"><code>STATS</code></A></td></tr>
              <tr><td><code>6</code></td><td>Active input locks.</td><td><A href="/native/commands/requests#locks"><code>LOCKS</code></A></td></tr>
              <tr><td><code>7</code></td><td>Active catch subscription table, its drop counts, and the cross-chip clock estimate.</td><td><A href="/native/commands/requests#catch"><code>CATCH</code></A></td></tr>
              <tr><td><code>8</code></td><td>retired; folded into <A href="/native/commands/requests#caps"><code>CAPS</code></A></td><td>-</td></tr>
              <tr><td><code>9</code></td><td>Persistent box option, by <code>id</code>.</td><td><A href="/native/commands/requests#options"><code>OPTIONS</code></A></td></tr>
              <tr><td><code>10</code></td><td>Buffered-clip ring depth, playback state, settings, and packet triggers.</td><td><A href="/native/commands/requests#clip"><code>CLIP</code></A></td></tr>
              <tr><td><code>11</code></td><td>Both chips' firmware versions, the slot each runs, and what is staged.</td><td><A href="/native/commands/requests#firmware"><code>FIRMWARE</code></A></td></tr>
              <tr><td><code>12</code></td><td>Rewrite-rule table summary.</td><td><A href="/native/commands/requests#rewrite"><code>REWRITE</code></A></td></tr>
              <tr><td><code>13</code></td><td>One rewrite rule in full, in the <A href="/native/commands/rewrite#rewrite"><code>REWRITE</code></A> command's shape.</td><td><A href="/native/commands/requests#rewrite-entry"><code>REWRITE_ENTRY</code></A></td></tr>
              <tr><td><code>14</code></td><td>Descriptor-patch set summary.</td><td><A href="/native/commands/requests#patches"><code>PATCHES</code></A></td></tr>
              <tr><td><code>15</code></td><td>One descriptor patch in full, in the <A href="/native/commands/patch#patch"><code>PATCH</code></A> command's shape.</td><td><A href="/native/commands/requests#patch-entry"><code>PATCH_ENTRY</code></A></td></tr>
              <tr><td><code>16</code></td><td>Active transform table.</td><td><A href="/native/commands/requests#transforms"><code>TRANSFORMS</code></A></td></tr>
              <tr><td><code>17</code></td><td>Clip triggers on controls and bus events.</td><td><A href="/native/commands/requests#clip-triggers"><code>CLIP_TRIGGERS</code></A></td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EFFECT</div>
        <p>
          The box replies with a <A href="/native/commands/requests#resp"><code>RESP</code></A>{' '}
          carrying the same <code>what</code> and the requested data. Besides <code>QUERY</code>, only{' '}
          <A href="/native/commands/update#update"><code>UPDATE</code></A> and{' '}
          <A href="/native/commands/transfer#transfer"><code>TRANSFER</code></A> reply. Every other
          command is <A href="/native/injection#fire-and-forget">fire-and-forget</A>.
        </p>
        <p>
          Library bindings:{' '}
          <A href="/library/requests#version"><code>query_version</code></A>,{' '}
          <A href="/library/requests#health"><code>query_health</code></A>,{' '}
          <A href="/library/requests#device-info"><code>device_info</code></A>,{' '}
          <A href="/library/requests#caps"><code>caps</code></A>,{' '}
          <A href="/library/requests#query-rate"><code>query_rate</code></A>,{' '}
          <A href="/library/requests#query-stats"><code>query_stats</code></A>,{' '}
          <A href="/library/requests#query-locks"><code>query_locks</code></A>,{' '}
          <A href="/library/requests#query-catch"><code>query_catch</code></A>,{' '}
          <A href="/library/options#query-imperfect"><code>query_imperfect</code></A>,{' '}
          <A href="/library/options#query-movement-riding"><code>query_movement_riding</code></A>,{' '}
          <A href="/library/options#query-bearing"><code>query_bearing</code></A>,{' '}
          <A href="/library/options#query-emit-pace"><code>query_emit_pace</code></A>,{' '}
          <A href="/library/options#query-render"><code>query_render</code></A>,{' '}
          <A href="/library/options#query-spread"><code>query_spread</code></A>,{' '}
          <A href="/library/options#query-exact-polling"><code>query_exact_polling</code></A>, the clip{' '}
          <A href="/library/requests#clip-status"><code>status</code></A> query,{' '}
          <A href="/library/requests#query-clip-triggers"><code>query_clip_triggers</code></A>,{' '}
          <A href="/library/requests#firmware-info"><code>firmware_info</code></A>,{' '}
          <A href="/library/advanced/rewrite#query-rewrite"><code>query_rewrite</code></A>,{' '}
          <A href="/library/advanced/rewrite#query-rewrite-entry"><code>query_rewrite_entry</code></A>,{' '}
          <A href="/library/advanced/patch#query-patches"><code>query_patches</code></A>,{' '}
          <A href="/library/advanced/patch#query-patch-entry"><code>query_patch_entry</code></A>, and{' '}
          <A href="/library/transform#query-transforms"><code>query_transforms</code></A>.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <p><code>what = 0</code> (read the version):</p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '05', name: 'TYPE' },
            { value: '00', name: 'SEQ' },
            { value: '01 00', name: 'LEN' },
            { value: '00', name: 'what' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
      </DocSection>

      <DocSection id="resp" title="RESP" caption="Reply from the box">
        <p>
          <code>RESP</code> is the box's reply to a{' '}
          <A href="/native/commands/requests#requests"><code>QUERY</code></A>.{' '}
          <A href="/native/frame#opcodes">Opcode</A> <code>0x06</code>.
        </p>
        <pre class="api-signature">RESP  0x06  ·  box → PC</pre>
        <p><span class="api-badge api-badge--responded">Reply</span></p>
        <div class="api-response-label">PAYLOAD</div>
        <div class="table-scroll">
          <table class="byte-table">
            <thead>
              <tr><th>Offset</th><th>Field</th><th>Type</th><th>Notes</th></tr>
            </thead>
            <tbody>
              <tr><td>0</td><td><code>what</code></td><td><code>u8</code></td><td>echoes the request's selector</td></tr>
              <tr><td>1..</td><td><code>data</code></td><td><code>varies</code></td><td>layout for the requested <code>what</code>, listed under <A href="/native/commands/requests#requests">selectors</A></td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EFFECT</div>
        <p>
          At most one <code>RESP</code> per <code>QUERY</code>, its{' '}
          <A href="/native/frame#seq"><code>SEQ</code></A> matching the request's.
        </p>
      </DocSection>

      <DocSection id="version" title="VERSION" caption="RESP payload, what = 0">
        <p>
          The <A href="/native/commands/requests#resp"><code>RESP</code></A> payload when{' '}
          <code>what = 0</code>: protocol version, firmware version, base <code>mac</code>, then a
          length-delimited ASCII <A href="/native/commands/option#name"><code>name</code></A> tail.
        </p>
        <pre class="api-signature">QUERY  what = 0  ·  RESP 11-byte header + name</pre>
        <p><span class="api-badge api-badge--responded">Returns RESP</span></p>
        <div class="api-response-label">PAYLOAD</div>
        <div class="table-scroll">
          <table class="byte-table">
            <thead>
              <tr><th>Offset</th><th>Field</th><th>Type</th><th>Notes</th></tr>
            </thead>
            <tbody>
              <tr><td>0</td><td><code>what</code></td><td><code>u8</code></td><td>0x00</td></tr>
              <tr><td>1</td><td><code>proto_ver</code></td><td><code>u8</code></td><td>protocol version, expected 12</td></tr>
              <tr><td>2</td><td><code>fw_major</code></td><td><code>u8</code></td><td>firmware major</td></tr>
              <tr><td>3</td><td><code>fw_minor</code></td><td><code>u8</code></td><td>firmware minor</td></tr>
              <tr><td>4</td><td><code>fw_patch</code></td><td><code>u8</code></td><td>firmware patch</td></tr>
              <tr><td>5</td><td><code>mac</code></td><td><code>u8[6]</code></td><td>the device chip's base MAC; the stable per-box id, rendered as 12 lowercase hex digits</td></tr>
              <tr><td>11..</td><td><code>name</code></td><td><code>ascii</code></td><td>human-readable box name, filling the rest of the payload (delimited by the frame <code>LEN</code>); a synthesised <code>Medius-XXXX</code> default until <A href="/native/commands/option#name"><code>OPTION(NAME)</code></A> sets one</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EFFECT</div>
        <p>
          The box also sends this unprompted at boot and on the first frame it receives, as a{' '}
          <A href="/native/connection#hello">ready signal</A>. The <code>mac</code> identifies the
          same box across replugs and port renumbering. Library binding:{' '}
          <A href="/library/requests#version"><code>query_version</code></A>.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <p>Firmware <code>3.6.0</code>, protocol <code>12</code>, MAC <code>123456789abc</code>, name "Loki":</p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '06', name: 'TYPE' },
            { value: '00', name: 'SEQ' },
            { value: '0F 00', name: 'LEN' },
            { value: '00', name: 'what' },
            { value: '0C', name: 'proto' },
            { value: '03', name: 'major' },
            { value: '06', name: 'minor' },
            { value: '00', name: 'patch' },
            { value: '12 34 56 78 9A BC', name: 'mac (6 bytes)' },
            { value: '4C 6F 6B 69', name: '"Loki"' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
      </DocSection>

      <DocSection id="health" title="HEALTH" caption="RESP payload, what = 1">
        <p>
          The <A href="/native/commands/requests#resp"><code>RESP</code></A> payload when{' '}
          <code>what = 1</code>: a two-byte <code>flags</code> word (<code>u16</code>, little-endian), each bit an independent status.
        </p>
        <pre class="api-signature">QUERY  what = 1  ·  RESP 3 bytes</pre>
        <p><span class="api-badge api-badge--responded">Returns RESP</span></p>
        <div class="api-response-label">PAYLOAD</div>
        <div class="table-scroll">
          <table class="byte-table">
            <thead>
              <tr><th>Offset</th><th>Field</th><th>Type</th><th>Notes</th></tr>
            </thead>
            <tbody>
              <tr><td>0</td><td><code>what</code></td><td><code>u8</code></td><td>0x01</td></tr>
              <tr><td>1</td><td><code>flags</code></td><td><code>u16</code></td><td>status bits below, little-endian</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">FLAGS</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Bit</th><th>Mask</th><th>Set when</th></tr>
            </thead>
            <tbody>
              <tr><td>b0</td><td><code>0x01</code></td><td><code>LINK_UP</code>: the host-chip link is up</td></tr>
              <tr><td>b1</td><td><code>0x02</code></td><td><code>MOUSE_ATTACHED</code>: a real mouse is attached</td></tr>
              <tr><td>b2</td><td><code>0x04</code></td><td><code>CLONE_CONFIGURED</code>: the PC has set up the clone</td></tr>
              <tr><td>b3</td><td><code>0x08</code></td><td><code>INJECT_ON</code>: <A href="/native/injection">injection</A> is active, including a <A href="/native/commands/move#pad-values">pad value</A> other than <code>0</code>, an <A href="/native/commands/output"><code>OUTPUT</code></A>, and an injected pad button or finger. The position of a finger that's up doesn't count</td></tr>
              <tr><td>b4</td><td><code>0x10</code></td><td><code>RATE_CONFIDENT</code>: a mouse or pad is bound and the native-rate estimator window is full, so the <A href="/native/commands/requests#rate"><code>RATE</code></A> value is trustworthy</td></tr>
              <tr><td>b5</td><td><code>0x20</code></td><td><code>LOCK_ON</code>: a <A href="/native/commands/lock"><code>LOCK</code></A> scale on ≥1 input differs from a full pass (blocked or merely weighed)</td></tr>
              <tr><td>b6</td><td><code>0x40</code></td><td><code>CATCH_ON</code>: the <A href="/native/commands/catch"><code>CATCH</code></A> subscription table is non-empty, so events are streaming. <A href="/native/commands/requests#catch"><code>QUERY(CATCH)</code></A> reads <em>what</em> is subscribed</td></tr>
              <tr><td>b7</td><td><code>0x80</code></td><td><code>KBD_ATT</code>: a keyboard is attached on the host chip, cloned and injectable</td></tr>
              <tr><td>b8</td><td><code>0x0100</code></td><td><code>REWRITE_ON</code>: the <A href="/native/commands/rewrite">rewrite rule</A> table is non-empty</td></tr>
              <tr><td>b9</td><td><code>0x0200</code></td><td><code>PATCH_ON</code>: the clone is serving a <A href="/native/commands/patch">descriptor-patch</A> set, as <A href="/native/commands/requests#patches"><code>PATCHES</code></A> b0</td></tr>
              <tr><td>b10</td><td><code>0x0400</code></td><td><code>TRANSFORM_ON</code>: a <A href="/native/commands/transform">transform</A> is active (the table is non-empty)</td></tr>
              <tr><td>b11</td><td><code>0x0800</code></td><td><code>PAD_ATT</code>: a <A href="/native/gamepads">game pad</A> is attached; on a dongle or puck, while a pad is connected to it</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EFFECT</div>
        <p>
          With b0, b2 and one of b1, b7 and b11 set, input reaches the PC.
          Library binding: <A href="/library/requests#health"><code>query_health</code></A>.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <p>Ready, with link, mouse, and clone all up (<code>flags = 0x0007</code>):</p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '06', name: 'TYPE' },
            { value: '00', name: 'SEQ' },
            { value: '03 00', name: 'LEN' },
            { value: '01', name: 'what' },
            { value: '07 00', name: 'flags' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
      </DocSection>

      <DocSection id="device-info" title="DEVICE_INFO" caption="RESP payload, what = 2">
        <p>
          The <A href="/native/commands/requests#resp"><code>RESP</code></A> payload when{' '}
          <code>what = 2</code>: the USB identity, kind, and product string read from the real
          device, otherwise invisible to the control PC. Every field is zero with nothing cloned. A clone
          with no mouse, keyboard or game pad reads <code>primary_kind</code> 0, with its identity filled in.
        </p>
        <pre class="api-signature">QUERY  what = 2  ·  RESP 11-byte header + product</pre>
        <p><span class="api-badge api-badge--responded">Returns RESP</span></p>
        <div class="api-response-label">PAYLOAD</div>
        <div class="table-scroll">
          <table class="byte-table">
            <thead>
              <tr><th>Offset</th><th>Field</th><th>Type</th><th>Notes</th></tr>
            </thead>
            <tbody>
              <tr><td>0</td><td><code>what</code></td><td><code>u8</code></td><td>0x02</td></tr>
              <tr><td>1</td><td><code>vid</code></td><td><code>u16</code></td><td>idVendor, little-endian</td></tr>
              <tr><td>3</td><td><code>pid</code></td><td><code>u16</code></td><td>idProduct, little-endian</td></tr>
              <tr><td>5</td><td><code>bcd_device</code></td><td><code>u16</code></td><td>bcdDevice, the device release</td></tr>
              <tr><td>7</td><td><code>bcd_usb</code></td><td><code>u16</code></td><td>bcdUSB, e.g. 0x0200 or 0x0201</td></tr>
              <tr><td>9</td><td><code>flags</code></td><td><code>u8</code></td><td>the bits below</td></tr>
              <tr><td>10</td><td><code>primary_kind</code></td><td><code>u8</code></td><td>cloned device kind (below), by the kind rules below</td></tr>
              <tr><td>11..</td><td><code>product</code></td><td><code>ASCII</code></td><td>product string, filling the rest of the payload, with <code>?</code> for each character outside ASCII. In English if the real device lists English, else in its first language. May be empty</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">FLAGS</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Bit</th><th>Mask</th><th>Set when</th></tr>
            </thead>
            <tbody>
              <tr><td>b0</td><td><code>0x01</code></td><td><code>HAS_SERIAL</code>: the clone serves a serial string</td></tr>
              <tr><td>b1</td><td><code>0x02</code></td><td><code>HAS_BOS</code>: the clone serves a BOS descriptor</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">PRIMARY_KIND</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Value</th><th>Kind</th></tr>
            </thead>
            <tbody>
              <tr><td><code>0</code></td><td>unknown: not a mouse, keyboard or game pad, or nothing cloned</td></tr>
              <tr><td><code>1</code></td><td>keyboard</td></tr>
              <tr><td><code>2</code></td><td>mouse</td></tr>
              <tr><td><code>3</code></td><td>game pad</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">KIND RULES</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Device</th><th>Kind</th></tr>
            </thead>
            <tbody>
              <tr><td>Only a mouse, or only a keyboard</td><td>That kind</td></tr>
              <tr><td>Both, with a key bitmap of ≥32 keys and not Boot for both</td><td>Keyboard</td></tr>
              <tr><td>Both, with a Boot mouse</td><td>Mouse</td></tr>
              <tr><td>Both otherwise, after 32 reports moving X or Y</td><td>Mouse</td></tr>
              <tr><td>Both otherwise, after 3 key presses</td><td>Keyboard</td></tr>
              <tr><td>Both otherwise, before either</td><td>Keyboard with a Boot keyboard, mouse without</td></tr>
              <tr><td>DualSense, DualShock 4, Switch Pro, Steam Controller, Xbox One or Series pad</td><td>Game pad, whatever else it declares</td></tr>
              <tr><td>Any other pad</td><td>Game pad, if the device has no mouse and no keyboard</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          The box reads both kinds from the HID report descriptors and Boot declarations. Use decides only
          where the keyboard's report descriptor parsed, and the box keeps what it settles for that VID:PID.
        </p>
        <p>
          A keyboard that also presents a pad reads <code>1</code>, and its pad still takes the pad
          classes. To find a pad, read <A href="/native/commands/requests#pad-kind"><code>pad_kind</code></A>.
        </p>
        <div class="api-response-label">EFFECT</div>
        <p>
          Library binding:{' '}
          <A href="/library/requests#device-info"><code>device_info</code></A>.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <p>A Logitech G502 (<code>046D:C08B</code>), USB 2.01, serial and BOS served, kind mouse, product "G502":</p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '06', name: 'TYPE' },
            { value: '00', name: 'SEQ' },
            { value: '0F 00', name: 'LEN' },
            { value: '02', name: 'what' },
            { value: '6D 04', name: 'vid' },
            { value: '8B C0', name: 'pid' },
            { value: '10 01', name: 'bcdDev' },
            { value: '01 02', name: 'bcdUSB' },
            { value: '03', name: 'flags' },
            { value: '02', name: 'kind' },
            { value: '47 35 30 32', name: '"G502"' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
        <p>A DualSense (<code>054C:0CE6</code>), USB 2.00, kind game pad:</p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '06', name: 'TYPE' },
            { value: '01', name: 'SEQ' },
            { value: '28 00', name: 'LEN' },
            { value: '02', name: 'what' },
            { value: '4C 05', name: 'vid' },
            { value: 'E6 0C', name: 'pid' },
            { value: '00 01', name: 'bcdDev' },
            { value: '00 02', name: 'bcdUSB' },
            { value: '00', name: 'flags' },
            { value: '03', name: 'kind' },
            { value: '44 75 61 6C ... (29 bytes)', name: '"DualSense Wireless Controller"' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
      </DocSection>

      <DocSection id="caps" title="CAPS" caption="RESP payload, what = 3">
        <p>
          The <A href="/native/commands/requests#resp"><code>RESP</code></A> payload when{' '}
          <code>what = 3</code>: one summary of the whole cloned device, mouse, keyboard and game
          pad. Counts and yes/no flags only, never raw HID field offsets.
        </p>
        <p>
          An <A href="/native/commands/inject#inject"><code>INJECT</code></A> for a usage the real
          device lacks reaches no report field. An absent class reads all-zero.
        </p>
        <pre class="api-signature">QUERY  what = 3  ·  RESP 29 bytes</pre>
        <p><span class="api-badge api-badge--responded">Returns RESP</span></p>
        <div class="api-response-label">PAYLOAD</div>
        <div class="table-scroll">
          <table class="byte-table">
            <thead>
              <tr><th>Offset</th><th>Field</th><th>Type</th><th>Notes</th></tr>
            </thead>
            <tbody>
              <tr><td>0</td><td><code>what</code></td><td><code>u8</code></td><td>0x03</td></tr>
              <tr><td>1</td><td><code>n_buttons</code></td><td><code>u8</code></td><td>buttons the mouse report carries; the cap on an injectable or lockable button id</td></tr>
              <tr><td>2</td><td><code>axis_flags</code></td><td><code>u8</code></td><td>mouse axes, the bits below</td></tr>
              <tr><td>3</td><td><code>n_hid</code></td><td><code>u8</code></td><td>cloned HID interfaces. &gt;1 = composite. 0 with nothing cloned, or for a clone with no HID interface (an Xbox pad); <A href="#device-info"><code>DEVICE_INFO</code></A>'s identity tells the two apart</td></tr>
              <tr><td>4</td><td><code>n_keys</code></td><td><code>u8</code></td><td>keycode-array slots, or 0xFF for NKRO; 0 = no keyboard</td></tr>
              <tr><td>5</td><td><code>kbd_flags</code></td><td><code>u8</code></td><td>keyboard, the bits below</td></tr>
              <tr><td>6</td><td><code>change_driven</code></td><td><code>u8</code></td><td>per class: b0 mouse, always 0 since it is continuous; b1 keyboard/media, 1 when bound</td></tr>
              <tr><td>7</td><td><code>pad_kind</code></td><td><code>u8</code></td><td>the pad's kind (below); 0 = no pad</td></tr>
              <tr><td>8</td><td><code>pad_buttons</code></td><td><code>u64</code></td><td>one bit per <A href="/native/commands/usage#pad-buttons">pad button id</A> the pad has, little-endian: b0 <code>SOUTH</code>, b32 a generic pad's button 1</td></tr>
              <tr><td>16</td><td><code>pad_axes</code></td><td><code>u8</code></td><td>one bit per <A href="/native/commands/usage#pad-axes">pad axis id</A></td></tr>
              <tr><td>17</td><td><code>pad_motion</code></td><td><code>u8</code></td><td>one bit per <A href="/native/commands/usage#pad-motion">pad motion id</A></td></tr>
              <tr><td>18</td><td><code>pad_touch</code></td><td><code>u8</code></td><td>one bit per <A href="/native/commands/usage#pad-touch">finger</A>: b0 the first, b1 the second</td></tr>
              <tr><td>19</td><td><code>pad_out</code></td><td><code>u16</code></td><td>one bit per <A href="/native/commands/usage#pad-outputs">pad output id</A>, little-endian</td></tr>
              <tr><td>21</td><td><code>key_lights</code></td><td><code>u64</code></td><td>one bit per <A href="/native/commands/usage#key-lights">LED usage</A> the keyboard has a light for, little-endian: b1 Num Lock, b2 Caps Lock</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">AXIS_FLAGS</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Bit</th><th>Mask</th><th>Set when</th></tr>
            </thead>
            <tbody>
              <tr><td>b0</td><td><code>0x01</code></td><td><code>X</code>: the report carries an X axis</td></tr>
              <tr><td>b1</td><td><code>0x02</code></td><td><code>Y</code>: the report carries a Y axis</td></tr>
              <tr><td>b2</td><td><code>0x04</code></td><td><code>WHEEL</code>: the report carries a wheel</td></tr>
              <tr><td>b3</td><td><code>0x08</code></td><td><code>REPORT_ID</code>: the mouse report sits behind a HID report ID</td></tr>
              <tr><td>b4</td><td><code>0x10</code></td><td><code>PAN</code>: the report carries an AC Pan (horizontal scroll) axis</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">KBD_FLAGS</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Bit</th><th>Mask</th><th>Set when</th></tr>
            </thead>
            <tbody>
              <tr><td>b0</td><td><code>0x01</code></td><td><code>NKRO</code>: the keyboard reports an NKRO bitmap</td></tr>
              <tr><td>b1</td><td><code>0x02</code></td><td><code>CONSUMER</code>: a Consumer collection is present, so media keys are injectable</td></tr>
              <tr><td>b2</td><td><code>0x04</code></td><td><code>SYSTEM</code>: a system-control collection is present (relayed only)</td></tr>
              <tr><td>b3</td><td><code>0x08</code></td><td><code>REPORT_ID</code>: the keyboard report sits behind a HID report ID</td></tr>
            </tbody>
          </table>
        </div>
        <Anchor id="pad-kind" label="PAD_KIND">
          <div class="table-scroll">
            <table class="api-params">
              <thead>
                <tr><th>Value</th><th>Pad</th></tr>
              </thead>
              <tbody>
                <tr><td><code>0</code></td><td>none</td></tr>
                <tr><td><code>1</code></td><td><code>GIP</code>: Xbox One, Xbox Series and licensed pads</td></tr>
                <tr><td><code>2</code></td><td><code>XINPUT</code>: Xbox 360, and pads in that mode</td></tr>
                <tr><td><code>3</code></td><td><code>DUALSENSE</code>: DualSense and DualSense Edge</td></tr>
                <tr><td><code>4</code></td><td><code>DS4</code>: DualShock 4</td></tr>
                <tr><td><code>5</code></td><td><code>SWITCH_PRO</code>: Switch Pro Controller</td></tr>
                <tr><td><code>6</code></td><td><code>STEAM</code>: Steam Controller, 2015 and 2026</td></tr>
                <tr><td><code>7</code></td><td><code>GENERIC</code>: any other HID joystick or game pad</td></tr>
              </tbody>
            </table>
          </div>
          <p>
            The pad fields read the same while a dongle or puck has no pad connected.{' '}
            <A href="/native/commands/requests#health"><code>PAD_ATT</code></A> says whether one is.
          </p>
        </Anchor>
        <div class="api-response-label">EFFECT</div>
        <p>
          Library binding: <A href="/library/requests#caps"><code>caps</code></A>.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <p>A 5-button mouse (X, Y, wheel, pan) plus an NKRO keyboard with media keys and Num, Caps and Scroll Lock lights, on two interfaces, and no pad:</p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '06', name: 'TYPE' },
            { value: '00', name: 'SEQ' },
            { value: '1D 00', name: 'LEN' },
            { value: '03', name: 'what' },
            { value: '05', name: 'n_btn' },
            { value: '17', name: 'axis' },
            { value: '02', name: 'n_hid' },
            { value: 'FF', name: 'n_keys' },
            { value: '03', name: 'kbdfl' },
            { value: '02', name: 'chgdrv' },
            { value: '00', name: 'pad_kind' },
            { value: '00 00 00 00 00 00 00 00', name: 'pad_buttons' },
            { value: '00', name: 'pad_axes' },
            { value: '00', name: 'pad_motion' },
            { value: '00', name: 'pad_touch' },
            { value: '00 00', name: 'pad_out' },
            { value: '0E 00 00 00 00 00 00 00', name: 'key_lights' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
        <p>A DualSense, with sticks, triggers, motion and two fingers:</p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '06', name: 'TYPE' },
            { value: '01', name: 'SEQ' },
            { value: '1D 00', name: 'LEN' },
            { value: '03', name: 'what' },
            { value: '00', name: 'n_btn' },
            { value: '00', name: 'axis' },
            { value: '01', name: 'n_hid' },
            { value: '00', name: 'n_keys' },
            { value: '00', name: 'kbdfl' },
            { value: '00', name: 'chgdrv' },
            { value: '03', name: 'pad_kind' },
            { value: 'FF FF 10 00 00 00 00 00', name: 'pad_buttons' },
            { value: '3F', name: 'pad_axes' },
            { value: '3F', name: 'pad_motion' },
            { value: '03', name: 'pad_touch' },
            { value: 'F3 07', name: 'pad_out' },
            { value: '00 00 00 00 00 00 00 00', name: 'key_lights' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
      </DocSection>

      <DocSection id="rate" title="RATE" caption="RESP payload, what = 4">
        <p>
          The <A href="/native/commands/requests#resp"><code>RESP</code></A> payload when{' '}
          <code>what = 4</code>: how fast the active input reports, plus the poll period the clone
          advertises. Which field to read depends on the input kind.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Input kind</th><th><code>CHANGE_DRIVEN</code></th><th>Read</th><th>Gives</th></tr></thead>
            <tbody>
              <tr><td>continuous (moving mouse, a pad that reports continuously)</td><td><code>0</code></td><td><code>native_period_us</code></td><td>Hz = 1e6 / period; reads 0 until learned, about 16 reports into a pad's stream</td></tr>
              <tr><td>change-driven (keyboard, media, a pad that reports on change)</td><td><code>1</code></td><td><code>poll_period_us</code></td><td>no steady cadence, so <code>native_period_us</code> is 0</td></tr>
            </tbody>
          </table>
        </div>
        <pre class="api-signature">QUERY  what = 4  ·  RESP 6 bytes</pre>
        <p><span class="api-badge api-badge--responded">Returns RESP</span></p>
        <div class="api-response-label">PAYLOAD</div>
        <div class="table-scroll">
          <table class="byte-table">
            <thead>
              <tr><th>Offset</th><th>Field</th><th>Type</th><th>Notes</th></tr>
            </thead>
            <tbody>
              <tr><td>0</td><td><code>what</code></td><td><code>u8</code></td><td>0x04</td></tr>
              <tr><td>1</td><td><code>native_period_us</code></td><td><code>u16</code></td><td>realised native period in µs; 0 = not learned, or change-driven (see flags), Hz = 1e6/period</td></tr>
              <tr><td>3</td><td><code>poll_period_us</code></td><td><code>u16</code></td><td>cloned inject-endpoint bInterval poll period in µs; the figure to read for a change-driven input</td></tr>
              <tr><td>5</td><td><code>flags</code></td><td><code>u8</code></td><td>the bits below</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">FLAGS</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Bit</th><th>Mask</th><th>Set when</th></tr>
            </thead>
            <tbody>
              <tr><td>b0</td><td><code>0x01</code></td><td><code>CONFIDENT</code>: the estimator window is full, the same bit as HEALTH <A href="/native/commands/requests#health"><code>RATE_CONFIDENT</code></A></td></tr>
              <tr><td>b1</td><td><code>0x02</code></td><td><code>CHANGE_DRIVEN</code>: the active input is event-driven (keyboard, media, or a pad that reports on change), so there is no continuous cadence and <code>native_period_us</code> is 0</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EFFECT</div>
        <p>
          A 1 kHz mouse reads ~1000 µs once learned. Library binding:{' '}
          <A href="/library/requests#query-rate"><code>query_rate</code></A>.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <p>A 1 kHz mouse, 1000 µs poll, estimator confident (<code>flags = 0x01</code>):</p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '06', name: 'TYPE' },
            { value: '00', name: 'SEQ' },
            { value: '06 00', name: 'LEN' },
            { value: '04', name: 'what' },
            { value: 'E8 03', name: 'native' },
            { value: 'E8 03', name: 'poll' },
            { value: '01', name: 'flags' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
      </DocSection>

      <DocSection id="stats" title="STATS" caption="RESP payload, what = 5">
        <p>
          The <A href="/native/commands/requests#resp"><code>RESP</code></A> payload when{' '}
          <code>what = 5</code>: delivery counters, the only delivery feedback for{' '}
          <A href="/native/injection#fire-and-forget">fire-and-forget</A> commands.
        </p>
        <p>
          A nonzero <code>tx_drops</code> or <code>tx_wedges</code> means native input was dropped
          or stalled on the way to the PC. A nonzero <code>link_rx_drops</code> or{' '}
          <code>host_rx_drops</code> means a native report or injected delta was lost between the
          two chips.
        </p>
        <p>
          <code>relay_drops</code> is counted apart from the native-input drop counters, so lost
          relayed traffic doesn't read as lost native input, and lost audio has a counter each way. The
          eight narrowed counters clamp at their max instead of wrapping. The five drop counts are full
          width.
        </p>
        <p>
          <code>session</code> counts releases of host-set state, and each pad that connects after the
          box discarded a valid command for it. A change since the last read means some or all of that
          state needs setting again.
        </p>
        <p>Most releases drop all of it. These drop part:</p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Release</th><th>What it drops</th></tr></thead>
            <tbody>
              <tr><td><A href="/native/commands/option#imperfect"><code>OPTION(IMPERFECT)</code></A> turned off, without presenting the clone again</td><td>rewrite rules, consuming packet triggers and queued clip transfers</td></tr>
              <tr><td>the game PC switches to a configuration without the mouse, keyboard, consumer control or pad</td><td>the locks, injected usages, pad values, outputs and owed motion of each one that's gone</td></tr>
              <tr><td>a pad disconnects from its dongle or puck</td><td>the values, outputs, buttons and fingers the control PC set on it</td></tr>
            </tbody>
          </table>
        </div>
        <pre class="api-signature">QUERY  what = 5  ·  RESP 41 bytes</pre>
        <p><span class="api-badge api-badge--responded">Returns RESP</span></p>
        <div class="api-response-label">PAYLOAD</div>
        <div class="table-scroll">
          <table class="byte-table">
            <thead>
              <tr><th>Offset</th><th>Field</th><th>Type</th><th>Notes</th></tr>
            </thead>
            <tbody>
              <tr><td>0</td><td><code>what</code></td><td><code>u8</code></td><td>0x05</td></tr>
              <tr><td>1</td><td><code>inject_emits</code></td><td><code>u32</code></td><td>pure-injection reports emitted, little-endian</td></tr>
              <tr><td>5</td><td><code>tx_drops</code></td><td><code>u16</code></td><td>input reports that never reached the game PC: one the clone's IN queue couldn't hold, one the host chip's forwarder or link couldn't take, or one cut short when its stream stopped (a setting switch, a halt, a suspend); should stay 0</td></tr>
              <tr><td>7</td><td><code>tx_merges</code></td><td><code>u16</code></td><td>backed-up reports merged instead of queued</td></tr>
              <tr><td>9</td><td><code>tx_maxdepth</code></td><td><code>u8</code></td><td>TX queue high-water mark</td></tr>
              <tr><td>10</td><td><code>tx_wedges</code></td><td><code>u8</code></td><td>wedged-endpoint recoveries</td></tr>
              <tr><td>11</td><td><code>wakeups</code></td><td><code>u16</code></td><td>remote wakeups the clone signalled to the game PC, for the real device or an injection</td></tr>
              <tr><td>13</td><td><code>reset_count</code></td><td><code>u16</code></td><td>USB bus resets seen</td></tr>
              <tr><td>15</td><td><code>config_count</code></td><td><code>u16</code></td><td>re-enumerations, counted by SET_CONFIGURATION</td></tr>
              <tr><td>17</td><td><code>link_rx_drops</code></td><td><code>u32</code></td><td>host-chip input frames the device chip couldn't take off the link; should stay 0</td></tr>
              <tr><td>21</td><td><code>host_rx_drops</code></td><td><code>u32</code></td><td>the same count on the host chip, relayed over the link; should stay 0</td></tr>
              <tr><td>25</td><td><code>relay_drops</code></td><td><code>u32</code></td><td>relayed traffic and commands that went no further, none of it native input. IN: a vendor IN packet the host chip's link would not carry, or that found its endpoint's queue full of the control PC's <code>RAW</code> packets, or a native zero-length packet answering a poll the PC did not make (the one poll the box runs ahead of a suspended PC). OUT: a packet the box had no room to queue, that failed three times on the real device's bus, or that a bus reset or <code>SET_INTERFACE</code> overtook; a <code>RAW</code> OUT packet with no room to wait. Other: a relayed request, or a packet or step of one, the box could not queue (the request then ends, NAKed until the game PC gives up); a flagged <code>MOVE</code> the motion batch could not take; any frame other than native input that either chip's link receive ring dropped; a frame from the control PC its receive ring had no room for (one per frame), or an overrun of the control port's UART, counted once however many frames it cost</td></tr>
              <tr><td>29</td><td><code>session</code></td><td><code>u16</code></td><td>releases of host-set state, and pads connecting after a discarded <code>INJECT</code>, <code>MOVE</code> or <code>OUTPUT</code>; wraps at 0xFFFF, so compare for inequality</td></tr>
              <tr><td>31</td><td><code>host_restarts</code></td><td><code>u16</code></td><td>restarts of the host chip since the device chip booted, each too short to drop the inter-chip link, so counted here and nowhere else; should stay 0 outside an <A href="/native/commands/update">update</A> or a <A href="/native/commands/admin#reboot"><code>REBOOT</code></A></td></tr>
              <tr><td>33</td><td><code>audio_in_drops</code></td><td><code>u32</code></td><td>audio packets lost from the real device to the PC (a pad's microphone); should stay 0 with <A href="/native/commands/option#exact-poll"><code>EXACT_POLL</code></A> on</td></tr>
              <tr><td>37</td><td><code>audio_out_drops</code></td><td><code>u32</code></td><td>audio packets lost from the PC to the real device (a pad's speaker, headset and haptics); should stay 0 with <code>EXACT_POLL</code> on</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EFFECT</div>
        <p>
          Library binding:{' '}
          <A href="/library/requests#query-stats"><code>query_stats</code></A>.
        </p>
        <div class="api-response-label">SESSION</div>
        <p>
          Host-set state: <A href="/native/injection#safety">injection</A>,{' '}
          <A href="/native/commands/lock">locks</A>,{' '}
          <A href="/native/commands/catch"><code>CATCH</code></A> subscriptions,{' '}
          <A href="/native/commands/rewrite#lifecycle">rewrite rules</A>,{' '}
          <A href="/native/commands/transform#clearing">transforms</A>, the{' '}
          <A href="/native/commands/clip">clip</A> with its settings and triggers, and an{' '}
          <A href="/native/commands/led"><code>LED</code></A> override. The count is 0 at boot,
          announced by the <A href="/native/connection#hello">ready hello</A>. One release counts
          once, however many of these it clears. A release of everything counts only if a command
          other than <code>QUERY</code> or <code>RESET</code> arrived since the last count.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Event</th><th>Counts</th></tr></thead>
            <tbody>
              <tr><td><A href="/native/commands/admin#reset"><code>RESET</code></A></td><td>once</td></tr>
              <tr><td>the inter-chip link drops</td><td>once per outage</td></tr>
              <tr><td>the real device detaches</td><td>once, the clone's teardown included</td></tr>
              <tr><td>another device attaches</td><td>once</td></tr>
              <tr><td>a <code>PATCH</code> <code>APPLY</code> or <code>CLEAR</code>, or an <A href="/native/commands/option#imperfect"><code>OPTION(IMPERFECT)</code></A> toggle, that <A href="/native/commands/patch#presentation">presents</A> the clone again</td><td>once</td></tr>
              <tr><td>an <A href="/native/commands/update">update</A> takes the clone down</td><td>once</td></tr>
              <tr><td>control-PC <A href="/native/injection#safety">silence</A></td><td>once per silence, if it released anything</td></tr>
              <tr><td><code>OPTION(IMPERFECT)</code> turned off</td><td>if it drops rewrite rules, consuming packet triggers or queued clip transfers. A re-clone it causes counts again</td></tr>
              <tr><td>a configuration switch by the game PC that takes away the mouse, keyboard, consumer control or pad</td><td>if a host held a lock, an injected usage, a pad value, an output or owed motion on it</td></tr>
              <tr><td>a pad drops off its dongle or puck</td><td>if a host held a value, an output, a button or a finger on it</td></tr>
              <tr><td>a pad connects to its dongle or puck</td><td>if the box discarded a valid <A href="/native/commands/inject"><code>INJECT</code></A>, <A href="/native/commands/move#pad-values"><code>MOVE</code></A> or <A href="/native/commands/output"><code>OUTPUT</code></A> while none was connected, unless injection was cleared in between</td></tr>
              <tr><td>state the box refused on arrival: a rule with the opt-in off, a patch with no device attached</td><td>not counted</td></tr>
              <tr><td>a clear from the host: a whole-table <code>REWRITE</code> clear, a <code>CATCH</code> unsubscribe, <code>CLIP_CTRL</code> <code>CLEAR</code></td><td>not counted</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EXAMPLE</div>
        <p>48213 emits, every drop counter at 0, <code>session</code> at 7, no host-chip restart:</p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '06', name: 'TYPE' },
            { value: '00', name: 'SEQ' },
            { value: '29 00', name: 'LEN' },
            { value: '05', name: 'what' },
            { value: '55 BC 00 00', name: 'inject_emits' },
            { value: '00 00', name: 'drops' },
            { value: '0C 00', name: 'merges' },
            { value: '03', name: 'maxdep' },
            { value: '00', name: 'wedges' },
            { value: '01 00', name: 'wakeup' },
            { value: '04 00', name: 'resets' },
            { value: '02 00', name: 'config' },
            { value: '00 00 00 00', name: 'link_rx_drops' },
            { value: '00 00 00 00', name: 'host_rx_drops' },
            { value: '00 00 00 00', name: 'relay_drops' },
            { value: '07 00', name: 'session' },
            { value: '00 00', name: 'host_restarts' },
            { value: '00 00 00 00', name: 'audio_in_drops' },
            { value: '00 00 00 00', name: 'audio_out_drops' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
      </DocSection>

      <DocSection id="locks" title="LOCKS" caption="RESP payload, what = 6">
        <p>
          The <A href="/native/commands/requests#resp"><code>RESP</code></A> payload when{' '}
          <code>what = 6</code>: native inputs currently weighed by{' '}
          <A href="/native/commands/lock"><code>LOCK</code></A>, one entry per non-passing
          direction. An empty list (<code>n = 0</code>) means everything passes.
        </p>
        <pre class="api-signature">QUERY  what = 6  ·  RESP 2 + 6n bytes</pre>
        <p><span class="api-badge api-badge--responded">Returns RESP</span></p>
        <div class="api-response-label">PAYLOAD</div>
        <div class="table-scroll">
          <table class="byte-table">
            <thead>
              <tr><th>Offset</th><th>Field</th><th>Type</th><th>Notes</th></tr>
            </thead>
            <tbody>
              <tr><td>0</td><td><code>what</code></td><td><code>u8</code></td><td>0x06</td></tr>
              <tr><td>1</td><td><code>n</code></td><td><code>u8</code></td><td>number of entries that follow, ≤85</td></tr>
              <tr><td>+</td><td><code>class</code></td><td><code>u8</code></td><td>per entry: 0=button 1=key 2=media 3=axis, 12-16 the pad classes, as in <A href="/native/commands/lock"><code>LOCK</code></A></td></tr>
              <tr><td>+</td><td><code>id</code></td><td><code>u16</code></td><td>weighed field id, or 0xFFFF for a whole-class <A href="/native/commands/lock#blanket">blanket</A>, little-endian</td></tr>
              <tr><td>+</td><td><code>direction</code></td><td><code>u8</code></td><td>direction, as <A href="/native/commands/lock"><code>LOCK</code></A></td></tr>
              <tr><td>+</td><td><code>scale</code></td><td><code>i16</code></td><td>percent of the native value kept, little-endian, <code>-255 to 255</code> (as <A href="/native/commands/lock#scale"><code>LOCK</code></A>); <code>0</code> = blocked, &gt;<code>100</code> amplifies, negative reverses</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">READBACK</div>
        <p>
          Entries mirror the <A href="/native/commands/lock"><code>LOCK</code></A> frame field for
          field, so a readback replays as commands.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>State</th><th>Reports as</th></tr>
            </thead>
            <tbody>
              <tr><td>An axis or button weighed on a direction</td><td>One entry under its <code>class</code> and <code>id</code>, per direction.</td></tr>
              <tr><td>A target passing on every direction</td><td>Absent.</td></tr>
              <tr><td>A playing or paused clip's <A href="/native/commands/clip#autolock">auto-lock</A></td><td>As the host's locks, with nothing to tell them apart.</td></tr>
              <tr><td>A <A href="/native/commands/lock#blanket">blanket</A> button or axis lock</td><td>One entry per member, under the member's <code>id</code>; never <code>0xFFFF</code>.</td></tr>
              <tr><td>A blanket key lock</td><td>One entry per blocked edge, <code>id = 0xFFFF</code>, direction <code>1</code> and/or <code>2</code>; never <code>0</code>.</td></tr>
              <tr><td>A media lock, blanket or specific</td><td>Direction <code>0</code>, always. Media has no edges.</td></tr>
              <tr><td>A pad lock, blanket or specific</td><td>One entry per <code>id</code> and direction, never <code>0xFFFF</code> or direction <code>0</code>. A trigger, motor or haptic actuator locked both ways reports direction <code>1</code> alone.</td></tr>
              <tr><td>A relative direction in <A href="/native/commands/option#bearing">vector</A> mode</td><td>The effective scale, the lower of X's and Y's, on both axes, and the same for each of a pad's sticks.</td></tr>
              <tr><td>Any momentary usage</td><td><code>scale</code> of <code>0</code> or <code>100</code> only. The box stores the block or pass it renders, not the number sent, and never a negative.</td></tr>
              <tr><td>A reversed axis</td><td>Its negative scale, sign and all. A reader that takes the field as a <code>u8</code> sees <code>156</code> where the box holds <code>-100</code>, and takes a reversal for an amplification.</td></tr>
              <tr><td>A relative direction with no <A href="/native/commands/lock#bearing">bearing</A> live</td><td>Its stored scale, unchanged. A lapsed window, or an <A href="/native/commands/option#bearing"><code>OPTION(BEARING)</code></A> window of <code>0</code>, stops <code>with</code> and <code>against</code> weighing without clearing them, so an entry can report <code>40</code> while that axis passes untouched.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">BUDGET</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Order</th><th>Source</th><th>Max entries</th></tr>
            </thead>
            <tbody>
              <tr><td>1</td><td>Mouse axes and buttons</td><td>48: 4 axes × 4 directions, plus 16 buttons × 2 edges. A button has no relative pair, so its other two slots are out of reach.</td></tr>
              <tr><td>2</td><td>The blanket key lock</td><td>2, one per blocked edge</td></tr>
              <tr><td>3</td><td>The blanket media lock</td><td>1</td></tr>
              <tr><td>4</td><td>Specific media usages</td><td>8, the whole media-lock table</td></tr>
              <tr><td>5</td><td>Pad axes, motion, fingers, then outputs</td><td>one per id and direction</td></tr>
              <tr><td>6</td><td>Pad buttons</td><td>one per blocked edge, from what is left</td></tr>
              <tr><td>7</td><td>Specific keys</td><td>the rest of the 85, one per blocked edge</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          The frame is the cap: <code>2 + 85 x 6</code> is exactly the 512-byte payload. Rows 1-4 take
          ≤59 combined, and a pad with every control locked both ways takes ≤84. Keyboard usages are
          the one unbounded class: 252 of them, two edges each.
        </p>
        <div class="callout callout--warning">
          <p>
            Truncation only hits rows 6 and 7: <code>n</code> stops short with nothing marking the cut.
            Compare the edges requested with those returned.
          </p>
        </div>
        <div class="api-response-label">EFFECT</div>
        <p>
          Library binding:{' '}
          <A href="/library/requests#query-locks"><code>query_locks</code></A>.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <p>One entry: the wheel's negative (scroll-down) sign blocked (<code>class = 3</code> axis, <code>id = 2</code> wheel, <code>direction = 2</code>, <code>scale = 0</code>):</p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '06', name: 'TYPE' },
            { value: '00', name: 'SEQ' },
            { value: '08 00', name: 'LEN' },
            { value: '06', name: 'what' },
            { value: '01', name: 'n' },
            { value: '03', name: 'class' },
            { value: '02 00', name: 'id' },
            { value: '02', name: 'dir' },
            { value: '00 00', name: 'scale' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
      </DocSection>

      <DocSection id="catch" title="CATCH" caption="RESP payload, what = 7">
        <p>
          The <A href="/native/commands/requests#resp"><code>RESP</code></A> payload when{' '}
          <code>what = 7</code>: the active <A href="/native/commands/catch"><code>CATCH</code></A>{' '}
          subscription, a fixed scalar header then the table, shaped like{' '}
          <A href="/native/commands/requests#locks"><code>RESP(LOCKS)</code></A>. An empty table
          means nothing is subscribed, matching the{' '}
          <A href="/native/commands/requests#health"><code>CATCH_ON</code></A> health bit.
        </p>
        <pre class="api-signature">QUERY  what = 7  ·  RESP 19 + 7n bytes</pre>
        <p><span class="api-badge api-badge--responded">Returns RESP</span></p>
        <div class="api-response-label">PAYLOAD</div>
        <div class="table-scroll">
          <table class="byte-table">
            <thead>
              <tr><th>Offset</th><th>Field</th><th>Type</th><th>Notes</th></tr>
            </thead>
            <tbody>
              <tr><td>0</td><td><code>what</code></td><td><code>u8</code></td><td>0x07</td></tr>
              <tr><td>1</td><td><code>flags</code></td><td><code>u8</code></td><td>b0 = the table is full and an entry was refused</td></tr>
              <tr><td>2</td><td><code>dropped</code></td><td><code>u32</code></td><td>box-wide events that could not be queued, little-endian</td></tr>
              <tr><td>6</td><td><code>clk_offset_us</code></td><td><code>i32</code></td><td>the host chip's clock minus the device chip's, measured (below), little-endian</td></tr>
              <tr><td>10</td><td><code>clk_rate_ppb</code></td><td><code>i32</code></td><td>relative drift between the two chips in parts per billion; <code>INT32_MIN</code> = no fit made, little-endian</td></tr>
              <tr><td>14</td><td><code>clk_delay_us</code></td><td><code>u16</code></td><td>best measured round trip; the offset's error bound is half this, little-endian</td></tr>
              <tr><td>16</td><td><code>clk_age_ms</code></td><td><code>u16</code></td><td>age of the exchange the offset rests on; <code>0xFFFF</code> = no estimate, little-endian</td></tr>
              <tr><td>18</td><td><code>n</code></td><td><code>u8</code></td><td>number of entries following</td></tr>
              <tr><td>+</td><td><code>class</code></td><td><code>u8</code></td><td>per entry: the <A href="/native/commands/catch#catch">address class</A></td></tr>
              <tr><td>+</td><td><code>id</code></td><td><code>u16</code></td><td>entry id, or <code>0xFFFF</code> for a class blanket, little-endian</td></tr>
              <tr><td>+</td><td><code>dir</code></td><td><code>u8</code></td><td>entry direction</td></tr>
              <tr><td>+</td><td><code>snaplen</code></td><td><code>u8</code></td><td>bytes captured per event, <code>0</code> = whole packet</td></tr>
              <tr><td>+</td><td><code>dropped</code></td><td><code>u16</code></td><td>events <em>this entry</em> could not queue, little-endian</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          The box-wide <code>dropped</code> counts every lost event. The per-entry one attributes them to a
          subscription.
        </p>
        <div class="api-response-label">CONFIRMATION</div>
        <p>
          <A href="/native/commands/catch#catch"><code>CATCH</code></A> is fire-and-forget, so this
          reply is the only confirmation an entry landed. A refused entry is absent from the list.{' '}
          <code>flags</code> b0 marks a full 32-entry table as the reason. Library
          binding: <A href="/library/requests#query-catch"><code>query_catch</code></A>.
        </p>
        <div class="api-response-label">CLOCK FIELDS</div>
        <p>
          The two ESP32-S3s boot independently with unrelated timers, and events carry stamps from
          both (<A href="/native/commands/catch#clocks">the <code>clk</code> byte</A>).
        </p>
        <p>
          The box measures the difference with a four-timestamp exchange across the inter-chip link,
          stamped as each frame reaches the wire rather than when it is queued.
        </p>
        <pre class="diagram">{`  device chip                              host chip
      t1  ------- request -------------------> t2
                                               |
      t4  <---------------- reply ------------ t3

      offset = ((t2 - t1) + (t3 - t4)) / 2
      delay  =  (t4 - t1) - (t3 - t2)     ->  the error bound is delay / 2`}</pre>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Field</th><th>Use</th></tr>
            </thead>
            <tbody>
              <tr><td><code>clk_delay_us</code></td><td>Round trip of the best exchange in the window. The offset is accurate to about half of it, a hard bound.</td></tr>
              <tr><td><code>clk_rate_ppb</code></td><td>Extrapolates between exchanges, since two independent crystals drift a stale offset by up to 20&nbsp;µs/s. <code>INT32_MIN</code> means no fit yet, distinct from a fitted <code>0</code> (matched crystals).</td></tr>
              <tr><td><code>clk_age_ms</code></td><td>Age of the exchange the offset <em>rests on</em>: the least-delayed one in the window, often older than the newest. <code>0xFFFF</code> marks "no estimate yet", which an offset of 0 alone can't tell from a true zero.</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          Applying the offset is optional. The <code>clk</code> byte on each event stays
          authoritative.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <p>
          One entry, every mouse button, both edges, whole packet (<code>class = 0</code>,{' '}
          <code>id = 0xFFFF</code>, <code>dir = 0</code>, <code>snaplen = 0</code>), with no drops
          and no clock estimate taken yet:
        </p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '06', name: 'TYPE' },
            { value: '00', name: 'SEQ' },
            { value: '1A 00', name: 'LEN' },
            { value: '07', name: 'what' },
            { value: '00', name: 'flags' },
            { value: '00 00 00 00', name: 'dropped' },
            { value: '00 00 00 00', name: 'clk_offset' },
            { value: '00 00 00 00', name: 'clk_rate' },
            { value: '00 00', name: 'clk_dly' },
            { value: 'FF FF', name: 'clk_age' },
            { value: '01', name: 'n' },
            { value: '00', name: 'class' },
            { value: 'FF FF', name: 'id' },
            { value: '00', name: 'dir' },
            { value: '00', name: 'snaplen' },
            { value: '00 00', name: 'dropped' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
      </DocSection>

      <DocSection id="options" title="OPTIONS" caption="RESP payload, what = 9">
        <p>
          The <A href="/native/commands/requests#resp"><code>RESP</code></A> payload when{' '}
          <code>what = 9</code>: one persistent box{' '}
          <A href="/native/commands/option"><code>OPTION</code></A> value, echoing the queried{' '}
          <code>id</code>. Values are id-specific, so each option is read separately. An unknown id
          gets no reply.
        </p>
        <pre class="api-signature">QUERY  what = 9, id  ·  RESP varies</pre>
        <p><span class="api-badge api-badge--responded">Returns RESP</span></p>
        <div class="api-response-label">PAYLOAD</div>
        <div class="table-scroll">
          <table class="byte-table">
            <thead>
              <tr><th>Offset</th><th>Field</th><th>Type</th><th>Notes</th></tr>
            </thead>
            <tbody>
              <tr><td>0</td><td><code>what</code></td><td><code>u8</code></td><td>0x09</td></tr>
              <tr><td>1</td><td><code>id</code></td><td><code>u8</code></td><td>option id</td></tr>
              <tr><td>2..</td><td><code>value</code></td><td><code>varies</code></td><td>id-specific, mirroring the matching <A href="/native/commands/option"><code>OPTION</code></A> value</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">IMPERFECT VALUE</div>
        <p>
          The <A href="/native/commands/option#imperfect"><code>IMPERFECT</code></A> opt-in (id 0) plus
          two derived clone-status bytes. Each is <code>0</code> or <code>1</code>. A faithful clone
          reads all-zero.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Offset</th><th>Field</th><th>Notes</th></tr>
            </thead>
            <tbody>
              <tr><td>2</td><td><code>allowed</code></td><td>the opt-in toggle; <code>1</code> = opted in</td></tr>
              <tr><td>3</td><td><code>over_capacity</code></td><td>the attached device has more IN endpoints live at once than the box has transmit FIFOs (four), or has &gt;6 HID interfaces; a device refused for anything else reads <code>0</code>, and the box log names the reason</td></tr>
              <tr><td>4</td><td><code>clone_imperfect</code></td><td>the live clone is imperfect (an opted-in device the box can't clone faithfully, a forced rate, or a descriptor-patch set it serves), or the box refused the attached device because it could only clone it imperfectly</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          <code>allowed = 0</code> with <code>clone_imperfect = 1</code> means the box refused the
          attached device: opt in to clone it. Library binding:{' '}
          <A href="/library/options#query-imperfect"><code>query_imperfect</code></A>.
        </p>
        <div class="api-response-label">MOVE_RIDE VALUE</div>
        <p>
          The current <A href="/native/commands/option#move-ride"><code>MOVE_RIDE</code></A> window (id 1).
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Offset</th><th>Field</th><th>Notes</th></tr>
            </thead>
            <tbody>
              <tr><td>2</td><td><code>timeout</code></td><td><code>u16</code>, little-endian; the ride window in ms, <code>0</code> = off</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          Library binding:{' '}
          <A href="/library/options#query-movement-riding"><code>query_movement_riding</code></A>.
        </p>
        <div class="api-response-label">EMIT VALUE</div>
        <p>
          The current <A href="/native/commands/option#emit"><code>EMIT</code></A> pace and wire rate
          (id 2).
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Offset</th><th>Field</th><th>Notes</th></tr>
            </thead>
            <tbody>
              <tr><td>2</td><td><code>mode</code></td><td>the pace: <code>0</code> learnt, <code>1</code> interval, <code>2</code> fixed</td></tr>
              <tr><td>3</td><td><code>fixed_hz</code></td><td><code>u16</code>, little-endian; the configured fixed rate</td></tr>
              <tr><td>5</td><td><code>resolved_hz</code></td><td><code>u16</code>, little-endian; the ceiling in effect, <code>0</code> = learnt/adaptive or no device yet, <code>1000</code> once the renderer has a profile</td></tr>
              <tr><td>7</td><td><code>force_hz</code></td><td><code>u16</code>, little-endian; the requested wire rate, <code>0</code> = off</td></tr>
              <tr><td>9</td><td><code>advertised_hz</code></td><td><code>u16</code>, little-endian; what the clone's input endpoints advertise now, forced or native, <code>0</code> = no clone</td></tr>
              <tr><td>11</td><td><code>force_active</code></td><td><code>1</code> when a forced interval is in the served descriptor</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          A <code>force_hz</code> set while{' '}
          <A href="/native/commands/option#imperfect"><code>IMPERFECT</code></A> is off reads back with{' '}
          <code>force_active</code> <code>0</code> and <code>advertised_hz</code> still the native interval.
        </p>
        <p>
          Library binding:{' '}
          <A href="/library/options#query-emit-pace"><code>query_emit_pace</code></A>.
        </p>
        <div class="api-response-label">BEARING VALUE</div>
        <p>
          The current <A href="/native/commands/option#bearing"><code>BEARING</code></A> setting
          (id 4): window and geometry mode.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Offset</th><th>Field</th><th>Notes</th></tr>
            </thead>
            <tbody>
              <tr><td>2</td><td><code>window</code></td><td><code>u16</code>, little-endian; the bearing window in ms, <code>0</code> = off</td></tr>
              <tr><td>4</td><td><code>mode</code></td><td><code>0</code> per axis, <code>1</code> vector</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          Library binding:{' '}
          <A href="/library/options#query-bearing"><code>query_bearing</code></A>.
        </p>
        <div class="api-response-label">RENDER VALUE</div>
        <p>
          The current <A href="/native/commands/option#render"><code>RENDER</code></A> setting (id 5),
          and whether a render profile has been learned.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Offset</th><th>Field</th><th>Notes</th></tr>
            </thead>
            <tbody>
              <tr><td>2</td><td><code>mode</code></td><td>the texture: <code>0</code> off, <code>1</code> stock, <code>2</code> de-spiked <em>(default)</em>, <code>3</code> unsmoothed</td></tr>
              <tr><td>3</td><td><code>full</code></td><td><code>1</code> when native motion is rendered by the model rather than relayed</td></tr>
              <tr><td>4</td><td><code>ready</code></td><td><code>1</code> once a profile has armed for the attached device</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          Nothing is rendered while <code>ready</code> reads <code>0</code>. It also reads{' '}
          <code>0</code> while the box's two chips have not yet agreed which holds the motion. Until
          then, motion is relayed and injection takes the paced fill, whatever <code>mode</code>{' '}
          says.
        </p>
        <p>
          Library binding:{' '}
          <A href="/library/options#query-render"><code>query_render</code></A>.
        </p>
        <div class="api-response-label">SPREAD VALUE</div>
        <p>
          The current <A href="/native/commands/option#spread"><code>SPREAD</code></A> setting (id 6),
          and the interval an injected cursor delta is released across. The intervals learned for a pad's
          values aren't read back.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Offset</th><th>Field</th><th>Notes</th></tr>
            </thead>
            <tbody>
              <tr><td>2</td><td><code>percent</code></td><td><code>u16</code>, little-endian; share of the command interval, <code>100</code> = one whole interval <em>(default)</em></td></tr>
              <tr><td>4</td><td><code>span_us</code></td><td><code>u32</code>, little-endian; the interval in effect in microseconds, <code>0</code> = nothing is being spread</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          <code>span_us</code> reads <code>0</code> while <code>percent</code> is <code>0</code>,
          while no command period has been learned, and while the box's two chips have not yet
          agreed which holds the motion. In each case the whole delta is emitted on the next report
          the box emits.
        </p>
        <p>
          Library binding:{' '}
          <A href="/library/options#query-spread"><code>query_spread</code></A>.
        </p>
        <div class="api-response-label">EXACT_POLL VALUE</div>
        <p>
          The current <A href="/native/commands/option#exact-poll"><code>EXACT_POLL</code></A> setting
          (id 7).
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Offset</th><th>Field</th><th>Notes</th></tr>
            </thead>
            <tbody>
              <tr><td>2</td><td><code>on</code></td><td><code>1</code> polls the real device in step with the PC's reads <em>(default)</em>, <code>0</code> polls every frame without waiting for the PC</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          Library binding:{' '}
          <A href="/library/options#query-exact-polling"><code>query_exact_polling</code></A>.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <p>Reading <code>id = 0</code>: opted in, an over-capacity device attached and cloned imperfectly:</p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '06', name: 'TYPE' },
            { value: '00', name: 'SEQ' },
            { value: '05 00', name: 'LEN' },
            { value: '09', name: 'what' },
            { value: '00', name: 'id' },
            { value: '01', name: 'allow' },
            { value: '01', name: 'overcap' },
            { value: '01', name: 'imperf' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
      </DocSection>

      <DocSection id="clip" title="CLIP" caption="RESP payload, what = 10">
        <p>
          The <A href="/native/commands/requests#resp"><code>RESP</code></A> payload when{' '}
          <code>what = 10</code>: the buffered-clip ring depth, playback state, settings, and packet
          triggers. A fixed prefix, then the clip's held-usage snapshot (the same class-tagged list a{' '}
          <A href="/native/commands/catch#usage-event"><code>USAGE_EVENT</code></A> carries), then the
          config tail.
        </p>
        <pre class="api-signature">QUERY  what = 10  ·  RESP 31-byte prefix + held usages + config</pre>
        <p><span class="api-badge api-badge--responded">Returns RESP</span></p>
        <div class="api-response-label">PAYLOAD</div>
        <div class="table-scroll">
          <table class="byte-table">
            <thead>
              <tr><th>Offset</th><th>Field</th><th>Type</th><th>Notes</th></tr>
            </thead>
            <tbody>
              <tr><td>0</td><td><code>what</code></td><td><code>u8</code></td><td>10</td></tr>
              <tr><td>1</td><td><code>state</code></td><td><code>u8</code></td><td>0 idle / 1 playing / 2 paused / 3 faulted, until <code>CLEAR</code></td></tr>
              <tr><td>2</td><td><code>free</code></td><td><code>u32</code></td><td>ring bytes free; pace <A href="/native/commands/clip#append"><code>CLIP_APPEND</code></A> top-ups off this, little-endian</td></tr>
              <tr><td>6</td><td><code>total</code></td><td><code>u32</code></td><td>retained clip size in bytes; while streaming, bytes buffered but not drained</td></tr>
              <tr><td>10</td><td><code>played</code></td><td><code>u32</code></td><td>bytes played from the start of a retained clip; ~0 while streaming</td></tr>
              <tr><td>14</td><td><code>ticks</code></td><td><code>u32</code></td><td>content ticks played, gaps left out</td></tr>
              <tr><td>18</td><td><code>underruns</code></td><td><code>u16</code></td><td>empty-ring episodes</td></tr>
              <tr><td>20</td><td><code>overruns</code></td><td><code>u16</code></td><td>appends dropped whole because the ring was full</td></tr>
              <tr><td>22</td><td><code>seq_gaps</code></td><td><code>u16</code></td><td>dropped <code>CLIP_APPEND</code> frames, detected as SEQ gaps</td></tr>
              <tr><td>24</td><td><code>xfers</code></td><td><code>u16</code></td><td>clip transfers the real device completed with status 0</td></tr>
              <tr><td>26</td><td><code>xfer_errs</code></td><td><code>u16</code></td><td>clip transfers that completed with another status, got no answer, found no room in the queue, or were dropped behind a slow <code>0xFE</code></td></tr>
              <tr><td>28</td><td><code>gated</code></td><td><code>u16</code></td><td>raw reports and transfers discarded because <A href="/native/commands/option#imperfect"><code>OPTION(IMPERFECT)</code></A> was off</td></tr>
              <tr><td>30</td><td><code>held_n</code></td><td><code>u8</code></td><td>number of held usages that follow</td></tr>
              <tr><td>+</td><td><code>class</code></td><td><code>u8</code></td><td>per held usage: 0=button 1=key 2=media 12=pad button 15=pad finger</td></tr>
              <tr><td>+</td><td><code>id</code></td><td><code>u16</code></td><td>held usage id (button id, HID keycode, Consumer usage, pad button or finger), little-endian</td></tr>
              <tr><td>+</td><td><code>autolock</code></td><td><code>u8</code></td><td>config: the <A href="/native/commands/clip#set"><code>CLIP_SET</code></A> autolock bitmask</td></tr>
              <tr><td>+</td><td><code>flags</code></td><td><code>u8</code></td><td>config: b0 loop, b1 retain, b2 finalized, b3 ride</td></tr>
              <tr><td>+</td><td><code>n_pkt</code></td><td><code>u8</code></td><td>config: number of <A href="/native/commands/clip#packet-triggers">packet triggers</A> that follow</td></tr>
              <tr><td>+</td><td><code>class</code></td><td><code>u8</code></td><td>per packet trigger: the traffic class, 4-9</td></tr>
              <tr><td>+</td><td><code>id</code></td><td><code>u16</code></td><td>per packet trigger: the class's address, 0xFFFF=any, little-endian</td></tr>
              <tr><td>+</td><td><code>dir</code></td><td><code>u8</code></td><td>per packet trigger: 0 both / 1 IN / 2 OUT</td></tr>
              <tr><td>+</td><td><code>action</code></td><td><code>u8</code></td><td>per packet trigger: the <code>CLIP_CTRL</code> op 0..5</td></tr>
              <tr><td>+</td><td><code>flags</code></td><td><code>u8</code></td><td>per packet trigger: b0 clear, b1 consume, b2 <code>RUN</code></td></tr>
              <tr><td>+</td><td><code>slen</code></td><td><code>u8</code></td><td>per packet trigger: the selector length</td></tr>
              <tr><td>+</td><td><code>mlen</code></td><td><code>u8</code></td><td>per packet trigger: the match length, 0-16</td></tr>
              <tr><td>+</td><td><code>hits</code></td><td><code>u16</code></td><td>per packet trigger: packets it matched as the top-ranked trigger, saturating, little-endian</td></tr>
              <tr><td>+</td><td><code>match</code>, <code>mask</code></td><td><code>u8[mlen]</code> each</td><td>per packet trigger: as set</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">FLAGS</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Bit</th><th>Mask</th><th>Set when</th></tr>
            </thead>
            <tbody>
              <tr><td>b0</td><td><code>0x01</code></td><td><code>LOOP</code>: playback restarts from the top on drain instead of stopping</td></tr>
              <tr><td>b1</td><td><code>0x02</code></td><td><code>RETAIN</code>: the buffered content survives a stop instead of clearing</td></tr>
              <tr><td>b2</td><td><code>0x04</code></td><td><code>FINALIZED</code>: the clip is complete, and refuses <A href="/native/commands/clip#append"><code>CLIP_APPEND</code></A> until <code>CLEAR</code></td></tr>
              <tr><td>b3</td><td><code>0x08</code></td><td><code>RIDE</code>: the clip's motion waits to ride a native report instead of emitting on the box's clock</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">READBACK</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>State</th><th>Reports as</th></tr>
            </thead>
            <tbody>
              <tr><td>A usage the clip holds pressed</td><td>One 3-byte held entry, unless an <A href="/native/commands/inject"><code>INJECT</code></A> pressed it too.</td></tr>
              <tr><td>A <A href="/native/commands/clip#moves">pad value</A> or <A href="/native/commands/clip#outputs">output</A> the clip set</td><td>Absent.</td></tr>
              <tr><td>A <A href="/native/commands/clip#packet-triggers">packet trigger</A></td><td>The command that set it, with <code>hits</code> added after <code>mlen</code> and bit0 (present) clear. To replay it, take <code>hits</code> out and set bit0.</td></tr>
              <tr><td>A trigger on a control or bus event</td><td>In <A href="/native/commands/requests#clip-triggers"><code>RESP(CLIP_TRIGGERS)</code></A> instead.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EFFECT</div>
        <p>
          <code>ticks</code> and the six counters count since boot and wrap. The whole reply is ≤458
          bytes, inside one frame.
        </p>
        <p>
          Library bindings:{' '}
          <A href="/library/requests#clip-status"><code>query_status</code></A>{' '}
          (<A href="/library/types/structs#clip-status"><code>ClipStatus</code></A>) and{' '}
          <A href="/library/requests#clip-config"><code>query_config</code></A>{' '}
          (<A href="/library/types/structs#clip-settings"><code>ClipSettings</code></A>).
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <p>Idle, empty 64 KB ring, no held usages, no autolock, no packet triggers (<code>state = 0</code>, <code>free = 65536</code>):</p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '06', name: 'TYPE' },
            { value: '00', name: 'SEQ' },
            { value: '22 00', name: 'LEN' },
            { value: '0A', name: 'what' },
            { value: '00', name: 'state' },
            { value: '00 00 01 00', name: 'free' },
            { value: '00 00 00 00', name: 'total' },
            { value: '00 00 00 00', name: 'played' },
            { value: '00 00 00 00', name: 'ticks' },
            { value: '00 00', name: 'undrun' },
            { value: '00 00', name: 'ovrrun' },
            { value: '00 00', name: 'seqgap' },
            { value: '00 00', name: 'xfers' },
            { value: '00 00', name: 'xfer_err' },
            { value: '00 00', name: 'gated' },
            { value: '00', name: 'held_n' },
            { value: '00', name: 'autolk' },
            { value: '00', name: 'flags' },
            { value: '00', name: 'n_pkt' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
        <p>
          One packet trigger entry: <code>HID_IN</code> id <code>0x0102</code>, IN,{' '}
          <code>TOGGLE</code>, consume and <code>RUN</code>, selector 1, <code>hits</code>{' '}
          saturated.
        </p>
        <pre class="diagram">{`04 02 01 01 05 06 01 02 FF FF 07 20 FF 20
   class=4 HID_IN   id=0x0102   dir=1 IN   action=5 TOGGLE   flags=0x06   slen=1   mlen=2
   hits=65535   match=07 20   mask=FF 20`}</pre>
      </DocSection>

      <DocSection id="clip-triggers" title="CLIP_TRIGGERS" caption="RESP payload, what = 17">
        <p>
          The <A href="/native/commands/requests#resp"><code>RESP</code></A> payload when{' '}
          <code>what = 17</code>: the triggers{' '}
          <A href="/native/commands/clip#trigger"><code>CLIP_TRIGGER</code></A> bound to controls and bus
          events, a two-byte header then ten bytes per entry.
        </p>
        <pre class="api-signature">QUERY  what = 17  ·  RESP 2 + 10n bytes</pre>
        <p><span class="api-badge api-badge--responded">Returns RESP</span></p>
        <div class="api-response-label">PAYLOAD</div>
        <div class="table-scroll">
          <table class="byte-table">
            <thead>
              <tr><th>Offset</th><th>Field</th><th>Type</th><th>Notes</th></tr>
            </thead>
            <tbody>
              <tr><td>0</td><td><code>what</code></td><td><code>u8</code></td><td>0x11</td></tr>
              <tr><td>1</td><td><code>n</code></td><td><code>u8</code></td><td>number of entries that follow, ≤32</td></tr>
              <tr><td>+</td><td><code>class</code></td><td><code>u8</code></td><td>per entry: the <A href="/native/commands/clip#trigger">control class</A>, 10=bus event, 0xFF=any switch</td></tr>
              <tr><td>+</td><td><code>id</code></td><td><code>u16</code></td><td>per entry: the control or event kind, 0xFFFF=any, little-endian</td></tr>
              <tr><td>+</td><td><code>edge</code></td><td><code>u8</code></td><td>per entry: 0 both / 1 press or past <code>level</code> / 2 release or back</td></tr>
              <tr><td>+</td><td><code>action</code></td><td><code>u8</code></td><td>per entry: the <A href="/native/commands/clip#ctrl"><code>CLIP_CTRL</code></A> op 0..5</td></tr>
              <tr><td>+</td><td><code>flags</code></td><td><code>u8</code></td><td>per entry: b0 clear, b1 consume, b2 <code>RUN</code></td></tr>
              <tr><td>+</td><td><code>level</code></td><td><code>i32</code></td><td>per entry: as set, 0 for a switch or a bus event, little-endian</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">READBACK</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Trigger</th><th>Reports as</th></tr>
            </thead>
            <tbody>
              <tr><td>Any</td><td>In the order they were bound, which is the order the box runs them in when one report fires several.</td></tr>
              <tr><td>On a value, pad output or motion</td><td>The command that set it, with bit0 (present) clear. To replay it, set bit0 and send all 10 bytes.</td></tr>
              <tr><td>On a switch or bus event</td><td>The same, then a <code>level</code> of 0. To replay it, set bit0 and send the first 6 bytes.</td></tr>
              <tr><td>One the box refused, or had no room for</td><td>Absent.</td></tr>
              <tr><td>On a packet</td><td>In <A href="/native/commands/requests#clip"><code>RESP(CLIP)</code></A> instead.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EFFECT</div>
        <p>
          The triggers go with the clip's settings on a{' '}
          <A href="/native/commands/clip#ctrl">hard stop</A>, so an empty list can mean the box released
          them. <A href="/native/commands/requests#stats"><code>session</code></A> counts that release.
          Library binding:{' '}
          <A href="/library/requests#query-clip-triggers"><code>query_clip_triggers</code></A>.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <p>
          Two triggers, both <code>START</code>: the right trigger going past 32768, and a consumed press
          of <code>SOUTH</code>:
        </p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '06', name: 'TYPE' },
            { value: '00', name: 'SEQ' },
            { value: '16 00', name: 'LEN' },
            { value: '11', name: 'what' },
            { value: '02', name: 'n' },
            { value: '0D', name: 'class' },
            { value: '05 00', name: 'id' },
            { value: '01', name: 'edge' },
            { value: '00', name: 'action' },
            { value: '00', name: 'flags' },
            { value: '00 80 00 00', name: 'level' },
            { value: '0C', name: 'class' },
            { value: '00 00', name: 'id' },
            { value: '01', name: 'edge' },
            { value: '00', name: 'action' },
            { value: '02', name: 'flags' },
            { value: '00 00 00 00', name: 'level' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
      </DocSection>

      <DocSection id="firmware" title="FIRMWARE" caption="RESP payload, what = 11">
        <p>
          The <A href="/native/commands/requests#resp"><code>RESP</code></A> payload when{' '}
          <code>what = 11</code>: both chips' versions, the slot each is running, and what is
          staged.
        </p>
        <p>
          The only source of the host chip's version.{' '}
          <A href="/native/commands/requests#version"><code>VERSION</code></A> reports the device
          chip alone.
        </p>
        <p>
          Read it before an <A href="/native/commands/update"><code>UPDATE</code></A>:{' '}
          <code>slot_size</code> is the largest image a chip will take, and a chip whose{' '}
          <code>state</code> is <code>pending-verify</code> refuses to open one.
        </p>
        <pre class="api-signature">QUERY  what = 11  ·  RESP 17 bytes</pre>
        <p><span class="api-badge api-badge--responded">Returns RESP</span></p>
        <div class="api-response-label">PAYLOAD</div>
        <div class="table-scroll">
          <table class="byte-table">
            <thead>
              <tr><th>Offset</th><th>Field</th><th>Type</th><th>Notes</th></tr>
            </thead>
            <tbody>
              <tr><td>0</td><td><code>what</code></td><td><code>u8</code></td><td><code>11</code></td></tr>
              <tr><td>1</td><td><code>dev_major</code></td><td><code>u8</code></td><td></td></tr>
              <tr><td>2</td><td><code>dev_minor</code></td><td><code>u8</code></td><td></td></tr>
              <tr><td>3</td><td><code>dev_patch</code></td><td><code>u8</code></td><td></td></tr>
              <tr><td>4</td><td><code>dev_slot</code></td><td><code>u8</code></td><td>0 = <code>ota_0</code>, 1 = <code>ota_1</code></td></tr>
              <tr><td>5</td><td><code>dev_state</code></td><td><code>u8</code></td><td>image state, below</td></tr>
              <tr><td>6</td><td><code>host_present</code></td><td><code>u8</code></td><td>1 when the host chip has replied over the link</td></tr>
              <tr><td>7</td><td><code>host_major</code></td><td><code>u8</code></td><td>0 when <code>host_present</code> is 0</td></tr>
              <tr><td>8</td><td><code>host_minor</code></td><td><code>u8</code></td><td></td></tr>
              <tr><td>9</td><td><code>host_patch</code></td><td><code>u8</code></td><td></td></tr>
              <tr><td>10</td><td><code>host_slot</code></td><td><code>u8</code></td><td><code>0xFF</code> when <code>host_present</code> is 0</td></tr>
              <tr><td>11</td><td><code>host_state</code></td><td><code>u8</code></td><td></td></tr>
              <tr><td>12</td><td><code>slot_size</code></td><td><code>u32</code></td><td>usable bytes in a spare slot, little-endian; the same on both chips</td></tr>
              <tr><td>16</td><td><code>staged</code></td><td><code>u8</code></td><td>bit 0 device staged, bit 1 host staged</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">STATE</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Value</th><th>State</th><th>Means</th></tr>
            </thead>
            <tbody>
              <tr><td><code>0</code></td><td>new</td><td>selected but not yet booted</td></tr>
              <tr><td><code>1</code></td><td>pending-verify</td><td>booted, on probation: the rollback window</td></tr>
              <tr><td><code>2</code></td><td>valid</td><td>confirmed by the image itself</td></tr>
              <tr><td><code>3</code></td><td>invalid</td><td>the image asked to be rolled back</td></tr>
              <tr><td><code>4</code></td><td>aborted</td><td>booted once and never confirmed</td></tr>
              <tr><td><code>0xFF</code></td><td>unknown</td><td>no entry for this slot</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          Library binding:{' '}
          <A href="/library/requests#firmware-info"><code>firmware_info</code></A>.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <p>
          Both chips on <code>3.6.0</code>, device on <code>ota_1</code>, host on{' '}
          <code>ota_0</code>, both images <code>valid</code>, nothing staged:
        </p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '06', name: 'TYPE' },
            { value: '01', name: 'SEQ' },
            { value: '11 00', name: 'LEN' },
            { value: '0B', name: 'what' },
            { value: '03', name: 'devmaj' },
            { value: '06', name: 'devmin' },
            { value: '00', name: 'devpat' },
            { value: '01', name: 'devslt' },
            { value: '02', name: 'devsta' },
            { value: '01', name: 'hostpr' },
            { value: '03', name: 'hstmaj' },
            { value: '06', name: 'hstmin' },
            { value: '00', name: 'hstpat' },
            { value: '00', name: 'hstslt' },
            { value: '02', name: 'hststa' },
            { value: '00 00 0F 00', name: 'slot_size' },
            { value: '00', name: 'staged' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
      </DocSection>

      <DocSection id="rewrite" title="REWRITE" caption="RESP payload, what = 12">
        <p>
          The <A href="/native/commands/requests#resp"><code>RESP</code></A> payload when{' '}
          <code>what = 12</code>: a{' '}
          <A href="/native/commands/rewrite"><code>REWRITE</code></A> table summary, a four-byte
          header then twelve bytes per rule in table order.
        </p>
        <pre class="api-signature">QUERY  what = 12  ·  RESP 4 + 12n bytes</pre>
        <p><span class="api-badge api-badge--responded">Returns RESP</span></p>
        <div class="api-response-label">PAYLOAD</div>
        <div class="table-scroll">
          <table class="byte-table">
            <thead>
              <tr><th>Offset</th><th>Field</th><th>Type</th><th>Notes</th></tr>
            </thead>
            <tbody>
              <tr><td>0</td><td><code>what</code></td><td><code>u8</code></td><td>0x0C</td></tr>
              <tr><td>1</td><td><code>flags</code></td><td><code>u8</code></td><td>state bits below</td></tr>
              <tr><td>2</td><td><code>gen</code></td><td><code>u8</code></td><td>moves when the table changes, not on an identical re-send; see <A href="/native/commands/rewrite#lifecycle">lifecycle</A></td></tr>
              <tr><td>3</td><td><code>n</code></td><td><code>u8</code></td><td>number of rules that follow, ≤32</td></tr>
              <tr><td>+</td><td><code>cls</code></td><td><code>u8</code></td><td>per rule: the surface, as <A href="/native/commands/rewrite#rewrite"><code>REWRITE</code></A></td></tr>
              <tr><td>+</td><td><code>id</code></td><td><code>u16</code></td><td>class address, little-endian</td></tr>
              <tr><td>+</td><td><code>dir</code></td><td><code>u8</code></td><td><code>0</code> both, <code>1</code> IN, <code>2</code> OUT</td></tr>
              <tr><td>+</td><td><code>action</code></td><td><code>u8</code></td><td>the <A href="/native/commands/rewrite#actions">action</A>, 0-8</td></tr>
              <tr><td>+</td><td><code>mlen</code></td><td><code>u8</code></td><td>match length; here before <code>off</code>, the reverse of the command</td></tr>
              <tr><td>+</td><td><code>off</code></td><td><code>u16</code></td><td>patch offset, little-endian</td></tr>
              <tr><td>+</td><td><code>plen</code></td><td><code>u16</code></td><td>payload length, little-endian</td></tr>
              <tr><td>+</td><td><code>hits</code></td><td><code>u16</code></td><td>packets this rule matched as the top-ranked rule, a <code>PASS</code> included; saturating at 65535</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">FLAGS</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Bit</th><th>Mask</th><th>Set when</th></tr>
            </thead>
            <tbody>
              <tr><td>b0</td><td><code>0x01</code></td><td><code>FULL</code>: the last add was refused for capacity (a 33rd rule, or a payload the 2048-byte pool cannot hold, an overwrite included). The next change to the table clears it: an add, an overwrite, a removal or a clear. An identical re-send is no change, so a keepalive leaves it set</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EFFECT</div>
        <p>
          A line carries no match, mask or payload bytes. Read those with{' '}
          <A href="/native/commands/requests#rewrite-entry"><code>QUERY(REWRITE_ENTRY)</code></A>.{' '}
          <A href="/native/commands/requests#health"><code>HEALTH</code></A> sets{' '}
          <code>REWRITE_ON</code> (<code>0x0100</code>) while the list is non-empty.
        </p>
        <p>
          The table is PC-owned session state on the{' '}
          <A href="/native/commands/rewrite#lifecycle">same lifecycle</A> as locks, so an empty
          list can mean the box released it.{' '}
          <A href="/native/commands/requests#stats"><code>session</code></A> counts that release. Library binding:{' '}
          <A href="/library/advanced/rewrite#query-rewrite"><code>query_rewrite</code></A>.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <p>
          One rule, <code>DROP</code> on <code>EMIT</code> endpoint 1, after 42 hits, with the
          table not full:
        </p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '06', name: 'TYPE' },
            { value: '00', name: 'SEQ' },
            { value: '10 00', name: 'LEN' },
            { value: '0C', name: 'what' },
            { value: '00', name: 'flags' },
            { value: '01', name: 'gen' },
            { value: '01', name: 'n' },
            { value: '09', name: 'cls' },
            { value: '01 00', name: 'id' },
            { value: '01', name: 'dir' },
            { value: '01', name: 'action' },
            { value: '00', name: 'mlen' },
            { value: '00 00', name: 'off' },
            { value: '00 00', name: 'plen' },
            { value: '2A 00', name: 'hits' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
      </DocSection>

      <DocSection id="rewrite-entry" title="REWRITE_ENTRY" caption="RESP payload, what = 13">
        <p>
          The <A href="/native/commands/requests#resp"><code>RESP</code></A> payload when{' '}
          <code>what = 13</code>: one rule in full. The <code>QUERY</code> carries{' '}
          <code>[13][index]</code>, where <code>index</code> is the rule's line in{' '}
          <A href="/native/commands/requests#rewrite"><code>RESP(REWRITE)</code></A>.
        </p>
        <pre class="api-signature">QUERY  what = 13  ·  RESP 11 + 2 x mlen + plen bytes</pre>
        <p><span class="api-badge api-badge--responded">Returns RESP</span></p>
        <div class="api-response-label">PAYLOAD</div>
        <div class="table-scroll">
          <table class="byte-table">
            <thead>
              <tr><th>Offset</th><th>Field</th><th>Type</th><th>Notes</th></tr>
            </thead>
            <tbody>
              <tr><td>0</td><td><code>what</code></td><td><code>u8</code></td><td>0x0D</td></tr>
              <tr><td>1</td><td><code>index</code></td><td><code>u8</code></td><td>requested index</td></tr>
              <tr><td>2</td><td><code>cls</code></td><td><code>u8</code></td><td>from here on, the <A href="/native/commands/rewrite#rewrite"><code>REWRITE</code></A> payload</td></tr>
              <tr><td>3</td><td><code>id</code></td><td><code>u16</code></td><td>little-endian</td></tr>
              <tr><td>5</td><td><code>dir</code></td><td><code>u8</code></td><td><code>0</code> both, <code>1</code> IN, <code>2</code> OUT</td></tr>
              <tr><td>6</td><td><code>state</code></td><td><code>u8</code></td><td>always <code>1</code></td></tr>
              <tr><td>7</td><td><code>action</code></td><td><code>u8</code></td><td>0-8</td></tr>
              <tr><td>8</td><td><code>off</code></td><td><code>u16</code></td><td>little-endian</td></tr>
              <tr><td>10</td><td><code>mlen</code></td><td><code>u8</code></td><td>0-16</td></tr>
              <tr><td>11</td><td><code>match</code></td><td><code>u8[]</code></td><td><code>mlen</code> bytes</td></tr>
              <tr><td>11+mlen</td><td><code>mask</code></td><td><code>u8[]</code></td><td><code>mlen</code> bytes</td></tr>
              <tr><td>11+2 x mlen</td><td><code>payload</code></td><td><code>u8[]</code></td><td>the rest, <code>plen</code> bytes</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EFFECT</div>
        <p>
          Past the first two bytes it is a{' '}
          <A href="/native/commands/rewrite#rewrite"><code>REWRITE</code></A> payload that
          reinstalls the rule. An index ≥<code>n</code> gets no reply. Library binding:{' '}
          <A href="/library/advanced/rewrite#query-rewrite-entry"><code>query_rewrite_entry</code></A>.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <p>Rule 0, the <code>DROP</code> on <code>EMIT</code> endpoint 1:</p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '06', name: 'TYPE' },
            { value: '01', name: 'SEQ' },
            { value: '0B 00', name: 'LEN' },
            { value: '0D', name: 'what' },
            { value: '00', name: 'index' },
            { value: '09', name: 'cls' },
            { value: '01 00', name: 'id' },
            { value: '01', name: 'dir' },
            { value: '01', name: 'state' },
            { value: '01', name: 'action' },
            { value: '00 00', name: 'off' },
            { value: '00', name: 'mlen' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
      </DocSection>

      <DocSection id="patches" title="PATCHES" caption="RESP payload, what = 14">
        <p>
          The <A href="/native/commands/requests#resp"><code>RESP</code></A> payload when{' '}
          <code>what = 14</code>: a stored{' '}
          <A href="/native/commands/patch"><code>PATCH</code></A> set summary, a three-byte header
          then seven bytes per patch in set order. An overwrite moves a patch to the end.
        </p>
        <pre class="api-signature">QUERY  what = 14  ·  RESP 3 + 7n bytes</pre>
        <p><span class="api-badge api-badge--responded">Returns RESP</span></p>
        <div class="api-response-label">PAYLOAD</div>
        <div class="table-scroll">
          <table class="byte-table">
            <thead>
              <tr><th>Offset</th><th>Field</th><th>Type</th><th>Notes</th></tr>
            </thead>
            <tbody>
              <tr><td>0</td><td><code>what</code></td><td><code>u8</code></td><td>0x0E</td></tr>
              <tr><td>1</td><td><code>flags</code></td><td><code>u8</code></td><td>state bits below</td></tr>
              <tr><td>2</td><td><code>n</code></td><td><code>u8</code></td><td>number of patches that follow, ≤16</td></tr>
              <tr><td>+</td><td><code>section</code></td><td><code>u8</code></td><td>per patch, as <A href="/native/commands/patch#patch"><code>PATCH</code></A></td></tr>
              <tr><td>+</td><td><code>cfg</code></td><td><code>u8</code></td><td>configuration index</td></tr>
              <tr><td>+</td><td><code>index</code></td><td><code>u8</code></td><td>interface number for REPORT, string index for STRING</td></tr>
              <tr><td>+</td><td><code>offset</code></td><td><code>u16</code></td><td>little-endian</td></tr>
              <tr><td>+</td><td><code>len</code></td><td><code>u16</code></td><td>length, little-endian</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">FLAGS</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Bit</th><th>Mask</th><th>Set when</th></tr>
            </thead>
            <tbody>
              <tr><td>b0</td><td><code>0x01</code></td><td><code>APPLIED</code>: the clone is serving a non-empty patched set</td></tr>
              <tr><td>b1</td><td><code>0x02</code></td><td><code>PENDING</code>: the stored set differs from the one the clone serves (in its patches, their bytes or their order). Causes: not yet applied, changed or emptied since, refused, or stored with the <A href="/native/commands/patch#gate">opt-in</A> off</td></tr>
              <tr><td>b2</td><td><code>0x04</code></td><td><code>REFUSED</code>: the stored set failed a <A href="/native/commands/patch#ladder">check</A> at the clone's last presentation and has not changed since, so the clone serves the descriptors unpatched. The <A href="/native/commands/admin#log"><code>LOG</code></A> line names the check. A change to the set, <code>CLEAR</code>, a presentation that does not refuse it, or a detach clears it</td></tr>
              <tr><td>b3</td><td><code>0x08</code></td><td><code>FULL</code>: the last add was refused for capacity (a 17th patch, or bytes the 1024-byte pool cannot hold, an overwrite included). The next change to the set, or <code>CLEAR</code>, clears it</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EFFECT</div>
        <p>
          A line carries no patch bytes. Read those with{' '}
          <A href="/native/commands/requests#patch-entry"><code>QUERY(PATCH_ENTRY)</code></A>.{' '}
          <A href="/native/commands/requests#health"><code>HEALTH</code></A> sets{' '}
          <code>PATCH_ON</code> (<code>0x0200</code>) while b0 is set.
        </p>
        <p>
          The list is the stored set. The clone{' '}
          <A href="/native/commands/patch#presentation">serves</A> the same set while b1 is clear, and
          none while b0 is clear. With the real device unplugged, the list is the last attached
          device's set. Library binding:{' '}
          <A href="/library/advanced/patch#query-patches"><code>query_patches</code></A>.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <p>
          One applied patch, <code>bcdDevice</code> in the device descriptor (<code>offset = 12</code>,{' '}
          <code>len = 2</code>):
        </p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '06', name: 'TYPE' },
            { value: '00', name: 'SEQ' },
            { value: '0A 00', name: 'LEN' },
            { value: '0E', name: 'what' },
            { value: '01', name: 'flags' },
            { value: '01', name: 'n' },
            { value: '00', name: 'section' },
            { value: '00', name: 'cfg' },
            { value: '00', name: 'index' },
            { value: '0C 00', name: 'offset' },
            { value: '02 00', name: 'len' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
      </DocSection>

      <DocSection id="patch-entry" title="PATCH_ENTRY" caption="RESP payload, what = 15">
        <p>
          The <A href="/native/commands/requests#resp"><code>RESP</code></A> payload when{' '}
          <code>what = 15</code>: one patch in full. The <code>QUERY</code> carries{' '}
          <code>[15][entry]</code>, where <code>entry</code> is the patch's line in{' '}
          <A href="/native/commands/requests#patches"><code>RESP(PATCHES)</code></A>.
        </p>
        <pre class="api-signature">QUERY  what = 15  ·  RESP 7 + len bytes</pre>
        <p><span class="api-badge api-badge--responded">Returns RESP</span></p>
        <div class="api-response-label">PAYLOAD</div>
        <div class="table-scroll">
          <table class="byte-table">
            <thead>
              <tr><th>Offset</th><th>Field</th><th>Type</th><th>Notes</th></tr>
            </thead>
            <tbody>
              <tr><td>0</td><td><code>what</code></td><td><code>u8</code></td><td>0x0F</td></tr>
              <tr><td>1</td><td><code>entry</code></td><td><code>u8</code></td><td>requested entry</td></tr>
              <tr><td>2</td><td><code>section</code></td><td><code>u8</code></td><td>from here on, the <A href="/native/commands/patch#patch"><code>PATCH</code></A> payload</td></tr>
              <tr><td>3</td><td><code>cfg</code></td><td><code>u8</code></td><td>configuration index</td></tr>
              <tr><td>4</td><td><code>index</code></td><td><code>u8</code></td><td>interface number for REPORT, string index for STRING</td></tr>
              <tr><td>5</td><td><code>offset</code></td><td><code>u16</code></td><td>little-endian</td></tr>
              <tr><td>7</td><td><code>bytes</code></td><td><code>u8[]</code></td><td>the rest, <code>len</code> bytes</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EFFECT</div>
        <p>
          Past the first two bytes it is a{' '}
          <A href="/native/commands/patch#patch"><code>PATCH</code></A> payload that restores the
          patch. An entry ≥<code>n</code> gets no reply. Library binding:{' '}
          <A href="/library/advanced/patch#query-patch-entry"><code>query_patch_entry</code></A>.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <p>Entry 0, the <code>bcdDevice</code> patch setting <code>0x0200</code>:</p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '06', name: 'TYPE' },
            { value: '01', name: 'SEQ' },
            { value: '09 00', name: 'LEN' },
            { value: '0F', name: 'what' },
            { value: '00', name: 'entry' },
            { value: '00', name: 'section' },
            { value: '00', name: 'cfg' },
            { value: '00', name: 'index' },
            { value: '0C 00', name: 'offset' },
            { value: '00 02', name: 'bytes' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
      </DocSection>

      <DocSection id="transforms" title="TRANSFORMS" caption="RESP payload, what = 16">
        <p>
          The <A href="/native/commands/requests#resp"><code>RESP</code></A> payload when{' '}
          <code>what = 16</code>: the installed{' '}
          <A href="/native/commands/transform"><code>TRANSFORM</code></A> table, a three-byte
          header then fifteen bytes per entry in install order.
        </p>
        <pre class="api-signature">QUERY  what = 16  ·  RESP 3 + 15n bytes</pre>
        <p><span class="api-badge api-badge--responded">Returns RESP</span></p>
        <div class="api-response-label">PAYLOAD</div>
        <div class="table-scroll">
          <table class="byte-table">
            <thead>
              <tr><th>Offset</th><th>Field</th><th>Type</th><th>Notes</th></tr>
            </thead>
            <tbody>
              <tr><td>0</td><td><code>what</code></td><td><code>u8</code></td><td>0x10</td></tr>
              <tr><td>1</td><td><code>flags</code></td><td><code>u8</code></td><td>b0 = the table is full and an entry was refused</td></tr>
              <tr><td>2</td><td><code>n</code></td><td><code>u8</code></td><td>number of entries that follow, ≤32</td></tr>
              <tr><td>+</td><td><code>op</code></td><td><code>u8</code></td><td>per entry: as <A href="/native/commands/transform#transform"><code>TRANSFORM</code></A>, 0 remap, 1 swap, 2 copy</td></tr>
              <tr><td>+</td><td><code>sclass</code></td><td><code>u8</code></td><td>per entry: class of the source <A href="/native/commands/transform#kinds">control</A>, 0-3 or 12-17</td></tr>
              <tr><td>+</td><td><code>sid</code></td><td><code>u16</code></td><td>source id within the class, little-endian</td></tr>
              <tr><td>+</td><td><code>dclass</code></td><td><code>u8</code></td><td>destination class</td></tr>
              <tr><td>+</td><td><code>did</code></td><td><code>u16</code></td><td>destination id, little-endian</td></tr>
              <tr><td>+</td><td><code>level</code></td><td><code>i32</code></td><td>as set, or 0 where <A href="/native/commands/transform#pairs">the pair</A> takes no level, little-endian</td></tr>
              <tr><td>+</td><td><code>amount</code></td><td><code>i32</code></td><td>as set, or 0 where the pair takes no amount, little-endian</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">READBACK</div>
        <p>
          An entry is the 16-byte{' '}
          <A href="/native/commands/transform#transform"><code>TRANSFORM</code></A> payload that sets it,
          without the <code>state</code> byte, so a readback replays as commands.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>State</th><th>Reports as</th></tr>
            </thead>
            <tbody>
              <tr><td>An installed entry</td><td>One 15-byte line for each source, destination and level's sign.</td></tr>
              <tr><td>An entry set with the 8-byte payload</td><td><code>level</code> 0 and <code>amount</code> 65536 (×1), or <code>amount</code> 0 between two switches.</td></tr>
              <tr><td>An entry the box refused</td><td>Absent. <code>TRANSFORM</code> is fire-and-forget, so this reply is the only confirmation an entry landed.</td></tr>
              <tr><td>An entry the 32-slot table turned away</td><td>Absent, with <code>flags</code> b0 (full) set.</td></tr>
              <tr><td>An entry with a control this configuration doesn't declare</td><td>Present and unchanged. It is <A href="/native/commands/transform#cross">inert</A>, not removed, and works again once both controls bind.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">FLAGS</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Bit</th><th>Mask</th><th>Set when</th></tr>
            </thead>
            <tbody>
              <tr><td>b0</td><td><code>0x01</code></td><td><code>FULL</code>: an entry was refused because the table already held 32. Nothing is evicted, and removing any entry clears the bit</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EFFECT</div>
        <p>
          <A href="/native/commands/requests#health"><code>HEALTH</code></A> sets its{' '}
          <code>TRANSFORM_ON</code> bit (<code>0x0400</code>) while the table is non-empty.
        </p>
        <p>
          The table is PC-owned session state on the{' '}
          <A href="/native/commands/transform#clearing">same lifecycle</A> as locks and the catch
          subscription, so an empty list can mean the box released it.{' '}
          <A href="/native/commands/requests#stats"><code>session</code></A> counts that release. Library binding:{' '}
          <A href="/library/transform#query-transforms"><code>query_transforms</code></A>.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <p>
          One entry, X and Y swapped (<code>op = 1</code>, source <code>(axis 3, id 0)</code>, dest{' '}
          <code>(axis 3, id 1)</code>, <code>amount = 65536</code>), with the table not full:
        </p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '06', name: 'TYPE' },
            { value: '00', name: 'SEQ' },
            { value: '12 00', name: 'LEN' },
            { value: '10', name: 'what' },
            { value: '00', name: 'flags' },
            { value: '01', name: 'n' },
            { value: '01', name: 'op' },
            { value: '03', name: 'sclass' },
            { value: '00 00', name: 'sid' },
            { value: '03', name: 'dclass' },
            { value: '01 00', name: 'did' },
            { value: '00 00 00 00', name: 'level' },
            { value: '00 00 01 00', name: 'amount' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
      </DocSection>

    </>
  );
};

export default Requests;
