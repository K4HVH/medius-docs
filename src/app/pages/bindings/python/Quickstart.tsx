import type { Component } from 'solid-js';
import { A } from '@solidjs/router';
import { PageHeader } from '../../../shell/PageHeader';
import { DocSection } from '../../../shell/DocSection';

const Quickstart: Component = () => {
  return (
    <>
      <PageHeader>
        <p>
          One file: find the <A href="/native/hardware">box</A>, move, click, read one native
          event. Install with <a href="https://pip.pypa.io" target="_blank" rel="noreferrer">pip</a>{' '}
          (<code>pip install medius</code>, see <A href="/bindings/python">Install</A>). What each
          call does is in the <A href="/library">Rust Library</A> and{' '}
          <A href="/native">Native API</A>.
        </p>
        <div class="callout callout--info">
          <p>
            <span class="api-badge api-badge--executed">Fire-and-forget</span> calls return once
            queued (<A href="/native/injection#fire-and-forget">the injection model</A>);{' '}
            <span class="api-badge api-badge--responded">Blocks</span> calls wait for the box's{' '}
            <A href="/native/commands/requests">reply</A>. Both raise a{' '}
            <A href="/bindings/python/types#errors"><code>MediusError</code></A> on failure.
          </p>
        </div>
      </PageHeader>

      <DocSection id="program" title="Program" caption="Full listing">
        <pre><code class="language-python">{`import time
from medius import Device, Button, CatchFilter, InputKind, NotFoundError

try:
    with Device.find() as dev:                       # open first box + handshake
        v = dev.query_version()                      # blocks for one reply
        print(f"firmware {v.fw_major}.{v.fw_minor}.{v.fw_patch}, proto {v.proto_ver}")

        dev.move_rel(100, 0)                         # cursor 100 right
        dev.press(Button.LEFT)                       # hold left down
        time.sleep(0.02)
        dev.soft_release(Button.LEFT)                # release it

        with dev.input_events(CatchFilter.all_input()) as stream:  # subscribe to native input
            event = stream.recv_timeout(5000)                     # one event, or None after 5 s
            if event is None:
                print("no native input within 5 s")
            elif event.kind == InputKind.MOTION:
                print(f"motion  dx={event.dx} dy={event.dy} wheel={event.dz}")
            elif event.usage is not None:
                print(f"{event.kind.name.lower()}  {event.usage!r}")
            else:
                print(f"event  {event.kind.name}")      # a game pad's sticks, motion or touch
        # stream and link close on block exit
except NotFoundError:
    raise SystemExit("no medius box found: check the control-port cable")`}</code></pre>
        <div class="callout callout--info">
          <p>
            Injection reaches only the <em>game</em> PC, through the clone port. The cursor and
            click don't show on the control PC running this script. Port map:{' '}
            <A href="/native/hardware">Hardware</A>.
          </p>
        </div>
      </DocSection>

      <DocSection id="walkthrough" title="Walkthrough" caption="Each call, its kind, and its concept page">
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Call</th><th>Kind</th><th>Does</th></tr>
            </thead>
            <tbody>
              <tr>
                <td><A href="/bindings/python/api#connect"><code>Device.find()</code></A></td>
                <td><span class="api-badge api-badge--responded">Blocks</span></td>
                <td>Open the first box and run the <A href="/native/connection#handshake">handshake</A>. See <A href="/library/connection">Connection</A>.</td>
              </tr>
              <tr>
                <td><A href="/bindings/python/api#queries"><code>dev.query_version()</code></A></td>
                <td><span class="api-badge api-badge--responded">Blocks</span></td>
                <td>Read a <A href="/bindings/python/types#version"><code>Version</code></A>. See <A href="/library/requests">Requests</A>.</td>
              </tr>
              <tr>
                <td><A href="/bindings/python/api#move"><code>dev.move_rel(100, 0)</code></A></td>
                <td><span class="api-badge api-badge--executed">Fire-and-forget</span></td>
                <td>See <A href="/native/commands/move#move">MOVE</A> / <A href="/library/move">Move</A>.</td>
              </tr>
              <tr>
                <td><A href="/bindings/python/api#inject"><code>dev.press(Button.LEFT)</code></A></td>
                <td><span class="api-badge api-badge--executed">Fire-and-forget</span></td>
                <td>Sends <code>Action.PRESS</code>. See the <A href="/native/injection#fire-and-forget">injection model</A> / <A href="/library/inject">Inject</A>.</td>
              </tr>
              <tr>
                <td><A href="/bindings/python/api#inject"><code>dev.soft_release(Button.LEFT)</code></A></td>
                <td><span class="api-badge api-badge--executed">Fire-and-forget</span></td>
                <td>Sends <code>Action.SOFT_RELEASE</code>. See <A href="/native/injection">Injection</A>.</td>
              </tr>
              <tr>
                <td><A href="/bindings/python/api#streams"><code>dev.input_events(CatchFilter.all_input())</code></A></td>
                <td><span class="api-badge api-badge--executed">Fire-and-forget</span></td>
                <td>Subscribe with one <A href="/bindings/python/types#catchfilter"><code>CatchFilter</code></A> or an iterable of them; returns an <A href="/bindings/python/streams#input"><code>InputStream</code></A>. See <A href="/library/catch">Catch</A>.</td>
              </tr>
              <tr>
                <td><A href="/bindings/python/streams"><code>stream.recv_timeout(5000)</code></A></td>
                <td><span class="api-badge api-badge--responded">Blocks</span></td>
                <td>Wait up to 5 s for one <A href="/bindings/python/types#inputevent"><code>InputEvent</code></A>, or <code>None</code>. See <A href="/bindings/python/streams">Streams</A>.</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p>
          <A href="/bindings/python/types#button">Button</A> ids are on{' '}
          <A href="/native/commands/usage#buttons">Usage IDs</A>; every call is on the{' '}
          <A href="/bindings/python/api">API index</A>.
        </p>
      </DocSection>

      <DocSection id="run" title="Run it" caption="One command, expected output">
        <pre><code class="language-bash">{`python first.py
# firmware 3.6.0, proto 12
# motion  dx=8 dy=-3 wheel=0`}</code></pre>
        <p>
          The last line needs a move, a click or a key on the real device within 5 s; a game pad's
          sticks print without one, since the stream starts with their values.{' '}
          <code>CatchFilter.watch_axes()</code> narrows the subscription to a mouse's motion.
        </p>
      </DocSection>

      <DocSection id="reading" title="Reading events" caption="Four ways to pull from a stream">
        <p>
          The program uses <code>recv_timeout</code> so it can't hang.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Reader</th><th>Empty queue</th><th>Stream closed</th></tr>
            </thead>
            <tbody>
              <tr><td><A href="/bindings/python/streams"><code>stream.recv()</code></A></td><td>blocks forever</td><td>raises <A href="/bindings/python/types#subclasses"><code>DisconnectedError</code></A></td></tr>
              <tr><td><A href="/bindings/python/streams"><code>stream.recv_timeout(ms)</code></A></td><td>returns <code>None</code> after <code>ms</code></td><td>returns <code>None</code> (same as a timeout)</td></tr>
              <tr><td><A href="/bindings/python/streams"><code>stream.try_recv()</code></A></td><td>returns <code>None</code> at once</td><td>returns <code>None</code> (same as empty)</td></tr>
              <tr><td><code>for ev in stream:</code></td><td>blocks for each</td><td>loop ends without raising</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          An <A href="/bindings/python/types#inputevent"><code>InputEvent</code></A> has a{' '}
          <A href="/bindings/python/types#inputkind"><code>.kind</code></A> and the fields that kind
          fills, plus <code>.ts_us</code> and the{' '}
          <A href="/bindings/python/types#clockdomain"><code>.clock</code></A> domain that stamped it.
        </p>
        <p>
          <A href="/bindings/python/streams#subscribe"><code>dev.catch_events()</code></A> reaches
          further: held-usage snapshots, USB traffic and what the game sends a pad, each as a{' '}
          <A href="/bindings/python/types#catchevent"><code>CatchEvent</code></A>.
        </p>
      </DocSection>

      <DocSection id="errors" title="Errors" caption="Raised exceptions, not return codes">
        <p>
          Every <code>Device</code> and stream call raises on failure. Each exception is a{' '}
          <A href="/bindings/python/types#errors"><code>MediusError</code></A> subclass carrying{' '}
          <code>.status</code>, <code>.message</code>, and <code>.proto_ver</code>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>When</th><th>Raises</th></tr>
            </thead>
            <tbody>
              <tr><td><code>find()</code> with no box present</td><td><A href="/bindings/python/types#subclasses"><code>NotFoundError</code></A></td></tr>
              <tr><td>a <code>query_*</code> gets no reply in time</td><td><A href="/bindings/python/types#subclasses"><code>QueryTimeoutError</code></A></td></tr>
              <tr><td>the box runs a different protocol version</td><td><A href="/bindings/python/types#subclasses"><code>BadProtoVerError</code></A> (check <code>.proto_ver</code>)</td></tr>
              <tr><td>a call while the link is down</td><td><A href="/bindings/python/types#subclasses"><code>IoError</code></A></td></tr>
              <tr><td>a stream read after the stream closes</td><td><A href="/bindings/python/types#subclasses"><code>DisconnectedError</code></A></td></tr>
              <tr><td>any other failure</td><td>a <A href="/bindings/python/types#errors"><code>MediusError</code></A> subclass</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          Catch <code>MediusError</code> to handle them all. Full list and the{' '}
          <A href="/bindings/python/types#status"><code>Status</code></A> codes on{' '}
          <A href="/bindings/python/types">Types &amp; errors</A>;
          patterns on <A href="/bindings/python/usage">Calls &amp; errors</A>.
        </p>
      </DocSection>

      <DocSection id="cleanup" title="Closing" caption="With-block, close(), or garbage collection">
        <p>
          A <code>Device</code> and each stream hold a live connection. Any of these closes it, and
          they are safe to combine:
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Mechanism</th><th>Frees when</th></tr>
            </thead>
            <tbody>
              <tr><td><code>with Device.find() as dev:</code></td><td>the <a href="https://docs.python.org/3/reference/datamodel.html#context-managers" target="_blank" rel="noreferrer">context manager</a> exits (used twice above, for the link and the stream)</td></tr>
              <tr><td><code>dev.close()</code></td><td>you call it; a second call is a no-op</td></tr>
              <tr><td><a href="https://docs.python.org/3/glossary.html#term-garbage-collection" target="_blank" rel="noreferrer">garbage collection</a></td><td>the object is collected, via <a href="https://docs.python.org/3/reference/datamodel.html#object.__del__" target="_blank" rel="noreferrer"><code>__del__</code></a></td></tr>
            </tbody>
          </table>
        </div>
        <p>
          <A href="/bindings/python/api#connect"><code>dev.clone()</code></A> returns another handle to the same link; the connection stays
          open until the last handle is freed. See <A href="/library/lifecycle">Lifecycle</A> and the{' '}
          <A href="/library/guides/connection#keepalive">keepalive</A> thread.
        </p>
      </DocSection>
    </>
  );
};

export default Quickstart;
