import type { Component } from 'solid-js';
import { A } from '@solidjs/router';
import { PageHeader } from '../../../shell/PageHeader';
import { DocSection } from '../../../shell/DocSection';

const Streams: Component = () => {
  return (
    <>
      <PageHeader>
        <p>
          Three live channels from <A href="/native/hardware">the box</A>: raw catch events, the same
          input decoded, and device log lines
          (<A href="/library/diagnostics">Logs &amp; counters</A>). Subscribe, then pull fixed-size{' '}
          <a href="https://en.cppreference.com/w/cpp/named_req/PODType" target="_blank" rel="noreferrer">POD</a> events off the handle.
        </p>
        <pre class="diagram">{`  medius_device_catch_events(dev, filters, n, &stream)  ──  raw events, every class
  medius_device_input_events(dev, filters, n, &stream)  ──  decoded input: edges, motion, pad values
  medius_device_logs(dev, &stream)                      ──  device log lines
          │
          ▼   a background reader thread fills a host-side queue
  medius_event_stream_recv(stream, &event)              ──  pull one (blocks)
  medius_input_stream_recv(stream, &event)              ──  the same, decoded
  medius_log_stream_recv(stream, &line)                 ──  the same, for logs
          │
          ▼   loop until MEDIUS_STATUS_ERR_DISCONNECTED
              (medius_*_stream_close from another thread ends it)
  medius_event_stream_free(stream)                      ──  unsubscribe
  medius_input_stream_free(stream)                      ──  the same, decoded
  medius_log_stream_free(stream)                        ──  the same, for logs`}</pre>
      </PageHeader>

      <DocSection id="subscribe" title="Subscribe" caption="Open an event or log stream">
        <p>
          Both calls return a <A href="/bindings/c/types#errors"><code>MediusStatus</code></A> and
          write an opaque handle through an out-param. A catch subscription is an array of{' '}
          <A href="/bindings/c/types#catch-filter"><code>MediusCatchFilter</code></A> entries from the{' '}
          <A href="/bindings/c/api#catch-filters"><code>medius_catch_filter_*</code></A> helpers. The
          call doesn't retain the array, so it can live on the stack. Fields:{' '}
          <A href="/bindings/c/types#catch-filter">Types &amp; errors</A>; classes:{' '}
          <A href="/bindings/c/types#catch-class"><code>MediusCatchClass</code></A>.
        </p>
        <pre class="api-signature">{`MediusStatus medius_device_catch_events(struct MediusDevice *dev,
                                        const MediusCatchFilter *filters,
                                        uintptr_t n_filters,
                                        struct MediusEventStream **out);

MediusStatus medius_device_logs(struct MediusDevice *dev,
                                struct MediusLogStream **out);`}</pre>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Call</th><th>Does</th></tr></thead>
            <tbody>
              <tr><td><code>medius_device_catch_events(dev, filters, n_filters, &amp;out)</code></td><td>Subscribe to everything the filters address. See <A href="/library/catch">Catch</A>.</td></tr>
              <tr><td><code>medius_device_logs(dev, &amp;out)</code></td><td>Open the device LOG channel. See <A href="/library/diagnostics">Logs</A>.</td></tr>
              <tr><td><code>medius_event_stream_clone(stream)</code> / <code>medius_log_stream_clone(stream)</code></td><td>Another handle to the same subscription. Null in &rarr; null out.</td></tr>
              <tr><td><code>medius_event_stream_free(stream)</code> / <code>medius_log_stream_free(stream)</code></td><td>Release a handle (unsubscribes when the last clone drops). Null is a no-op.</td></tr>
              <tr><td><code>medius_event_stream_close(stream)</code> / <code>medius_input_stream_close(stream)</code> / <code>medius_log_stream_close(stream)</code></td><td>End the stream for every clone; see <A href="/bindings/c/streams#close">Close</A>. Null is a no-op.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-c">{`MediusCatchFilter filters[3] = {
    /* every native button and axis, in full */
    medius_catch_filter_watch_class(MEDIUS_CLASS_BUTTON),
    medius_catch_filter_watch_axes(),
    /* plus one vendor endpoint's IN traffic, first 16 bytes of each packet */
    medius_catch_filter_with_capture(
        medius_catch_filter_inbound(
            medius_catch_filter_traffic(MEDIUS_CATCH_CLASS_VENDOR_INTERRUPT, 3)),
        16),
};

MediusEventStream *events = NULL;
medius_device_catch_events(dev, filters, 3, &events);`}</code></pre>
        <p>
          For a finger, watch <code>medius_usage_pad_touch(MEDIUS_PAD_TOUCH_FIRST)</code>, or{' '}
          <code>MEDIUS_CLASS_PAD_TOUCH</code> for both. Each yields the contact as a{' '}
          <code>MediusUsageEvent</code>, and the position as a{' '}
          <A href="/bindings/c/types#pad-touch-event"><code>MediusPadTouchEvent</code></A>.
        </p>
        <p>
          The box's table holds{' '}
          <A href="/bindings/c/types#capacities"><code>MEDIUS_MAX_CATCH_ENTRIES</code></A> (32)
          entries. More entries, or a filter the box cannot honour, fail the whole call with a distinct{' '}
          <A href="/bindings/c/types#errors"><code>MediusStatus</code></A>.
        </p>
        <div class="callout callout--info">
          <p>
            Every class at full length is more than the control link carries: under a busy mouse,
            bulk goes undrained. Lower <code>capture</code> for headroom. Queue ranking and link
            budget: <A href="/native/commands/catch#delivery">Delivery</A>.
          </p>
        </div>
      </DocSection>

      <DocSection id="receive" title="Receive" caption="Blocking, polling, and timed reads">
        <p>
          Loop a receive call until it returns <code>MEDIUS_STATUS_ERR_DISCONNECTED</code> (the
          stream closes after a <A href="/library/admin#reset">reset</A> or a{' '}
          <A href="/bindings/c/streams#close">close</A>). A dropped link leaves it open. Each call writes one event through{' '}
          <code>*out</code>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Function</th><th>Returns</th><th>Blocking</th></tr></thead>
            <tbody>
              <tr><td><code>medius_event_stream_recv(stream, &amp;out)</code></td><td><code>MediusStatus</code> (<code>MEDIUS_STATUS_ERR_DISCONNECTED</code> on close)</td><td>Yes, until the next event</td></tr>
              <tr><td><code>medius_event_stream_try_recv(stream, &amp;out)</code></td><td><code>bool</code> (<code>false</code> if the queue is empty)</td><td>No, returns at once</td></tr>
              <tr><td><code>medius_event_stream_recv_timeout(stream, timeout_ms, &amp;out)</code></td><td><code>bool</code> (<code>false</code> on timeout or close)</td><td>Up to <code>timeout_ms</code></td></tr>
              <tr><td><code>medius_event_stream_is_connected(stream)</code></td><td><code>bool</code> (<code>false</code> once the stream has closed)</td><td>No, returns at once</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">LOG STREAM</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Function</th><th>Returns</th></tr></thead>
            <tbody>
              <tr><td><code>medius_log_stream_recv(stream, &amp;out)</code></td><td><code>MediusStatus</code> (<code>MEDIUS_STATUS_ERR_DISCONNECTED</code> on close)</td></tr>
              <tr><td><code>medius_log_stream_try_recv(stream, &amp;out)</code></td><td><code>bool</code> (<code>false</code> if none queued)</td></tr>
              <tr><td><code>medius_log_stream_recv_timeout(stream, timeout_ms, &amp;out)</code></td><td><code>bool</code> (<code>false</code> on timeout or close)</td></tr>
              <tr><td><code>medius_log_stream_is_connected(stream)</code></td><td><code>bool</code> (<code>false</code> once the stream has closed)</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="events" title="Event objects" caption="Fixed-size PODs, nothing to free per event">
        <p>
          <code>medius_event_stream_recv</code> fills a{' '}
          <A href="/bindings/c/types#catch-event"><code>MediusCatchEvent</code></A>: a{' '}
          <code>kind</code> tag plus a{' '}
          <a href="https://en.cppreference.com/w/c/language/union" target="_blank" rel="noreferrer">union</a>. A usage arm holds class-tagged{' '}
          <A href="/bindings/c/types#input"><code>MediusUsage</code></A> values.
        </p>
        <p>
          Variable-length payloads are inline arrays with a count, never pointers: usages cap at{' '}
          <A href="/bindings/c/types#capacities"><code>MEDIUS_MAX_USAGES</code></A> (256), a
          captured packet at <code>MEDIUS_MAX_TRAFFIC_BYTES</code> (180). A copied event stays
          valid; nothing needs freeing.
        </p>
        <pre><code class="language-c">{`typedef struct MediusCatchEvent {
    MediusCatchEventKind kind;          // MOTION=0, USAGES=1, TRAFFIC=2, PAD_AXES=3,
                                        // PAD_MOTION=4, PAD_TOUCH=5, PAD_OUTPUT=6
    uint32_t ts_us;                     // box microseconds, wraps every ~71.6 min
    MediusClockDomain clock;            // HOST_CHIP=0, DEVICE_CHIP=1: which chip stamped ts_us
    union MediusCatchEventData data;    // read the arm for kind
} MediusCatchEvent;

struct MediusMotionEvent { int16_t dx, dy, dz, pan; };   // cursor, wheel and pan deltas

struct MediusUsageEvent {               // one class's held usages
    uint8_t class_;                     // MEDIUS_CLASS_*, any of the six
    uint8_t direction;                  // POSITIVE = the set grew, NEGATIVE = it shrank,
                                        // BOTH = the starting state
    uint16_t n;
    MediusUsage usages[256];
};

struct MediusPadAxisEvent {             // a pad's sticks and triggers
    int16_t  left_x, left_y, right_x, right_y;
    uint16_t left_trigger, right_trigger;
};

struct MediusPadMotionEvent {           // a pad's gyro and accelerometer
    int32_t gyro_x, gyro_y, gyro_z, accel_x, accel_y, accel_z;
};

struct MediusPadTouchEvent {            // one finger on the touchpad
    uint8_t  finger;                    // MEDIUS_PAD_TOUCH_FIRST or _SECOND
    uint8_t  down;
    uint16_t x, y;
};

struct MediusPadOutputEvent {           // what the game set on the pad
    uint8_t  output;                    // MEDIUS_PAD_OUTPUT_*: which fields are live
    uint16_t level, duration_ms;
    uint8_t  r, g, b;
    MediusPadEffect effect;
};

struct MediusTrafficEvent {             // one captured packet
    MediusCatchClass class_;            // which class matched
    uint16_t id;                        // endpoint no. / interface no.
    uint8_t direction;                  // POSITIVE = IN, NEGATIVE = OUT
    uint8_t flags;                      // class-specific; the kind, for BUS
    uint16_t true_len;                  // length on the bus, before capture
    uint16_t len;                       // bytes kept in bytes[]
    uint8_t bytes[180];                 // valid over bytes[0..len]
};

typedef struct MediusLogLine {          // from medius_log_stream_recv
    MediusLogLevel level;               // ERROR=0, WARN=1, INFO=2, DEBUG=3, VERBOSE=4
    char text[512];                     // NUL-terminated
} MediusLogLine;`}</code></pre>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>When <code>kind</code> is</th><th>Read</th><th>Fields</th></tr></thead>
            <tbody>
              <tr><td><code>MEDIUS_CATCH_EVENT_KIND_MOTION</code></td><td><code>data.motion</code></td><td><code>dx</code>, <code>dy</code>, <code>dz</code>, <code>pan</code> (cursor, wheel and AC Pan deltas)</td></tr>
              <tr><td><code>MEDIUS_CATCH_EVENT_KIND_USAGES</code></td><td><code>data.usages</code></td><td><code>usages[0..n]</code>, each a class-tagged <code>MediusUsage</code>, and the <code>direction</code> of the change</td></tr>
              <tr><td><code>MEDIUS_CATCH_EVENT_KIND_TRAFFIC</code></td><td><code>data.traffic</code></td><td><code>class_</code>, <code>id</code>, <code>direction</code>, <code>flags</code>, and <code>bytes[0..len]</code> of a <code>true_len</code>-byte packet</td></tr>
              <tr><td><code>MEDIUS_CATCH_EVENT_KIND_PAD_AXES</code></td><td><code>data.pad_axes</code></td><td>the six above, whichever changed</td></tr>
              <tr><td><code>MEDIUS_CATCH_EVENT_KIND_PAD_MOTION</code></td><td><code>data.pad_motion</code></td><td><code>gyro_x</code> to <code>accel_z</code>. See <A href="/bindings/c/types#pad-motion-event"><code>MediusPadMotionEvent</code></A>.</td></tr>
              <tr><td><code>MEDIUS_CATCH_EVENT_KIND_PAD_TOUCH</code></td><td><code>data.pad_touch</code></td><td><code>finger</code>, <code>down</code>, <code>x</code>, <code>y</code></td></tr>
              <tr><td><code>MEDIUS_CATCH_EVENT_KIND_PAD_OUTPUT</code></td><td><code>data.pad_output</code></td><td><code>output</code>, and the fields <A href="/bindings/c/types#pad-output-event"><code>MediusPadOutputEvent</code></A> lists for it</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          <A href="/native/architecture">Host-chip</A> stamps cover motion, native usages, a pad's
          input, <code>HID_IN</code> and native IN traffic. Device-chip stamps cover every{' '}
          <A href="/bindings/c/streams#start">starting state</A>, <code>PAD_OUTPUT</code>, <code>KEY_LIGHT</code>, <code>HID_OUT</code>, OUT traffic, <code>CONTROL</code>, <code>EMIT</code>, <code>BUS</code> and <code>CLIP_TRANSFER</code>. The chips boot independently; a{' '}
          <A href="/bindings/c/streams#timeline"><code>MediusTimeline</code></A> puts both on your clock.
        </p>
        <div class="api-response-label">INSPECTORS</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Helper</th><th>Does</th></tr></thead>
            <tbody>
              <tr><td><code>medius_usage_event_is_held(&amp;ev.data.usages, usage)</code></td><td><code>bool</code>: true if that usage is held.</td></tr>
              <tr><td><code>medius_traffic_event_truncated(&amp;ev.data.traffic)</code></td><td><code>bool</code>: true if <code>len &lt; true_len</code>, meaning the matching entry's <code>capture</code> cut the packet.</td></tr>
              <tr><td><code>medius_event_stream_dropped(stream)</code></td><td><code>uint64_t</code>: events dropped because the consumer fell behind (host-side back-pressure).</td></tr>
            </tbody>
          </table>
        </div>
        <div class="callout callout--info">
          <p>
            <code>medius_event_stream_dropped</code> counts what <em>your</em> consumer lost.{' '}
            <A href="/bindings/c/types#catch-state"><code>MediusCatchState</code></A> counts what the
            box dropped before sending: a box-wide total and a per-entry count, which names the
            expensive subscription.
          </p>
        </div>
      </DocSection>

      <DocSection id="start" title="Starting state" caption="What a stream sends first">
        <p>
          <code>medius_device_catch_events</code> starts with what each watched class holds now, ahead
          of any later event of that class. A control with no report yet reads let go, or <code>0</code>,
          and a class the real device has no control in sends nothing.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Watching</th><th>First event</th><th>Holds</th></tr></thead>
            <tbody>
              <tr><td>buttons, keys, media keys, pad buttons, fingers, keyboard lights</td><td>one <code>MediusUsageEvent</code> a class, with <code>direction</code> <code>MEDIUS_DIRECTION_BOTH</code></td><td>every watched usage held or lit, or <code>n</code> <code>0</code></td></tr>
              <tr><td>pad sticks and triggers</td><td>one <A href="/bindings/c/types#pad-axis-event"><code>MediusPadAxisEvent</code></A></td><td>every axis</td></tr>
              <tr><td>fingers</td><td>one <A href="/bindings/c/types#pad-touch-event"><code>MediusPadTouchEvent</code></A> a finger</td><td>its contact and position</td></tr>
              <tr><td>pad outputs</td><td>one <A href="/bindings/c/types#pad-output-event"><code>MediusPadOutputEvent</code></A> an output</td><td>the last value the game wrote; none if it hasn't written one</td></tr>
              <tr><td>mouse axes, pad motion, traffic</td><td>none</td><td>-</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          Check <code>direction</code> before treating a <code>MediusUsageEvent</code> as an edge. See{' '}
          <A href="/native/commands/catch#start">Catch</A>.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-c">{`MediusCatchFilter filter = medius_catch_filter_watch(medius_usage_key_light(MEDIUS_KEY_LIGHT_CAPS_LOCK));

MediusEventStream *events = NULL;
if (medius_device_catch_events(dev, &filter, 1, &events) != MEDIUS_STATUS_OK)
    return 1;

MediusCatchEvent ev;
while (medius_event_stream_recv(events, &ev) == MEDIUS_STATUS_OK) {
    if (ev.kind != MEDIUS_CATCH_EVENT_KIND_USAGES)
        continue;
    const char *when = ev.data.usages.direction == MEDIUS_DIRECTION_BOTH ? "at the start" : "now";
    printf("Caps Lock is %s %s\\n", ev.data.usages.n ? "on" : "off", when);
}
medius_event_stream_free(events);`}</code></pre>
      </DocSection>

      <DocSection id="example" title="Consume loop" caption="Subscribe, drain until it closes, free">
        <pre><code class="language-c">{`#include <medius.h>
#include <stdio.h>

int main(void) {
    MediusDevice *dev = NULL;
    if (medius_device_find(&dev) != MEDIUS_STATUS_OK) return 1;

    /* every class at 16 bytes a packet, plus one vendor endpoint's IN traffic in full */
    MediusCatchFilter filters[2] = {
        medius_catch_filter_with_capture(medius_catch_filter_everything(), 16),
        medius_catch_filter_inbound(
            medius_catch_filter_traffic(MEDIUS_CATCH_CLASS_VENDOR_INTERRUPT, 3)),
    };

    MediusEventStream *events = NULL;
    if (medius_device_catch_events(dev, filters, 2, &events) != MEDIUS_STATUS_OK) {
        char msg[256];
        medius_last_error_message(msg, sizeof msg);
        fprintf(stderr, "subscribe failed: %s\\n", msg);
        medius_device_free(dev);
        return 1;
    }

    MediusCatchEvent ev;
    while (medius_event_stream_recv(events, &ev) == MEDIUS_STATUS_OK) {
        const char *dom = ev.clock == MEDIUS_CLOCK_DOMAIN_HOST_CHIP ? "host" : "device";
        switch (ev.kind) {
        case MEDIUS_CATCH_EVENT_KIND_MOTION:
            printf("[%s %u] motion dx=%d dy=%d dz=%d\\n", dom, ev.ts_us,
                   ev.data.motion.dx, ev.data.motion.dy, ev.data.motion.dz);
            break;
        case MEDIUS_CATCH_EVENT_KIND_USAGES:
            printf("[%s %u] held usages=%u  LMB=%d  W=%d\\n", dom, ev.ts_us, ev.data.usages.n,
                   medius_usage_event_is_held(&ev.data.usages, medius_usage_button(MEDIUS_BUTTON_LEFT)),
                   medius_usage_event_is_held(&ev.data.usages, medius_usage_key(MEDIUS_KEY_W)));
            break;
        case MEDIUS_CATCH_EVENT_KIND_TRAFFIC:
            printf("[%s %u] class=%u id=0x%02X %u/%u bytes%s\\n", dom, ev.ts_us,
                   ev.data.traffic.class_, ev.data.traffic.id,
                   ev.data.traffic.len, ev.data.traffic.true_len,
                   medius_traffic_event_truncated(&ev.data.traffic) ? " (cut)" : "");
            break;
        default:                            /* the four game pad kinds */
            break;
        }
    }
    /* recv returned MEDIUS_STATUS_ERR_DISCONNECTED: a reset or a close ended the stream */
    printf("dropped while behind: %llu\\n",
           (unsigned long long)medius_event_stream_dropped(events));
    medius_event_stream_free(events);
    medius_device_free(dev);
    return 0;
}`}</code></pre>
      </DocSection>

      <DocSection id="input" title="Decoded input" caption="Edges, motion and pad values, not snapshots">
        <p>
          The box reports held-usage snapshots; <code>medius_device_input_events</code> diffs them
          into edges, so your code tracks nothing between reports. What's held when the stream starts
          raises no press, but its release is reported.
        </p>
        <pre class="api-signature">{`MediusStatus medius_device_input_events(struct MediusDevice *dev,
                                        const MediusCatchFilter *filters,
                                        uintptr_t n_filters,
                                        struct MediusInputStream **out);`}</pre>
        <p>
          Every filter must name an input class and cover both edges of a usage or both signs of an
          axis. Build them with{' '}
          <A href="/bindings/c/api#catch-filters"><code>medius_catch_filter_watch*</code></A>, or
          take all eight from <code>medius_catch_filter_all_input</code>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Function</th><th>Does</th></tr></thead>
            <tbody>
              <tr><td><code>medius_input_stream_recv(stream, &amp;out)</code></td><td>Block for the next <A href="/bindings/c/types#input-event"><code>MediusInputEvent</code></A>; <code>MEDIUS_STATUS_ERR_DISCONNECTED</code> on close.</td></tr>
              <tr><td><code>medius_input_stream_try_recv(stream, &amp;out)</code></td><td><code>bool</code>: the next queued event, or <code>false</code> if none is queued or another thread is receiving (never blocks).</td></tr>
              <tr><td><code>medius_input_stream_recv_timeout(stream, timeout_ms, &amp;out)</code></td><td><code>bool</code>: <code>false</code> on timeout or close.</td></tr>
              <tr><td><code>medius_input_stream_held(stream, class_, out, cap)</code></td><td>Write that class's held usages into <code>out[0..cap]</code>; returns the count, which exceeds <code>cap</code> when the buffer was short.</td></tr>
              <tr><td><code>medius_input_stream_dropped(stream)</code></td><td><code>uint64_t</code>: events the subscription dropped behind a slow consumer.</td></tr>
              <tr><td><code>medius_input_stream_is_connected(stream)</code></td><td><code>bool</code>: <code>false</code> once the stream has closed.</td></tr>
              <tr><td><code>medius_input_stream_close(stream)</code></td><td>End the stream; a receive blocked on it returns at once. See <A href="/bindings/c/streams#close">Close</A>.</td></tr>
              <tr><td><code>medius_input_stream_free(stream)</code></td><td>Release the handle; null is a no-op. No clone: the stream owns the held sets it diffs.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Refused with</th><th>Because the filter was</th></tr></thead>
            <tbody>
              <tr><td><code>MEDIUS_STATUS_ERR_NOT_AN_INPUT_FILTER</code></td><td>A traffic class, <code>PAD_OUTPUT</code> or <code>KEY_LIGHT</code>, which decodes into no input event.</td></tr>
              <tr><td><code>MEDIUS_STATUS_ERR_WILDCARD_NOT_INPUT</code></td><td><code>medius_catch_filter_everything</code>, which covers traffic too.</td></tr>
              <tr><td><code>MEDIUS_STATUS_ERR_HALF_EDGE_INPUT_FILTER</code></td><td>Narrowed to one edge of a usage or one sign of an axis, as <code>_on_press</code> and <code>_on_release</code> do.</td></tr>
              <tr><td><code>MEDIUS_STATUS_ERR_INVALID_ARG</code></td><td>Carrying a <code>class_</code> or a <code>direction</code> byte no constant names. <code>medius_device_catch_events</code> refuses the same two.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-c">{`MediusCatchFilter filters[MEDIUS_ALL_INPUT_FILTERS];
size_t n = medius_catch_filter_all_input(filters, MEDIUS_ALL_INPUT_FILTERS);

MediusInputStream *input = NULL;
if (medius_device_input_events(dev, filters, n, &input) != MEDIUS_STATUS_OK)
    return 1;

MediusInputEvent ev;
while (medius_input_stream_recv(input, &ev) == MEDIUS_STATUS_OK) {
    switch (ev.kind) {
    case MEDIUS_INPUT_KIND_PRESS:
    case MEDIUS_INPUT_KIND_RELEASE:
        printf("[%u] %s usage %u:%u\\n", ev.ts_us,
               ev.kind == MEDIUS_INPUT_KIND_PRESS ? "down" : "up  ",
               (unsigned)ev.usage.kind, (unsigned)ev.usage.id);
        break;
    case MEDIUS_INPUT_KIND_MOTION:
        printf("[%u] move dx=%d dy=%d dz=%d\\n", ev.ts_us, ev.dx, ev.dy, ev.dz);
        break;
    case MEDIUS_INPUT_KIND_PAD_AXES:
        printf("[%u] right stick %d, %d\\n", ev.ts_us, ev.pad_axes.right_x, ev.pad_axes.right_y);
        break;
    default:                                   /* pad motion and fingers */
        break;
    }
}
medius_input_stream_free(input);`}</code></pre>
      </DocSection>

      <DocSection id="timeline" title="Timeline" caption="Put box stamps on this machine's clock">
        <p>
          A catch stamp is microseconds on a chip's clock. It wraps every ~71.6 minutes and relates
          to no clock on this machine. A <code>MediusTimeline</code> maps it onto this machine's
          clock.
        </p>
        <pre class="api-signature">{`struct MediusTimeline *medius_timeline_new(void);
void     medius_timeline_free(struct MediusTimeline *t);
bool     medius_timeline_observe(struct MediusTimeline *t, const MediusCatchEvent *ev,
                                 uint64_t now_ns, MediusStamped *out);
bool     medius_timeline_observe_input(struct MediusTimeline *t, const MediusInputEvent *ev,
                                       uint64_t now_ns, MediusStamped *out);
void     medius_timeline_reset(struct MediusTimeline *t, uint8_t domain);
uint64_t medius_timeline_samples(struct MediusTimeline *t, uint8_t domain);`}</pre>
        <p>
          Feed every event in arrival order, with a monotonic reading as <code>now_ns</code>; the{' '}
          <A href="/bindings/c/types#stamped"><code>MediusStamped</code></A> comes back on that
          scale.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Call</th><th>Does</th></tr></thead>
            <tbody>
              <tr><td><code>medius_timeline_observe(t, &amp;ev, now_ns, &amp;out)</code></td><td>Place one event; <code>false</code> on a null argument.</td></tr>
              <tr><td><code>medius_timeline_observe_input(t, &amp;ev, now_ns, &amp;out)</code></td><td>The same for a <A href="/bindings/c/types#input-event"><code>MediusInputEvent</code></A>. One timeline orders events from both kinds of stream.</td></tr>
              <tr><td><code>medius_timeline_reset(t, domain)</code></td><td>Forget a <A href="/bindings/c/types#clock-domain"><code>MEDIUS_CLOCK_DOMAIN_*</code></A>'s rollover count and measured floor, for a chip that rebooted.</td></tr>
              <tr><td><code>medius_timeline_samples(t, domain)</code></td><td>Events observed for a domain. The floor is a minimum over these, so a handful is a loose estimate.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-c">{`MediusTimeline *tl = medius_timeline_new();

MediusCatchEvent ev;
while (medius_event_stream_recv(events, &ev) == MEDIUS_STATUS_OK) {
    struct timespec now;
    clock_gettime(CLOCK_MONOTONIC, &now);
    uint64_t now_ns = (uint64_t)now.tv_sec * 1000000000ull + (uint64_t)now.tv_nsec;

    MediusStamped at;
    if (medius_timeline_observe(tl, &ev, now_ns, &at))
        printf("%llu ns  (box %llu us, %llu ns of jitter)\\n",
               (unsigned long long)at.host_ns,
               (unsigned long long)at.box_us,
               (unsigned long long)at.excess_ns);

    /* a chip reboot restarts its clock at zero (a device-chip restart raises
       MediusCountersSnapshot.restarts): call medius_timeline_reset(tl, domain) */
}
medius_timeline_free(tl);`}</code></pre>
      </DocSection>

      <DocSection id="close" title="Close" caption="End a stream another thread is receiving on">
        <p>
          A close ends the stream for every clone. A receive blocked on it in another thread returns
          at once. Free the handle after that thread is done with it. Closing one log stream leaves
          the others reading.
        </p>
        <pre class="api-signature">{`void medius_event_stream_close(struct MediusEventStream *stream);
void medius_input_stream_close(struct MediusInputStream *stream);
void medius_log_stream_close(struct MediusLogStream *stream);`}</pre>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-c">{`#include <medius.h>
#include <pthread.h>

static void *reader(void *arg) {
    MediusEventStream *events = (MediusEventStream *)arg;
    MediusCatchEvent ev;
    while (medius_event_stream_recv(events, &ev) == MEDIUS_STATUS_OK) {
        /* ... */
    }
    return NULL;                        /* MEDIUS_STATUS_ERR_DISCONNECTED */
}

static void run(MediusEventStream *events) {
    pthread_t t;
    pthread_create(&t, NULL, reader, events);
    /* ... */
    medius_event_stream_close(events);  /* the blocked recv returns at once */
    pthread_join(t, NULL);
    medius_event_stream_free(events);   /* no thread is using it now */
}`}</code></pre>
      </DocSection>

      <DocSection id="async" title="No async" caption="Build async on the non-blocking reads">
        <div class="callout callout--warning">
          <p>
            The <A href="/bindings/c">C ABI</A> is synchronous, with no <A href="/library/features/async">async</A> API.
            Poll with <code>medius_event_stream_try_recv</code>, bound a block with{' '}
            <code>medius_event_stream_recv_timeout</code>, or run the blocking{' '}
            <code>recv</code> loop on a separate thread. Catch and log handles clone; an input stream
            does not.
          </p>
        </div>
      </DocSection>
    </>
  );
};

export default Streams;
