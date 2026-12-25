import type { Component } from 'solid-js';
import { A } from '@solidjs/router';
import { PageHeader } from '../../../shell/PageHeader';
import { DocSection } from '../../../shell/DocSection';

const Api: Component = () => {
  return (
    <>
      <PageHeader>
        <p>
          Every <code>Device</code> call, grouped. What each does is in the{' '}
          <A href="/library">Rust Library</A> and <A href="/native">Native API</A>; types and enums
          on <A href="/bindings/python/types">Types &amp; errors</A>; streams on{' '}
          <A href="/bindings/python/streams">Streams</A>.
        </p>
        <p>
          Most calls are <A href="/native/injection#fire-and-forget">fire-and-forget</A>: they
          return once the frame is queued. Queries, <code>Device.open</code> and{' '}
          <code>find</code> block for the <A href="/native/hardware">box</A>'s reply. Any call raises
          a <A href="/bindings/python/types#errors"><code>MediusError</code></A> on failure.
        </p>
      </PageHeader>

      <DocSection id="connect" title="Connecting & lifecycle" caption="Open, share, and release the link">
        <p>See <A href="/library/connection">Connection</A> and <A href="/library/lifecycle">Lifecycle</A>.</p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Call</th><th>Does</th></tr></thead>
            <tbody>
              <tr><td><code>Device.open(path)</code></td><td>Open a serial path and <A href="/native/connection#handshake">handshake</A>. On Linux, raises <code>PortBusyError</code> if another process holds the port.</td></tr>
              <tr><td><code>Device.find()</code></td><td>Open the first box found, or raise <A href="/bindings/python/types#subclasses"><code>NotFoundError</code></A>. On Linux, raises <code>PortBusyError</code> if another process holds that box's port.</td></tr>
              <tr><td><code>dev.clone()</code></td><td>Another handle to the same link.</td></tr>
              <tr><td><code>dev.close()</code></td><td>Free the handle once no call on it is running (a call in another thread finishes first). A <a href="https://docs.python.org/3/reference/datamodel.html#context-managers" target="_blank" rel="noreferrer"><code>with</code></a> block and GC call it automatically. It sends the box nothing: see <A href="/bindings/python/usage#lifecycle">Release</A>.</td></tr>
              <tr><td><code>with Device.find() as dev:</code></td><td>Context manager that closes the link on block exit.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="discovery" title="Discovery" caption="Enumerate boxes and open one by identity">
        <p>See <A href="/library/discovery">Discovery</A>.</p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Call</th><th>Does</th></tr></thead>
            <tbody>
              <tr><td><code>medius.list_boxes(cap=16)</code></td><td>Enumerate every connected box as a <A href="/bindings/python/types#boxinfo"><code>BoxInfo</code></A>. Reads each box's version, and its device info if it speaks this protocol (<code>device</code> is <code>None</code> for a box on another protocol). On Linux, a box whose port another process holds is left out. A box on firmware before 3.4.0 runs at 4&nbsp;Mbaud and isn't listed: open it by its port with <code>Device.open_for_update</code>.</td></tr>
              <tr><td><code>Device.open_by_id(box_id)</code></td><td>Open the box whose identity matches <code>box_id</code> (device MAC hex or CH343 serial) and handshake. Raises <code>BadProtoVerError</code> when that box speaks another protocol, <code>NotFoundError</code> when no box matches, <code>PortBusyError</code> when none matches and another process holds a box's port.</td></tr>
              <tr><td><code>Device.find_mouse_box()</code></td><td>Open the first box whose clone is a mouse. If none is found and a connected box is on another protocol, raises <code>BadProtoVerError</code> (that box's clone can't be read). If none is found and another process holds a box's port, raises <code>PortBusyError</code>.</td></tr>
              <tr><td><code>Device.find_keyboard_box()</code></td><td>Open the first box whose clone is a keyboard, with the same errors.</td></tr>
              <tr><td><code>Device.find_pad_box()</code></td><td>Open the first box whose clone is a game pad, with the same errors.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="move" title="Motion" caption="A mouse's axes by a delta, a game pad's to a value">
        <p>
          See <A href="/library/move">Move</A>: <code>+x</code> is right, <code>+y</code> down. A pad value
          stays until the next move of that control, and{' '}
          <A href="/native/commands/move#pad-values">adds to the native one</A> (a finger's position replaces it).
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Call</th><th>Does</th></tr></thead>
            <tbody>
              <tr><td><code>dev.move_rel(dx, dy)</code></td><td>Move the cursor by a signed 16-bit delta.</td></tr>
              <tr><td><code>dev.wheel(delta)</code></td><td>Scroll the wheel.</td></tr>
              <tr><td><code>dev.move_rel_now(dx, dy)</code></td><td>Move the cursor, bypassing <A href="/library/options#set-movement-riding">movement riding</A>.</td></tr>
              <tr><td><code>dev.wheel_now(delta)</code></td><td>Scroll, bypassing movement riding.</td></tr>
              <tr><td><code>dev.pan(delta)</code></td><td>Scroll horizontally (AC Pan).</td></tr>
              <tr><td><code>dev.pan_now(delta)</code></td><td>Pan, bypassing movement riding.</td></tr>
              <tr><td><code>dev.move_stick(stick, x, y)</code></td><td>Move both axes of a stick, each -65535 to 65535, in one report. The full stick is -32768 to 32767. See <A href="/library/move#move-stick"><code>move_stick</code></A>.</td></tr>
              <tr><td><code>dev.move_trigger(trigger, value)</code></td><td>Move a trigger's pull, -65535 to 65535. The full trigger is 0 to 65535. See <A href="/library/move#move-trigger"><code>move_trigger</code></A>.</td></tr>
              <tr><td><code>dev.move_gyro(x, y, z)</code></td><td>Move the gyro, in thousandths of a degree a second. See <A href="/library/move#move-gyro"><code>move_gyro</code></A>.</td></tr>
              <tr><td><code>dev.move_accel(x, y, z)</code></td><td>Move the accelerometer, in millionths of g. See <A href="/library/move#move-accel"><code>move_accel</code></A>.</td></tr>
              <tr><td><code>dev.move_finger(finger, x, y)</code></td><td>Set where an injected finger is, each 0 to 65535 across the touchpad. <code>dev.press(finger)</code> puts it down there, and the position stays for its next press. See <A href="/library/move#move-finger"><code>move_finger</code></A>.</td></tr>
              <tr><td><code>dev.move_stick_now</code>, <code>move_trigger_now</code>, <code>move_gyro_now</code>, <code>move_accel_now</code>, <code>move_finger_now</code></td><td>The same arguments. The pad's next report carries the whole change, without <A href="/library/options#set-spread">spreading</A>. See <A href="/library/move#pad-now">the <code>_now</code> forms</A>.</td></tr>
              <tr><td><code>dev.flush_motion()</code></td><td>Emit the motion held by movement riding, now.</td></tr>
              <tr><td><code>dev.discard_motion()</code></td><td>Drop the motion held by movement riding.</td></tr>
              <tr><td><code>dev.move_axis(motion, timing=MoveTiming.RIDE, pending=PendingMotion.KEEP)</code></td><td>Send any <A href="/bindings/python/types#motion"><code>Motion</code></A>, which names the axis or pad control and holds its delta or value, with a <A href="/bindings/python/types#movetiming"><code>MoveTiming</code></A> and a <A href="/bindings/python/types#pendingmotion"><code>PendingMotion</code></A>.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-python">{`from medius import PadStick, PadTouch

dev.move_stick(PadStick.RIGHT, 12000, -4000)    # right and up of the real stick
dev.move_stick(PadStick.RIGHT, 0, 0)            # the real stick alone again

# a finger: its position, then the contact
dev.move_finger(PadTouch.FIRST, 30000, 20000)
dev.press(PadTouch.FIRST)
dev.move_finger(PadTouch.FIRST, 45000, 20000)   # it's down, so it slides right
dev.soft_release(PadTouch.FIRST)                # and lifts`}</code></pre>
      </DocSection>

      <DocSection id="inject" title="Inject" caption="Drive any momentary usage">
        <p>
          See <A href="/library/inject">Inject</A> and the{' '}
          <A href="/native/injection">injection model</A> (press / soft-release / force-release).
          Every verb takes a <code>Button</code>, <code>Key</code>, <code>MediaKey</code>,{' '}
          <code>PadButton</code> or <code>PadTouch</code> member, or a built{' '}
          <A href="/bindings/python/types#input"><code>Usage</code></A>; ids are on{' '}
          <A href="/native/commands/usage">Usage IDs</A>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Call</th><th>Does</th></tr></thead>
            <tbody>
              <tr><td><code>dev.inject(input, action)</code></td><td>Apply an <A href="/bindings/python/types#action"><code>Action</code></A> to one usage.</td></tr>
              <tr><td><code>dev.press(input)</code></td><td>Sends <code>Action.PRESS</code>.</td></tr>
              <tr><td><code>dev.soft_release(target)</code></td><td>Sends <code>Action.SOFT_RELEASE</code>. It also takes an output's member, and then ends the <A href="/bindings/python/api#output">output</A>.</td></tr>
              <tr><td><code>dev.force_release(input)</code></td><td>Sends <code>Action.FORCE_RELEASE</code>.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="callout callout--info">
          <p>
            The same call for every class: <code>dev.press(Button.LEFT)</code>,{' '}
            <code>dev.press(Key.W)</code>, <code>dev.press(MediaKey.MUTE)</code>,{' '}
            <code>dev.press(PadButton.SOUTH)</code>.
          </p>
          <p>
            While a dongle or puck has no pad connected, the box discards pad presses, moves and
            outputs. The library sends them again once a pad connects.
          </p>
        </div>
      </DocSection>

      <DocSection id="output" title="Output" caption="A pad's motors, trigger effects and lights, and a keyboard's lights">
        <p>
          See <A href="/library/output">Output</A>. A target is a <code>PadMotor</code>,{' '}
          <code>PadTrigger</code>, <code>PadLight</code> (<A href="/bindings/python/types#pad-ids">ids</A>)
          or <A href="/bindings/python/types#keylight"><code>KeyLight</code></A> member.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Call</th><th>Does</th></tr></thead>
            <tbody>
              <tr><td><code>dev.output(target, value)</code></td><td>Set one output, in place of what the game writes, until it's released. Each target takes one <A href="/bindings/python/types#output-values">kind of value</A>, within a <A href="/library/output#values">range</A>. Any other value raises <A href="/bindings/python/types#subclasses"><code>InvalidArgError</code></A> before anything is sent. A colour or effect field that isn't a byte raises <code>ValueError</code>, and a float <code>TypeError</code>.</td></tr>
              <tr><td><code>dev.soft_release(target)</code></td><td>Give the output back: the device returns to the value the game last wrote. See <A href="/library/output#release">release</A>.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-python">{`from medius import KeyLight, PadLight, PadMotor, PadTrigger, Rgb, TriggerEffect

dev.output(PadMotor.LOW, 30000)
dev.output(PadLight.COLOUR, Rgb(255, 0, 0))
dev.output(PadTrigger.RIGHT, TriggerEffect.weapon(2, 5, 8))
dev.output(KeyLight.CAPS_LOCK, True)
dev.soft_release(PadMotor.LOW)   # the game's rumble again`}</code></pre>
      </DocSection>

      <DocSection id="lock" title="Locks" caption="Weigh native input">
        <p>See <A href="/library/lock">Lock</A>. A target is an <code>Axis</code>, <code>Button</code>, <code>Key</code>, <code>MediaKey</code> or <A href="/bindings/python/types#pad-ids">pad</A> member, or a built <A href="/bindings/python/types#locktarget"><code>LockTarget</code></A>; a <A href="/bindings/python/types#direction"><code>Direction</code></A> picks a direction. <A href="/library/lock#pad">Game pad controls</A> lists the directions and scales each takes.</p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Call</th><th>Does</th></tr></thead>
            <tbody>
              <tr><td><code>dev.scale(target, direction, scale)</code></td><td>Keep <code>scale</code> percent of a target (e.g. <code>Axis.X</code>, <code>Key.W</code>, <code>PadAxis.RIGHT_X</code>), from -255 to 255 or a <A href="/bindings/python/types#scale-constants">scale constant</A>. A negative reverses what it keeps, so -100 inverts an axis.</td></tr>
              <tr><td><code>dev.scale_all(what, direction, scale)</code></td><td>The same over a <A href="/bindings/python/types#blanket"><code>Blanket</code></A> class. On a pad class, a control that doesn't take the direction or scale is skipped.</td></tr>
              <tr><td><code>dev.lock(target, direction)</code></td><td>Block a target: scale 0.</td></tr>
              <tr><td><code>dev.unlock(target, direction)</code></td><td>Back to passing untouched: scale 100.</td></tr>
              <tr><td><code>dev.lock_all(what, direction)</code> / <code>unlock_all</code></td><td>Blanket block / release a whole class.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">REFUSALS</div>
        <p>A refused call sends no frame.</p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Exception</th><th>When</th></tr></thead>
            <tbody>
              <tr><td><A href="/bindings/python/types#subclasses"><code>InvalidArgError</code></A></td><td>The target is a keyboard light, a pad light or one axis of a finger's position. Those are for <A href="/bindings/python/api#transforms">transforms</A>.</td></tr>
              <tr><td><code>LockScaleRangeError</code></td><td>A scale below -255 or above 255.</td></tr>
              <tr><td><code>LockScaleUsageError</code></td><td>A negative scale on a usage, trigger, motor or haptic actuator.</td></tr>
              <tr><td><code>LockDirectionError</code></td><td><code>Direction.NEGATIVE</code> on a trigger, motor or haptic actuator.</td></tr>
              <tr><td><code>RelativeDirectionError</code></td><td><code>Direction.WITH</code> or <code>AGAINST</code> on a usage, motor or haptic actuator.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="callout callout--warning">
          <p>
            A scale auto-clears unless the{' '}
            <A href="/library/guides/connection#keepalive">keepalive</A> holds it.{' '}
            <code>Direction.WITH</code> and <code>Direction.AGAINST</code> on a mouse axis need a live{' '}
            <A href="/native/commands/lock#bearing">bearing</A>
            (<code>dev.set_bearing(window_ms, mode)</code>).
          </p>
        </div>
      </DocSection>

      <DocSection id="led-admin-options" title="LED, admin & options" caption="Status light, resets, persistent settings">
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Call</th><th>Does</th></tr></thead>
            <tbody>
              <tr><td><code>dev.led(target, mode, level)</code></td><td>Drive the status LED. See <A href="/library/led">LED</A>.</td></tr>
              <tr><td><code>dev.reset()</code></td><td>Release everything a program set, back to passthrough: injection, outputs, locks, transforms, rewrite rules, the clip, catch subscriptions and LED overrides. An open event or input stream ends. See <A href="/library/admin#reset">reset</A>.</td></tr>
              <tr><td><code>dev.factory_reset()</code></td><td>What <code>reset()</code> does, then the box erases its stored name, options and learned devices and reboots. See <A href="/library/admin#factory-reset">factory_reset</A>.</td></tr>
              <tr><td><code>dev.reapply()</code></td><td>Re-send the active settings.</td></tr>
              <tr><td><code>dev.reconnect()</code></td><td>Rescan, reopen this box, and re-apply held state (<A href="/library/lifecycle#reconnect">reconnect</A>). Raises <code>BadProtoVerError</code> if the box replies on another protocol, and the handle stays disconnected.</td></tr>
              <tr><td><code>dev.reboot(target)</code></td><td>Reboot a chip to run or download mode.</td></tr>
              <tr><td><code>dev.allow_imperfect_clones(allow)</code></td><td>Opt in to cloning a device the box can't clone faithfully; this also opens the advanced control layer. If the toggle re-presents the clone, the session is released, and the library re-sends what it holds once the new clone is up. See <A href="/library/options">Options</A>.</td></tr>
              <tr><td><code>dev.set_movement_riding(window_ms)</code></td><td>Set the riding window in ms, or <code>None</code> to turn it off.</td></tr>
              <tr><td><code>dev.set_emit_pace(pace, force_hz=None)</code></td><td>Pick the pace (<code>EmitPace.learned()</code> / <code>.interval()</code> / <code>.fixed(hz)</code>) and the advertised rate (<code>force_hz</code>, None = native). See <A href="/library/options">Options</A>.</td></tr>
              <tr><td><code>dev.set_name(name)</code></td><td>Set the box's human-readable name (1-32 printable ASCII characters). See <A href="/library/options#set-name">Name</A>.</td></tr>
              <tr><td><code>dev.clear_name()</code></td><td>Clear the name, back to the synthesised default. Read it back on <A href="/bindings/python/types#version"><code>Version.name</code></A>.</td></tr>
              <tr><td><code>dev.set_bearing(window_ms, mode)</code></td><td>Set what <code>Direction.WITH</code> / <code>AGAINST</code> are measured against; <code>None</code> turns the bearing off. <code>mode</code> is a <A href="/bindings/python/types#bearing-mode"><code>BearingMode</code></A>.</td></tr>
              <tr><td><code>dev.set_spread(percent)</code></td><td>Spread each injected delta, and each move of a pad control, over <code>percent</code> of the command interval: 0 puts the whole change on the next report, 100 spreads it over one interval, &gt;100 overlaps. The box boots at 100. See <A href="/library/options">Options</A>.</td></tr>
              <tr><td><code>dev.set_render(mode, full)</code></td><td>Pick the texture (<A href="/bindings/python/types#rendermode"><code>RenderMode</code></A>) and whether native motion is rendered by the model rather than relayed. Both go in one frame, so <code>full</code> is required, not defaulted. A <code>mode</code> outside <code>RenderMode</code> raises <code>ValueError</code> and sends nothing. <code>full</code> is off on a box that has not been set. See <A href="/library/options">Options</A>.</td></tr>
              <tr><td><code>dev.set_exact_polling(on)</code></td><td>Poll the real device in step with the PC's reads (<code>True</code>, the box's default), or poll it every frame without waiting for the PC (<code>False</code>). Applies at once. See <A href="/library/options#set-exact-polling">Options</A>.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="queries" title="Queries" caption="Read box state; each blocks for one reply">
        <p>
          See <A href="/library/requests">Requests</A>. Each returns a{' '}
          <a href="https://docs.python.org/3/library/dataclasses.html" target="_blank" rel="noreferrer">dataclass</a>{' '}
          from <A href="/bindings/python/types">Types &amp; errors</A>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Call</th><th>Returns</th></tr></thead>
            <tbody>
              <tr><td><code>dev.query_version()</code></td><td><A href="/bindings/python/types#version"><code>Version</code></A>: protocol + firmware version.</td></tr>
              <tr><td><code>dev.query_health()</code></td><td><A href="/bindings/python/types#health"><code>Health</code></A>: link, device, clone, injection flags.</td></tr>
              <tr><td><code>dev.device_info()</code></td><td><A href="/bindings/python/types#deviceinfo"><code>DeviceInfo</code></A>: the cloned device's USB identity, kind, and product.</td></tr>
              <tr><td><code>dev.caps()</code></td><td><A href="/bindings/python/types#caps"><code>Caps</code></A>: mouse, keyboard and game pad capabilities.</td></tr>
              <tr><td><code>dev.query_rate()</code></td><td><A href="/bindings/python/types#rate"><code>Rate</code></A>: native report rate and poll period.</td></tr>
              <tr><td><code>dev.query_stats()</code></td><td><A href="/bindings/python/types#stats"><code>Stats</code></A>: box-side telemetry.</td></tr>
              <tr><td><code>dev.query_locks()</code></td><td><A href="/bindings/python/types#locks"><code>Locks</code></A>: every weighed direction (<code>.entries</code>, <code>.scale_of(...)</code>, <code>.is_locked(...)</code>).</td></tr>
              <tr><td><code>dev.query_catch()</code></td><td><A href="/bindings/python/types#catchstate"><code>CatchState</code></A>: the live filter table (<code>.entries</code>, <code>.table_full</code>), drop counts, and the two chips' <A href="/bindings/python/types#clockestimate"><code>ClockEstimate</code></A>.</td></tr>
              <tr><td><code>dev.query_clip_triggers()</code></td><td><code>list</code> of <A href="/bindings/python/types#cliptrigger"><code>ClipTrigger</code></A>: every trigger <A href="/bindings/python/api#clip"><code>clip.bind</code></A> has set on a control or bus event, in the order they were bound.</td></tr>
              <tr><td><code>dev.query_imperfect()</code></td><td><A href="/bindings/python/types#imperfectstatus"><code>ImperfectStatus</code></A>: imperfect-clone state.</td></tr>
              <tr><td><code>dev.query_movement_riding()</code></td><td><code>int</code> ms, or <code>None</code> when off.</td></tr>
              <tr><td><code>dev.query_emit_pace()</code></td><td><A href="/bindings/python/types#emitpacestatus"><code>EmitPaceStatus</code></A>: pacing mode, rate in effect, and the rate the clone advertises.</td></tr>
              <tr><td><code>dev.query_bearing()</code></td><td><A href="/bindings/python/types#bearing"><code>Bearing</code></A>: the bearing window and geometry.</td></tr>
              <tr><td><code>dev.query_render()</code></td><td><A href="/bindings/python/types#renderstatus"><code>RenderStatus</code></A>: the texture, whether native motion goes through it, and whether a profile has armed.</td></tr>
              <tr><td><code>dev.query_spread()</code></td><td><A href="/bindings/python/types#spreadstatus"><code>SpreadStatus</code></A>: how far injected motion is spread, and the interval in effect.</td></tr>
              <tr><td><code>dev.query_exact_polling()</code></td><td><code>bool</code>: whether the box polls the real device in step with the PC's reads.</td></tr>
              <tr><td><code>dev.firmware_info()</code></td><td><A href="/bindings/python/types#firmwareinfo"><code>FirmwareInfo</code></A>: both chips' versions, slots, and what is staged.</td></tr>
              <tr><td><code>dev.counters()</code></td><td><A href="/bindings/python/types#counters"><code>Counters</code></A>: <A href="/library/diagnostics">host-side wire counters</A>.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="update" title="Firmware update" caption="Write either chip over the open connection">
        <p>
          See <A href="/library/update">Firmware update</A>. Staging blocks for the whole transfer
          and calls <code>progress(sent, total)</code> as windows are acknowledged. A refusal raises{' '}
          <A href="/bindings/python/types#updateerror"><code>UpdateError</code></A>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Call</th><th>Does</th></tr></thead>
            <tbody>
              <tr><td><code>Device.open_for_update(path)</code></td><td>Open a box on any control protocol from 5 on, to update it. On this package's protocol the device is a full one. On another it is update-only: the version and firmware queries and the calls below work, and every other call raises <code>BadProtoVerError</code>. A box older than 5 raises <code>BadProtoVerError</code>. See <A href="/library/update#open-for-update"><code>open_for_update</code></A>.</td></tr>
              <tr><td><code>dev.is_update_only</code></td><td>Whether the device reaches only the update path: its box speaks a protocol other than this package's.</td></tr>
              <tr><td><code>dev.stage_firmware(target, image, progress=None)</code></td><td>Write one image into that chip's spare slot, without booting it. <code>target</code> is an <A href="/bindings/python/types#updatetarget"><code>UpdateTarget</code></A>.</td></tr>
              <tr><td><code>dev.activate_firmware()</code></td><td>Commit everything staged and boot into it, host chip first.</td></tr>
              <tr><td><code>dev.abort_update(target)</code></td><td>Throw a staged or in-flight transfer away.</td></tr>
              <tr><td><code>dev.update_firmware(target, image, progress=None)</code></td><td>Stage one image and activate it in a single call. A refused activate aborts the staged image before <code>UpdateError</code> is raised.</td></tr>
              <tr><td><code>dev.wait_firmware_confirmed()</code></td><td><A href="/bindings/python/types#firmwareinfo"><code>FirmwareInfo</code></A> once neither chip is on <A href="/native/commands/update#rollback">probation</A>, polling the box through the reboot after an activate. A reply counts only once the box shows the reboot (its <A href="/native/connection#hello">ready hello</A>, or a query left unanswered), or after 5&nbsp;s. A device from <code>open_for_update</code> follows the box to its new control rate. After 55&nbsp;s it raises <code>UpdateError</code> if a chip is still on probation, <code>QueryTimeoutError</code> if the box has not replied.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="streams" title="Streams" caption="Subscribe to live input and logs">
        <p>Consuming events is on <A href="/bindings/python/streams">Streams</A>, the catch feature on <A href="/library/catch">Catch</A>, and logs on <A href="/library/diagnostics">Logs &amp; counters</A>.</p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Call</th><th>Returns</th></tr></thead>
            <tbody>
              <tr><td><code>dev.catch_events(filters)</code></td><td><A href="/bindings/python/streams"><code>EventStream</code></A> of what the filters name: input, what the game sends a pad, a keyboard's lights, raw HID, vendor endpoints, control transactions, bus events. It starts with the <A href="/bindings/python/streams#subscribe">current state</A>.</td></tr>
              <tr><td><code>dev.input_events(filters)</code></td><td><A href="/bindings/python/streams#input"><code>InputStream</code></A> of decoded input: press and release edges, motion, and a game pad's values. Every filter must name an input class and cover both edges of a usage or both signs of an axis.</td></tr>
              <tr><td><code>dev.logs()</code></td><td><A href="/bindings/python/streams"><code>LogStream</code></A> of device log lines.</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          <code>filters</code> takes one <A href="/bindings/python/types#catchfilter"><code>CatchFilter</code></A>{' '}
          or an iterable of them, each naming a <A href="/bindings/python/types#catchclass"><code>CatchClass</code></A>{' '}
          and an id inside it, with an optional <A href="/bindings/python/types#direction"><code>Direction</code></A>{' '}
          and <A href="/bindings/python/types#capture"><code>Capture</code></A>.
        </p>
        <div class="callout callout--info">
          <p>
            Box-side refusals get no reply;{' '}
            <A href="/bindings/python/api#queries"><code>dev.query_catch()</code></A> reads what the box holds.
          </p>
        </div>
      </DocSection>

      <DocSection id="clip" title="Buffered clip playback" caption="Preload a per-frame stream, box-clocked">
        <p>
          Build a stream with <code>ClipBuilder</code>, then drive it with the{' '}
          <A href="/library/clip#handle"><code>ClipHandle</code></A> from <code>dev.clip()</code>.{' '}
          See <A href="/library/clip">Clip</A>.
        </p>
        <div class="api-response-label">CLIPBUILDER</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Call</th><th>Appends</th></tr></thead>
            <tbody>
              <tr><td><code>ClipBuilder() / .clear()</code></td><td>A new builder (chainable); reset for reuse.</td></tr>
              <tr><td><code>.byte_len()</code></td><td>Ring bytes the entries take; compare with <A href="/bindings/python/types#clipstatus"><code>ClipStatus.free</code></A> before an append.</td></tr>
              <tr><td><code>.gap(frames)</code></td><td><code>frames</code> in which the clip adds nothing (0 = no-op). What it holds stays held, and native input carries on.</td></tr>
              <tr><td><code>.move(dx, dy) / .wheel(dz) / .pan(dpan)</code></td><td>A cursor / wheel / pan (horizontal scroll) motion frame.</td></tr>
              <tr><td><code>.move_stick(stick, x, y) / .move_trigger(trigger, value) / .move_gyro(x, y, z) / .move_accel(x, y, z) / .move_finger(finger, x, y)</code></td><td>A frame with one pad move, as the <A href="/bindings/python/api#move"><code>dev</code> call</A> of that name makes one. A clip's moves are never spread.</td></tr>
              <tr><td><code>.press(usage) / .release(target) / .force_release(usage)</code></td><td>A one-edge press / soft-release / force-release frame; <code>usage</code> is any <A href="/bindings/python/types#input"><code>Usage</code></A> or its enum member. <code>.release</code> also takes an output's member, for a frame that gives the output back.</td></tr>
              <tr><td><code>.edge(usage, action)</code></td><td>A one-edge frame for any <A href="/bindings/python/types#input"><code>Usage</code></A> with an explicit <A href="/bindings/python/types#action"><code>Action</code></A> (default press).</td></tr>
              <tr><td><code>.output(target, value)</code></td><td>A frame that sets one output, as <A href="/bindings/python/api#output"><code>dev.output</code></A> does.</td></tr>
              <tr><td><code>.raw(ep, direction, data)</code></td><td>A frame carrying one raw report, as <A href="/bindings/python/api#advanced"><code>dev.raw</code></A> sends one; played only with the imperfect-clone opt-in on.</td></tr>
              <tr><td><code>.transfer(ep, setup, out=b"")</code></td><td>A frame carrying one control transfer, as <code>dev.transfer</code> runs one: <code>out</code> is <code>setup.length</code> bytes for an OUT request, empty for an IN one. The real device has 4 s to answer. The reply arrives as a <A href="/bindings/python/types#trafficclass"><code>TrafficClass.CLIP_TRANSFER</code></A> event. The box runs it only while the opt-in is on.</td></tr>
              <tr><td><code>.frame(dx=0, dy=0, wheel=0, pan=0, edges=(), raw=(), transfers=(), moves=(), outputs=())</code></td><td>One frame carrying the motion deltas plus <code>(usage, action)</code> edges, <code>(ep, direction, data)</code> raw reports, <code>(ep, setup, out)</code> transfers, pad <A href="/bindings/python/types#motion"><code>Motion</code></A> moves, and <code>(target, value)</code> outputs (<code>(target, None)</code> releases one), within the <A href="/bindings/python/types#clip-constants">clip constants</A>.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-python">{`from medius import Action, Button, ClipBuilder, Motion, PadButton, PadMotor, PadStick, Setup

b = ClipBuilder()

# move (+10, -4) and press Left on the same frame
b.frame(dx=10, dy=-4, edges=[(Button.LEFT, Action.PRESS)])

# a game pad: tilt the right stick, press South and start the low motor on the same frame
b.frame(edges=[(PadButton.SOUTH, Action.PRESS)],
        moves=[Motion.stick(PadStick.RIGHT, 4200, 0)],
        outputs=[(PadMotor.LOW, 30000)])

# the next tick queues a SET_REPORT to the real device
b.transfer(0, Setup(0x21, 0x09, 0x0300, 0, 2), bytes([0x04, 0x01]))`}</code></pre>
        <div class="api-response-label">CLIPHANDLE</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Call</th><th>Effect</th></tr></thead>
            <tbody>
              <tr><td><code>dev.clip()</code></td><td>A <code>ClipHandle</code>. Its append count starts at 0, so call <code>clear()</code> before appending through a new one.</td></tr>
              <tr><td><code>clip.append(builder)</code></td><td>Append the builder's entries to the ring. Every entry is checked first, so a refusal sends nothing: <A href="/bindings/python/types#subclasses"><code>ClipFrameCountError</code></A>, <code>ClipFrameTooLongError</code>, <code>TransferDataError</code>, <code>RawDirectionError</code>, <code>RelativeDirectionError</code>, or <code>InvalidArgError</code>.</td></tr>
              <tr><td><code>clip.set_autolock(scope)</code></td><td>Set the auto-lock scope: a list of <A href="/bindings/python/types#blanket"><code>Blanket</code></A> classes locked while the clip plays. The box reads it as playback starts, so set it before <code>start()</code> or the trigger. <code>PAD_MOTION</code> and <code>PAD_TOUCH</code> lock together, and <code>PAD_MOTORS</code> raises <code>AutolockBlanketError</code>.</td></tr>
              <tr><td><code>clip.set_loop(on) / clip.set_retain(on)</code></td><td>Loop the ring on completion; retain entries after playback instead of flushing. <code>set_retain</code> is ignored while the ring holds entries, so call it before the first <code>append</code>.</td></tr>
              <tr><td><code>clip.set_ride(on)</code></td><td>Run the clip's motion under <A href="/library/options#set-movement-riding">movement riding</A> (off = the box's clock, the default). While rendering is on with a profile armed, only the clip's wheel and pan ride.</td></tr>
              <tr><td><code>clip.finalize()</code></td><td>Fix a retained clip's end so it can replay and loop. It takes no more appends until <code>clear()</code>.</td></tr>
              <tr><td><code>clip.bind(trigger)</code></td><td>Bind a <A href="/bindings/python/types#cliptrigger"><code>ClipTrigger</code></A>: the <A href="/bindings/python/types#edge"><code>Edge</code></A> of a native control or of an output the game writes, or a bus event, fires a <A href="/bindings/python/types#clipaction"><code>ClipAction</code></A> (up to 32). One the box would refuse raises <A href="/bindings/python/types#subclasses"><code>ClipTriggerError</code></A>, or <code>InvalidArgError</code> for a usage no device has. <A href="/bindings/python/api#queries"><code>dev.query_clip_triggers()</code></A> reads back what is bound.</td></tr>
              <tr><td><code>clip.unbind(on, edge) / clip.unbind(on, edge, level=n)</code></td><td>Remove the triggers on that source and edge; with <code>level</code>, only the one on that side of 0.</td></tr>
              <tr><td><code>clip.bind_packet(trigger)</code></td><td>Bind a <A href="/bindings/python/types#clippackettrigger"><code>ClipPacketTrigger</code></A>. A matched packet runs its <A href="/bindings/python/types#clipaction"><code>ClipAction</code></A> on the frame clock's next tick; only the <A href="/library/clip#packet-triggers">most specific</A> matching trigger acts. A trigger the box would refuse raises <A href="/bindings/python/types#subclasses"><code>ClipPacketTriggerError</code></A> before anything is sent: the <A href="/library/clip#packet-triggers">crate's refusals</A>, or a <code>selector_len</code> without <code>once_per_run</code>. A bind the box itself refuses leaves the set unchanged: compare <code>clip.query_config()</code>'s readback with what was bound.</td></tr>
              <tr><td><code>clip.unbind_packet(trigger)</code></td><td>Remove the packet trigger with that trigger's <code>(traffic_class, id, direction, match_bytes, mask)</code>. Its other fields are ignored. A key the box cannot hold is refused, as by <code>bind_packet()</code>.</td></tr>
              <tr><td><code>clip.clear_triggers()</code></td><td>Remove every trigger of both kinds.</td></tr>
              <tr><td><code>clip.start() / clip.stop()</code></td><td>Play from the first frame, or resume a paused clip; stop, ending the auto-lock. Each control the clip set goes back to what the <code>dev</code> calls last asked for, as it does when a clip ends. A streaming clip's ring is emptied, a retained one's kept.</td></tr>
              <tr><td><code>clip.pause() / clip.resume()</code></td><td>Halt playback in place; carry on from where it paused.</td></tr>
              <tr><td><code>clip.restart() / clip.toggle()</code></td><td>Replay from the first frame; start if idle, stop if playing, resume if paused.</td></tr>
              <tr><td><code>clip.clear()</code></td><td>Stop, empty the ring, clear a fault and lift <code>finalize()</code>. The settings and triggers stay.</td></tr>
              <tr><td><code>clip.lost()</code></td><td><code>bool</code>: the box dropped the clip appended since the last <code>clear</code> (its device chip restarted, the box <A href="/library/lifecycle#restart">released the session</A>, or a reconnect found the ring empty). Set once the box can take a reload; reset by the next <code>append</code> or <code>clear</code>. No wire traffic. See <A href="/library/clip#lost">lost</A>.</td></tr>
              <tr><td><code>clip.query_status()</code></td><td><A href="/bindings/python/types#clip-status"><code>ClipStatus</code></A>: ring depth, playback state, held usages, counters. To wait for a clip to end, poll it as <A href="/library/clip#modes">Clip</A> shows.</td></tr>
              <tr><td><code>clip.query_config()</code></td><td><A href="/bindings/python/types#clipsettings"><code>ClipSettings</code></A>: auto-lock, loop, retain, finalized, and the packet triggers, each with its <code>hits</code>.</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          <A href="/bindings/python/api#mock"><code>MockBox</code></A> scripts the clip queries and
          runs a packet through the packet triggers.
        </p>
      </DocSection>

      <DocSection id="advanced" title="Advanced control layer" caption="Raw injection, control transfers, rewrite rules, descriptor patches">
        <p>Gated on the imperfect-clone opt-in, <code>dev.allow_imperfect_clones(True)</code>. See <A href="/library/advanced/raw">Raw injection</A>, <A href="/library/advanced/transfer">Control transfers</A>, <A href="/library/advanced/rewrite">Rewrite rules</A>, and <A href="/library/advanced/patch">Descriptor patches</A>.</p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Call</th><th>Does</th></tr></thead>
            <tbody>
              <tr><td><code>dev.raw(ep, direction, data)</code></td><td>Write <code>data</code> verbatim on cloned endpoint number <code>ep</code>. <code>direction</code> is <code>Direction.IN</code> (toward the game PC) or <code>OUT</code> (to the real device).</td></tr>
              <tr><td><code>dev.transfer(ep, setup, out=b"", timeout_ms=None)</code></td><td>Run one control transfer; returns a <A href="/bindings/python/types#transfer-outcome"><code>TransferOutcome</code></A> with the whole reply. <code>out</code> is <code>setup.length</code> bytes for an OUT request, none for an IN one (<code>TransferDataError</code>), ≤<code>TRANSFER_OUT_MAX</code> (<code>FrameTooLongError</code>). <code>timeout_ms</code> (1-65535, else <code>TransferTimeoutRangeError</code>) is how long the box waits on the real device, including time the game PC holds the pipe. <code>None</code> takes <code>default_transfer_timeout_ms()</code>. The call waits <code>timeout_ms</code> + 2 s for the reply (<code>QueryTimeoutError</code> past that). A reply that lost a chunk between the box's chips or on the control link raises <code>TransferReplyIncompleteError</code>.</td></tr>
              <tr><td><code>dev.set_rewrite(rule)</code></td><td>Install or overwrite one <A href="/bindings/python/types#rewrite-rule"><code>RewriteRule</code></A>. A payload larger than the room the held rules leave in the 2048-byte pool raises <A href="/bindings/python/types#subclasses"><code>RewritePoolFullError</code></A>. A new rule past 32 raises <code>RewriteTableFullError</code>.</td></tr>
              <tr><td><code>dev.remove_rewrite(rule)</code></td><td>Drop the rule with this rule's key.</td></tr>
              <tr><td><code>dev.clear_rewrite()</code></td><td>Drop the whole rewrite table.</td></tr>
              <tr><td><code>dev.query_rewrite()</code></td><td>The <A href="/bindings/python/types#rewrite-rule"><code>RewriteTable</code></A> summary.</td></tr>
              <tr><td><code>dev.query_rewrite_entry(index)</code></td><td>One rule in full, in the shape <code>set_rewrite</code> takes.</td></tr>
              <tr><td><code>dev.set_patch(patch)</code></td><td>Store one <A href="/bindings/python/types#patch"><code>Patch</code></A> (empty bytes removes it).</td></tr>
              <tr><td><code>dev.apply_patch()</code></td><td>If the stored patch set differs from the one the clone serves, re-present the clone with it (one replug). The re-clone releases the session, and the library re-sends what it holds once the new clone is up (<A href="/library/lifecycle#restart">session recovery</A>). See <A href="/library/advanced/patch#apply-patch">apply_patch</A>.</td></tr>
              <tr><td><code>dev.clear_patch()</code></td><td>Erase the real device's stored set. A clone serving patches re-presents unpatched (one replug), releasing the session as <code>apply_patch</code> does.</td></tr>
              <tr><td><code>dev.query_patches()</code></td><td>The <A href="/bindings/python/types#patch"><code>PatchSet</code></A> and its apply state.</td></tr>
              <tr><td><code>dev.query_patch_entry(index)</code></td><td>One patch in full.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">OPT-IN OFF</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Call</th><th>Result</th></tr></thead>
            <tbody>
              <tr><td><code>dev.set_rewrite</code>, <code>dev.apply_patch</code></td><td>Raises <A href="/bindings/python/types#errors"><code>ImperfectRequiredError</code></A>.</td></tr>
              <tr><td><code>dev.raw</code></td><td>Returns, and the box drops the report with no reply.</td></tr>
              <tr><td><code>dev.transfer</code></td><td>Returns an outcome whose status is <code>TransferStatus.REFUSED</code>.</td></tr>
              <tr><td>Queries, removes, clears, <code>dev.set_patch</code></td><td>As with the opt-in on.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-python">{`from medius import Setup, TransferStage, TransferStatus

dev.allow_imperfect_clones(True)

# GET_DESCRIPTOR(Configuration) with wLength 0xFFFF: the whole descriptor, however long
reply = dev.transfer(0, Setup(0x80, 0x06, 0x0200, 0, 0xFFFF))
if reply.is_ok:
    print(len(reply.data), "bytes")
elif reply.status == TransferStatus.STALL and reply.stage == TransferStage.DATA:
    print("STALL after", len(reply.data), "bytes")    # the bytes before it are kept

# a slow real device: the box waits up to 10 s
reply = dev.transfer(0, Setup(0x80, 0x06, 0x0100, 0, 18), timeout_ms=10_000)`}</code></pre>
      </DocSection>

      <DocSection id="transforms" title="Transforms" caption="Give one control of the device to another">
        <p>
          See <A href="/library/transform">Transform</A> for what each{' '}
          <A href="/library/transform#pairs">pair of controls</A> does; no opt-in is needed. A control
          is an enum member, a <code>Usage</code> or a{' '}
          <A href="/bindings/python/types#locktarget"><code>LockTarget</code></A>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Call</th><th>Does</th></tr></thead>
            <tbody>
              <tr><td><code>dev.transform(transform)</code></td><td>Install or overwrite one <A href="/bindings/python/types#transform"><code>Transform</code></A>, the form that carries a level and an amount.</td></tr>
              <tr><td><code>dev.transform_remap(source, dest)</code></td><td>Give the destination the source; the source then reads as untouched.</td></tr>
              <tr><td><code>dev.transform_copy(source, dest)</code></td><td>Give the destination the source, and leave the source as it is.</td></tr>
              <tr><td><code>dev.transform_swap(a, b)</code></td><td>Exchange two controls of one <A href="/library/transform#kinds">kind</A>.</td></tr>
              <tr><td><code>dev.untransform(transform)</code></td><td>Remove every transform with that source and destination. If <code>transform</code> has a level, only the one on that side of 0 goes.</td></tr>
              <tr><td><code>dev.clear_transforms()</code></td><td>Drop the whole transform table.</td></tr>
              <tr><td><code>dev.query_transforms()</code></td><td>The <A href="/bindings/python/types#transforms"><code>Transforms</code></A> table.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-python">{`from medius import Button, Key, PadAxis, PadButton, PadMotor, Transform

dev.transform_remap(Button.SIDE1, Key.A)
dev.transform(Transform.copy(PadAxis.RIGHT_TRIGGER, PadMotor.LOW))
dev.transform(Transform.remap(PadAxis.LEFT_X, PadButton.DPAD_LEFT, level=-16000))   # down from about half left`}</code></pre>
      </DocSection>

      <DocSection id="mock" title="Mock box" caption="In-process fake box for tests, feature-gated">
        <p>
          <code>MockBox</code> needs a library built with the <code>mock</code> feature. Without it,{' '}
          <code>MockBox()</code> raises <code>RuntimeError</code>; check <code>medius.HAS_MOCK</code>. Building it is on{' '}
          <A href="/bindings/python/build">Build &amp; features</A>, the concept on{' '}
          <A href="/library/features/mock">Mock</A>.
        </p>
        <div class="api-response-label">OPEN</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Call</th><th>Does</th></tr></thead>
            <tbody>
              <tr><td><code>MockBox()</code></td><td>A fresh mock that records every frame and replies to queries. A context manager: <code>with MockBox() as mock:</code> frees it on exit, as <code>mock.close()</code> does.</td></tr>
              <tr><td><code>mock.open()</code></td><td>A <A href="/bindings/python/api#connect"><code>Device</code></A> over the mock, after the handshake.</td></tr>
              <tr><td><code>mock.with_device()</code></td><td>A <code>Device</code> over the mock, with no handshake.</td></tr>
              <tr><td><code>Device.open_mock(mock)</code> / <code>Device.with_mock(mock)</code> / <code>Device.open_mock_for_update(mock)</code></td><td>The two above, named as in Rust. <code>open_mock_for_update</code> runs the handshake <code>Device.open_for_update</code> runs.</td></tr>
              <tr><td><code>mock.clone()</code></td><td>Another handle to the same mock state.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">SCRIPT</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Call</th><th>Does</th></tr></thead>
            <tbody>
              <tr><td><code>mock.set_version</code>, <code>set_health</code>, <code>set_device_info</code>, <code>set_caps</code>, <code>set_mouse_caps</code>, <code>set_kbd_caps</code>, <code>set_pad_caps</code>, <code>set_rate</code>, <code>set_stats</code>, <code>set_locks</code>, <code>set_catch_state</code></td><td>Set each query's reply.</td></tr>
              <tr><td><code>mock.set_imperfect_status(status)</code></td><td>Set the <A href="/bindings/python/types#imperfectstatus"><code>ImperfectStatus</code></A> <code>dev.query_imperfect()</code> returns. With <code>allowed</code> false the mock drops its consuming packet triggers, as the box does.</td></tr>
              <tr><td><code>mock.set_transfer_reply(reply)</code></td><td>Set the <A href="/bindings/python/types#transfer-outcome"><code>TransferOutcome</code></A> a transfer brings back, sent in chunks, one a frame, as the box sends it. With the opt-in off, the mock replies <code>REFUSED</code>, as the box does.</td></tr>
              <tr><td><code>mock.set_movement_riding</code>, <code>set_bearing</code>, <code>set_emit_pace</code>, <code>set_spread_learned</code>, <code>set_render</code>, <code>set_advertised_hz</code></td><td>Set the option queries' replies.</td></tr>
              <tr><td><code>mock.set_clip_status(status)</code></td><td>Set the <A href="/bindings/python/types#clipstatus"><code>ClipStatus</code></A> <code>clip.query_status()</code> returns.</td></tr>
              <tr><td><code>mock.set_clip_settings(settings)</code></td><td>Set the <A href="/bindings/python/types#clipsettings"><code>ClipSettings</code></A> <code>clip.query_config()</code> returns. Its packet triggers bind in order, as <code>clip.bind_packet()</code> binds them, under the opt-in state that <code>set_imperfect_status</code> scripted. For a consuming trigger, script that first. The reply is these settings plus the triggers bound on the mock. <code>set_retain</code>, <code>finalize</code> and playback are recorded as frames and leave the reply as scripted.</td></tr>
              <tr><td><code>mock.set_clip_triggers(triggers)</code></td><td>Set the list of <A href="/bindings/python/types#cliptrigger"><code>ClipTrigger</code></A> <code>dev.query_clip_triggers()</code> returns.</td></tr>
              <tr><td><code>mock.clip_packet(traffic_class, id,</code> <code>direction, head)</code></td><td><code>Tuple[Optional[ClipAction], bool]</code>: run one packet through the mock's packet triggers, as the box does. The most specific matching trigger counts the packet in its <code>hits</code>. The action is <code>None</code> when no trigger matches, or when the trigger is <code>once_per_run</code> and the packet continues a run. The bool is whether the trigger consumes the packet.</td></tr>
              <tr><td><code>mock.restart()</code></td><td>Simulate a device-chip restart: the mock drops its session state, keeps what it stores, and sends its hello now and again on the next frame it receives. See <A href="/library/features/mock#restart">restart</A>.</td></tr>
              <tr><td><code>mock.link_lost()</code></td><td>Simulate the inter-chip link dropping and coming back. The mock releases the session a host set (counted in <A href="/bindings/python/types#stats"><code>Stats.session</code></A>); the clone stays up.</td></tr>
              <tr><td><code>mock.detach()</code></td><td>Simulate the real device detaching: the mock releases the session, and the clone is down until <code>attach()</code>.</td></tr>
              <tr><td><code>mock.attach()</code></td><td>Simulate the real device attaching again: the clone comes up with nothing to release. See <A href="/library/features/mock#restart">restart and release</A>.</td></tr>
              <tr><td><code>mock.silent()</code></td><td>Stop replying to queries, for timeout tests. One-way; frames are still recorded.</td></tr>
              <tr><td><code>mock.refuse_next_activate(status)</code></td><td>Refuse the next <code>ACTIVATE</code> with update status <code>status</code>, keeping what is staged.</td></tr>
              <tr><td><code>mock.reboot_after_activate(unanswered, pending)</code></td><td>After each accepted activate, leave <code>unanswered</code> firmware queries with no reply, then report the device chip on probation for the next <code>pending</code> queries.</td></tr>
              <tr><td><code>mock.push_raw(data)</code>, <code>push_log(level, text)</code></td><td>Put bytes or a log line on the inbound stream, as the box sends them.</td></tr>
              <tr><td><code>mock.push_motion(seq, ts_us, event)</code>, and <code>push_usages</code>, <code>push_pad_axes</code>, <code>push_pad_motion</code>, <code>push_pad_touch</code>, <code>push_pad_output</code> with the same arguments</td><td>Put a catch event on the inbound stream, from the <A href="/bindings/python/types#catchevent">event class</A> of that name.</td></tr>
              <tr><td><code>mock.push_traffic(seq, ts_us, clock, event)</code></td><td>The same for a <code>TrafficEvent</code>, stamped by the given <code>ClockDomain</code>.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">INSPECT</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Call</th><th>Does</th></tr></thead>
            <tbody>
              <tr><td><code>mock.recorded()</code></td><td><code>int</code>: how many frames the host has sent.</td></tr>
              <tr><td><code>mock.saw(frame_type)</code></td><td><code>bool</code>: at least one frame of that <A href="/bindings/python/types#frametype"><code>FrameType</code></A> was sent.</td></tr>
              <tr><td><code>mock.recorded_frame(idx)</code></td><td><code>Optional[<A href="/bindings/python/types#recordedframe">RecordedFrame</A>]</code>: frame <code>idx</code>'s type, SEQ and payload; <code>None</code> past the end.</td></tr>
              <tr><td><code>mock.clear_recorded()</code></td><td>Empty the record.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-python">{`from medius import (ClipAction, ClipPacketTrigger, Direction, FrameType, ImperfectStatus,
                    MockBox, TrafficClass)

with MockBox() as mock:
    dev = mock.open()                 # a Device over the mock, after the handshake
    mock.set_imperfect_status(ImperfectStatus(allowed=True, over_capacity=False,
                                              clone_imperfect=False))
    clip = dev.clip()
    clip.bind_packet(ClipPacketTrigger(TrafficClass.HID_IN, 2, Direction.IN, ClipAction.START,
                                       match_bytes=b"\\x07\\x20", mask=b"\\xFF\\x20",
                                       once_per_run=True, selector_len=1, consume=True))

    head = b"\\x07\\x20\\x00"
    assert mock.clip_packet(TrafficClass.HID_IN, 2, Direction.IN, head) == (ClipAction.START, True)
    assert mock.clip_packet(TrafficClass.HID_IN, 2, Direction.IN, head) == (None, True)  # same run

    mock.set_imperfect_status(ImperfectStatus(allowed=False, over_capacity=False,
                                              clone_imperfect=False))
    assert clip.query_config().packet_triggers == []   # the consuming trigger went with the opt-in

    assert mock.saw(FrameType.CLIP_TRIGGER)
    frames = [mock.recorded_frame(i) for i in range(mock.recorded())]
    bind = next(f for f in frames if f.type == FrameType.CLIP_TRIGGER)
    print(bind.payload.hex(" "))      # 04 02 00 01 00 07 01 02 07 20 ff 20`}</code></pre>
      </DocSection>

      <DocSection id="module" title="Library functions" caption="Top-level helpers on medius">
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Call</th><th>Does</th></tr></thead>
            <tbody>
              <tr><td><code>medius.find_ports(cap=16)</code></td><td>List present medius ports as <A href="/bindings/python/types#portinfo"><code>PortInfo</code></A>, including the CH343 serial.</td></tr>
              <tr><td><code>medius.list_boxes(cap=16)</code></td><td>Enumerate every connected box as a <A href="/bindings/python/types#boxinfo"><code>BoxInfo</code></A>. See <A href="/bindings/python/api#discovery">Discovery</A>.</td></tr>
              <tr><td><code>medius.default_query_timeout_ms()</code></td><td>The default query reply wait (1000 ms).</td></tr>
              <tr><td><code>medius.default_transfer_timeout_ms()</code></td><td>How long the box waits on the real device for <code>dev.transfer</code> by default (1000 ms).</td></tr>
              <tr><td><code>medius.default_keepalive_cadence_ms()</code></td><td>The default keepalive interval (500 ms).</td></tr>
              <tr><td><code>medius.abi_version()</code></td><td>The <A href="/bindings/c">C ABI</A> version the library exposes. <code>import medius</code> raises <code>ImportError</code> when it isn't the ABI the package was built for.</td></tr>
              <tr><td><code>medius.version_string()</code></td><td>The library version string.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>
    </>
  );
};

export default Api;
