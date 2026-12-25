import type { Component } from 'solid-js';
import { A } from '@solidjs/router';
import { PageHeader } from '../../../shell/PageHeader';
import { DocSection } from '../../../shell/DocSection';

const Api: Component = () => {
  return (
    <>
      <PageHeader>
        <p>
          Every <code>medius_*</code> call in <A href="/bindings/c"><code>medius.h</code></A>, grouped.
          Semantics are in the <A href="/library">Rust library</A> (the{' '}
          <a href="https://crates.io/crates/medius" target="_blank" rel="noreferrer">medius crate</a>)
          and <A href="/native">Native API</A>; structs, enums and constants on{' '}
          <A href="/bindings/c/types">Types &amp; errors</A>; streams on{' '}
          <A href="/bindings/c/streams">Streams</A>.
        </p>
        <p>
          Most calls are <A href="/native/injection#fire-and-forget">fire-and-forget</A>: they
          return once the <A href="/native/frame">frame</A> is queued. Queries,{' '}
          <code>open</code> and <code>find</code> block for the{' '}
          <A href="/native/hardware">box</A>'s <A href="/native/commands/requests">reply</A>.
        </p>
        <p>
          A call returns a <A href="/bindings/c/types#errors"><code>MediusStatus</code></A>{' '}
          (<code>MEDIUS_STATUS_OK</code> is 0) and writes its result through an out-param, unless its row
          names another type. A <code>*_free</code> or <code>*_close</code> returns nothing.{' '}
          <A href="/bindings/c/api#module"><code>medius_last_error_message()</code></A> gives the calling thread's last failure text.
        </p>
        <div class="api-response-label">CALLING CONVENTION</div>
        <pre><code class="language-c">{`MediusDevice *dev = NULL;
if (medius_device_find(&dev) != MEDIUS_STATUS_OK) {
    char buf[256];
    medius_last_error_message(buf, sizeof buf);   /* why it failed */
    return 1;
}
MediusVersion v;
medius_device_query_version(dev, &v);             /* result written to &v */
medius_device_free(dev);`}</code></pre>
        <div class="callout callout--info">
          <p>
            Opaque handles (<code>MediusDevice</code>, <code>MediusEventStream</code>,{' '}
            <code>MediusInputStream</code>, <code>MediusTimeline</code>, <code>MediusLogStream</code>,{' '}
            <code>MediusClip</code>, <code>MediusClipBuilder</code>, <code>MediusClipFrame</code>,{' '}
            <code>MediusMockBox</code>) are yours to free, each with a matching <code>*_free</code>.
          </p>
          <p>
            Events and log lines are fixed-size structs with nothing to free per event; see{' '}
            <A href="/bindings/c/usage#lifecycle">Lifecycle</A>.
          </p>
        </div>
      </PageHeader>

      <DocSection id="connect" title="Connecting & lifecycle" caption="Open, share, and release the link">
        <p>See <A href="/library/connection">Connection</A> and <A href="/library/lifecycle">Lifecycle</A>.</p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Function</th><th>Does</th></tr></thead>
            <tbody>
              <tr><td><code>medius_device_open(const char *path, MediusDevice **out)</code></td><td>Open a serial path and <A href="/native/connection#handshake">handshake</A>. On Linux, <code>MEDIUS_STATUS_ERR_PORT_BUSY</code> if another process holds the port.</td></tr>
              <tr><td><code>medius_device_find(MediusDevice **out)</code></td><td>Open the first box found by USB id. On Linux, <code>MEDIUS_STATUS_ERR_PORT_BUSY</code> if another process holds that box's port.</td></tr>
              <tr><td><code>medius_device_clone(const MediusDevice *dev)</code></td><td>Another handle to the same link (ref-counted); returns <code>MediusDevice *</code>. Null in &rarr; null out.</td></tr>
              <tr><td><code>medius_device_free(MediusDevice *dev)</code></td><td>Free a handle; joins the reader/<A href="/library/guides/connection#keepalive">keepalive</A> threads when the last clone drops. It sends the box nothing: see <A href="/bindings/c/usage#lifecycle">Lifecycle</A>. Null is a no-op.</td></tr>
              <tr><td><code>medius_find_ports(MediusPortInfo *out, uintptr_t cap, uintptr_t *out_total)</code></td><td>List present ports into <code>out</code> (up to <code>cap</code>); writes the total to <code>*out_total</code> and returns the number written, a <code>uintptr_t</code>. See <A href="/bindings/c/types#portinfo"><code>MediusPortInfo</code></A>.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="discovery" title="Discovery" caption="Enumerate boxes and open one by identity">
        <p>See <A href="/library/discovery">Discovery</A>.</p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Function</th><th>Does</th></tr></thead>
            <tbody>
              <tr><td><code>medius_list(MediusBoxInfo *out, uintptr_t cap, uintptr_t *out_total)</code></td><td>Enumerate every connected box into <code>out</code> (up to <code>cap</code>). Reads each box's version, and its cloned-device info if it speaks this protocol (a box on another protocol has <code>has_device</code> 0). On Linux, a box whose port another process holds is left out. A box on firmware before 3.4.0 runs at 4&nbsp;Mbaud and isn't listed: open it by its port with <code>medius_device_open_for_update</code>. Writes the total to <code>*out_total</code> and returns the number written, a <code>uintptr_t</code>. See <A href="/bindings/c/types#box-info"><code>MediusBoxInfo</code></A>.</td></tr>
              <tr><td><code>medius_device_open_by_id(const char *id, MediusDevice **out)</code></td><td>Open the box whose identity matches <code>id</code> (device MAC hex or CH343 serial) and handshake. <code>MEDIUS_STATUS_ERR_BAD_PROTO_VER</code> when that box speaks another protocol, <code>MEDIUS_STATUS_ERR_NOT_FOUND</code> when no box matches, <code>MEDIUS_STATUS_ERR_PORT_BUSY</code> when none matches and another process holds a box's port.</td></tr>
              <tr><td><code>medius_device_find_mouse_box(MediusDevice **out)</code></td><td>Open the first box whose clone is a mouse. If none is found and a connected box is on another protocol, returns <code>MEDIUS_STATUS_ERR_BAD_PROTO_VER</code> (that box's clone can't be read). If none is found and another process holds a box's port, returns <code>MEDIUS_STATUS_ERR_PORT_BUSY</code>.</td></tr>
              <tr><td><code>medius_device_find_keyboard_box(MediusDevice **out)</code></td><td>Open the first box whose clone is a keyboard, with the same errors.</td></tr>
              <tr><td><code>medius_device_find_pad_box(MediusDevice **out)</code></td><td>Open the first box whose clone is a game pad, with the same errors.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="move" title="Motion" caption="Mouse axes, sticks, triggers and motion sensors">
        <p>See <A href="/library/move">Move</A>. <code>+x</code> right, <code>+y</code> down.</p>
        <div class="api-response-label">MOUSE AXES</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Function</th><th>Does</th></tr></thead>
            <tbody>
              <tr><td><code>medius_device_move_rel(MediusDevice *dev, int16_t dx, int16_t dy)</code></td><td>Move the cursor by a signed 16-bit delta.</td></tr>
              <tr><td><code>medius_device_wheel(MediusDevice *dev, int16_t delta)</code></td><td>Scroll the wheel.</td></tr>
              <tr><td><code>medius_device_move_rel_now(MediusDevice *dev, int16_t dx, int16_t dy)</code></td><td>Move the cursor, bypassing <A href="/library/options#set-movement-riding">movement riding</A>.</td></tr>
              <tr><td><code>medius_device_wheel_now(MediusDevice *dev, int16_t delta)</code></td><td>Scroll, bypassing movement riding.</td></tr>
              <tr><td><code>medius_device_pan(MediusDevice *dev, int16_t delta)</code></td><td>Scroll horizontally (AC Pan).</td></tr>
              <tr><td><code>medius_device_pan_now(MediusDevice *dev, int16_t delta)</code></td><td>Pan, bypassing movement riding.</td></tr>
              <tr><td><code>medius_device_flush_motion(MediusDevice *dev)</code></td><td>Emit the motion held by movement riding, now.</td></tr>
              <tr><td><code>medius_device_discard_motion(MediusDevice *dev)</code></td><td>Drop the motion held by movement riding.</td></tr>
              <tr><td><code>medius_device_move_axis(MediusDevice *dev, MediusMotion motion, uint8_t timing, uint8_t pending)</code></td><td>Move a mouse axis or pad control, from a <A href="/bindings/c/api#builders"><code>medius_motion_*</code></A> value. <code>timing</code> is a <A href="/bindings/c/types#move-timing"><code>MEDIUS_MOVE_TIMING_*</code></A> value and <code>pending</code> a <A href="/bindings/c/types#pending-motion"><code>MEDIUS_PENDING_MOTION_*</code></A> one.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">GAME PAD CONTROLS</div>
        <p>
          A pad control moves to a value, which stays until the next move of that control. How it
          combines with the native value is on <A href="/native/commands/move#pad-values">Pad values</A>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Function</th><th>Does</th></tr></thead>
            <tbody>
              <tr><td><code>medius_device_move_stick(MediusDevice *dev, uint8_t stick, int32_t x, int32_t y)</code></td><td>Move both axes of a <A href="/bindings/c/types#pad-ids"><code>MEDIUS_PAD_STICK_*</code></A>, in one report. See <A href="/library/move#move-stick">move_stick</A>.</td></tr>
              <tr><td><code>medius_device_move_trigger(MediusDevice *dev, uint8_t trigger, int32_t value)</code></td><td>Move a <code>MEDIUS_PAD_TRIGGER_*</code>. See <A href="/library/move#move-trigger">move_trigger</A>.</td></tr>
              <tr><td><code>medius_device_move_gyro(MediusDevice *dev, int32_t x, int32_t y, int32_t z)</code></td><td>Move the gyro, in thousandths of a degree a second. See <A href="/library/move#move-gyro">move_gyro</A>.</td></tr>
              <tr><td><code>medius_device_move_accel(MediusDevice *dev, int32_t x, int32_t y, int32_t z)</code></td><td>Move the accelerometer, in millionths of g. See <A href="/library/move#move-accel">move_accel</A>.</td></tr>
              <tr><td><code>medius_device_move_finger(MediusDevice *dev, uint8_t finger, uint16_t x, uint16_t y)</code></td><td>Set where an injected <code>MEDIUS_PAD_TOUCH_*</code> finger is, from the touchpad's top left. <A href="/bindings/c/api#inject"><code>medius_device_press</code></A> puts it down. See <A href="/library/move#move-finger">move_finger</A>.</td></tr>
              <tr><td><code>medius_device_move_stick_now</code><br /><code>medius_device_move_trigger_now</code><br /><code>medius_device_move_gyro_now</code><br /><code>medius_device_move_accel_now</code><br /><code>medius_device_move_finger_now</code></td><td>The same arguments. The value is emitted in the next report, without spreading. See <A href="/library/move#pad-now">the _now forms</A>.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="callout callout--info">
          <p>
            While a dongle or puck has no pad connected, the box discards pad moves, presses and
            outputs. The library sends them again once a pad connects.
          </p>
        </div>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-c">{`/* right stick 12000 further right, until the next move of it */
medius_device_move_stick(dev, MEDIUS_PAD_STICK_RIGHT, 12000, 0);
medius_device_move_stick(dev, MEDIUS_PAD_STICK_RIGHT, 0, 0);      /* back to native */

/* a finger: its position, then the contact */
medius_device_move_finger(dev, MEDIUS_PAD_TOUCH_FIRST, 30000, 20000);
medius_device_press(dev, medius_usage_pad_touch(MEDIUS_PAD_TOUCH_FIRST));

/* it's down, so another position slides it; the release lifts it */
medius_device_move_finger(dev, MEDIUS_PAD_TOUCH_FIRST, 45000, 20000);
medius_device_soft_release(dev, medius_usage_pad_touch(MEDIUS_PAD_TOUCH_FIRST));`}</code></pre>
      </DocSection>

      <DocSection id="inject" title="Inject" caption="Drive any momentary usage">
        <p>
          One verb set over a <A href="/bindings/c/types#input"><code>MediusUsage</code></A> (button, key,
          media, pad button or pad finger). Build it with the <A href="/bindings/c/api#builders">input helpers</A>; see{' '}
          <A href="/library/inject">Inject</A>, the <A href="/native/injection">injection model</A>, and
          the id spaces on <A href="/native/commands/usage">Usage IDs</A>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Function</th><th>Does</th></tr></thead>
            <tbody>
              <tr><td><code>medius_device_inject(MediusDevice *dev, MediusUsage input, uint8_t action)</code></td><td>Apply a <A href="/bindings/c/types#action"><code>MediusAction</code></A> to a usage.</td></tr>
              <tr><td><code>medius_device_press(MediusDevice *dev, MediusUsage input)</code></td><td>Sends <code>MEDIUS_ACTION_PRESS</code>. A finger goes down where <A href="/bindings/c/api#move"><code>medius_device_move_finger</code></A> set it.</td></tr>
              <tr><td><code>medius_device_soft_release(MediusDevice *dev, MediusUsage input)</code></td><td>Sends <code>MEDIUS_ACTION_SOFT_RELEASE</code>.</td></tr>
              <tr><td><code>medius_device_force_release(MediusDevice *dev, MediusUsage input)</code></td><td>Sends <code>MEDIUS_ACTION_FORCE_RELEASE</code>.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="callout callout--info">
          <p>
            A <A href="/bindings/c/types#key"><code>MediusKey</code></A>{' '}
            or <A href="/bindings/c/types#media-key"><code>MediusMediaKey</code></A> is a raw HID usage.
          </p>
          <p>
            A keyboard light isn't input: these calls refuse one with{' '}
            <code>MEDIUS_STATUS_ERR_INVALID_ARG</code>. Set it with{' '}
            <A href="/bindings/c/api#output"><code>medius_device_output</code></A>.
          </p>
        </div>
      </DocSection>

      <DocSection id="output" title="Output" caption="Motors, trigger effects and lights">
        <p>
          Build the target and the value with the{' '}
          <A href="/bindings/c/api#builders">output helpers</A>. What each target takes is on{' '}
          <A href="/library/output#values">Output</A>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Function</th><th>Does</th></tr></thead>
            <tbody>
              <tr><td><code>medius_device_output(MediusDevice *dev, MediusOutputTarget target, MediusOutputValue value)</code></td><td>Set an output. The value replaces the game's until it's released. A value of another kind or outside the target's range is <code>MEDIUS_STATUS_ERR_INVALID_ARG</code> and sends no frame.</td></tr>
              <tr><td><code>medius_device_release_output(MediusDevice *dev, MediusOutputTarget target)</code></td><td>Release an output: the device goes back to what the game last set.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-c">{`medius_device_output(dev, medius_output_target_pad_motor(MEDIUS_PAD_MOTOR_LOW),
                     medius_output_value_level(30000));
medius_device_output(dev, medius_output_target_pad_light(MEDIUS_PAD_LIGHT_COLOUR),
                     medius_output_value_colour(255, 0, 0));
medius_device_output(dev, medius_output_target_pad_trigger(MEDIUS_PAD_TRIGGER_RIGHT),
                     medius_output_value_effect(medius_trigger_effect_weapon(2, 5, 8)));
medius_device_output(dev, medius_output_target_key_light(MEDIUS_KEY_LIGHT_CAPS_LOCK),
                     medius_output_value_on(true));

medius_device_release_output(dev, medius_output_target_pad_motor(MEDIUS_PAD_MOTOR_LOW));`}</code></pre>
      </DocSection>

      <DocSection id="lock" title="Locks" caption="Weigh native input">
        <p>
          See <A href="/library/lock">Lock</A>, and{' '}
          <A href="/library/lock#pad">Game pad controls</A> for the directions and scales each takes.{' '}
          <code>target</code> is a{' '}
          <A href="/bindings/c/types#lock-target"><code>MediusLockTarget</code></A>, <code>dir</code> a{' '}
          <A href="/bindings/c/types#direction"><code>MediusDirection</code></A> constant and{' '}
          <code>what</code> a <A href="/bindings/c/types#blanket"><code>MediusBlanket</code></A> one.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Function</th><th>Does</th></tr></thead>
            <tbody>
              <tr><td><code>medius_device_scale(MediusDevice *dev, MediusLockTarget target, uint8_t dir, int16_t scale)</code></td><td>Keep <code>scale</code> percent of a target in one direction, from <code>_MIN</code> (-255) to <code>_MAX</code> (255): <code>MEDIUS_LOCK_SCALE_BLOCK</code> (0) blocks, <code>_PASS</code> (100) passes untouched, and a negative reverses what it keeps (mouse axes, stick axes and motion axes only).</td></tr>
              <tr><td><code>medius_device_scale_all(MediusDevice *dev, uint8_t what, uint8_t dir, int16_t scale)</code></td><td>The same over a whole group. On a pad group, a control that doesn't take the direction or scale is skipped.</td></tr>
              <tr><td><code>medius_device_lock(MediusDevice *dev, MediusLockTarget target, uint8_t dir)</code></td><td>Block a target on a direction: scale 0.</td></tr>
              <tr><td><code>medius_device_unlock(MediusDevice *dev, MediusLockTarget target, uint8_t dir)</code></td><td>Back to passing untouched: scale 100.</td></tr>
              <tr><td><code>medius_device_lock_all(MediusDevice *dev, uint8_t what, uint8_t dir)</code></td><td>Blanket block a whole class.</td></tr>
              <tr><td><code>medius_device_unlock_all(MediusDevice *dev, uint8_t what, uint8_t dir)</code></td><td>Release a blanket block.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">REFUSALS</div>
        <p>A refused call sends no frame.</p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Status</th><th>When</th></tr></thead>
            <tbody>
              <tr><td><code>MEDIUS_STATUS_ERR_INVALID_ARG</code></td><td>A <code>dir</code> or <code>what</code> no constant names. Also a keyboard light, a pad light or one axis of a finger's position as the target: those are for <A href="/bindings/c/api#transforms">transforms</A>.</td></tr>
              <tr><td><code>MEDIUS_STATUS_ERR_LOCK_SCALE_RANGE</code></td><td>A scale below <code>-255</code> or above <code>255</code>.</td></tr>
              <tr><td><code>MEDIUS_STATUS_ERR_LOCK_SCALE_USAGE</code></td><td>A negative scale on a usage, trigger, motor or haptic actuator.</td></tr>
              <tr><td><code>MEDIUS_STATUS_ERR_LOCK_DIRECTION</code></td><td><code>MEDIUS_DIRECTION_NEGATIVE</code> on a trigger, motor or haptic actuator.</td></tr>
              <tr><td><code>MEDIUS_STATUS_ERR_RELATIVE_DIRECTION</code></td><td><code>MEDIUS_DIRECTION_WITH</code> or <code>_AGAINST</code> on a usage, motor or haptic actuator.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="callout callout--warning">
          <p>A negative percent inverts: <code>-100</code> on an axis flips it exactly. The delta's sign before weighing picks the direction, so a negative on one direction leaves the other alone.</p>
          <p>A scale auto-clears unless the <A href="/library/guides/connection#keepalive">keepalive</A> holds it. <code>MEDIUS_DIRECTION_WITH</code> and <code>_AGAINST</code> on a mouse axis need a live <A href="/native/commands/lock#bearing">bearing</A> (<code>medius_device_set_bearing</code>).</p>
        </div>
      </DocSection>

      <DocSection id="led-admin-options" title="LED, admin & options" caption="Status light, resets, persistent settings">
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Function</th><th>Does</th></tr></thead>
            <tbody>
              <tr><td><code>medius_device_led(MediusDevice *dev, uint8_t target, uint8_t mode, uint8_t level)</code></td><td>Drive a status LED: a <A href="/bindings/c/types#led-target"><code>MEDIUS_LED_TARGET_*</code></A> and a <A href="/bindings/c/types#led-mode"><code>MEDIUS_LED_MODE_*</code></A> value. See <A href="/library/led">LED</A>.</td></tr>
              <tr><td><code>medius_device_reset(MediusDevice *dev)</code></td><td>Release everything a program set, back to passthrough: injection, pad values, outputs, locks, transforms, rewrite rules, the clip, catch subscriptions and LED overrides. An open event or input stream ends. See <A href="/library/admin#reset">reset</A>.</td></tr>
              <tr><td><code>medius_device_factory_reset(MediusDevice *dev)</code></td><td>What <code>medius_device_reset</code> does, then the box erases its stored name, options and learned devices and reboots. See <A href="/library/admin#factory-reset">factory_reset</A>.</td></tr>
              <tr><td><code>medius_device_reapply(MediusDevice *dev)</code></td><td>Re-send the active settings.</td></tr>
              <tr><td><code>medius_device_reconnect(MediusDevice *dev)</code></td><td>Rescan, reopen this box, and re-apply held state (<A href="/library/lifecycle#reconnect">reconnect</A>). <code>MEDIUS_STATUS_ERR_BAD_PROTO_VER</code> if the box replies on another protocol, and the handle stays disconnected.</td></tr>
              <tr><td><code>medius_device_reboot(MediusDevice *dev, uint8_t target)</code></td><td>Reboot a chip to run or download mode: a <A href="/bindings/c/types#reboot-target"><code>MEDIUS_REBOOT_TARGET_*</code></A> value.</td></tr>
              <tr><td><code>medius_device_allow_imperfect_clones(MediusDevice *dev, bool allow)</code></td><td>Opt in to cloning a device the box can't clone faithfully; this also opens the advanced control layer. If the toggle re-presents the clone, the session is released, and the library re-sends what it holds once the new clone is up. See <A href="/library/options">Options</A>.</td></tr>
              <tr><td><code>medius_device_set_movement_riding(MediusDevice *dev, bool enabled, uint32_t window_ms)</code></td><td>Set movement riding (the window is rounded to whole ms); <code>enabled == false</code> clears the window.</td></tr>
              <tr><td><code>medius_device_set_emit_pace(MediusDevice *dev, uint8_t mode, uint16_t hz, uint16_t force_hz)</code></td><td>Pick the pace (<code>hz</code> is the target for <code>FIXED</code>) and the advertised rate (<code>force_hz</code>, 0 = the native interval). Both go in one frame. A <code>mode</code> no constant names is <code>MEDIUS_STATUS_ERR_INVALID_ARG</code> and sends nothing. See <A href="/library/options">Options</A>.</td></tr>
              <tr><td><code>medius_device_set_name(MediusDevice *dev, const char *name)</code></td><td>Set the box's human-readable name (1-32 printable ASCII characters). See <A href="/library/options#set-name">Name</A>.</td></tr>
              <tr><td><code>medius_device_clear_name(MediusDevice *dev)</code></td><td>Clear the name, back to the synthesised default. Read it back on <A href="/bindings/c/types#version"><code>MediusVersion.name</code></A>.</td></tr>
              <tr><td><code>medius_device_set_bearing(MediusDevice *dev, uint16_t window_ms, uint8_t mode)</code></td><td>Set what <code>MEDIUS_DIRECTION_WITH</code> / <code>_AGAINST</code> are measured against; <code>window_ms == 0</code> turns the bearing off.</td></tr>
              <tr><td><code>medius_device_set_spread(MediusDevice *dev, uint16_t percent)</code></td><td>Spread each injected delta, and each move of a pad control, over <code>percent</code> of the command interval: 0 puts the whole of it on the next report, 100 spreads it over one interval, &gt;100 overlaps. See <A href="/library/options#set-spread">Options</A>.</td></tr>
              <tr><td><code>medius_device_set_render(MediusDevice *dev, uint8_t mode, bool full)</code></td><td>Pick the texture (<A href="/bindings/c/types#render-mode"><code>MediusRenderMode</code></A>) and whether native motion is rendered by the model rather than relayed. Both share one frame. <code>full</code> is off on a box that has not been set. See <A href="/library/options">Options</A>.</td></tr>
              <tr><td><code>medius_device_set_exact_polling(MediusDevice *dev, bool on)</code></td><td>Poll the real device in step with the PC's reads (<code>true</code>, the box's default), or poll it every frame without waiting for the PC (<code>false</code>). Applies at once. See <A href="/library/options#set-exact-polling">Options</A>.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="queries" title="Queries" caption="Read box state; each blocks for one reply">
        <p>
          See <A href="/library/requests">Requests</A>. Each writes a struct from{' '}
          <A href="/bindings/c/types">Types &amp; errors</A>, or returns{' '}
          <code>MEDIUS_STATUS_ERR_QUERY_TIMEOUT</code> when no reply arrives.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Function</th><th>Writes to <code>*out</code></th></tr></thead>
            <tbody>
              <tr><td><code>medius_device_query_version(dev, MediusVersion *out)</code></td><td><A href="/bindings/c/types#version"><code>MediusVersion</code></A>: protocol + firmware version.</td></tr>
              <tr><td><code>medius_device_query_health(dev, MediusHealth *out)</code></td><td><A href="/bindings/c/types#health"><code>MediusHealth</code></A>: link, device, clone, injection flags.</td></tr>
              <tr><td><code>medius_device_device_info(dev, MediusDeviceInfo *out)</code></td><td><A href="/bindings/c/types#device-info"><code>MediusDeviceInfo</code></A>: the cloned device's USB identity, kind, and product.</td></tr>
              <tr><td><code>medius_device_caps(dev, MediusCaps *out)</code></td><td><A href="/bindings/c/types#caps"><code>MediusCaps</code></A>: mouse, keyboard and game pad capabilities.</td></tr>
              <tr><td><code>medius_device_query_rate(dev, MediusRate *out)</code></td><td><A href="/bindings/c/types#rate"><code>MediusRate</code></A>: native report rate and poll period.</td></tr>
              <tr><td><code>medius_device_query_stats(dev, MediusStats *out)</code></td><td><A href="/bindings/c/types#stats"><code>MediusStats</code></A>: box-side telemetry.</td></tr>
              <tr><td><code>medius_device_query_locks(dev, MediusLocks *out)</code></td><td><A href="/bindings/c/types#locks"><code>MediusLocks</code></A>: every weighed direction (entry list).</td></tr>
              <tr><td><code>medius_device_query_catch(dev, MediusCatchState *out)</code></td><td><A href="/bindings/c/types#catch-state"><code>MediusCatchState</code></A>: the accepted subscription entries with their per-entry drops, the box-wide drop count, and the inter-chip clock estimate.</td></tr>
              <tr><td><code>medius_device_query_imperfect(dev, MediusImperfectStatus *out)</code></td><td><A href="/bindings/c/types#imperfect-status"><code>MediusImperfectStatus</code></A>: imperfect-clone state.</td></tr>
              <tr><td><code>medius_device_query_movement_riding(dev, bool *out_enabled, uint32_t *out_window_ms)</code></td><td>Whether riding is on, and the window in ms (0 when off).</td></tr>
              <tr><td><code>medius_device_query_emit_pace(dev, MediusEmitPaceStatus *out)</code></td><td><A href="/bindings/c/types#emit-pace-status"><code>MediusEmitPaceStatus</code></A>: pacing mode, rate in effect, and the rate the clone advertises.</td></tr>
              <tr><td><code>medius_device_query_bearing(dev, MediusBearing *out)</code></td><td><A href="/bindings/c/types#bearing"><code>MediusBearing</code></A>: the bearing window and geometry.</td></tr>
              <tr><td><code>medius_device_query_render(dev, MediusRenderStatus *out)</code></td><td><A href="/bindings/c/types#render-status"><code>MediusRenderStatus</code></A>: the texture, whether native motion goes through it, and whether a profile has armed.</td></tr>
              <tr><td><code>medius_device_query_spread(dev, MediusSpreadStatus *out)</code></td><td><A href="/bindings/c/types#spread-status"><code>MediusSpreadStatus</code></A>: how far an injected delta is spread, and the interval in effect.</td></tr>
              <tr><td><code>medius_device_query_exact_polling(dev, bool *out)</code></td><td>Whether the box polls the real device in step with the PC's reads (<code>true</code>) or polls it every frame without waiting for the PC (<code>false</code>).</td></tr>
              <tr><td><code>medius_device_query_clip_triggers(dev, MediusClipTriggers *out)</code></td><td><A href="/bindings/c/types#clip-triggers"><code>MediusClipTriggers</code></A>: the clip triggers the box holds on controls and bus events, in the order they were bound.</td></tr>
              <tr><td><code>medius_device_counters(dev, MediusCountersSnapshot *out)</code></td><td><A href="/bindings/c/types#counters"><code>MediusCountersSnapshot</code></A>: host-side wire counters.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="update" title="Firmware update" caption="Write either chip over the open connection">
        <p>
          See <A href="/library/update">Firmware update</A>. Staging blocks for the whole transfer;
          a refusal returns <code>MEDIUS_STATUS_ERR_UPDATE</code>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Function</th><th>Does</th></tr></thead>
            <tbody>
              <tr><td><code>medius_device_open_for_update(const char *path, MediusDevice **out)</code></td><td>Open a box on any control protocol from 5 on, to update it. On this library's protocol the handle is a full one. On another it is update-only: the version and firmware queries and the functions below work, and every other call returns <code>MEDIUS_STATUS_ERR_BAD_PROTO_VER</code>. A box older than 5 returns <code>MEDIUS_STATUS_ERR_BAD_PROTO_VER</code>. See <A href="/library/update#open-for-update"><code>open_for_update</code></A>.</td></tr>
              <tr><td><code>medius_device_is_update_only(const MediusDevice *dev)</code></td><td><code>bool</code>: whether the handle reaches only the update path: its box speaks a protocol other than this library's. False for a null handle.</td></tr>
              <tr><td><code>medius_device_firmware_info(dev, MediusFirmwareInfo *out)</code></td><td>Both chips' versions, the slot each runs, and what is staged.</td></tr>
              <tr><td><code>medius_device_stage_firmware(dev, target, image, len, progress, user)</code></td><td>Write <code>len</code> bytes into <code>target</code>'s spare slot (0 = device chip, 1 = host chip). Inert until activated; <code>progress</code> may be <code>NULL</code>.</td></tr>
              <tr><td><code>medius_device_activate_firmware(dev)</code></td><td>Commit every staged image and reboot into it. Blocks while the host chip reboots and comes back.</td></tr>
              <tr><td><code>medius_device_abort_update(dev, target)</code></td><td>Throw a staged or in-flight transfer away.</td></tr>
              <tr><td><code>medius_device_update_firmware(dev, target, image, len, progress, user)</code></td><td>Stage one image and activate it. A refused activate aborts the staged image before the error returns.</td></tr>
              <tr><td><code>medius_device_wait_firmware_confirmed(dev, MediusFirmwareInfo *out)</code></td><td>Block until neither chip is on <A href="/native/commands/update#rollback">probation</A>, polling the box through the reboot after an activate. A reply counts only once the box shows the reboot (its <A href="/native/connection#hello">ready hello</A>, or a query left unanswered), or after 5&nbsp;s. A handle from <code>medius_device_open_for_update</code> follows the box to its new control rate. After 55&nbsp;s: <code>MEDIUS_STATUS_ERR_UPDATE</code> if a chip is still on probation, <code>MEDIUS_STATUS_ERR_QUERY_TIMEOUT</code> if the box has not replied.</td></tr>
              <tr><td><code>medius_last_error_update(MediusUpdateError *out)</code></td><td><code>bool</code>: after <code>MEDIUS_STATUS_ERR_UPDATE</code>, write the refused op and its status to <code>out</code> (<A href="/bindings/c/types#update-error"><code>MediusUpdateError</code></A>); <code>false</code> if the thread's last error was not an update error.</td></tr>
            </tbody>
          </table>
        </div>
        <pre class="api-signature">void (*progress)(void *user, uintptr_t sent, uintptr_t total)</pre>
      </DocSection>

      <DocSection id="streams" title="Streams" caption="Subscribe to live input and logs">
        <p>
          Consuming events is on <A href="/bindings/c/streams">Streams</A>, the catch feature
          on <A href="/library/catch">Catch</A>, and logs on{' '}
          <A href="/library/diagnostics">Logs &amp; counters</A>.
        </p>
        <p>
          <code>medius_device_catch_events</code> takes an array of{' '}
          <A href="/bindings/c/types#catch-filter"><code>MediusCatchFilter</code></A> entries from
          the <A href="/bindings/c/api#catch-filters">filter helpers</A>. The box's table holds 32
          entries. More entries, or one the box cannot honour, fail the call.
        </p>
        <pre class="api-signature">{`MediusStatus medius_device_catch_events(MediusDevice *dev,
                                        const MediusCatchFilter *filters,
                                        uintptr_t n_filters,
                                        MediusEventStream **out);

MediusStatus medius_device_input_events(MediusDevice *dev,
                                        const MediusCatchFilter *filters,
                                        uintptr_t n_filters,
                                        MediusInputStream **out);`}</pre>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Function</th><th>Does</th></tr></thead>
            <tbody>
              <tr><td><code>medius_device_catch_events(dev, const MediusCatchFilter *filters, uintptr_t n_filters, MediusEventStream **out)</code></td><td>Subscribe to the addressed input and traffic classes; each element becomes one table entry. The stream starts with <A href="/bindings/c/streams#start">the current state</A>.</td></tr>
              <tr><td><code>medius_event_stream_clone(const MediusEventStream *stream)</code></td><td><code>MediusEventStream *</code>: another handle to the same subscription. Null in &rarr; null out.</td></tr>
              <tr><td><code>medius_event_stream_free(MediusEventStream *stream)</code></td><td>Free a handle; the subscription ends with the last one.</td></tr>
              <tr><td><code>medius_event_stream_recv(stream, MediusCatchEvent *out)</code></td><td>Block for the next event; <code>MEDIUS_STATUS_ERR_DISCONNECTED</code> on close.</td></tr>
              <tr><td><code>medius_event_stream_try_recv(stream, MediusCatchEvent *out)</code></td><td><code>bool</code>: the next buffered event, or <code>false</code> if none (never blocks).</td></tr>
              <tr><td><code>medius_event_stream_recv_timeout(stream, uint64_t timeout_ms, MediusCatchEvent *out)</code></td><td><code>bool</code>: blocks up to <code>timeout_ms</code>; <code>false</code> on timeout or close.</td></tr>
              <tr><td><code>medius_event_stream_dropped(stream)</code></td><td><code>uint64_t</code>: events dropped because the consumer fell behind.</td></tr>
              <tr><td><code>medius_event_stream_is_connected(stream)</code></td><td><code>bool</code>: whether the stream is still open, a dropped link included. A <code>false</code> from <code>_try_recv</code> or <code>_recv_timeout</code> can't tell a closed stream from an empty one.</td></tr>
              <tr><td><code>medius_event_stream_close(stream)</code></td><td>End the subscription for every clone. A receive blocked on it in another thread returns at once. Free the handle once no thread uses it.</td></tr>
              <tr><td><code>medius_device_input_events(dev, const MediusCatchFilter *filters, uintptr_t n_filters, MediusInputStream **out)</code></td><td>Subscribe to decoded input. Every filter must name an input class and cover both edges of a usage or both signs of an axis. See <A href="/bindings/c/streams#input">Decoded input</A>.</td></tr>
              <tr><td><code>medius_input_stream_recv</code> / <code>_try_recv</code> / <code>_recv_timeout(stream, …, MediusInputEvent *out)</code></td><td>Pull the next <A href="/bindings/c/types#input-event"><code>MediusInputEvent</code></A> (block / non-block / timed). Returns as for an event stream.</td></tr>
              <tr><td><code>medius_input_stream_held(stream, uint8_t class_, MediusUsage *out, uintptr_t cap)</code></td><td><code>uintptr_t</code>: how many usages of that <A href="/bindings/c/types#input-kind"><code>MEDIUS_CLASS_*</code></A> are held. Writes up to <code>cap</code> of them into <code>out</code>.</td></tr>
              <tr><td><code>medius_input_stream_dropped(stream)</code> / <code>medius_input_stream_free(stream)</code></td><td><code>uint64_t</code>: events lost behind a slow consumer / release the handle. There is no input-stream clone.</td></tr>
              <tr><td><code>medius_input_stream_is_connected(stream)</code> / <code>_close(stream)</code></td><td>As for an event stream.</td></tr>
              <tr><td><code>medius_timeline_new()</code> / <code>_free(t)</code></td><td><code>MediusTimeline *</code>: open / release a <A href="/bindings/c/streams#timeline">timeline</A> that maps box stamps onto the caller's clock.</td></tr>
              <tr><td><code>medius_timeline_observe(t, const MediusCatchEvent *ev, uint64_t now_ns, MediusStamped *out)</code></td><td><code>bool</code>: place one event on the caller's monotonic scale, unwrapped past the 32-bit rollover; <code>false</code> on a null argument.</td></tr>
              <tr><td><code>medius_timeline_observe_input(t, const MediusInputEvent *ev, uint64_t now_ns, MediusStamped *out)</code></td><td><code>bool</code>: the same for an input-stream event. One timeline orders events from both streams.</td></tr>
              <tr><td><code>medius_timeline_reset(t, uint8_t domain)</code> / <code>_samples(t, uint8_t domain)</code></td><td>Forget a rebooted chip's rollover count and floor, returning nothing / <code>uint64_t</code>: how many events that <A href="/bindings/c/types#clock-domain"><code>MEDIUS_CLOCK_DOMAIN_*</code></A> has fed in.</td></tr>
              <tr><td><code>medius_device_logs(MediusDevice *dev, MediusLogStream **out)</code></td><td>Open the device log-line stream.</td></tr>
              <tr><td><code>medius_log_stream_clone</code> / <code>medius_log_stream_free</code></td><td><code>MediusLogStream *</code>: another handle to the same stream / free one.</td></tr>
              <tr><td><code>medius_log_stream_recv</code> / <code>try_recv</code> / <code>recv_timeout(stream, …, MediusLogLine *out)</code></td><td>Pull the next <A href="/bindings/c/types#log-line"><code>MediusLogLine</code></A> (block / non-block / timed). Returns as for an event stream.</td></tr>
              <tr><td><code>medius_log_stream_is_connected(stream)</code> / <code>_close(stream)</code></td><td>As for an event stream. Closing one log stream leaves the others reading.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="catch-filters" title="Catch filters" caption="Name one subscription entry, then narrow it">
        <p>
          Pure constructors for a{' '}
          <A href="/bindings/c/types#catch-filter"><code>MediusCatchFilter</code></A>: a base names
          what to observe, a modifier returns a narrowed copy. No device, no wire traffic. See{' '}
          <A href="/library/catch">Catch</A>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Function</th><th>Addresses</th></tr></thead>
            <tbody>
              <tr><td><code>medius_catch_filter_watch(MediusUsage usage)</code></td><td>One momentary usage, as <code>medius_device_lock</code> takes it, or a keyboard light. A pad finger's events carry its position too.</td></tr>
              <tr><td><code>medius_catch_filter_watch_axis(uint8_t axis)</code></td><td>One relative <A href="/bindings/c/types#axis"><code>MediusAxis</code></A>.</td></tr>
              <tr><td><code>medius_catch_filter_watch_class(uint8_t class_)</code></td><td>Every usage in one <A href="/bindings/c/types#input-kind"><code>MediusClass</code></A>. <code>MEDIUS_CLASS_PAD_TOUCH</code> is both fingers, positions included, and <code>MEDIUS_CLASS_KEY_LIGHT</code> every light on a keyboard, where held means lit.</td></tr>
              <tr><td><code>medius_catch_filter_watch_axes()</code></td><td>Every relative axis: X, Y, the wheel, and AC Pan.</td></tr>
              <tr><td><code>medius_catch_filter_watch_pad_axis(uint8_t axis)</code></td><td>One stick axis or trigger, a <A href="/bindings/c/types#pad-ids"><code>MEDIUS_PAD_AXIS_*</code></A>.</td></tr>
              <tr><td><code>medius_catch_filter_watch_pad_axes()</code></td><td>Every stick axis and trigger.</td></tr>
              <tr><td><code>medius_catch_filter_watch_pad_motion()</code></td><td>The gyro and accelerometer, on every native report that carries them.</td></tr>
              <tr><td><code>medius_catch_filter_watch_pad_output(uint8_t output)</code></td><td>One motor, haptic actuator, trigger effect or light, a <code>MEDIUS_PAD_OUTPUT_*</code>.</td></tr>
              <tr><td><code>medius_catch_filter_watch_pad_outputs()</code></td><td>Everything the game sends the pad.</td></tr>
              <tr><td><code>medius_catch_filter_all_input(MediusCatchFilter *out, uintptr_t cap)</code></td><td>Everything <code>medius_device_input_events</code> can report. Writes up to <code>cap</code> filters to <code>out</code> and returns how many there are as a <code>uintptr_t</code>: <code>MEDIUS_ALL_INPUT_FILTERS</code> (8).</td></tr>
              <tr><td><code>medius_catch_filter_traffic(MediusCatchClass class_, uint16_t id)</code></td><td>One traffic address: an endpoint, an interface, or a control endpoint number.</td></tr>
              <tr><td><code>medius_catch_filter_traffic_class(MediusCatchClass class_)</code></td><td>Every id within one traffic class.</td></tr>
              <tr><td><code>medius_catch_filter_everything()</code></td><td>Every class, every id, both directions, whole packets. One table entry, not an expansion.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">MODIFIERS</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Function</th><th>Returns a copy of <code>f</code></th></tr></thead>
            <tbody>
              <tr><td><code>medius_catch_filter_with_direction(f, uint8_t direction)</code></td><td>Restricted to one direction, sign, or edge.</td></tr>
              <tr><td><code>medius_catch_filter_with_capture(f, uint8_t bytes)</code></td><td>Keeping only the first <code>bytes</code> of each packet; <code>0</code> keeps the whole one. Traffic classes only.</td></tr>
              <tr><td><code>medius_catch_filter_on_press(f)</code> / <code>medius_catch_filter_on_release(f)</code></td><td>Restricted to the press / release edge.</td></tr>
              <tr><td><code>medius_catch_filter_inbound(f)</code> / <code>medius_catch_filter_outbound(f)</code></td><td>Restricted to traffic from the real device to the PC / from the PC to the real device.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="callout callout--info">
          <p>
            <code>medius_catch_filter_everything</code> includes{' '}
            <code>MEDIUS_CATCH_CLASS_VENDOR_BULK</code>, which can saturate the control link by
            itself. Pair it with <code>medius_catch_filter_with_capture</code> unless tracing bulk in
            full. Queue ranking: <A href="/native/commands/catch#delivery">Delivery</A>.
          </p>
        </div>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-c">{`/* the wheel, scrolled up only */
MediusCatchFilter up = medius_catch_filter_with_direction(
    medius_catch_filter_watch_axis(MEDIUS_AXIS_WHEEL), MEDIUS_DIRECTION_POSITIVE);

/* EP0, first 8 bytes: the setup packet and nothing after it */
MediusCatchFilter ep0 = medius_catch_filter_with_capture(
    medius_catch_filter_traffic(MEDIUS_CATCH_CLASS_CONTROL, 0), 8);`}</code></pre>
      </DocSection>

      <DocSection id="clip" title="Buffered clip playback" caption="Preload a per-frame stream, box-clocked">
        <p>
          Build an entry stream with a <code>MediusClipBuilder</code>, fill a multi-field frame
          with a <code>MediusClipFrame</code>, then drive playback through the{' '}
          <code>MediusClip</code> from <code>medius_device_clip</code>. All three are opaque, each
          with a matching <code>*_free</code>. See <A href="/library/clip">Clip</A>.
        </p>
        <div class="api-response-label">BUILDER</div>
        <pre class="api-signature">{`MediusClipBuilder *medius_clip_builder_new(void);
void medius_clip_builder_free(MediusClipBuilder *b);
MediusStatus medius_clip_builder_clear(MediusClipBuilder *b);
uintptr_t medius_clip_builder_byte_len(const MediusClipBuilder *b);
MediusStatus medius_clip_builder_gap(MediusClipBuilder *b, uint16_t frames);
MediusStatus medius_clip_builder_move(MediusClipBuilder *b, int16_t dx, int16_t dy);
MediusStatus medius_clip_builder_wheel(MediusClipBuilder *b, int16_t dz);
MediusStatus medius_clip_builder_pan(MediusClipBuilder *b, int16_t dpan);
MediusStatus medius_clip_builder_press(MediusClipBuilder *b, MediusUsage usage);
MediusStatus medius_clip_builder_release(MediusClipBuilder *b, MediusUsage usage);
MediusStatus medius_clip_builder_force_release(MediusClipBuilder *b, MediusUsage usage);
MediusStatus medius_clip_builder_edge(MediusClipBuilder *b, MediusUsage usage, uint8_t action);
MediusStatus medius_clip_builder_move_stick(MediusClipBuilder *b, uint8_t stick,
                                            int32_t x, int32_t y);
MediusStatus medius_clip_builder_move_trigger(MediusClipBuilder *b, uint8_t trigger, int32_t value);
MediusStatus medius_clip_builder_move_gyro(MediusClipBuilder *b, int32_t x, int32_t y, int32_t z);
MediusStatus medius_clip_builder_move_accel(MediusClipBuilder *b, int32_t x, int32_t y, int32_t z);
MediusStatus medius_clip_builder_move_finger(MediusClipBuilder *b, uint8_t finger,
                                             uint16_t x, uint16_t y);
MediusStatus medius_clip_builder_output(MediusClipBuilder *b, MediusOutputTarget target,
                                        MediusOutputValue value);
MediusStatus medius_clip_builder_release_output(MediusClipBuilder *b, MediusOutputTarget target);
MediusStatus medius_clip_builder_raw(MediusClipBuilder *b, uint8_t ep_num, uint8_t dir,
                                     const uint8_t *bytes, uintptr_t len);
MediusStatus medius_clip_builder_transfer(MediusClipBuilder *b, uint8_t ep, MediusSetup setup,
                                          const uint8_t *out_data, uintptr_t out_len);
MediusStatus medius_clip_builder_frame(MediusClipBuilder *b, const MediusClipFrame *frame);`}</pre>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Function</th><th>Does</th></tr></thead>
            <tbody>
              <tr><td><code>medius_clip_builder_new() / _free(b) / _clear(b)</code></td><td>Allocate / free / reset a builder.</td></tr>
              <tr><td><code>medius_clip_builder_byte_len(b)</code></td><td><code>uintptr_t</code>: ring bytes the entries take; compare with <A href="/bindings/c/types#clip-status"><code>MediusClipStatus.free</code></A> before an append.</td></tr>
              <tr><td><code>medius_clip_builder_gap(b, uint16_t frames)</code></td><td><code>frames</code> in which the clip adds nothing (0 = no-op). What it pressed or set stays, and native input carries on.</td></tr>
              <tr><td><code>medius_clip_builder_move(b, dx, dy) / _wheel(b, dz) / _pan(b, dpan)</code></td><td>A cursor / wheel / pan (horizontal scroll) motion frame.</td></tr>
              <tr><td><code>medius_clip_builder_press / _release / _force_release(b, usage)</code></td><td>A one-edge press / soft-release / force-release frame; <code>usage</code> is any <A href="/bindings/c/types#input"><code>MediusUsage</code></A>.</td></tr>
              <tr><td><code>medius_clip_builder_edge(b, usage, action)</code></td><td>A one-edge frame for any <A href="/bindings/c/types#input"><code>MediusUsage</code></A> with an explicit <A href="/bindings/c/types#action"><code>MediusAction</code></A>.</td></tr>
              <tr><td><code>medius_clip_builder_move_stick(b, stick, x, y) / _move_trigger(b, trigger, value) / _move_gyro(b, x, y, z) / _move_accel(b, x, y, z) / _move_finger(b, finger, x, y)</code></td><td>A frame with one pad move (see <code>medius_clip_frame_move_stick</code>).</td></tr>
              <tr><td><code>medius_clip_builder_output(b, target, value) / _release_output(b, target)</code></td><td>A frame with one output, or the release of one (see <code>medius_clip_frame_output</code>).</td></tr>
              <tr><td><code>medius_clip_builder_raw(b, uint8_t ep_num, uint8_t dir, const uint8_t *bytes, uintptr_t len)</code></td><td>A frame carrying one raw report (see <code>medius_clip_frame_raw</code>).</td></tr>
              <tr><td><code>medius_clip_builder_transfer(b, uint8_t ep, MediusSetup setup,</code> <code>const uint8_t *out_data, uintptr_t out_len)</code></td><td>A frame carrying one control transfer (see <code>medius_clip_frame_transfer</code>).</td></tr>
              <tr><td><code>medius_clip_builder_frame(b, const MediusClipFrame *frame)</code></td><td>One frame carrying whatever <code>frame</code> holds. The builder takes a copy, so <code>frame</code> stays usable.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">FRAME</div>
        <pre class="api-signature">{`MediusClipFrame *medius_clip_frame_new(void);
void medius_clip_frame_free(MediusClipFrame *f);
MediusStatus medius_clip_frame_clear(MediusClipFrame *f);
MediusStatus medius_clip_frame_move(MediusClipFrame *f, int16_t dx, int16_t dy);
MediusStatus medius_clip_frame_wheel(MediusClipFrame *f, int16_t dz);
MediusStatus medius_clip_frame_pan(MediusClipFrame *f, int16_t dpan);
MediusStatus medius_clip_frame_edge(MediusClipFrame *f, MediusUsage usage, uint8_t action);
MediusStatus medius_clip_frame_press(MediusClipFrame *f, MediusUsage usage);
MediusStatus medius_clip_frame_release(MediusClipFrame *f, MediusUsage usage);
MediusStatus medius_clip_frame_force_release(MediusClipFrame *f, MediusUsage usage);
MediusStatus medius_clip_frame_move_stick(MediusClipFrame *f, uint8_t stick, int32_t x, int32_t y);
MediusStatus medius_clip_frame_move_trigger(MediusClipFrame *f, uint8_t trigger, int32_t value);
MediusStatus medius_clip_frame_move_gyro(MediusClipFrame *f, int32_t x, int32_t y, int32_t z);
MediusStatus medius_clip_frame_move_accel(MediusClipFrame *f, int32_t x, int32_t y, int32_t z);
MediusStatus medius_clip_frame_move_finger(MediusClipFrame *f, uint8_t finger, uint16_t x, uint16_t y);
MediusStatus medius_clip_frame_output(MediusClipFrame *f, MediusOutputTarget target,
                                      MediusOutputValue value);
MediusStatus medius_clip_frame_release_output(MediusClipFrame *f, MediusOutputTarget target);
MediusStatus medius_clip_frame_raw(MediusClipFrame *f, uint8_t ep_num, uint8_t dir,
                                   const uint8_t *bytes, uintptr_t len);
MediusStatus medius_clip_frame_transfer(MediusClipFrame *f, uint8_t ep, MediusSetup setup,
                                        const uint8_t *out_data, uintptr_t out_len);
uintptr_t medius_clip_frame_byte_len(const MediusClipFrame *f);`}</pre>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Function</th><th>Does</th></tr></thead>
            <tbody>
              <tr><td><code>medius_clip_frame_new() / _free(f) / _clear(f)</code></td><td>Allocate / free / reset a frame.</td></tr>
              <tr><td><code>medius_clip_frame_byte_len(f)</code></td><td><code>uintptr_t</code>: the ring bytes the frame takes. An append accepts a frame of up to <code>MEDIUS_CLIP_ENTRY_MAX</code> (512).</td></tr>
              <tr><td><code>medius_clip_frame_move(f, dx, dy) / _wheel(f, dz) / _pan(f, dpan)</code></td><td>Set the frame's cursor / wheel / pan (horizontal scroll) motion.</td></tr>
              <tr><td><code>medius_clip_frame_press / _release / _force_release(f, usage)</code></td><td>Add a press / soft-release / force-release edge of a <A href="/bindings/c/types#input"><code>MediusUsage</code></A>.</td></tr>
              <tr><td><code>medius_clip_frame_edge(f, usage, action)</code></td><td>Add an edge with an explicit <A href="/bindings/c/types#action"><code>MediusAction</code></A>, up to <A href="/bindings/c/types#capacities"><code>MEDIUS_CLIP_EDGES_MAX</code></A> (8) a frame.</td></tr>
              <tr><td><code>medius_clip_frame_move_stick(f, stick, x, y) / _move_trigger(f, trigger, value) / _move_gyro(f, x, y, z) / _move_accel(f, x, y, z) / _move_finger(f, finger, x, y)</code></td><td>Add a pad move, as the <A href="/bindings/c/api#move"><code>medius_device_move_*_now</code></A> call makes one; up to <code>MEDIUS_CLIP_MOVES_MAX</code> (16) a frame. The value stays until a later frame or a device call changes it.</td></tr>
              <tr><td><code>medius_clip_frame_output(f, target, value) / _release_output(f, target)</code></td><td>Add an output, or the release of one, as <A href="/bindings/c/api#output"><code>medius_device_output</code></A> sets one; up to <code>MEDIUS_CLIP_OUTPUTS_MAX</code> (16) a frame.</td></tr>
              <tr><td><code>medius_clip_frame_raw(f, uint8_t ep_num, uint8_t dir, const uint8_t *bytes, uintptr_t len)</code></td><td>Add a raw report, as <A href="/bindings/c/api#advanced"><code>medius_device_raw</code></A> sends one; up to <code>MEDIUS_CLIP_RAW_MAX</code> (8) a frame. Played only with the imperfect-clone opt-in on.</td></tr>
              <tr><td><code>medius_clip_frame_transfer(f, uint8_t ep, MediusSetup setup,</code> <code>const uint8_t *out_data, uintptr_t out_len)</code></td><td>Add a control transfer, as <code>medius_device_transfer</code> runs one: <code>out_data</code> is <code>setup.length</code> bytes for an OUT request, none for an IN one. The real device has 4 s to answer. The reply arrives as a <A href="/bindings/c/types#catch-class"><code>MEDIUS_CATCH_CLASS_CLIP_TRANSFER</code></A> event. The box runs it only while the opt-in is on.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-c">{`MediusClipBuilder *b = medius_clip_builder_new();
MediusClipFrame   *f = medius_clip_frame_new();

/* move (+10, -4) and press Left on the same frame */
medius_clip_frame_move(f, 10, -4);
medius_clip_frame_press(f, medius_usage_button(MEDIUS_BUTTON_LEFT));
medius_clip_builder_frame(b, f);              /* the builder copies it */

/* reuse the frame: the next tick queues a SET_REPORT to the real device */
MediusSetup   setup  = { .request_type = 0x21, .request = 0x09,
                         .value = 0x0300, .index = 0, .length = 2 };
const uint8_t out[2] = { 0x04, 0x01 };
medius_clip_frame_clear(f);
medius_clip_frame_transfer(f, 0, setup, out, sizeof out);
medius_clip_builder_frame(b, f);

medius_clip_frame_free(f);`}</code></pre>
        <div class="api-response-label">HANDLE</div>
        <pre class="api-signature">{`MediusStatus medius_device_clip(MediusDevice *dev, MediusClip **out);
void medius_clip_free(MediusClip *clip);
MediusStatus medius_clip_append(MediusClip *clip, const MediusClipBuilder *builder);
MediusStatus medius_clip_set_autolock(MediusClip *clip, const uint8_t *scope, uintptr_t scope_len);
MediusStatus medius_clip_set_loop(MediusClip *clip, uint8_t on);
MediusStatus medius_clip_set_retain(MediusClip *clip, uint8_t on);
MediusStatus medius_clip_set_ride(MediusClip *clip, uint8_t on);
MediusStatus medius_clip_bind(MediusClip *clip, MediusClipTrigger trigger);
MediusStatus medius_clip_unbind(MediusClip *clip, MediusClipSource on, uint8_t edge);
MediusStatus medius_clip_unbind_past(MediusClip *clip, MediusClipSource on, uint8_t edge, int32_t level);
MediusStatus medius_clip_bind_packet(MediusClip *clip, const MediusClipPacketTrigger *trigger);
MediusStatus medius_clip_unbind_packet(MediusClip *clip, const MediusClipPacketTrigger *trigger);
MediusStatus medius_clip_clear_triggers(MediusClip *clip);
MediusStatus medius_clip_start(MediusClip *clip);
MediusStatus medius_clip_stop(MediusClip *clip);
MediusStatus medius_clip_pause(MediusClip *clip);
MediusStatus medius_clip_resume(MediusClip *clip);
MediusStatus medius_clip_restart(MediusClip *clip);
MediusStatus medius_clip_toggle(MediusClip *clip);
MediusStatus medius_clip_clear(MediusClip *clip);
MediusStatus medius_clip_finalize(MediusClip *clip);
bool medius_clip_lost(const MediusClip *clip);
MediusStatus medius_clip_query_status(MediusClip *clip, MediusClipStatus *out);
MediusStatus medius_clip_query_config(MediusClip *clip, MediusClipSettings *out);`}</pre>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Function</th><th>Effect</th></tr></thead>
            <tbody>
              <tr><td><code>medius_device_clip(dev, out) / medius_clip_free(clip)</code></td><td>Open / free a clip handle. Its append count starts at 0, so call <code>medius_clip_clear</code> before appending through a new one.</td></tr>
              <tr><td><code>medius_clip_append(clip, b)</code></td><td>Append the builder's entries to the ring. Every entry is checked first, so a refusal sends nothing: <A href="/bindings/c/types#errors"><code>MEDIUS_STATUS_ERR_CLIP_FRAME_COUNT</code></A>, <code>_CLIP_FRAME_TOO_LONG</code>, <code>_TRANSFER_DATA</code>, <code>_RAW_DIRECTION</code>, <code>_RELATIVE_DIRECTION</code>, or <code>_INVALID_ARG</code>.</td></tr>
              <tr><td><code>medius_clip_set_autolock(clip, const uint8_t *scope, uintptr_t scope_len)</code></td><td>Set the auto-lock scope to the <A href="/bindings/c/types#blanket"><code>MediusBlanket</code></A> groups in <code>scope</code> (<code>NULL</code> / 0 = no lock). The box reads it as playback starts, so set it before <code>medius_clip_start</code> or the trigger. <code>MEDIUS_BLANKET_PAD_MOTORS</code> is <code>MEDIUS_STATUS_ERR_AUTOLOCK_BLANKET</code>.</td></tr>
              <tr><td><code>medius_clip_set_loop(clip, uint8_t on) / _set_retain(clip, uint8_t on)</code></td><td>Loop at the clip end (retained only) / retain the loaded clip so it can rewind and replay (0 = streaming, the default). <code>_set_retain</code> is ignored while the ring holds entries, so call it before the first append.</td></tr>
              <tr><td><code>medius_clip_set_ride(clip, uint8_t on)</code></td><td>Run the clip's motion under <A href="/library/options#set-movement-riding">movement riding</A> (0 = the box's clock, the default). While rendering is on with a profile armed, only the clip's wheel and pan ride.</td></tr>
              <tr><td><code>medius_clip_finalize(clip)</code></td><td>Fix a retained clip's end so it can replay and loop. It takes no more appends until <code>medius_clip_clear</code>.</td></tr>
              <tr><td><code>medius_clip_bind(clip, MediusClipTrigger trigger)</code></td><td>Add or overwrite a <A href="/bindings/c/types#clip-trigger"><code>MediusClipTrigger</code></A>: a <A href="/bindings/c/types#edge"><code>MediusEdge</code></A> of its <A href="/bindings/c/types#clip-source"><code>MediusClipSource</code></A> drives a <A href="/bindings/c/types#clip-action"><code>MediusClipAction</code></A>. A trigger the box would refuse is <A href="/bindings/c/types#errors"><code>MEDIUS_STATUS_ERR_CLIP_TRIGGER</code></A>, and a usage no device has <code>_INVALID_ARG</code>, before anything is sent. The box drops a new one past <code>MEDIUS_CLIP_TRIG_MAX</code> (32) with no reply.</td></tr>
              <tr><td><code>medius_clip_unbind(clip, MediusClipSource on, uint8_t edge)</code></td><td>Remove the triggers on that source and edge, whichever side of 0 their level is on.</td></tr>
              <tr><td><code>medius_clip_unbind_past(clip, MediusClipSource on, uint8_t edge, int32_t level)</code></td><td>Remove only the one on <code>level</code>'s side of 0.</td></tr>
              <tr><td><code>medius_clip_bind_packet(clip, const MediusClipPacketTrigger *trigger)</code></td><td>Add or overwrite a <A href="/bindings/c/types#clip-packet-trigger"><code>MediusClipPacketTrigger</code></A>. A matched packet drives its <A href="/bindings/c/types#clip-action"><code>MediusClipAction</code></A> on the frame clock's next tick; only the <A href="/library/clip#packet-triggers">most specific</A> matching trigger acts. A trigger the box would refuse is <A href="/bindings/c/types#errors"><code>MEDIUS_STATUS_ERR_CLIP_PACKET_TRIGGER</code></A> before anything is sent: the <A href="/library/clip#packet-triggers">crate's refusals</A>, or a <code>selector_len</code> without <code>once_per_run</code>. A bind the box itself refuses leaves the set unchanged: compare <code>medius_clip_query_config</code>'s readback with what was bound.</td></tr>
              <tr><td><code>medius_clip_unbind_packet(clip, const MediusClipPacketTrigger *trigger)</code></td><td>Remove the packet trigger keyed by <code>trigger</code>'s class, id, direction, match and mask. Its other fields are ignored. A key the box cannot hold is refused, as by <code>medius_clip_bind_packet</code>.</td></tr>
              <tr><td><code>medius_clip_clear_triggers(clip)</code></td><td>Remove every trigger, packet triggers included.</td></tr>
              <tr><td><code>medius_clip_start(clip) / _stop(clip)</code></td><td>Rewind and play (or resume a pause) / stop, flush a streaming clip (rewind a retained one), and end the auto-lock. Each control the clip changed goes back to what the <code>medius_device_*</code> calls last asked for, as it does when a clip ends. With no such call, a usage or pad value goes back to native and an output to the game's.</td></tr>
              <tr><td><code>medius_clip_pause(clip) / _resume(clip)</code></td><td>Halt mid-clip, keeping the cursor and what the clip pressed or set / continue from the paused cursor.</td></tr>
              <tr><td><code>medius_clip_restart(clip) / _toggle(clip)</code></td><td>Force a rewind and play, even mid-playback / start if idle, stop if playing, resume if paused.</td></tr>
              <tr><td><code>medius_clip_clear(clip)</code></td><td>Discard the loaded clip, free the ring, clear a <code>Faulted</code> state, and lift <code>medius_clip_finalize</code>. The settings and triggers stay.</td></tr>
              <tr><td><code>medius_clip_lost(const MediusClip *clip)</code></td><td><code>bool</code>: the box dropped the clip appended since the last <code>medius_clip_clear</code> (its device chip restarted, the box <A href="/library/lifecycle#restart">released the session</A>, or a reconnect found the ring empty). Set once the box can take a reload; reset by the next append or clear. No wire traffic. See <A href="/library/clip#lost">lost</A>.</td></tr>
              <tr><td><code>medius_clip_query_status(clip, out)</code></td><td>Fill a <A href="/bindings/c/types#clip-status"><code>MediusClipStatus</code></A>: ring depth, progress, and playback counters. To wait for a clip to end, poll it as <A href="/library/clip#modes">Clip</A> shows.</td></tr>
              <tr><td><code>medius_clip_query_config(clip, out)</code></td><td>Fill a <A href="/bindings/c/types#clip-settings"><code>MediusClipSettings</code></A>: auto-lock scope, loop/retain, finalized, and each packet trigger with its <code>hits</code>. The other triggers are in <A href="/bindings/c/api#queries"><code>medius_device_query_clip_triggers</code></A>.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="advanced" title="Advanced control layer" caption="Raw injection, control transfers, rewrite rules, descriptor patches">
        <p>Gated on the imperfect-clone opt-in, <code>medius_device_allow_imperfect_clones(dev, true)</code>. See <A href="/library/advanced/raw">Raw injection</A>, <A href="/library/advanced/transfer">Control transfers</A>, <A href="/library/advanced/rewrite">Rewrite rules</A>, and <A href="/library/advanced/patch">Descriptor patches</A>.</p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Function</th><th>Does</th></tr></thead>
            <tbody>
              <tr><td><code>medius_device_raw(MediusDevice *dev, uint8_t ep_num, uint8_t dir, const uint8_t *bytes, uintptr_t len)</code></td><td>Write <code>bytes</code> verbatim on cloned endpoint <code>ep_num</code>. <code>dir</code> is a <code>MEDIUS_DIRECTION_*</code> value: <code>POSITIVE</code> (IN) toward the game PC, <code>NEGATIVE</code> (OUT) to the real device.</td></tr>
              <tr><td><code>medius_device_transfer(MediusDevice *dev, uint8_t ep, MediusSetup setup,</code> <code>const uint8_t *out_data, uintptr_t out_len,</code> <code>uint8_t *reply, uintptr_t reply_cap, MediusTransferOutcome *out)</code></td><td>Run one control transfer against the real device. <code>out_data[0..out_len]</code> is the OUT data stage: <code>setup.length</code> bytes for an OUT request, none for an IN one (<code>MEDIUS_STATUS_ERR_TRANSFER_DATA</code>), ≤<A href="/bindings/c/types#capacities"><code>MEDIUS_MAX_TRANSFER_OUT</code></A> (<code>_FRAME_TOO_LONG</code>). The reply's first <code>reply_cap</code> bytes go to <code>reply</code>, and <code>out</code> takes the <A href="/bindings/c/types#transfer-outcome">status, the stage and the reply's whole length</A>. The box waits <code>medius_default_transfer_timeout_ms()</code> on the real device.</td></tr>
              <tr><td><code>medius_device_transfer_timeout(MediusDevice *dev, uint8_t ep, MediusSetup setup,</code> <code>const uint8_t *out_data, uintptr_t out_len, uint32_t timeout_ms,</code> <code>uint8_t *reply, uintptr_t reply_cap, MediusTransferOutcome *out)</code></td><td>The same transfer, with the box's wait on the real device set to <code>timeout_ms</code>: 1-65535, else <code>MEDIUS_STATUS_ERR_TRANSFER_TIMEOUT_RANGE</code>. The call waits <code>timeout_ms</code> + 2 s for the last chunk, then returns <code>MEDIUS_STATUS_ERR_QUERY_TIMEOUT</code>. A reply that lost a chunk between the box's chips or on the control link returns <code>MEDIUS_STATUS_ERR_TRANSFER_REPLY_INCOMPLETE</code>.</td></tr>
              <tr><td><code>medius_device_set_rewrite(MediusDevice *dev, const MediusRewriteRule *rule)</code></td><td>Install or overwrite one <A href="/bindings/c/types#rewrite-rule"><code>rewrite rule</code></A>. A payload larger than the room the held rules leave in <A href="/bindings/c/types#capacities"><code>MEDIUS_REWRITE_PAYLOAD_POOL</code></A> is <code>MEDIUS_STATUS_ERR_REWRITE_POOL_FULL</code>. A new rule past <code>MEDIUS_MAX_REWRITE_ENTRIES</code> is <code>MEDIUS_STATUS_ERR_REWRITE_TABLE_FULL</code>.</td></tr>
              <tr><td><code>medius_device_remove_rewrite(MediusDevice *dev, const MediusRewriteRule *rule)</code></td><td>Drop the rule with this rule's key.</td></tr>
              <tr><td><code>medius_device_clear_rewrite(MediusDevice *dev)</code></td><td>Drop the whole rewrite table.</td></tr>
              <tr><td><code>medius_device_query_rewrite(MediusDevice *dev, MediusRewriteTable *out)</code></td><td>Read the table summary.</td></tr>
              <tr><td><code>medius_device_query_rewrite_entry(MediusDevice *dev, uint8_t index, MediusRewriteRule *out)</code></td><td>Read one rule in full, in the shape <code>set_rewrite</code> takes.</td></tr>
              <tr><td><code>medius_device_set_patch(MediusDevice *dev, const MediusPatch *patch)</code></td><td>Store one <A href="/bindings/c/types#patch"><code>descriptor patch</code></A> (empty bytes removes it).</td></tr>
              <tr><td><code>medius_device_apply_patch(MediusDevice *dev)</code></td><td>If the stored patch set differs from the one the clone serves, re-present the clone with it (one replug). The re-clone releases the session, and the library re-sends what it holds once the new clone is up (<A href="/library/lifecycle#restart">session recovery</A>). See <A href="/library/advanced/patch#apply-patch">apply_patch</A>.</td></tr>
              <tr><td><code>medius_device_clear_patch(MediusDevice *dev)</code></td><td>Erase the real device's stored set. A clone serving patches re-presents unpatched (one replug), releasing the session as <code>medius_device_apply_patch</code> does.</td></tr>
              <tr><td><code>medius_device_query_patches(MediusDevice *dev, MediusPatchSet *out)</code></td><td>Read the stored set and its apply state.</td></tr>
              <tr><td><code>medius_device_query_patch_entry(MediusDevice *dev, uint8_t index, MediusPatch *out)</code></td><td>Read one patch in full.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">OPT-IN OFF</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Call</th><th>Result</th></tr></thead>
            <tbody>
              <tr><td><code>medius_device_set_rewrite</code>, <code>_apply_patch</code></td><td><code>MEDIUS_STATUS_ERR_IMPERFECT_REQUIRED</code>.</td></tr>
              <tr><td><code>medius_device_raw</code></td><td><code>MEDIUS_STATUS_OK</code>, and the box drops the report with no reply.</td></tr>
              <tr><td><code>medius_device_transfer</code></td><td><code>MEDIUS_STATUS_OK</code>, with <code>MEDIUS_TRANSFER_STATUS_REFUSED</code> in the outcome.</td></tr>
              <tr><td>Queries, removes, clears, <code>medius_device_set_patch</code></td><td>As with the opt-in on.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-c">{`/* GET_DESCRIPTOR(Configuration) with wLength 0xFFFF: the whole descriptor, however long */
static uint8_t reply[MEDIUS_MAX_TRANSFER_REPLY];             /* holds any reply */
MediusSetup get_config = { .request_type = 0x80, .request = 0x06,
                           .value = 0x0200, .index = 0, .length = 0xFFFF };
MediusTransferOutcome out;

if (medius_device_transfer(dev, 0, get_config, NULL, 0, reply, sizeof reply, &out) == MEDIUS_STATUS_OK) {
    if (out.status == MEDIUS_TRANSFER_STATUS_OK)
        printf("%zu bytes\\n", (size_t)out.len);              /* reply[0..out.len] */
    else                                                       /* the reply is kept on any status */
        printf("status 0x%02X in stage %u, %zu bytes\\n", out.status, out.stage, (size_t)out.len);
}`}</code></pre>
      </DocSection>

      <DocSection id="transforms" title="Transforms" caption="Any control to any other">
        <p>
          See <A href="/library/transform">Transform</A> for what each{' '}
          <A href="/library/transform#pairs">pair of controls</A> does; no opt-in is needed. Build a{' '}
          <A href="/bindings/c/types#transform"><code>MediusTransform</code></A> with the{' '}
          <A href="/bindings/c/api#builders">transform helpers</A>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Function</th><th>Does</th></tr></thead>
            <tbody>
              <tr><td><code>medius_device_transform(MediusDevice *dev, const MediusTransform *transform)</code></td><td>Install or overwrite one transform. A pair it can't make is <A href="/bindings/c/types#errors"><code>MEDIUS_STATUS_ERR_TRANSFORM_OP_FIELDS</code></A>, and a usage no device has <code>_INVALID_ARG</code>. A transform without a level or amount its pair needs, or with one its pair doesn't use, is <code>MEDIUS_STATUS_ERR_TRANSFORM_VALUE</code>.</td></tr>
              <tr><td><code>medius_device_untransform(MediusDevice *dev, const MediusTransform *transform)</code></td><td>Drop every transform with the same source and destination. With a <code>level</code>, only the one on that side of 0.</td></tr>
              <tr><td><code>medius_device_clear_transforms(MediusDevice *dev)</code></td><td>Drop the whole transform table.</td></tr>
              <tr><td><code>medius_device_transform_remap(MediusDevice *dev, MediusLockTarget source, MediusLockTarget dest)</code></td><td>Give the destination the source. The source reads as untouched.</td></tr>
              <tr><td><code>medius_device_transform_copy(MediusDevice *dev, MediusLockTarget source, MediusLockTarget dest)</code></td><td>The same, and the source stays.</td></tr>
              <tr><td><code>medius_device_transform_swap(MediusDevice *dev, MediusLockTarget a, MediusLockTarget b)</code></td><td>Exchange two controls of one <A href="/library/transform#kinds">kind</A>.</td></tr>
              <tr><td><code>medius_device_query_transforms(MediusDevice *dev, MediusTransforms *out)</code></td><td>Read the active table.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-c">{`/* the side button types A */
medius_device_transform_remap(dev,
    medius_lock_target_usage(medius_usage_button(MEDIUS_BUTTON_SIDE1)),
    medius_lock_target_usage(medius_usage_key(MEDIUS_KEY_A)));

/* left stick 16000 or more to the left holds D-pad left */
MediusTransform t = medius_transform_past(
    medius_transform_remap(medius_lock_target_pad_axis(MEDIUS_PAD_AXIS_LEFT_X),
                           medius_lock_target_usage(medius_usage_pad_button(MEDIUS_PAD_BUTTON_DPAD_LEFT))),
    -16000);
medius_device_transform(dev, &t);`}</code></pre>
      </DocSection>

      <DocSection id="builders" title="Builders" caption="Make the value structs the calls take">
        <p>Pure constructors: no device, no wire traffic.</p>
        <div class="api-response-label">USAGES</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Function</th><th>Returns</th></tr></thead>
            <tbody>
              <tr><td><code>medius_usage_button(uint8_t button)</code></td><td><A href="/bindings/c/types#input"><code>MediusUsage</code></A> addressing a mouse button, a <A href="/bindings/c/types#button"><code>MEDIUS_BUTTON_*</code></A>.</td></tr>
              <tr><td><code>medius_usage_key(MediusKey key)</code></td><td><code>MediusUsage</code> addressing a keyboard key.</td></tr>
              <tr><td><code>medius_usage_media(MediusMediaKey media)</code></td><td><code>MediusUsage</code> addressing a media key.</td></tr>
              <tr><td><code>medius_usage_pad_button(uint8_t button)</code></td><td><code>MediusUsage</code> addressing a pad button, a <A href="/bindings/c/types#pad-ids"><code>MEDIUS_PAD_BUTTON_*</code></A>.</td></tr>
              <tr><td><code>medius_usage_pad_touch(uint8_t finger)</code></td><td><code>MediusUsage</code> addressing a finger on the touchpad.</td></tr>
              <tr><td><code>medius_usage_key_light(uint8_t light)</code></td><td><code>MediusUsage</code> addressing a keyboard light, a <A href="/bindings/c/types#key-light"><code>MEDIUS_KEY_LIGHT_*</code></A>, for catch, transforms and clip triggers.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">MOTIONS</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Function</th><th>Returns</th></tr></thead>
            <tbody>
              <tr><td><code>medius_motion_cursor(int16_t dx, int16_t dy)</code></td><td><A href="/bindings/c/types#motion"><code>MediusMotion</code></A> for <code>medius_device_move_axis</code>.</td></tr>
              <tr><td><code>medius_motion_wheel(int16_t delta)</code></td><td><code>MediusMotion</code> for a wheel scroll.</td></tr>
              <tr><td><code>medius_motion_pan(int16_t delta)</code></td><td><code>MediusMotion</code> for AC Pan (horizontal scroll).</td></tr>
              <tr><td><code>medius_motion_stick(uint8_t stick, int32_t x, int32_t y)</code></td><td><code>MediusMotion</code> for both axes of a stick.</td></tr>
              <tr><td><code>medius_motion_trigger(uint8_t trigger, int32_t value)</code></td><td><code>MediusMotion</code> for a trigger.</td></tr>
              <tr><td><code>medius_motion_gyro(int32_t x, int32_t y, int32_t z)</code></td><td><code>MediusMotion</code> for the gyro.</td></tr>
              <tr><td><code>medius_motion_accel(int32_t x, int32_t y, int32_t z)</code></td><td><code>MediusMotion</code> for the accelerometer.</td></tr>
              <tr><td><code>medius_motion_finger(uint8_t finger, uint16_t x, uint16_t y)</code></td><td><code>MediusMotion</code> for an injected finger's position.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">LOCK TARGETS</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Function</th><th>Returns</th></tr></thead>
            <tbody>
              <tr><td><code>medius_lock_target_axis(uint8_t kind)</code></td><td><A href="/bindings/c/types#lock-target"><code>MediusLockTarget</code></A> for an axis: <A href="/bindings/c/types#lock-target-kind"><code>MEDIUS_LOCK_TARGET_KIND_X</code></A>, <code>_Y</code>, <code>_WHEEL</code> or <code>_PAN</code>.</td></tr>
              <tr><td><code>medius_lock_target_usage(MediusUsage usage)</code></td><td><code>MediusLockTarget</code> for a usage. A keyboard light is for transforms only.</td></tr>
              <tr><td><code>medius_lock_target_pad_axis(uint8_t axis)</code></td><td><code>MediusLockTarget</code> for a stick axis or trigger.</td></tr>
              <tr><td><code>medius_lock_target_pad_motion(uint8_t axis)</code></td><td><code>MediusLockTarget</code> for a gyro or accelerometer axis.</td></tr>
              <tr><td><code>medius_lock_target_pad_motor(uint8_t motor)</code></td><td><code>MediusLockTarget</code> for a motor.</td></tr>
              <tr><td><code>medius_lock_target_pad_haptic(uint8_t haptic)</code></td><td><code>MediusLockTarget</code> for a haptic actuator, for locks and scales only.</td></tr>
              <tr><td><code>medius_lock_target_pad_touch_axis(uint8_t axis)</code></td><td><code>MediusLockTarget</code> for one axis of a finger's position, for transforms only.</td></tr>
              <tr><td><code>medius_lock_target_pad_light(uint8_t light)</code></td><td><code>MediusLockTarget</code> for a pad's mute or guide light, for transforms only.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">OUTPUTS</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Function</th><th>Returns</th></tr></thead>
            <tbody>
              <tr><td><code>medius_output_target_pad_motor(uint8_t motor)</code></td><td><A href="/bindings/c/types#output-target"><code>MediusOutputTarget</code></A> for a motor.</td></tr>
              <tr><td><code>medius_output_target_pad_trigger(uint8_t trigger)</code></td><td><code>MediusOutputTarget</code> for the effect on a trigger.</td></tr>
              <tr><td><code>medius_output_target_pad_light(uint8_t light)</code></td><td><code>MediusOutputTarget</code> for a pad's light.</td></tr>
              <tr><td><code>medius_output_target_key_light(uint8_t light)</code></td><td><code>MediusOutputTarget</code> for a keyboard's light.</td></tr>
              <tr><td><code>medius_output_value_level(int32_t level)</code></td><td><A href="/bindings/c/types#output-value"><code>MediusOutputValue</code></A> holding a motor's level, the player lights' mask, the mute light's mode or the guide light's brightness.</td></tr>
              <tr><td><code>medius_output_value_on(bool on)</code></td><td><code>MediusOutputValue</code> for a keyboard's light, lit or dark.</td></tr>
              <tr><td><code>medius_output_value_colour(uint8_t r, uint8_t g, uint8_t b)</code></td><td><code>MediusOutputValue</code> for a pad light's colour.</td></tr>
              <tr><td><code>medius_output_value_effect(MediusTriggerEffect effect)</code></td><td><code>MediusOutputValue</code> for a trigger's effect.</td></tr>
              <tr><td><code>medius_trigger_effect_off(void)</code></td><td><A href="/bindings/c/types#trigger-effect"><code>MediusTriggerEffect</code></A> with no resistance.</td></tr>
              <tr><td><code>medius_trigger_effect_feedback(uint8_t start, uint8_t end, uint8_t strength)</code></td><td><code>MediusTriggerEffect</code> resisting from zone <code>start</code> to zone <code>end</code>.</td></tr>
              <tr><td><code>medius_trigger_effect_weapon(uint8_t start, uint8_t end, uint8_t strength)</code></td><td><code>MediusTriggerEffect</code> resisting from zone <code>start</code> and giving way at zone <code>end</code>.</td></tr>
              <tr><td><code>medius_trigger_effect_vibration(uint8_t start, uint8_t end, uint8_t strength, uint8_t hz)</code></td><td><code>MediusTriggerEffect</code> vibrating from zone <code>start</code> to zone <code>end</code>.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">TRANSFORMS</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Function</th><th>Returns</th></tr></thead>
            <tbody>
              <tr><td><code>medius_transform_remap(MediusLockTarget source, MediusLockTarget dest)</code></td><td><A href="/bindings/c/types#transform"><code>MediusTransform</code></A> giving the destination the source.</td></tr>
              <tr><td><code>medius_transform_copy(MediusLockTarget source, MediusLockTarget dest)</code></td><td><code>MediusTransform</code> doing the same, with the source left in place.</td></tr>
              <tr><td><code>medius_transform_swap(MediusLockTarget a, MediusLockTarget b)</code></td><td><code>MediusTransform</code> exchanging two controls of one kind.</td></tr>
              <tr><td><code>medius_transform_past(MediusTransform transform, int32_t level)</code></td><td>A copy with a level: how far a value source goes before the destination is down, or a mouse axis's counts for each press.</td></tr>
              <tr><td><code>medius_transform_amount(MediusTransform transform, int32_t amount)</code></td><td>A copy with an amount: what a switch source gives while it's down, or for another source a factor in 65536ths.</td></tr>
              <tr><td><code>medius_transform_scaled(MediusTransform transform, double factor)</code></td><td>A copy with the amount as a factor: 0.5 halves, -1 reverses.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">CLIP SOURCES</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Function</th><th>Returns</th></tr></thead>
            <tbody>
              <tr><td><code>medius_clip_source_usage(MediusUsage usage)</code></td><td><A href="/bindings/c/types#clip-source"><code>MediusClipSource</code></A> for a button, key, media key, pad button, finger or keyboard light.</td></tr>
              <tr><td><code>medius_clip_source_axis(uint8_t axis)</code></td><td><code>MediusClipSource</code> for a mouse axis, a <A href="/bindings/c/types#axis"><code>MEDIUS_AXIS_*</code></A>.</td></tr>
              <tr><td><code>medius_clip_source_pad_axis(uint8_t axis)</code></td><td><code>MediusClipSource</code> for a stick axis or trigger.</td></tr>
              <tr><td><code>medius_clip_source_pad_motion(uint8_t axis)</code></td><td><code>MediusClipSource</code> for a gyro or accelerometer axis.</td></tr>
              <tr><td><code>medius_clip_source_pad_touch_axis(uint8_t axis)</code></td><td><code>MediusClipSource</code> for one axis of a finger's position.</td></tr>
              <tr><td><code>medius_clip_source_pad_output(uint8_t output)</code></td><td><code>MediusClipSource</code> for anything the game sends the pad, a <A href="/bindings/c/types#pad-ids"><code>MEDIUS_PAD_OUTPUT_*</code></A>.</td></tr>
              <tr><td><code>medius_clip_source_bus(uint8_t kind)</code></td><td><code>MediusClipSource</code> for a bus event, a <A href="/bindings/c/types#traffic-event"><code>MEDIUS_BUS_EVENT_KIND_*</code></A>.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="inspectors" title="Struct inspectors" caption="Read query / event results without the wire">
        <p>Interpret a struct you already hold, by value or pointer, with no I/O. Each mirrors the matching method on the <A href="/library/types">Rust type</A>.</p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Function</th><th>Returns</th></tr></thead>
            <tbody>
              <tr><td><code>medius_locks_scale_of(const MediusLocks *locks, MediusLockTarget target, uint8_t dir)</code></td><td><code>int16_t</code>: percent of the native value kept on that target and direction. 100 when nothing weighs it; negative when a scale reverses it. See <A href="/library/lock">Lock</A>.</td></tr>
              <tr><td><code>medius_locks_is_locked(const MediusLocks *locks, MediusLockTarget target, uint8_t dir)</code></td><td><code>bool</code>: is that target/direction blocked outright (<code>Both</code> needs both fixed signs, or the positive one alone where that is the only side). A direction merely weighed is not locked.</td></tr>
              <tr><td><code>medius_rate_native_hz(MediusRate rate, float *out_hz)</code></td><td><code>bool</code>: writes the native report rate in Hz; <code>false</code> when there is no continuous cadence.</td></tr>
              <tr><td><code>medius_usage_event_is_held(const MediusUsageEvent *event, MediusUsage usage)</code></td><td><code>bool</code>: is that usage held in the snapshot.</td></tr>
              <tr><td><code>medius_traffic_event_truncated(const MediusTrafficEvent *ev)</code></td><td><code>bool</code>: <code>ev-&gt;len &lt; ev-&gt;true_len</code>, meaning the matching entry's <code>capture</code> cut the packet. See <A href="/bindings/c/types#traffic-event"><code>MediusTrafficEvent</code></A>.</td></tr>
              <tr><td><code>medius_traffic_event_setup(const MediusTrafficEvent *ev)</code></td><td><code>const uint8_t *</code>: the 8-byte setup packet of a CONTROL or CLIP_TRANSFER event, or <code>NULL</code> for another class or a capture cut shorter than the setup stage.</td></tr>
              <tr><td><code>medius_traffic_event_data(const MediusTrafficEvent *ev, uintptr_t *out_len)</code></td><td><code>const uint8_t *</code>: the data stage of a CONTROL event, the reply of a CLIP_TRANSFER one (empty on an OUT request with a data stage), the whole packet for any other class. Points into <code>ev</code>, as <code>medius_traffic_event_setup</code> does.</td></tr>
              <tr><td><code>medius_traffic_event_control_status(const MediusTrafficEvent *ev, MediusControlStatus *out)</code></td><td><code>bool</code>: the handshake the game PC received, <code>flags</code> bits 0-1; <code>false</code> for any class but CONTROL.</td></tr>
              <tr><td><code>medius_traffic_event_rule_acted(const MediusTrafficEvent *ev)</code></td><td><code>bool</code>: a rewrite rule changed, dropped, answered or refused the packet (<code>flags</code> bit 7, on HID_IN, HID_OUT, the vendor classes, CONTROL and EMIT). <code>false</code> for any other class.</td></tr>
              <tr><td><code>medius_traffic_event_transfer_status(const MediusTrafficEvent *ev, uint8_t *out)</code></td><td><code>bool</code>: how the transfer ended, as a <A href="/bindings/c/types#transfer-outcome"><code>MEDIUS_TRANSFER_STATUS_*</code></A> value (<code>_NO_ANSWER</code> when no answer came in 4 s); <code>false</code> for any class but CLIP_TRANSFER.</td></tr>
              <tr><td><code>medius_traffic_event_bus_event(const MediusTrafficEvent *ev, MediusBusEvent *out)</code></td><td><code>bool</code>: the decoded lifecycle event; <code>false</code> for a class other than BUS, or an unknown kind.</td></tr>
              <tr><td><code>medius_traffic_event_bulk_end_of_transfer(ev)</code></td><td><code>bool</code>: the last of its transfer, for a <code>VENDOR_BULK</code> event.</td></tr>
              <tr><td><code>medius_traffic_event_zlp(ev)</code></td><td><code>bool</code>: a zero-length packet (<code>flags</code> bit 1, on HID_IN, HID_OUT, the vendor classes and EMIT). A HID_IN or EMIT event on a HID endpoint carries a whole report of ≤64 bytes, so there the bit can also mean a ZLP ended the report after the event's bytes. Every other event is one packet.</td></tr>
              <tr><td><code>medius_catch_filter_same_address(MediusCatchFilter a, MediusCatchFilter b)</code></td><td><code>bool</code>: the two name the same box table entry, whatever their captures.</td></tr>
              <tr><td><code>medius_catch_class_is_input(MediusCatchClass class_)</code> / <code>_is_traffic(class_)</code></td><td><code>bool</code>: one of the eight parsed-input classes, which carry no packet / one of the eight byte-oriented ones. <code>PAD_OUTPUT</code> and <code>KEY_LIGHT</code> are neither.</td></tr>
              <tr><td><code>medius_clip_status_is_held(const MediusClipStatus *status, MediusUsage usage)</code></td><td><code>bool</code>: is the usage in the status's <code>held</code> list.</td></tr>
              <tr><td><code>medius_caps_has_mouse(MediusCaps caps)</code></td><td><code>bool</code>: a mouse interface is bound. See <A href="/library/requests">Requests</A>.</td></tr>
              <tr><td><code>medius_caps_has_keyboard(MediusCaps caps)</code></td><td><code>bool</code>: a keyboard interface is bound.</td></tr>
              <tr><td><code>medius_caps_has_pad(MediusCaps caps)</code></td><td><code>bool</code>: the clone has a game pad. True for a mouse or keyboard that also presents one.</td></tr>
              <tr><td><code>medius_caps_is_composite(MediusCaps caps)</code></td><td><code>bool</code>: the clone has more than one HID interface.</td></tr>
              <tr><td><code>medius_device_info_is_cloned(MediusDeviceInfo info)</code></td><td><code>bool</code>: a device is cloned, including one with no HID interface (<code>n_hid</code> 0).</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="module" title="Library functions" caption="Library-level helpers and errors">
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Function</th><th>Does</th></tr></thead>
            <tbody>
              <tr><td><code>medius_last_error_message(char *buf, uintptr_t cap)</code></td><td>Copy the last error's text into <code>buf</code>; returns the full length, a <code>uintptr_t</code> (size a buffer and retry). See <A href="/bindings/c/types#errors">errors</A>.</td></tr>
              <tr><td><code>medius_last_error_proto_ver()</code></td><td><code>uint8_t</code>: the proto-version byte from the last <code>MEDIUS_STATUS_ERR_BAD_PROTO_VER</code>, or 0.</td></tr>
              <tr><td><code>medius_default_query_timeout_ms()</code></td><td><code>uint32_t</code>: the default query reply wait, in ms.</td></tr>
              <tr><td><code>medius_default_transfer_timeout_ms()</code></td><td><code>uint32_t</code>: how long the box waits on the real device for <code>medius_device_transfer</code>, in ms.</td></tr>
              <tr><td><code>medius_default_keepalive_cadence_ms()</code></td><td><code>uint32_t</code>: the default <A href="/library/guides/connection#keepalive">keepalive</A> interval, in ms.</td></tr>
              <tr><td><code>medius_abi_version()</code></td><td><code>uint32_t</code>: the C ABI version of the loaded library (currently <code>13</code>), bumped on any breaking header change. Compare it with the header's <code>MEDIUS_ABI_VERSION</code> once at <A href="/bindings/c#verify">start-up</A>. On a mismatch the struct layouts differ: call nothing else, and rebuild against the header shipped with that library.</td></tr>
              <tr><td><code>medius_version_string()</code></td><td><code>const char *</code>: the crate version as a static NUL-terminated string.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="mock" title="Mock box" caption="Scriptable fake for tests, feature-gated">
        <p>
          All behind <code>#ifdef MEDIUS_FEATURE_MOCK</code> (the <code>mock</code>{' '}
          <a href="https://doc.rust-lang.org/cargo/reference/features.html" target="_blank" rel="noreferrer">cargo feature</a>). Concept: <A href="/library/features/mock">Mock</A>; enabling it:{' '}
          <A href="/bindings/c/build">Build &amp; features</A>. Every <code>medius_mock_*</code> call
          returns nothing unless its row names a type.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Function</th><th>Does</th></tr></thead>
            <tbody>
              <tr><td><code>medius_mock_new()</code></td><td><code>MediusMockBox *</code>: a fresh mock that records commands and auto-replies to queries.</td></tr>
              <tr><td><code>medius_mock_clone(const MediusMockBox *mock)</code> / <code>medius_mock_free(MediusMockBox *mock)</code></td><td><code>MediusMockBox *</code>: another handle to the same mock / free one.</td></tr>
              <tr><td><code>medius_device_with_mock(const MediusMockBox *mock, MediusDevice **out)</code></td><td>Build a <code>MediusDevice</code> over the mock <em>without</em> a handshake.</td></tr>
              <tr><td><code>medius_device_open_mock(const MediusMockBox *mock, MediusDevice **out)</code></td><td>Build a <code>MediusDevice</code> over the mock <em>and</em> run the handshake.</td></tr>
              <tr><td><code>medius_device_open_mock_for_update(const MediusMockBox *mock, MediusDevice **out)</code></td><td>Build a <code>MediusDevice</code> over the mock and run the handshake <code>medius_device_open_for_update</code> runs.</td></tr>
              <tr><td><code>medius_mock_set_version(mock, MediusVersion value)</code><br /><code>medius_mock_set_health(mock, MediusHealth value)</code><br /><code>medius_mock_set_device_info(mock, MediusDeviceInfo value)</code><br /><code>medius_mock_set_caps(mock, MediusCaps value)</code><br /><code>medius_mock_set_mouse_caps(mock, MediusMouseCaps value)</code><br /><code>medius_mock_set_kbd_caps(mock, MediusKbdCaps value)</code><br /><code>medius_mock_set_pad_caps(mock, MediusPadCaps value)</code><br /><code>medius_mock_set_rate(mock, MediusRate value)</code><br /><code>medius_mock_set_stats(mock, MediusStats value)</code><br /><code>medius_mock_set_locks(mock, MediusLocks value)</code><br /><code>medius_mock_set_catch_state(mock, MediusCatchState value)</code><br /><code>medius_mock_set_imperfect_status(mock, MediusImperfectStatus value)</code><br /><code>medius_mock_set_clip_triggers(mock, MediusClipTriggers value)</code></td><td>Set the value the mock returns for that query.</td></tr>
              <tr><td><code>medius_mock_set_movement_riding(mock, bool enabled, uint32_t window_ms)</code></td><td>Set the movement-riding window the mock reports.</td></tr>
              <tr><td><code>medius_mock_set_bearing(mock, uint16_t window_ms, uint8_t mode)</code></td><td>Set the bearing the mock reports. A mode no constant names is ignored, as the box ignores it.</td></tr>
              <tr><td><code>medius_mock_set_render(mock, uint8_t mode, bool full, bool ready)</code></td><td>Set the texture the mock reports, whether native motion goes through it, and whether a profile has armed. A mode no constant names leaves the texture alone.</td></tr>
              <tr><td><code>medius_mock_set_spread_learned(mock, uint32_t period_us)</code></td><td>Set the command period the mock has learned, in microseconds. At 0 (a real box's starting state) the mock reports no interval at any percent.</td></tr>
              <tr><td><code>medius_mock_set_clip_status(mock, MediusClipStatus value) /</code> <code>_set_clip_settings(mock, MediusClipSettings value)</code></td><td>Set the mock's replies to the two clip queries. The settings' <code>packet_triggers</code> bind in order, as <code>medius_clip_bind_packet</code> binds them, under the opt-in state that <code>medius_mock_set_imperfect_status</code> scripted. Script that first: with the opt-in off, consuming triggers are dropped. The config reply is these settings plus the packet triggers bound on the mock. <code>set_retain</code>, <code>finalize</code> and playback are recorded as frames and leave the reply as scripted. <A href="/library/features/mock#clip-packet">What the mock holds</A>.</td></tr>
              <tr><td><code>medius_mock_clip_packet(mock, uint8_t class_, uint16_t id, uint8_t direction,</code> <code>const uint8_t *head, uintptr_t head_len, uint8_t *out_action, bool *out_consumed)</code></td><td><code>bool</code>: run one packet through the mock's packet triggers, as the box does. The most specific matching trigger counts the packet in its <code>hits</code>. True when that trigger runs its action on this packet (written to <code>*out_action</code>). False when no trigger matches, or when the trigger is <code>once_per_run</code> and the packet continues a run. <code>*out_consumed</code> is whether the trigger consumes the packet. A null out-pointer is skipped.</td></tr>
              <tr><td><code>medius_mock_restart(MediusMockBox *mock)</code></td><td>Simulate a device-chip restart: the mock drops its session state, keeps what it stores, and sends its hello now and again on the next frame it receives. See <A href="/library/features/mock#restart">restart</A>.</td></tr>
              <tr><td><code>medius_mock_link_lost(MediusMockBox *mock)</code></td><td>Simulate the inter-chip link dropping and coming back. The mock releases the session a host set (counted in <A href="/bindings/c/types#stats"><code>MediusStats.session</code></A>); the clone stays up.</td></tr>
              <tr><td><code>medius_mock_detach(MediusMockBox *mock)</code></td><td>Simulate the real device detaching: the mock releases the session, and the clone is down until <code>medius_mock_attach</code>.</td></tr>
              <tr><td><code>medius_mock_attach(MediusMockBox *mock)</code></td><td>Simulate the real device attaching again: the clone comes up with nothing to release. See <A href="/library/features/mock#restart">restart and release</A>.</td></tr>
              <tr><td><code>medius_mock_silent(MediusMockBox *mock)</code></td><td>Stop replying to queries, for timeout tests (still records).</td></tr>
              <tr><td><code>medius_mock_set_emit_pace(mock, uint8_t mode, uint16_t hz, uint16_t force_hz)</code></td><td>Set the pacing the mock reports; <code>hz</code> matters only for <code>MEDIUS_EMIT_MODE_FIXED</code>, <code>force_hz</code> 0 is unforced.</td></tr>
              <tr><td><code>medius_mock_set_advertised_hz(mock, uint16_t hz)</code></td><td>Set the rate the mock's clone advertises unforced; 0 is no clone.</td></tr>
              <tr><td><code>medius_mock_set_transfer_reply(mock, uint8_t status, uint8_t stage,</code> <code>const uint8_t *data, uintptr_t len)</code></td><td>Set what a <code>TRANSFER</code> brings back: a <code>MEDIUS_TRANSFER_STATUS_*</code> status, a <code>MEDIUS_TRANSFER_STAGE_*</code> stage and the reply <code>data[0..len]</code>, sent in chunks, one a frame, as the box sends it. With the opt-in off the mock replies <code>REFUSED</code>, as the box does.</td></tr>
              <tr><td><code>medius_mock_refuse_next_activate(mock, uint8_t status)</code></td><td>Refuse the next <code>ACTIVATE</code> with <code>status</code>, keeping what is staged.</td></tr>
              <tr><td><code>medius_mock_reboot_after_activate(mock, uint32_t unanswered, uint32_t pending)</code></td><td>After each accepted activate, leave <code>unanswered</code> firmware queries with no reply, then report the device chip on probation for the next <code>pending</code> queries.</td></tr>
              <tr><td><code>medius_mock_push_raw(mock, const uint8_t *bytes, uintptr_t len)</code></td><td>Inject raw inbound bytes, as if the box sent them.</td></tr>
              <tr><td><code>medius_mock_push_log(mock, uint8_t level, const char *text)</code></td><td>Push a LOG line at a <A href="/bindings/c/types#log-level"><code>MEDIUS_LOG_LEVEL_*</code></A> onto the log stream.</td></tr>
              <tr><td><code>medius_mock_push_motion(mock, uint8_t seq, uint32_t ts_us, MediusMotionEvent event)</code></td><td>Push a <A href="/bindings/c/types#motion-event"><code>MediusMotionEvent</code></A> as a <code>Motion</code> catch event.</td></tr>
              <tr><td><code>medius_mock_push_usages(mock, uint8_t seq, uint32_t ts_us, const MediusUsageEvent *event)</code></td><td>Push a <A href="/bindings/c/types#usage-event"><code>MediusUsageEvent</code></A> as a <code>Usages</code> catch event.</td></tr>
              <tr><td><code>medius_mock_push_traffic(mock, uint8_t seq, uint32_t ts_us,</code> <code>uint8_t clock, const MediusTrafficEvent *event)</code></td><td>Push a <A href="/bindings/c/types#traffic-event"><code>MediusTrafficEvent</code></A> as a <code>Traffic</code> catch event. A <code>true_len</code> above <code>len</code> marks a cut capture.</td></tr>
              <tr><td><code>medius_mock_push_pad_axes(mock, uint8_t seq, uint32_t ts_us, MediusPadAxisEvent event)</code></td><td>Push a <A href="/bindings/c/types#pad-axis-event"><code>MediusPadAxisEvent</code></A> as a <code>PadAxes</code> catch event.</td></tr>
              <tr><td><code>medius_mock_push_pad_motion(mock, uint8_t seq, uint32_t ts_us, MediusPadMotionEvent event)</code></td><td>Push a <A href="/bindings/c/types#pad-motion-event"><code>MediusPadMotionEvent</code></A> as a <code>PadMotion</code> catch event.</td></tr>
              <tr><td><code>medius_mock_push_pad_touch(mock, uint8_t seq, uint32_t ts_us, MediusPadTouchEvent event)</code></td><td>Push a <A href="/bindings/c/types#pad-touch-event"><code>MediusPadTouchEvent</code></A> as a <code>PadTouch</code> catch event.</td></tr>
              <tr><td><code>medius_mock_push_pad_output(mock, uint8_t seq, uint32_t ts_us, MediusPadOutputEvent event)</code></td><td>Push a <A href="/bindings/c/types#pad-output-event"><code>MediusPadOutputEvent</code></A> as a <code>PadOutput</code> catch event.</td></tr>
              <tr><td><code>medius_mock_recorded(MediusMockBox *mock)</code></td><td><code>uintptr_t</code>: how many commands the host has sent.</td></tr>
              <tr><td><code>medius_mock_saw(mock, uint8_t ty)</code></td><td><code>bool</code>: whether at least one frame of that <A href="/bindings/c/types#frame-type"><code>MediusFrameType</code></A> was sent.</td></tr>
              <tr><td><code>medius_mock_clear_recorded(MediusMockBox *mock)</code></td><td>Clear the recorded-command log.</td></tr>
              <tr><td><code>medius_mock_recorded_frame(mock, uintptr_t idx, MediusFrameType *out_ty,</code> <code>uint8_t *out_seq, uint8_t *payload_buf, uintptr_t cap)</code></td><td><code>uintptr_t</code>: read recorded frame <code>idx</code> (type, SEQ, up to <code>cap</code> payload bytes) and return its full payload length; 0 if <code>idx</code> is out of range.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>
    </>
  );
};

export default Api;
