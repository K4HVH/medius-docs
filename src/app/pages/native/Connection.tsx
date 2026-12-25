import type { Component } from 'solid-js';
import { A } from '@solidjs/router';
import { PageHeader } from '../../shell/PageHeader';
import { DocSection } from '../../shell/DocSection';
import { FixLink } from '../../shell/Filter';

const Connection: Component = () => {
  return (
    <>
      <PageHeader>
        <p>
          The handshake confirms the serial device is a Medius box speaking a supported protocol
          version: one request, one reply.
        </p>
        <ul>
          <li>No baud negotiation.</li>
          <li>No login.</li>
          <li>No <code>115200</code> startup step or baud-switch command.</li>
        </ul>
      </PageHeader>

      <DocSection id="handshake" title="Handshake" caption="One round-trip">
        <ol>
          <li>
            Open the port at <code>6,000,000</code> baud
            (<A href="/native/transport">Transport</A>); <A href="/native/frame">framed binary</A>{' '}
            from the first byte.
          </li>
          <li>
            Catch the unsolicited hello (<A href="/native/connection#hello">below</A>) or send{' '}
            <A href="/native/commands/requests#version"><code>QUERY(VERSION)</code></A>; both
            produce the same{' '}
            <A href="/native/commands/requests#version"><code>RESP(VERSION)</code></A> frame.
          </li>
          <li>
            Check that reply's <code>proto_ver</code> is <code>12</code>.
          </li>
        </ol>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Reply</th><th>Meaning</th></tr>
            </thead>
            <tbody>
              <tr><td><code>proto_ver == 12</code></td><td>Speaks the protocol these pages describe.</td></tr>
              <tr><td><code>proto_ver != 12</code></td><td>Speaks a protocol these pages don't cover; commands may behave otherwise.</td></tr>
              <tr><td>No reply</td><td>Not a Medius box, or wrong port or baud.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="callout callout--warning">
          <p>
            The check is mandatory. Firmware 3.1.x and earlier report <code>4</code>. In proto 4,{' '}
            <A href="/native/commands/lock#lock"><code>LOCK</code></A>'s last byte is a state
            (<code>1</code> = lock, <code>0</code> = unlock), not a{' '}
            <A href="/native/commands/lock#scale">scale</A>.
          </p>
          <pre class="diagram">{`a proto-12 host talking to a proto-4 box

  scale = 100  (unlock)  ->  state = 100, non-zero  ->  LOCKS it
  scale =   0  (block)   ->  state = 0              ->  UNLOCKS it`}</pre>
        </div>
        <div class="api-response-label">RESP(VERSION)</div>
        <div class="table-scroll">
          <table class="byte-table">
            <thead>
              <tr><th>Offset</th><th>Field</th><th>Type</th><th>Notes</th></tr>
            </thead>
            <tbody>
              <tr><td>0</td><td><code>what</code></td><td><code>u8</code></td><td>selector, echoed; <code>0x00</code> = <code>VERSION</code></td></tr>
              <tr><td>1</td><td><code>proto_ver</code></td><td><code>u8</code></td><td>protocol version, expected <code>12</code></td></tr>
              <tr><td>2</td><td><code>fw_major</code></td><td><code>u8</code></td><td>firmware major</td></tr>
              <tr><td>3</td><td><code>fw_minor</code></td><td><code>u8</code></td><td>firmware minor</td></tr>
              <tr><td>4</td><td><code>fw_patch</code></td><td><code>u8</code></td><td>firmware patch</td></tr>
              <tr><td>5</td><td><code>mac</code></td><td><code>u8[6]</code></td><td>box MAC, a stable per-box id</td></tr>
              <tr><td>11..</td><td><code>name</code></td><td><code>ascii</code></td><td>the box's name, <code>Medius-XXXX</code> until one is set, delimited by the frame <code>LEN</code></td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection
        id="hello"
        title="Ready hello"
        caption="Unsolicited RESP(VERSION), twice per boot"
        aside={
          <span class="cross" data-search-skip data-agent-hide>
            <FixLink href="/library/update#wait-firmware-confirmed" label="Library: wait_firmware_confirmed">
              Library
            </FixLink>
          </span>
        }
      >
        <p>
          Treat either hello as ready and skip the{' '}
          <A href="/native/commands/requests#version"><code>QUERY(VERSION)</code></A>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Trigger</th><th>When</th></tr>
            </thead>
            <tbody>
              <tr><td>Power-on</td><td>Once, as the device chip boots, before any other frame.</td></tr>
              <tr><td>First contact</td><td>Once, on the first valid frame after boot, before that frame's reply. If another program has already sent a frame, a program opening the port gets neither hello and sends <code>QUERY(VERSION)</code>.</td></tr>
            </tbody>
          </table>
        </div>
        <pre class="diagram">{`  device chip boots         -->  hello, SEQ 0
  first valid frame         -->  hello, SEQ 0, then that frame's reply
  every later frame         -->  no hello
  device chip restarts      -->  hello at boot, and again on the next frame`}</pre>
        <p>
          The hello carries <A href="/native/frame#seq"><code>SEQ=0</code></A> and the same payload
          as a queried reply. A hello mid-session means the device chip restarted and lost its
          session state, such as <A href="/native/commands/lock">locks</A> and{' '}
          <A href="/native/commands/rewrite#lifecycle">rewrite rules</A>. Number queries from{' '}
          <code>1</code> to <code>255</code>, so a queried reply never looks like a hello.
        </p>
        <div class="callout callout--info">
          <p>
            The <A href="/library/connection">medius library</A>'s{' '}
            <A href="/library/connection#open"><code>open</code></A> and{' '}
            <A href="/library/connection#open"><code>find</code></A> do all of this: send{' '}
            <A href="/native/commands/requests#version"><code>QUERY(VERSION)</code></A> up to 5 times,
            waiting 250 ms for each reply, and check <code>proto_ver == 12</code> before returning a connection.
          </p>
        </div>
      </DocSection>

      <DocSection id="lost" title="Lost port" caption="USB2 unplugged or the box restarted">
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Sign</th><th>What to do</th></tr>
            </thead>
            <tbody>
              <tr><td>a read or write on the port fails</td><td>Close it, and look for the box by <A href="/native/transport">USB identity</A> until it's back. Then run the <A href="/native/connection#handshake">handshake</A> and check the <code>mac</code>.</td></tr>
              <tr><td>a hello mid-session</td><td>The port still works. Wait for <A href="/native/commands/requests#health"><code>HEALTH</code></A> <code>CLONE_CONFIGURED</code>.</td></tr>
              <tr><td>a query unanswered after 1&nbsp;s</td><td>Send it again. The library's default timeout is also 1&nbsp;s.</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          After a failed port or a hello mid-session, send everything held again: locks, transforms,
          subscriptions, pad values, outputs, presses and the clip.
        </p>
      </DocSection>

      <DocSection id="disconnect" title="Disconnect" caption="Last frame before a program exits">
        <p>
          Send <A href="/native/commands/admin#reset"><code>RESET</code></A> with <code>flags</code>{' '}
          <code>0x00</code>, wait for the write to finish, then close the port.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>The program</th><th>Host-set state</th></tr>
            </thead>
            <tbody>
              <tr><td>sends <code>RESET</code> last</td><td>Released at once: injection, pad values, outputs, locks, transforms, the clip and everything else in <A href="/native/commands/admin#reset"><code>RESET</code>'s list</A>.</td></tr>
              <tr><td>closes the port or crashes without it</td><td>The same release, <A href="/native/injection#safety">1000 ms after its last frame</A>.</td></tr>
              <tr><td>either</td><td><A href="/native/commands/option">Options</A>, the box's name and stored <A href="/native/commands/patch">patches</A> stay.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>
    </>
  );
};

export default Connection;
