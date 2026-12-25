import type { Component } from 'solid-js';
import { A } from '@solidjs/router';
import { PageHeader } from '../../../shell/PageHeader';
import { DocSection } from '../../../shell/DocSection';

const Usage: Component = () => {
  return (
    <>
      <PageHeader>
        <p>
          What each call <em>does</em> is in the <A href="/library">Rust Library</A> and{' '}
          <A href="/native">Native API</A> sections. The <A href="/bindings/c/api">API index</A>{' '}
          lists every call; <A href="/bindings/c/types">Types &amp; errors</A> every struct and enum.
        </p>
      </PageHeader>

      <DocSection id="calls" title="Fire-and-forget vs blocking" caption="Call-kind badges">
        <p>
          Both kinds return a <A href="/bindings/c/types#errors"><code>MediusStatus</code></A>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Badge</th><th>Behaviour</th><th>Fails with</th></tr>
            </thead>
            <tbody>
              <tr>
                <td><span class="api-badge api-badge--executed">Fire-and-forget</span></td>
                <td>Returns once the <A href="/native/frame">frame</A> is queued, without awaiting a reply. Move, inject, output, lock, transform, <A href="/library/led">LED</A>, <A href="/library/options">options</A>, <A href="/library/clip">clip playback</A>. See <A href="/native/injection#fire-and-forget">fire-and-forget</A>.</td>
                <td><code>MEDIUS_STATUS_ERR_IO</code> if the link is down.</td>
              </tr>
              <tr>
                <td><span class="api-badge api-badge--responded">Blocks</span></td>
                <td>Sends a QUERY and waits for the <A href="/native/hardware">box</A>'s RESP, up to the query timeout. The <A href="/bindings/c/api#queries"><code>medius_device_query_*</code></A> reads and the open/handshake calls. See <A href="/native/commands/requests#requests">Requests</A>.</td>
                <td><code>MEDIUS_STATUS_ERR_NO_REPLY</code> / <code>MEDIUS_STATUS_ERR_QUERY_TIMEOUT</code>.</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div class="callout callout--info">
          <p>
            <code>MEDIUS_STATUS_OK</code> from a{' '}
            <span class="api-badge api-badge--executed">Fire-and-forget</span> call means the writer
            took the frame, not that the box acted on it. Default reply wait:{' '}
            <A href="/bindings/c/api#module"><code>medius_default_query_timeout_ms()</code></A>; held-override keepalive cadence:{' '}
            <A href="/bindings/c/api#module"><code>medius_default_keepalive_cadence_ms()</code></A> (see{' '}
            <A href="/library/guides/connection#keepalive">keepalive</A>).
          </p>
        </div>
      </DocSection>

      <DocSection id="errors" title="Errors" caption="MediusStatus + a thread-local last error">
        <p>
          Every fallible call returns a <code>MediusStatus</code> and writes its result through an
          out-param. <code>MEDIUS_STATUS_OK</code> is <code>0</code>; on anything else the out-param
          is untouched. <A href="/bindings/c/types#errors">Types &amp; errors</A> lists every
          enumerator; <A href="/library/types/errors">Errors</A> is the canonical mapping.
        </p>
        <pre class="diagram">{`  call ──▶ MediusStatus
             │
             ├─ == OK ──▶ the out-param is valid, carry on
             └─ != OK ──▶ medius_last_error_message(buf, cap)   text (this thread)
                          medius_last_error_proto_ver()         byte (BadProtoVer only)
                          medius_last_error_update(&out)        op + status (ErrUpdate only)`}</pre>
        <div class="api-response-label">ERROR DETAIL</div>
        <pre class="api-signature">{`uintptr_t medius_last_error_message(char *buf, uintptr_t cap);
uint8_t   medius_last_error_proto_ver(void);
bool      medius_last_error_update(MediusUpdateError *out);`}</pre>
        <pre><code class="language-c">{`MediusDevice *dev = NULL;
if (medius_device_find(&dev) != MEDIUS_STATUS_OK) {
    char buf[256];
    medius_last_error_message(buf, sizeof buf);   /* NUL-terminated, truncated to cap */
    fprintf(stderr, "open failed: %s\\n", buf);
    return 1;
}`}</code></pre>
        <p>
          <A href="/bindings/c/api#module"><code>medius_last_error_message</code></A> returns the full message length in bytes (excluding
          the NUL); retry with a larger buffer on truncation.{' '}
          <A href="/bindings/c/api#module"><code>medius_last_error_proto_ver</code></A> returns the offending version byte after a{' '}
          <code>BadProtoVer</code>, else <code>0</code>.{' '}
          <A href="/bindings/c/api#update"><code>medius_last_error_update</code></A> writes the refused
          update op and status (<A href="/bindings/c/types#update-error"><code>MediusUpdateError</code></A>)
          after <code>MEDIUS_STATUS_ERR_UPDATE</code>, else returns <code>false</code>.
        </p>
        <div class="callout callout--warning">
          <p>
            The last error is <strong>thread-local and overwritten by the next <code>medius_*</code>{' '}
            call on that thread</strong>; read it right after the failing call.
          </p>
        </div>
        <div class="callout callout--info">
          <p>
            A device call returns <code>MEDIUS_STATUS_ERR_IO</code> while the link is down. The library
            reconnects by itself, and an open stream carries on (see{' '}
            <A href="/library/lifecycle#reconnect">Lifecycle</A>). A stream's blocking <code>recv</code>{' '}
            returns <code>MEDIUS_STATUS_ERR_DISCONNECTED</code> once a reset or{' '}
            <code>medius_*_stream_close</code> ends the stream.
          </p>
        </div>
      </DocSection>

      <DocSection id="lifecycle" title="Lifecycle" caption="Opaque pointers, manual free, no RAII or GC">
        <p>
          Handles are opaque, reference-counted pointers with no destructor or{' '}
          <a href="https://en.cppreference.com/w/cpp/language/raii" target="_blank" rel="noreferrer">RAII</a>.{' '}
          <code>medius_*_clone</code> adds an owner of the <em>same</em> object; call the matching{' '}
          <code>medius_*_free</code> on every handle. See{' '}
          <A href="/library/connection">Connection</A> and <A href="/library/lifecycle">Lifecycle</A>.
        </p>
        <pre class="diagram">{`  medius_device_open / _find  ──▶  MediusDevice *    (you own it)
                                        │  medius_device_clone
                                        ▼
                                   MediusDevice *    (2nd owner, same link)

  medius_device_free(handle)  ──▶  drop one owner    (NULL = no-op)
  free the last owner         ──▶  joins the reader + keepalive threads`}</pre>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Handle</th><th>Create</th><th>Clone</th><th>Free</th></tr>
            </thead>
            <tbody>
              <tr>
                <td><A href="/library/connection"><code>MediusDevice</code></A></td>
                <td><code>medius_device_open</code> · <code>_find</code> · <code>_with_mock</code></td>
                <td><code>medius_device_clone</code></td>
                <td><code>medius_device_free</code></td>
              </tr>
              <tr>
                <td><A href="/library/catch"><code>MediusEventStream</code></A></td>
                <td><code>medius_device_catch_events</code></td>
                <td><code>medius_event_stream_clone</code></td>
                <td><code>medius_event_stream_free</code></td>
              </tr>
              <tr>
                <td><A href="/bindings/c/streams#input"><code>MediusInputStream</code></A></td>
                <td><code>medius_device_input_events</code></td>
                <td>-</td>
                <td><code>medius_input_stream_free</code></td>
              </tr>
              <tr>
                <td><A href="/bindings/c/streams#timeline"><code>MediusTimeline</code></A></td>
                <td><code>medius_timeline_new</code></td>
                <td>-</td>
                <td><code>medius_timeline_free</code></td>
              </tr>
              <tr>
                <td><A href="/library/diagnostics"><code>MediusLogStream</code></A></td>
                <td><code>medius_device_logs</code></td>
                <td><code>medius_log_stream_clone</code></td>
                <td><code>medius_log_stream_free</code></td>
              </tr>
              <tr>
                <td><A href="/library/features/mock"><code>MediusMockBox</code></A></td>
                <td><code>medius_mock_new</code></td>
                <td><code>medius_mock_clone</code></td>
                <td><code>medius_mock_free</code></td>
              </tr>
              <tr>
                <td><A href="/library/clip#builder"><code>MediusClipBuilder</code></A></td>
                <td><code>medius_clip_builder_new</code></td>
                <td>-</td>
                <td><code>medius_clip_builder_free</code></td>
              </tr>
              <tr>
                <td><A href="/library/clip#frame"><code>MediusClipFrame</code></A></td>
                <td><code>medius_clip_frame_new</code></td>
                <td>-</td>
                <td><code>medius_clip_frame_free</code></td>
              </tr>
              <tr>
                <td><A href="/library/clip#handle"><code>MediusClip</code></A></td>
                <td><code>medius_device_clip</code></td>
                <td>-</td>
                <td><code>medius_clip_free</code></td>
              </tr>
            </tbody>
          </table>
        </div>
        <pre><code class="language-c">{`MediusDevice *dev = NULL;
if (medius_device_find(&dev) != MEDIUS_STATUS_OK) { return 1; }

MediusDevice *worker = medius_device_clone(dev);  /* same link, ref-counted */
/* ... use either handle from either thread ... */

medius_device_free(worker);   /* drop one owner */
medius_device_reset(dev);     /* release what this program set */
medius_device_free(dev);      /* last owner -> joins the background threads */`}</code></pre>
        <p>
          Freeing sends the box nothing, so what a program set stays in force for up to 1000 ms. Call{' '}
          <A href="/bindings/c/api#led-admin-options"><code>medius_device_reset</code></A> first to
          release it at once.
        </p>
        <p>
          A clip builder, clip frame or timeline takes calls from one thread at a time. Every other
          handle takes calls from several threads at once. Free a handle only when no other thread
          is using it. To stop a thread blocked in a receive: close the stream, let the receive
          return, then free the stream.
        </p>
        <div class="callout callout--info">
          <p>
            <code>clone(NULL)</code> returns <code>NULL</code> and every <code>*_free(NULL)</code> is
            a no-op, so cleanup needs no null checks. A stream unsubscribes when its last handle is
            freed, or at once on <code>medius_*_stream_close</code>.
          </p>
          <p>
            Catch events and log lines are fixed-size structs written into your buffer, with nothing
            to free. A <A href="/bindings/c/types#traffic-event"><code>MediusTrafficEvent</code></A>{' '}
            holds captured bytes inline (<code>bytes[MEDIUS_MAX_TRAFFIC_BYTES]</code> plus{' '}
            <code>len</code>), so a copy owns nothing and outlives its stream.
          </p>
        </div>
      </DocSection>

      <DocSection id="builders" title="Building targets" caption="Structs the generic verbs take, and their helpers">
        <p>
          Rust's generic <A href="/library/inject"><code>inject</code></A> /{' '}
          <A href="/library/move"><code>move_axis</code></A> / <A href="/library/output"><code>output</code></A> /{' '}
          <A href="/library/lock"><code>lock</code></A> targets are structs in C (
          <A href="/bindings/c/types#input"><code>MediusUsage</code></A>,{' '}
          <A href="/bindings/c/types#motion"><code>MediusMotion</code></A>,{' '}
          <A href="/bindings/c/types#output-target"><code>MediusOutputTarget</code></A>,{' '}
          <A href="/bindings/c/types#lock-target"><code>MediusLockTarget</code></A>, plus{' '}
          <A href="/bindings/c/types#catch-filter"><code>MediusCatchFilter</code></A>), each with
          helper constructors.
        </p>
        <p>
          A <code>MediusUsage</code> holds a{' '}
          <A href="/native/commands/usage#buttons">button id</A>,{' '}
          <A href="/native/commands/usage#keycodes">keycode</A>,{' '}
          <A href="/native/commands/usage#consumer">Consumer usage</A>,{' '}
          <A href="/native/commands/usage#pad-buttons">pad button id</A>,{' '}
          <A href="/native/commands/usage#pad-touch">finger</A>, or{' '}
          <A href="/native/commands/usage#key-lights">keyboard light</A>; one value serves inject, lock
          and catch. A keyboard light is set with <code>medius_device_output</code>, and can't be
          injected or locked.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Builder</th><th>Returns</th><th>For</th></tr>
            </thead>
            <tbody>
              <tr><td><code>medius_usage_button(uint8_t)</code></td><td><code>MediusUsage</code></td><td rowspan="5"><A href="/library/inject">inject</A> / <A href="/native/injection">injection model</A></td></tr>
              <tr><td><code>medius_usage_key(MediusKey)</code></td><td><code>MediusUsage</code></td></tr>
              <tr><td><code>medius_usage_media(MediusMediaKey)</code></td><td><code>MediusUsage</code></td></tr>
              <tr><td><code>medius_usage_pad_button(uint8_t)</code></td><td><code>MediusUsage</code></td></tr>
              <tr><td><code>medius_usage_pad_touch(uint8_t)</code></td><td><code>MediusUsage</code></td></tr>
              <tr><td><code>medius_usage_key_light(uint8_t)</code></td><td><code>MediusUsage</code></td><td><A href="/library/catch">catch</A> / <A href="/library/transform">transform</A> / <A href="/library/clip#input-triggers">clip triggers</A></td></tr>
              <tr><td><code>medius_motion_cursor(dx, dy)</code>, <code>_wheel(delta)</code>, <code>_pan(delta)</code></td><td><code>MediusMotion</code></td><td rowspan="2"><A href="/library/move">move</A> / <A href="/native/commands/move#move">MOVE</A></td></tr>
              <tr><td><code>medius_motion_stick(stick, x, y)</code>, <code>_trigger</code>, <code>_gyro</code>, <code>_accel</code>, <code>_finger</code></td><td><code>MediusMotion</code></td></tr>
              <tr><td><code>medius_output_target_pad_motor(uint8_t)</code>, <code>_pad_trigger</code>, <code>_pad_light</code>, <code>_key_light</code></td><td><code>MediusOutputTarget</code></td><td><A href="/library/output">output</A> / <A href="/native/commands/output">OUTPUT</A></td></tr>
              <tr><td><code>medius_lock_target_axis(uint8_t)</code></td><td><code>MediusLockTarget</code></td><td rowspan="3"><A href="/library/lock">lock</A> / <A href="/native/commands/lock">LOCK</A></td></tr>
              <tr><td><code>medius_lock_target_usage(MediusUsage)</code></td><td><code>MediusLockTarget</code></td></tr>
              <tr><td><code>medius_lock_target_pad_axis(uint8_t)</code>, <code>_pad_motion</code>, <code>_pad_motor</code>, <code>_pad_haptic</code></td><td><code>MediusLockTarget</code></td></tr>
              <tr><td><code>medius_catch_filter_watch(MediusUsage)</code></td><td><code>MediusCatchFilter</code></td><td rowspan="3"><A href="/library/catch">catch</A> / <A href="/bindings/c/api#catch-filters">all helpers</A></td></tr>
              <tr><td><code>medius_catch_filter_watch_axis(uint8_t)</code></td><td><code>MediusCatchFilter</code></td></tr>
              <tr><td><code>medius_catch_filter_traffic(MediusCatchClass, uint16_t)</code></td><td><code>MediusCatchFilter</code></td></tr>
            </tbody>
          </table>
        </div>
        <pre><code class="language-c">{`/* inject: build a usage, then apply an Action */
MediusUsage lmb = medius_usage_button(MEDIUS_BUTTON_LEFT);
medius_device_inject(dev, lmb, MEDIUS_ACTION_PRESS);
medius_device_press(dev, medius_usage_key(MEDIUS_KEY_W));   /* keys, media and pad controls inject the same way */

/* move: build a motion arm */
MediusMotion m = medius_motion_cursor(100, -50);
medius_device_move_axis(dev, m, MEDIUS_MOVE_TIMING_RIDE, MEDIUS_PENDING_MOTION_KEEP);

/* lock: an axis or a usage */
MediusLockTarget x = medius_lock_target_axis(MEDIUS_LOCK_TARGET_KIND_X);
medius_device_lock(dev, x, MEDIUS_DIRECTION_BOTH);

MediusLockTarget side = medius_lock_target_usage(medius_usage_button(MEDIUS_BUTTON_SIDE1));
medius_device_lock(dev, side, MEDIUS_DIRECTION_BOTH);

/* a game pad: weigh the native stick, and add to it */
medius_device_scale(dev, medius_lock_target_pad_axis(MEDIUS_PAD_AXIS_RIGHT_X), MEDIUS_DIRECTION_AGAINST, 40);
medius_device_move_stick(dev, MEDIUS_PAD_STICK_RIGHT, 4200, 0);`}</code></pre>
        <div class="callout callout--info">
          <p>
            Every usage but a keyboard light locks the same way:{' '}
            <code>medius_lock_target_usage(medius_usage_key(...))</code> locks a key,{' '}
            <code>medius_lock_target_axis(...)</code> an axis or the wheel. Fields:{' '}
            <A href="/bindings/c/types#lock-target">Types &amp; errors</A>.
          </p>
        </div>
        <p>
          A catch filter starts from a base that names what to observe; each modifier returns a
          narrowed copy, so one blanket can seed several entries. Fields:{' '}
          <A href="/bindings/c/types#catch-filter">Types &amp; errors</A>.
        </p>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-c">{`/* every key edge, whole report */
MediusCatchFilter keys = medius_catch_filter_watch_class(MEDIUS_CLASS_KEY);

/* one vendor endpoint's IN packets, first 16 bytes each */
MediusCatchFilter ep = medius_catch_filter_with_capture(
    medius_catch_filter_inbound(
        medius_catch_filter_traffic(MEDIUS_CATCH_CLASS_VENDOR_INTERRUPT, 3)),
    16);

MediusCatchFilter filters[2] = { keys, ep };
MediusEventStream *events = NULL;
medius_device_catch_events(dev, filters, 2, &events);   /* the array is not retained */`}</code></pre>
        <div class="callout callout--warning">
          <p>
            One usage can address both a lock and a catch entry.{' '}
            <A href="/native/commands/catch#catch">Catch</A> covers where each class is tapped and
            which ones a lock reaches; <A href="/bindings/c/streams">Streams</A> covers what comes back.
          </p>
        </div>
      </DocSection>
    </>
  );
};

export default Usage;
