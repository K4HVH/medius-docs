import type { Component } from 'solid-js';
import { A } from '@solidjs/router';
import { PageHeader } from '../../../shell/PageHeader';
import { DocSection } from '../../../shell/DocSection';
import { ByteStrip } from '../../../shell/ByteStrip';

const Raw: Component = () => {
  return (
    <>
      <PageHeader>
        <p>
          <A href="/native/commands/raw#raw"><code>RAW</code></A> places one packet or bulk transfer,
          byte for byte, on an endpoint named by number and direction: IN to the game PC, OUT to the
          real device. It enters the path after every stage that reads or rewrites a packet.
        </p>
        <pre class="diagram">{`  IN    native report --> rewrite --> lock, render, inject --> rewrite ---+
                          HID_IN                               EMIT       |
                                                                          v
                                             RAW(ep, 1) ------> [ IN queue ] --> game PC

  OUT   game PC --------> rewrite ----------------------------------------+
                          HID_OUT, VEND_INTR, VEND_BULK                   |
                                                                          v
                                             RAW(ep, 2) ------> [ OUT relay ] --> real device

  rewrite = the rewrite rules and the clip packet triggers on that surface`}</pre>
        <p>
          Standard inputs belong in{' '}
          <A href="/native/commands/inject#inject"><code>INJECT</code></A> and{' '}
          <A href="/native/commands/move#move"><code>MOVE</code></A>, which the box renders into a
          faithful report. Motors and lights belong in{' '}
          <A href="/native/commands/output#output"><code>OUTPUT</code></A>. <code>RAW</code> is for
          bytes no semantic field describes.
        </p>
        <div class="callout callout--warning">
          <p>
            <code>RAW</code> runs only under{' '}
            <A href="/native/commands/option#imperfect"><code>OPTION(IMPERFECT)</code></A>. Otherwise
            the box discards the frame with no reply. It also discards a{' '}
            <A href="/native/commands/clip#items">clip raw item</A>, counted in{' '}
            <A href="/native/commands/requests#clip"><code>gated</code></A>.
          </p>
        </div>
      </PageHeader>

      <DocSection id="raw" title="RAW" caption="One packet or bulk transfer on one endpoint">
        <p>
          <code>RAW</code> carries an endpoint address and the bytes to put there.{' '}
          <A href="/native/frame#opcodes">Opcode</A> <code>0x19</code>.
        </p>
        <pre class="api-signature">RAW  0x19  ·  payload 2 + n bytes</pre>
        <p><span class="api-badge api-badge--executed">Fire-and-forget</span></p>
        <div class="api-response-label">PAYLOAD</div>
        <div class="table-scroll">
          <table class="byte-table">
            <thead>
              <tr><th>Offset</th><th>Field</th><th>Type</th><th>Notes</th></tr>
            </thead>
            <tbody>
              <tr><td>0</td><td><code>ep_num</code></td><td><code>u8</code></td><td>endpoint number; low four bits used</td></tr>
              <tr><td>1</td><td><code>dir</code></td><td><code>u8</code></td><td><code>1</code> IN, <code>2</code> OUT (the <A href="/native/commands/lock"><code>LOCK</code></A> direction byte)</td></tr>
              <tr><td>2</td><td><code>bytes</code></td><td><code>u8[]</code></td><td>packet, verbatim; delimited by the frame <A href="/native/frame#layout"><code>LEN</code></A>, so ≤510 bytes</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">DIRECTION</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Value</th><th>Name</th><th>Effect</th></tr>
            </thead>
            <tbody>
              <tr><td><code>1</code></td><td>IN</td><td>queued on the clone's IN endpoint <code>ep_num</code> (HID interrupt, vendor interrupt or bulk) for the game PC to read</td></tr>
              <tr><td><code>2</code></td><td>OUT</td><td>relayed through the host chip to OUT endpoint <code>ep_num</code> (HID interrupt, vendor interrupt or bulk) on the real device</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">REFUSALS</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Refused when</th><th>Why</th></tr>
            </thead>
            <tbody>
              <tr><td>payload &lt;2 bytes</td><td>no endpoint address</td></tr>
              <tr><td>clone not yet configured by the game PC</td><td>clone endpoints are unarmed until the PC's <code>SET_CONFIGURATION</code></td></tr>
              <tr><td><code>dir</code> is not <code>1</code> or <code>2</code></td><td>only <code>1</code> (IN) and <code>2</code> (OUT) name an address</td></tr>
              <tr><td>IN: no cloned HID or vendor IN endpoint <code>ep_num</code></td><td>the box writes only IN endpoints it cloned</td></tr>
              <tr><td>OUT: no real-device OUT endpoint <code>ep_num</code></td><td>the host chip drops it, with no endpoint to submit to</td></tr>
              <tr><td>an interrupt packet past its <A href="/native/commands/raw#packets">limit</A></td><td>an interrupt transfer is one packet, so a split would be emitted as two reports</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EFFECT</div>
        <p>
          The bytes reach the endpoint as given. <code>RAW</code> has no reply. An{' '}
          <A href="/native/commands/raw#catch"><code>EMIT</code></A> subscription shows an IN packet
          as the game PC reads it.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <p>
          Left button down on HID interrupt IN endpoint 1: <code>ep_num = 1</code>,{' '}
          <code>dir = 1</code>, a 4-byte report:
        </p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '19', name: 'TYPE' },
            { value: '00', name: 'SEQ' },
            { value: '06 00', name: 'LEN' },
            { value: '01', name: 'ep_num' },
            { value: '01', name: 'dir' },
            { value: '01 00 00 00', name: 'bytes' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
        <p>The release, button bit clear:</p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '19', name: 'TYPE' },
            { value: '01', name: 'SEQ' },
            { value: '06 00', name: 'LEN' },
            { value: '01', name: 'ep_num' },
            { value: '01', name: 'dir' },
            { value: '00 00 00 00', name: 'bytes' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
        <p>
          A keyboard LED report, Caps Lock on, to interrupt OUT endpoint 2: <code>ep_num = 2</code>,{' '}
          <code>dir = 2</code>, one byte:
        </p>
        <ByteStrip
          fields={[
            { value: 'A5', name: 'SOF' },
            { value: '19', name: 'TYPE' },
            { value: '02', name: 'SEQ' },
            { value: '03 00', name: 'LEN' },
            { value: '02', name: 'ep_num' },
            { value: '02', name: 'dir' },
            { value: '02', name: 'bytes' },
            { value: 'lo hi', name: 'CRC16' },
          ]}
        />
        <p>
          Library bindings:{' '}
          <A href="/library/advanced/raw#raw"><code>raw</code></A>, and{' '}
          <A href="/library/advanced/raw#async"><code>raw</code></A> on <code>AsyncDevice</code>.
        </p>
      </DocSection>

      <DocSection id="packets" title="Packet size" caption="Per transfer type">
        <p>
          On the wire, OUT packets follow the endpoint's <code>wMaxPacketSize</code>, as IN packets
          do. The inter-chip relay carries a bulk payload in pieces of ≤64 bytes.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Aspect</th><th><code>dir = 1</code>, IN</th><th><code>dir = 2</code>, OUT</th></tr>
            </thead>
            <tbody>
              <tr><td>Interrupt</td><td>one packet, at most the endpoint's <code>wMaxPacketSize</code> and 64 bytes. On a HID endpoint, a packet of exactly <code>wMaxPacketSize</code> is ended by a ZLP when the endpoint's largest Input report is longer, as a native report of that length is</td><td>one packet, at most the endpoint's <code>wMaxPacketSize</code></td></tr>
              <tr><td>Bulk</td><td colspan="2">split at <code>wMaxPacketSize</code></td></tr>
              <tr><td>Bulk end</td><td colspan="2">a short packet, or a zero-length packet (ZLP) when the payload is an exact multiple of <code>wMaxPacketSize</code>. An empty <code>bytes</code> sends one ZLP</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">SPLIT</div>
        <pre class="diagram">{`  bulk, wMaxPacketSize = 64

  bytes = 130   -->   [ 64 ] [ 64 ] [ 2 ]      the 2-byte packet ends the transfer
  bytes = 128   -->   [ 64 ] [ 64 ] [ ZLP ]    an exact multiple ends on a ZLP
  bytes = 0     -->   [ ZLP ]

  HID interrupt IN, wMaxPacketSize = 8, largest Input report 20 bytes

  bytes = 7     -->   [ 7 ]                    a short packet ends the transfer
  bytes = 8     -->   [ 8 ] [ ZLP ]            a whole packet short of 20: the PC's read ends at the ZLP`}</pre>
        <div class="api-response-label">QUEUES</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Name</th><th>Behaviour</th></tr>
            </thead>
            <tbody>
              <tr><td>HID IN, 8 reports</td><td>when full, drops the oldest native zero-length packet, counted in <code>relay_drops</code>. Failing that, the oldest native report, then the oldest <code>RAW</code> one, counted in <A href="/native/commands/requests#stats"><code>tx_drops</code></A></td></tr>
              <tr><td>vendor interrupt IN, 8 packets</td><td>drops the oldest packet when full, counted in <A href="/native/commands/requests#stats"><code>relay_drops</code></A></td></tr>
              <tr><td>vendor bulk IN, 8 packets</td><td>drops the new packet when full, counted in <code>relay_drops</code>. The box polls the real device's bulk IN only while the PC reads the clone's and &lt;8 packets are queued or armed (<code>RAW</code> ones included), so only a <code>RAW</code> packet finds the queue full</td></tr>
              <tr><td>OUT relay, 16 packets across all endpoints</td><td>each waits its turn behind the real device's two-packet hold, as the PC's writes do. The PC's writes to that endpoint wait behind it, except one the clone had already taken a read for, which goes first. A packet past 16 is dropped, counted in <code>relay_drops</code></td></tr>
            </tbody>
          </table>
        </div>
        <p>
          Native reports take ≤1 place in an interrupt IN queue. The box polls the real device's endpoint only
          while the PC polls the clone's, and only as the PC takes what the last poll brought. The rest of the
          queue is room for <code>RAW</code> reports. A native bulk stream takes as many places as the PC leaves unread,
          up to all 8.
        </p>
        <p>
          An interrupt endpoint's native reports take two places in two cases: while the next report
          is fetched before the PC has the last one whole, and for 100 ms after a report reaches the
          clone too late for its poll (up to 3 s while late reports keep coming).
        </p>
        <p>
          A native STALL on an interrupt or bulk IN reaches the game PC after the reports sent before it.
          The endpoint stays halted until the PC's <code>CLEAR_FEATURE(HALT)</code>, which is relayed to
          the real device. The box never clears it.
        </p>
        <div class="callout callout--warning">
          <p>
            A bulk IN transfer longer than the queue's free slots reaches the game PC truncated. At{' '}
            <code>wMaxPacketSize = 64</code>, 510 bytes is 8 packets, the whole queue.
          </p>
        </div>
      </DocSection>

      <DocSection id="state" title="Lifetime" caption="Held until the next native report">
        <p>
          A <code>RAW</code> IN report is the last state the game PC read on that endpoint until
          the next native report replaces it.
        </p>
        <p>
          A <code>RAW</code> report takes a separate poll. No native report carries it. On an
          endpoint the real device reports on every poll, the <code>RAW</code> report is emitted
          after ≤2 native reports.
        </p>
        <pre class="diagram">{`  native report   [ btn 0 ]                            [ btn 0 ]
  RAW, dir = 1                  [ btn 1 ]
  emitted         [ btn 0 ]     [ btn 1 ]              [ btn 0 ]
                                |<- last report read ->|`}</pre>
        <div class="api-response-label">PIPELINE</div>
        <p>
          A <code>RAW</code> packet goes straight to the endpoint, past every{' '}
          <A href="/native/commands/rewrite">rewrite rule</A>,{' '}
          <A href="/native/commands/clip#packet-triggers">clip packet trigger</A>,{' '}
          <A href="/native/commands/lock"><code>LOCK</code></A>,{' '}
          <A href="/native/commands/transform"><code>TRANSFORM</code></A>,{' '}
          <A href="/native/commands/option#render">rendering</A> and{' '}
          <A href="/native/injection">injection</A>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Mechanism</th><th>Effect</th></tr>
            </thead>
            <tbody>
              <tr><td>report merging</td><td>sums motion between other queued reports and keeps each <code>RAW</code> report whole, byte for byte</td></tr>
              <tr><td>change suppression</td><td>if a <code>RAW</code> report is shaped like the mouse, keyboard or media report the box injects into, it becomes the last report emitted, the baseline for injected frames</td></tr>
              <tr><td><A href="/native/commands/output#output"><code>OUTPUT</code></A></td><td>if an <code>OUTPUT</code> and a <code>RAW</code> packet set the same motor or light, the device follows whichever reached it last</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          A <A href="/native/commands/clip#items">clip raw item</A> is the same packet on a
          clip tick, with a different release rule.
        </p>
      </DocSection>

      <DocSection id="catch" title="Catch taps" caption="Traffic classes a RAW packet raises">
        <p>
          A <code>RAW</code> IN packet raises{' '}
          <A href="/native/commands/catch#traffic-event"><code>TRAFFIC_EVENT</code></A>s on the taps it
          passes. The <A href="/native/commands/catch#catch"><code>HID_IN</code></A> and OUT taps sit
          upstream of <code>RAW</code>'s entry point.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>When</th><th>Raises</th></tr>
            </thead>
            <tbody>
              <tr><td>the game PC reads a <code>RAW</code> report off a HID IN endpoint</td><td><A href="/native/commands/catch#catch"><code>EMIT</code></A> (<code>9</code>), <code>dir = 1</code></td></tr>
              <tr><td>a <code>RAW</code> packet enters a vendor IN queue</td><td><A href="/native/commands/catch#catch"><code>VEND_INTR</code></A> (<code>6</code>) or <A href="/native/commands/catch#catch"><code>VEND_BULK</code></A> (<code>7</code>), <code>dir = 1</code>, stamped <A href="/native/commands/catch#clocks"><code>clk = 1</code></A> by the device chip. An empty packet carries the ZLP <A href="/native/commands/catch#traffic-event">flag</A>, and on bulk the end-of-transfer flag too</td></tr>
              <tr><td>the game PC reads a <code>RAW</code> packet off a vendor IN endpoint, an empty one with the ZLP flag</td><td><code>EMIT</code> (<code>9</code>), <code>dir = 1</code></td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>
    </>
  );
};

export default Raw;
