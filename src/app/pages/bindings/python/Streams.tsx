import type { Component } from 'solid-js';
import { A } from '@solidjs/router';
import { PageHeader } from '../../../shell/PageHeader';
import { DocSection } from '../../../shell/DocSection';

const Streams: Component = () => {
  return (
    <>
      <PageHeader>
        <p>
          <A href="/native/hardware">The box</A> has two live channels: the traffic it carries
          (<A href="/library/catch">Catch</A>: native input and the USB bytes behind it) and its log
          lines (<A href="/library/diagnostics">Logs &amp; counters</A>). What an event{' '}
          <em>means</em> is on those pages.
        </p>
        <pre class="diagram">{`  real mouse / keyboard / pad        the traffic the box carries
            │   (also relayed         (vendor endpoints, control
            │    to the game PC)       transactions, bus events)
            ▼                                  ▼
   ┌─────────────────┐                         ┌─────────────┐
   │   Medius box    │ catch_events(filters) ─▶│ EventStream │ ─▶ recv() ─▶ CatchEvent
   │                 │                         ├─────────────┤
   │                 │ input_events(filters) ─▶│ InputStream │ ─▶ recv() ─▶ InputEvent
   │                 │                         ├─────────────┤
   │                 │ logs()                ─▶│  LogStream  │ ─▶ recv() ─▶ LogLine
   └─────────────────┘                         └─────────────┘`}</pre>
        <p>
          <code>catch_events</code> returns the box's held-usage snapshots.{' '}
          <A href="/bindings/python/streams#input"><code>input_events</code></A> reads the same
          subscription, diffs the snapshots into press and release edges, and yields motion and a
          game pad's values as they come.
        </p>
        <div class="callout callout--info">
          <p>
            Every stream is a{' '}
            <a href="https://docs.python.org/3/reference/datamodel.html#context-managers" target="_blank" rel="noreferrer">context manager</a>{' '}
            and an iterable. <code>with</code> releases the subscription on exit, and{' '}
            <code>for item in stream:</code> drains it until it closes. A{' '}
            <A href="/library/lifecycle#reconnect">dropped link</A> leaves it open.
          </p>
        </div>
      </PageHeader>

      <DocSection id="subscribe" title="Subscribe" caption="Open an event, input, or log stream">
        <p>
          All three are <A href="/bindings/python/api">Device</A> calls that send the box a
          subscribe request.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Call</th><th>Returns</th><th>Channel</th></tr></thead>
            <tbody>
              <tr><td><A href="/bindings/python/api#streams"><code>dev.catch_events(filters)</code></A></td><td><code>EventStream</code></td><td>what the filters name: input, what the game sends a pad, a keyboard's lights, raw HID, vendor endpoints, control transactions, bus events (see <A href="/library/catch">Catch</A>)</td></tr>
              <tr><td><A href="/bindings/python/api#streams"><code>dev.input_events(filters)</code></A></td><td><code>InputStream</code></td><td>the same input, decoded into press and release edges, motion and pad values (see <A href="/bindings/python/streams#input">below</A>)</td></tr>
              <tr><td><A href="/bindings/python/api#streams"><code>dev.logs()</code></A></td><td><code>LogStream</code></td><td>device log lines (see <A href="/library/diagnostics">Logs &amp; counters</A>)</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          <code>filters</code> is one <A href="/bindings/python/types#catchfilter"><code>CatchFilter</code></A>{' '}
          or an iterable of them, each an address (a{' '}
          <A href="/bindings/python/types#catchclass"><code>CatchClass</code></A> plus an id in it)
          with an optional direction and capture. The box holds a 32-entry table.
        </p>
        <pre class="api-signature">{`CatchFilter.watch(usage)                # one Button, Key, MediaKey, PadButton, PadTouch or KeyLight
CatchFilter.watch_axis(axis)            # one Axis
CatchFilter.watch_class(input_class)    # every usage in one Class
CatchFilter.watch_axes()                # X, Y, the wheel and AC Pan
CatchFilter.watch_pad_axis(axis)        # one PadAxis
CatchFilter.watch_pad_axes()            # every stick axis and trigger
CatchFilter.watch_pad_motion()          # the gyro and accelerometer
CatchFilter.watch_pad_output(output)    # one PadOutput, PadMotor, PadHaptic or PadLight
CatchFilter.watch_pad_outputs()         # everything the game sends the pad
CatchFilter.all_input()                 # a list: all eight input classes
CatchFilter.traffic(traffic_class, id)  # one endpoint, interface, or EP number
CatchFilter.traffic_class(traffic_class) # every id in one TrafficClass
CatchFilter.everything()                # every class, every id, one table entry
  .with_direction(direction)            # a Direction, default BOTH
  .with_capture(n)                      # bytes kept per event, default 0 = whole packet
  .on_press() / .on_release()           # one edge of an input filter
  .inbound() / .outbound()              # one flow of a traffic filter`}</pre>
        <p>
          Classes and their ids are on <code>CatchClass</code>; matching order on{' '}
          <A href="/native/commands/catch#matching">The table</A>. For a finger, use{' '}
          <code>watch(PadTouch.FIRST)</code>, or <code>watch_class(Class.PAD_TOUCH)</code> for both: each
          yields the contact as a <code>UsageSnapshot</code>, and the position as a{' '}
          <A href="/bindings/python/types#padtouchevent"><code>PadTouchEvent</code></A>.
        </p>
        <div class="api-response-label">STARTING STATE</div>
        <p>
          An <code>EventStream</code> starts with the{' '}
          <A href="/native/commands/catch#start">state of what it watches</A>, ahead of any change, and
          gets it again if the library has to subscribe again. A control the real device hasn't reported
          yet reads as released, or <code>0</code>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Watched</th><th>Starts with</th></tr></thead>
            <tbody>
              <tr><td>buttons, keys, media, pad buttons, fingers, a keyboard's lights</td><td>one <A href="/bindings/python/types#usagesnapshot"><code>UsageSnapshot</code></A> a class, of the watched usages held or lit now (empty if none is). Its <code>direction</code> is <code>Direction.BOTH</code>, so it isn't an edge</td></tr>
              <tr><td>stick axes and triggers</td><td>one <A href="/bindings/python/types#padaxisevent"><code>PadAxisEvent</code></A></td></tr>
              <tr><td>a finger</td><td>one <A href="/bindings/python/types#padtouchevent"><code>PadTouchEvent</code></A>, as well as its class's snapshot</td></tr>
              <tr><td>what the game sends a pad</td><td>one <A href="/bindings/python/types#padoutputevent"><code>PadOutputEvent</code></A> for each output the game has written</td></tr>
              <tr><td>mouse axes, gyro and accelerometer, traffic</td><td>nothing</td></tr>
            </tbody>
          </table>
        </div>
        <div class="callout callout--warning">
          <p>
            Subscribing checks the filters locally first. It raises <code>CatchTableFullError</code>{' '}
            when this process's subscriptions together need &gt;32 entries (the box's table),{' '}
            <code>CaptureNotApplicableError</code> for a capture on anything but a traffic class, and{' '}
            <code>EmptySubscriptionError</code> for no filters.
          </p>
          <p>
            A <em>box</em>-side refusal gets no reply (subscribing is{' '}
            <A href="/native/injection#fire-and-forget">fire-and-forget</A>).{' '}
            <A href="/bindings/python/api#queries"><code>dev.query_catch()</code></A> reads back what
            the box holds in <A href="/bindings/python/types#catchstate"><code>CatchState.entries</code></A>.
          </p>
        </div>
        <div class="callout callout--info">
          <p>
            Every class at full length is more than the control link carries: under a busy mouse, a
            bulk trace goes undrained. Queue ranking and link budget:{' '}
            <A href="/native/commands/catch#delivery">Delivery</A>.
          </p>
        </div>
      </DocSection>

      <DocSection id="receive" title="Receive" caption="Blocking, polling, timed, and iterated reads">
        <p>
          Every stream has these four reads plus <code>is_connected</code> and <code>close()</code>. Shown for <code>EventStream</code>{' '}
          (yielding <A href="/bindings/python/types#catchevent"><code>CatchEvent</code></A>);{' '}
          <code>InputStream</code> and <code>LogStream</code> yield{' '}
          <A href="/bindings/python/types#inputevent"><code>InputEvent</code></A> and{' '}
          <A href="/bindings/python/types#logline"><code>LogLine</code></A>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Method</th><th>Returns</th><th>Behaviour</th></tr></thead>
            <tbody>
              <tr><td><code>recv()</code></td><td><code>CatchEvent</code></td><td>Blocks for the next item. Raises <A href="/bindings/python/types#subclasses"><code>DisconnectedError</code></A> once a reset or <code>close()</code> ends the stream.</td></tr>
              <tr><td><code>try_recv()</code></td><td><code>Optional[CatchEvent]</code></td><td>Returns immediately; <code>None</code> if nothing is queued.</td></tr>
              <tr><td><code>recv_timeout(ms)</code></td><td><code>Optional[CatchEvent]</code></td><td>Waits up to <code>ms</code> milliseconds; <code>None</code> on timeout.</td></tr>
              <tr><td><code>for ev in stream:</code></td><td>yields each item</td><td>Loops on <code>recv()</code>; ends when the stream closes (no exception).</td></tr>
              <tr><td><code>clone()</code></td><td><code>EventStream</code></td><td>A second handle to the same subscription; the queue is shared. <code>EventStream</code> and <code>LogStream</code> only.</td></tr>
              <tr><td><code>is_connected</code></td><td><code>bool</code></td><td>Whether the stream is still open, a dropped link included. A <code>None</code> from <code>try_recv()</code> or <code>recv_timeout()</code> can't tell a closed stream from an empty one.</td></tr>
              <tr><td><code>close()</code> / <code>with stream:</code></td><td>none</td><td>End the stream for every handle on it and free this one. A <code>recv()</code> blocked in another thread raises <code>DisconnectedError</code> at once. Automatic on <code>with</code> exit; garbage collection frees one handle and leaves the stream open for the others.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">CLOSE FROM ANOTHER THREAD</div>
        <pre><code class="language-python">{`import threading
from medius import CatchFilter, Device

def read(events):
    for ev in events:          # ends when the stream closes
        print(ev)

with Device.find() as dev:
    events = dev.catch_events(CatchFilter.everything())
    reader = threading.Thread(target=read, args=(events,))
    reader.start()
    ...
    events.close()             # the loop ends at once
    reader.join()`}</code></pre>
        <p><code>InputStream</code> has no <code>clone()</code>; open a second one instead.</p>
      </DocSection>

      <DocSection id="events" title="Event objects" caption="Dataclasses recv() returns">
        <p>
          Every object here is a{' '}
          <a href="https://docs.python.org/3/library/dataclasses.html" target="_blank" rel="noreferrer">dataclass</a>.
        </p>
        <pre class="diagram">{`CatchEvent
 ├─ kind    : CatchEventKind       MOTION = 0 · USAGES = 1 · TRAFFIC = 2 · PAD_AXES = 3
 │                                 PAD_MOTION = 4 · PAD_TOUCH = 5 · PAD_OUTPUT = 6
 ├─ ts_us   : int                  box microseconds; wraps every ~71.6 min
 ├─ clock   : ClockDomain          HOST_CHIP = 0 (real device side) · DEVICE_CHIP = 1 (clone side)
 ├─ payload : the event the kind names
 │
 ├─ .motion  → MotionEvent | None      None unless kind == MOTION
 │               dx, dy, dz, pan
 ├─ .usages  → UsageSnapshot | None    None unless kind == USAGES
 │               usages[], cls, direction, is_held(usage)
 ├─ .traffic → TrafficEvent | None     None unless kind == TRAFFIC
 │               catch_class, id, direction, flags,
 │               true_len, bytes, truncated()
 └─ .pad_axes · .pad_motion · .pad_touch · .pad_output
                 None unless kind names it`}</pre>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Payload</th><th>Fields</th><th>Methods</th></tr></thead>
            <tbody>
              <tr><td><A href="/bindings/python/types#motionevent"><code>MotionEvent</code></A></td><td><code>dx: int</code>, <code>dy: int</code>, <code>dz: int</code>, <code>pan: int</code> (the relative deltas at the merge point)</td><td>none</td></tr>
              <tr><td><A href="/bindings/python/types#usagesnapshot"><code>UsageSnapshot</code></A></td><td><code>usages: List[Usage]</code>, <code>cls: Class</code>, <code>direction: Direction</code></td><td><code>is_held(usage)</code>: the <A href="/bindings/python/types#input"><code>Usage</code></A> or enum member is in the snapshot</td></tr>
              <tr><td><A href="/bindings/python/types#trafficevent"><code>TrafficEvent</code></A></td><td><code>catch_class: CatchClass</code>, <code>id: int</code>, <code>direction: Direction</code>, <code>flags: int</code>, <code>true_len: int</code>, <code>bytes: bytes</code></td><td><code>truncated()</code>, <code>setup()</code>, <code>data()</code>, <code>control_status()</code>, <code>transfer_status()</code>, <code>bus_event()</code>, <code>bulk_end_of_transfer()</code>, <code>zlp()</code>, <code>rule_acted()</code></td></tr>
              <tr><td><A href="/bindings/python/types#padaxisevent"><code>PadAxisEvent</code></A></td><td><code>left_x</code>, <code>left_y</code>, <code>right_x</code>, <code>right_y</code>, <code>left_trigger</code>, <code>right_trigger</code></td><td>none</td></tr>
              <tr><td><A href="/bindings/python/types#padmotionevent"><code>PadMotionEvent</code></A></td><td><code>gyro_x</code>, <code>gyro_y</code>, <code>gyro_z</code>, <code>accel_x</code>, <code>accel_y</code>, <code>accel_z</code></td><td>none</td></tr>
              <tr><td><A href="/bindings/python/types#padtouchevent"><code>PadTouchEvent</code></A></td><td><code>finger: PadTouch</code>, <code>down: bool</code>, <code>at: Touch</code></td><td>none</td></tr>
              <tr><td><A href="/bindings/python/types#padoutputevent"><code>PadOutputEvent</code></A></td><td><code>output: PadOutput</code>, and the field that output sets</td><td>none</td></tr>
              <tr><td><A href="/bindings/python/types#inputevent"><code>InputEvent</code></A></td><td><code>kind: InputKind</code>, <code>usage: Optional[Usage]</code>, <code>dx</code>/<code>dy</code>/<code>dz</code>/<code>pan</code>, <code>pad_axes</code>, <code>pad_motion</code>, <code>pad_touch</code>, <code>ts_us</code>, <code>clock</code></td><td><code>is_press</code>, <code>is_release</code></td></tr>
              <tr><td><A href="/bindings/python/types#logline"><code>LogLine</code></A></td><td><A href="/bindings/python/types#loglevel"><code>level: LogLevel</code></A>, <code>text: str</code></td><td>none</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          Field meanings are on <A href="/bindings/python/types">Types &amp; errors</A>; held{' '}
          <A href="/native/commands/usage">usage ids</A> come from the{' '}
          <a href="https://www.usb.org/document-library/hid-usage-tables-14" target="_blank" rel="noreferrer">HID usage tables</a>.{' '}
          One method reads each class's <code>flags</code>:
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Method</th><th>Classes</th></tr></thead>
            <tbody>
              <tr><td><code>zlp()</code></td><td>the packet classes</td></tr>
              <tr><td><code>bulk_end_of_transfer()</code></td><td><code>VENDOR_BULK</code></td></tr>
              <tr><td><A href="/bindings/python/types#controlstatus"><code>control_status()</code></A></td><td><code>CONTROL</code></td></tr>
              <tr><td><code>transfer_status()</code></td><td><code>CLIP_TRANSFER</code></td></tr>
              <tr><td><code>bus_event()</code></td><td><code>BUS</code></td></tr>
            </tbody>
          </table>
        </div>
        <div class="callout callout--info">
          <p>
            Subtract two stamps only when their <code>clock</code> domains match; a{' '}
            <A href="/bindings/python/streams#timeline"><code>Timeline</code></A> puts them on this
            machine's clock.
          </p>
        </div>
        <div class="callout callout--info">
          <p>
            <code>EventStream</code> and <code>InputStream</code> have a <code>dropped</code>{' '}
            property (<code>int</code>): events the host-side queue shed before you read them. The
            box-side count is on{' '}
            <A href="/bindings/python/types#catchstate"><code>CatchState</code></A>, box-wide and{' '}
            <A href="/bindings/python/types#catchentry">per entry</A>. <code>LogStream</code> has
            none.
          </p>
        </div>
      </DocSection>

      <DocSection id="example" title="Consume loop" caption="Subscribe, iterate, react">
        <pre><code class="language-python">{`from medius import Device, CatchFilter, CatchEventKind, Button, Direction

with Device.find() as dev:
    filters = [
        CatchFilter.watch_axes(),                     # cursor and wheel
        CatchFilter.watch(Button.LEFT),               # one button only
    ]
    with dev.catch_events(filters) as events:
        for ev in events:                      # ends when the stream closes
            if ev.kind == CatchEventKind.MOTION:
                m = ev.motion
                print(f"moved {m.dx},{m.dy}  wheel {m.dz}")
            elif ev.kind == CatchEventKind.USAGES:
                held = ev.usages.is_held(Button.LEFT)
                if ev.usages.direction == Direction.BOTH:   # the starting state
                    print("left starts", "down" if held else "up")
                else:
                    print("left goes", "down" if held else "up")
            if events.dropped:
                print("fell behind:", events.dropped, "dropped")`}</code></pre>
        <div class="api-response-label">TRAFFIC EVENTS</div>
        <pre><code class="language-python">{`from medius import Device, CatchFilter, CatchEventKind, TrafficClass

VI = TrafficClass.VENDOR_INTERRUPT
filters = [
    CatchFilter.traffic_class(VI).with_capture(16),  # the rest, 16 bytes
    CatchFilter.traffic(VI, 3),                      # this one, whole packets
    CatchFilter.traffic_class(TrafficClass.BUS),     # resets, configures, detach
]

with Device.find() as dev:
    with dev.catch_events(filters) as events:
        for ev in events:
            if ev.kind != CatchEventKind.TRAFFIC:
                continue
            t = ev.traffic
            cut = " (cut)" if t.truncated() else ""
            print(f"{ev.ts_us:>10} {ev.clock.name:<11} {t.catch_class.name:<16} "
                  f"ep={t.id:#04x} {t.direction.name:<8} "
                  f"{len(t.bytes)}/{t.true_len} bytes{cut}  {t.bytes.hex(' ')}")`}</code></pre>
        <p>
          <code>truncated()</code> separates a clipped capture from a short packet: a
          16-byte capture of a 64-byte report and a real 16-byte report differ only in{' '}
          <code>true_len</code>.
        </p>
        <div class="api-response-label">NON-BLOCKING POLL</div>
        <pre><code class="language-python">{`from medius import CatchFilter, Device

with Device.find() as dev:
    with dev.catch_events(CatchFilter.everything().with_capture(16)) as events:
        while events.is_connected:
            ev = events.recv_timeout(50)   # wakes every 50 ms, for other work
            if ev is not None:
                print(ev)`}</code></pre>
        <div class="api-response-label">READBACK</div>
        <pre><code class="language-python">{`st = dev.query_catch()
if st.table_full:
    print("a filter was refused: the box's 32-entry table is full")
for e in st.entries:
    print(f"{e.filter!r}  dropped={e.dropped}")
print("box-wide dropped:", st.dropped, " clock age:", st.clock.age_ms)`}</code></pre>
      </DocSection>

      <DocSection id="input" title="Decoded input" caption="Edges, motion and pad values, not snapshots">
        <p>
          The box reports a held-usage snapshot per report;{' '}
          <A href="/bindings/python/api#streams"><code>dev.input_events(filters)</code></A> diffs
          each against the stream's held set and yields the edges. Motion and a game pad's values
          come through as the box reports them.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Member</th><th>Returns</th><th>Does</th></tr></thead>
            <tbody>
              <tr><td><code>recv()</code> / <code>try_recv()</code> / <code>recv_timeout(ms)</code></td><td><A href="/bindings/python/types#inputevent"><code>InputEvent</code></A></td><td>as on <code>EventStream</code>. Receives run one at a time; <code>try_recv()</code> returns <code>None</code> while another thread receives.</td></tr>
              <tr><td><code>held(input_class)</code></td><td><code>List[Usage]</code></td><td>Which usages of one <A href="/bindings/python/types#class"><code>Class</code></A> this stream currently holds.</td></tr>
              <tr><td><code>dropped</code></td><td><code>int</code></td><td>Events the queue shed before you read them.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>State</th><th>The stream yields</th></tr></thead>
            <tbody>
              <tr><td>a usage held as the stream opens</td><td>no press; its release, once it comes</td></tr>
              <tr><td>a pad's sticks, triggers and fingers as the stream opens</td><td>one <code>PAD_AXES</code> event, and one <code>PAD_TOUCH</code> event a finger</td></tr>
              <tr><td>a usage let go while the box had <A href="/library/lifecycle#restart">lost the subscription</A></td><td>its release, once the library has subscribed again</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          Every filter must name an input class and cover both edges of a usage or both signs of an
          axis.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Exception</th><th>Filter</th></tr></thead>
            <tbody>
              <tr><td><A href="/bindings/python/types#subclasses"><code>NotAnInputFilterError</code></A></td><td>a traffic class, <code>PAD_OUTPUT</code> or <code>KEY_LIGHT</code></td></tr>
              <tr><td><code>WildcardNotInputError</code></td><td><code>everything()</code></td></tr>
              <tr><td><code>HalfEdgeInputFilterError</code></td><td>one narrowed to an edge or a sign, as <code>on_press()</code> does</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-python">{`from medius import Class, CatchFilter, Device, InputKind

with Device.find() as dev:
    with dev.input_events(CatchFilter.all_input()) as inputs:
        for ev in inputs:
            if ev.kind == InputKind.MOTION:
                print(f"{ev.ts_us:>10}  move {ev.dx},{ev.dy} wheel {ev.dz}")
            elif ev.kind == InputKind.PAD_AXES:
                print(f"{ev.ts_us:>10}  right stick {ev.pad_axes.right_x},{ev.pad_axes.right_y}")
            elif ev.usage is not None:
                edge = "down" if ev.is_press else "up"
                print(f"{ev.ts_us:>10}  {ev.usage!r} {edge}")
                print("   still held:", inputs.held(Class.KEY))`}</code></pre>
      </DocSection>

      <DocSection id="timeline" title="Timeline" caption="Put box stamps on this machine's clock">
        <p>
          A catch stamp is microseconds on a chip's clock. It wraps every ~71.6 minutes and relates
          to no clock on this machine. <code>Timeline</code> maps it onto this machine's clock.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Member</th><th>Returns</th><th>Does</th></tr></thead>
            <tbody>
              <tr><td><code>observe(event, now_ns=None)</code></td><td><A href="/bindings/python/types#stamped"><code>Stamped</code></A></td><td>Place one <A href="/bindings/python/types#catchevent"><code>CatchEvent</code></A> or <A href="/bindings/python/types#inputevent"><code>InputEvent</code></A> on this machine's clock; both kinds order on one timeline. <code>now_ns</code> defaults to <a href="https://docs.python.org/3/library/time.html#time.monotonic_ns" target="_blank" rel="noreferrer"><code>time.monotonic_ns()</code></a>.</td></tr>
              <tr><td><code>reset(domain)</code></td><td>none</td><td>Forget one <A href="/bindings/python/types#clockdomain"><code>ClockDomain</code></A>'s rollover count and measured floor, for a chip that rebooted.</td></tr>
              <tr><td><code>samples(domain)</code></td><td><code>int</code></td><td>Events observed for a domain; the floor is a minimum over these.</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          Feed every event in arrival order. Each domain is tracked separately; the mapping improves
          as it runs.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-python">{`from medius import CatchFilter, Device, Timeline

with Device.find() as dev:
    with dev.catch_events(CatchFilter.watch_axes()) as events, Timeline() as time:
        for ev in events:
            at = time.observe(ev)
            print(f"{at.host_ns:>16} ns  box {at.box_us} us  +{at.excess_ns} jitter")`}</code></pre>
        <p>
          <code>excess_ns</code> is how much later than the measured floor the event arrived:
          jitter, not latency.
        </p>
      </DocSection>

      <DocSection id="async" title="No async" caption="Build async on the non-blocking reads">
        <div class="callout callout--warning">
          <p>
            The streams are synchronous, with no <code>async def</code> or <code>await</code>{' '}
            methods. To feed an event loop, run <code>recv_timeout(ms)</code> or{' '}
            <code>try_recv()</code> on a worker thread (or in{' '}
            <a href="https://docs.python.org/3/library/asyncio-eventloop.html#asyncio.loop.run_in_executor" target="_blank" rel="noreferrer"><code>run_in_executor</code></a>). See{' '}
            <A href="/library/features/async">Async</A>.
          </p>
        </div>
      </DocSection>
    </>
  );
};

export default Streams;
