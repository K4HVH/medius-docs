import type { Component } from 'solid-js';
import { A } from '@solidjs/router';
import { PageHeader } from '../../../shell/PageHeader';
import { DocSection } from '../../../shell/DocSection';
import { Anchor } from '../../../shell/Anchor';

const Types: Component = () => {
  return (
    <>
      <PageHeader>
        <p>
          The values the <A href="/bindings/python/api">API</A> takes and returns. Field meanings
          are on the <A href="/library/types">Library types</A> and <A href="/native">Native API</A>;
          raw HID ids (keycodes, button slots, Consumer usages) on{' '}
          <A href="/native/commands/usage">Usage IDs</A>.
        </p>
        <div class="callout callout--info">
          <p>
            Every enum subclasses{' '}
            <a href="https://docs.python.org/3/library/enum.html" target="_blank" rel="noreferrer"><code>enum.IntEnum</code></a>. A member{' '}
            <em>is</em> its <A href="/native/frame">wire byte</A>: <code>int(Button.LEFT) == 0</code>.
            Anywhere an enum is accepted, a bare <code>int</code> works too, for a raw HID id,
            endpoint number, or interface number with no named member. A call taking a{' '}
            <code>Usage</code>, a <code>LockTarget</code>, a <code>ClipSource</code> or an output takes
            the member itself, since a bare <code>int</code> names no class.
          </p>
        </div>
      </PageHeader>

      <DocSection id="enums" title="Injection enums" caption="Button · Action">
        <p>
          See the <A href="/native/injection">injection model</A> for what each <code>Action</code>{' '}
          means; button slots on <A href="/native/commands/usage#buttons">Usage IDs</A>.
        </p>

        <Anchor id="button" label="Button">
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Member</th><th>Value</th></tr></thead>
              <tbody>
                <tr><td><code>LEFT</code></td><td><code>0</code></td></tr>
                <tr><td><code>RIGHT</code></td><td><code>1</code></td></tr>
                <tr><td><code>MIDDLE</code></td><td><code>2</code></td></tr>
                <tr><td><code>SIDE1</code></td><td><code>3</code></td></tr>
                <tr><td><code>SIDE2</code></td><td><code>4</code></td></tr>
              </tbody>
            </table>
          </div>
        </Anchor>

        <Anchor id="action" label="Action">
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Member</th><th>Value</th><th>Meaning</th></tr></thead>
              <tbody>
                <tr><td><code>SOFT_RELEASE</code></td><td><code>0</code></td><td>release unless held on the real device</td></tr>
                <tr><td><code>PRESS</code></td><td><code>1</code></td><td>hold down</td></tr>
                <tr><td><code>FORCE_RELEASE</code></td><td><code>2</code></td><td>release even against a hold on the real device</td></tr>
              </tbody>
            </table>
          </div>
        </Anchor>
      </DocSection>

      <DocSection id="lock-enums" title="Lock & blanket enums" caption="Direction · BearingMode · LockTargetKind · Blanket">
        <p>
          See <A href="/native/commands/lock">Lock</A> for directions and blanket classes, and{' '}
          <A href="/library/catch">Catch</A> for a direction on a traffic subscription.
        </p>

        <Anchor id="direction" label="Direction">
          <p>
            Its meaning depends on what it is attached to: an axis, a usage, or a{' '}
            <A href="/bindings/python/types#catchfilter"><code>CatchFilter</code></A> naming a
            byte-oriented <A href="/bindings/python/types#catchclass">catch class</A>.
          </p>
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Member</th><th>Value</th><th>Aliases</th><th>Axis or wheel</th><th>Button, key or finger</th><th>Traffic-class filter</th></tr></thead>
              <tbody>
                <tr><td><code>BOTH</code></td><td><code>0</code></td><td>-</td><td>both signs; a scale sets the two fixed signs and passes <code>WITH</code> / <code>AGAINST</code> in full</td><td>press and release</td><td>both directions</td></tr>
                <tr><td><code>POSITIVE</code></td><td><code>1</code></td><td><code>PRESS</code> · <code>IN</code></td><td>+x / +y / wheel-up only</td><td>the press edge</td><td>IN, device to PC</td></tr>
                <tr><td><code>NEGATIVE</code></td><td><code>2</code></td><td><code>RELEASE</code> · <code>OUT</code></td><td>-x / -y / wheel-down only</td><td>the release edge</td><td>OUT, PC to device</td></tr>
                <tr><td><code>WITH</code></td><td><code>3</code></td><td>-</td><td>the sign the box is injecting</td><td>refused</td><td>no meaning</td></tr>
                <tr><td><code>AGAINST</code></td><td><code>4</code></td><td>-</td><td>the sign opposing it</td><td>refused</td><td>no meaning</td></tr>
              </tbody>
            </table>
          </div>
          <p>
            Aliases are the same values under call-site names:{' '}
            <code>Direction.PRESS is Direction.POSITIVE</code>. <code>WITH</code> and{' '}
            <code>AGAINST</code> are measured against the{' '}
            <A href="/native/commands/lock#bearing">bearing</A>, not a fixed sign;{' '}
            <code>.is_relative</code> tells them apart.
          </p>
          <p>
            A momentary usage, motor or haptic actuator has no bearing, so <code>WITH</code> or{' '}
            <code>AGAINST</code> on a lock of one raises{' '}
            <A href="/bindings/python/types#errors"><code>RelativeDirectionError</code></A>.
            The <A href="/library/lock#pad">pad controls table</A> lists what each one takes. A media
            usage has no edges: an edge named on one is sent as <code>BOTH</code>, and reads back
            that way in <A href="/bindings/python/types#locks"><code>Locks</code></A>.
          </p>
        </Anchor>

        <Anchor id="bearing-mode" label="BearingMode">
          <p>
            How the box reads the direction it is injecting, which <code>WITH</code> and{' '}
            <code>AGAINST</code> are measured against. Set with <code>dev.set_bearing(window_ms, mode)</code>.
          </p>
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Member</th><th>Value</th><th>Meaning</th></tr></thead>
              <tbody>
                <tr><td><code>PER_AXIS</code></td><td><code>0</code></td><td>each axis compares its sign against its bearing, independently; the default</td></tr>
                <tr><td><code>VECTOR</code></td><td><code>1</code></td><td>the native delta is projected onto the injected direction. The relative scale weighs only the part along it, and one relative scale (the lower of X's and Y's) governs X and Y as one vector. The fixed-sign scales still apply to what is left on each axis</td></tr>
              </tbody>
            </table>
          </div>
          <p>
            Under <code>VECTOR</code>, <A href="/bindings/python/types#locks"><code>Locks</code></A>{' '}
            reports that one scale.
          </p>
        </Anchor>

        <Anchor id="locktargetkind" label="LockTargetKind">
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Member</th><th>Value</th></tr></thead>
              <tbody>
                <tr><td><code>X</code></td><td><code>0</code></td></tr>
                <tr><td><code>Y</code></td><td><code>1</code></td></tr>
                <tr><td><code>WHEEL</code></td><td><code>2</code></td></tr>
                <tr><td><code>PAN</code></td><td><code>3</code></td></tr>
                <tr><td><code>USAGE</code></td><td><code>4</code></td></tr>
                <tr><td><code>PAD_AXIS</code></td><td><code>5</code></td></tr>
                <tr><td><code>PAD_MOTION</code></td><td><code>6</code></td></tr>
                <tr><td><code>PAD_MOTOR</code></td><td><code>7</code></td></tr>
                <tr><td><code>PAD_HAPTIC</code></td><td><code>8</code></td></tr>
                <tr><td><code>PAD_TOUCH_AXIS</code></td><td><code>9</code></td></tr>
                <tr><td><code>PAD_LIGHT</code></td><td><code>10</code></td></tr>
              </tbody>
            </table>
          </div>
          <p>Built by <A href="/bindings/python/types#locktarget"><code>LockTarget</code></A>'s builders.</p>
        </Anchor>

        <Anchor id="blanket" label="Blanket">
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Member</th><th>Value</th><th>Class</th><th>Direction</th></tr></thead>
              <tbody>
                <tr><td><code>AIM</code></td><td><code>0</code></td><td>the X and Y cursor axes</td><td>a sign, on each axis</td></tr>
                <tr><td><code>WHEEL</code></td><td><code>1</code></td><td>the wheel</td><td>a sign</td></tr>
                <tr><td><code>BUTTONS</code></td><td><code>2</code></td><td>every mouse button</td><td>an edge, on each button</td></tr>
                <tr><td><code>KEYS</code></td><td><code>3</code></td><td>every keyboard key and modifier</td><td>an edge: <code>POSITIVE</code> blocks presses, <code>NEGATIVE</code> releases, <code>BOTH</code> both</td></tr>
                <tr><td><code>MEDIA</code></td><td><code>4</code></td><td>every media usage</td><td>nothing; media has no edges</td></tr>
                <tr><td><code>PAD_BUTTONS</code></td><td><code>5</code></td><td>every pad button</td><td>an edge, on each button</td></tr>
                <tr><td><code>PAD_AXES</code></td><td><code>6</code></td><td>every stick axis and trigger</td><td>a sign, on each control that takes it</td></tr>
                <tr><td><code>PAD_MOTION</code></td><td><code>7</code></td><td>every gyro and accelerometer axis</td><td>a sign, on each axis</td></tr>
                <tr><td><code>PAD_TOUCH</code></td><td><code>8</code></td><td>both fingers on the touchpad</td><td>an edge, on each finger</td></tr>
                <tr><td><code>PAD_MOTORS</code></td><td><code>9</code></td><td>every motor and both haptic actuators; a clip can't auto-lock these</td><td>a sign, on each control that takes it</td></tr>
              </tbody>
            </table>
          </div>
          <p>These are ABI-local ordinals (matching the crate's Blanket order), not the clip auto-lock scope bits.</p>
        </Anchor>
      </DocSection>

      <DocSection id="keycodes" title="HID usage enums" caption="Key · MediaKey · KeyLight">
        <p>
          Named subsets of the{' '}
          <a href="https://www.usb.org/document-library/hid-usage-tables-14" target="_blank" rel="noreferrer">HID usage tables</a>;
          full lists on Usage IDs (<A href="/native/commands/usage#keycodes">keys</A>,{' '}
          <A href="/native/commands/usage#consumer">media</A>,{' '}
          <A href="/native/commands/usage#key-lights">lights</A>). Any call taking a{' '}
          <code>Key</code> or <code>MediaKey</code> also accepts a raw <code>int</code> usage.
        </p>

        <Anchor id="key" label="Key">
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Members</th><th>Values</th></tr></thead>
              <tbody>
                <tr><td><code>A</code> .. <code>Z</code></td><td><code>4</code> to <code>29</code></td></tr>
                <tr><td><code>N1</code> .. <code>N9</code>, <code>N0</code></td><td><code>30</code> to <code>39</code></td></tr>
                <tr><td><code>ENTER</code> <code>ESCAPE</code> <code>BACKSPACE</code> <code>TAB</code> <code>SPACE</code></td><td><code>40</code> to <code>44</code></td></tr>
                <tr><td><code>CAPS_LOCK</code></td><td><code>57</code></td></tr>
                <tr><td><code>F1</code> .. <code>F12</code></td><td><code>58</code> to <code>69</code></td></tr>
                <tr><td><code>INSERT</code> <code>HOME</code> <code>PAGE_UP</code> <code>DELETE</code> <code>END</code> <code>PAGE_DOWN</code></td><td><code>73</code> to <code>78</code></td></tr>
                <tr><td><code>RIGHT</code> <code>LEFT</code> <code>DOWN</code> <code>UP</code> (arrows)</td><td><code>79</code> to <code>82</code></td></tr>
                <tr><td><code>LEFT_CTRL</code> <code>LEFT_SHIFT</code> <code>LEFT_ALT</code> <code>LEFT_GUI</code></td><td><code>224</code> to <code>227</code></td></tr>
                <tr><td><code>RIGHT_CTRL</code> <code>RIGHT_SHIFT</code> <code>RIGHT_ALT</code> <code>RIGHT_GUI</code></td><td><code>228</code> to <code>231</code></td></tr>
              </tbody>
            </table>
          </div>
        </Anchor>

        <Anchor id="mediakey" label="MediaKey">
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Member</th><th>Value</th></tr></thead>
              <tbody>
                <tr><td><code>PLAY</code></td><td><code>176</code></td></tr>
                <tr><td><code>PAUSE</code></td><td><code>177</code></td></tr>
                <tr><td><code>NEXT_TRACK</code></td><td><code>181</code></td></tr>
                <tr><td><code>PREV_TRACK</code></td><td><code>182</code></td></tr>
                <tr><td><code>STOP</code></td><td><code>183</code></td></tr>
                <tr><td><code>PLAY_PAUSE</code></td><td><code>205</code></td></tr>
                <tr><td><code>MUTE</code></td><td><code>226</code></td></tr>
                <tr><td><code>VOLUME_UP</code></td><td><code>233</code></td></tr>
                <tr><td><code>VOLUME_DOWN</code></td><td><code>234</code></td></tr>
              </tbody>
            </table>
          </div>
        </Anchor>

        <Anchor id="keylight" label="KeyLight">
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Member</th><th>Value</th></tr></thead>
              <tbody>
                <tr><td><code>NUM_LOCK</code></td><td><code>1</code></td></tr>
                <tr><td><code>CAPS_LOCK</code></td><td><code>2</code></td></tr>
                <tr><td><code>SCROLL_LOCK</code></td><td><code>3</code></td></tr>
                <tr><td><code>COMPOSE</code></td><td><code>4</code></td></tr>
                <tr><td><code>KANA</code></td><td><code>5</code></td></tr>
              </tbody>
            </table>
          </div>
          <p>
            <code>KeyLight(6)</code> names any other LED usage, up to 63.{' '}
            <A href="/bindings/python/api#output"><code>dev.output</code></A>,{' '}
            <code>dev.soft_release</code>, <code>CatchFilter.watch</code>, transforms and{' '}
            <code>ClipTrigger</code> take one.
          </p>
        </Anchor>
      </DocSection>

      <DocSection id="pad-enums" title="Game pad enums" caption="PadButton · PadAxis · PadMotion · PadTouch · PadMotor · PadHaptic · PadOutput · PadStick · PadTrigger · PadTouchAxis · PadLight · PadKind · PadEffectKind">
        <p>
          What each member names is on <A href="/library/types/enums#pad-button">Library enums</A>.
          Members split a name at each capital: <code>PadAxis.RIGHT_X</code>,{' '}
          <code>PadButton.DPAD_UP</code>.
        </p>
        <Anchor id="pad-ids" label="Pad ids">
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Enum</th><th>Members</th><th>Values</th><th>Passed to</th></tr></thead>
              <tbody>
                <tr><td><A href="/library/types/enums#pad-button"><code>PadButton</code></A></td><td><code>SOUTH</code> <code>EAST</code> <code>WEST</code> <code>NORTH</code> <code>BACK</code> <code>GUIDE</code> <code>START</code> <code>LEFT_STICK</code> <code>RIGHT_STICK</code> <code>LEFT_SHOULDER</code> <code>RIGHT_SHOULDER</code> <code>DPAD_UP</code> <code>DPAD_DOWN</code> <code>DPAD_LEFT</code> <code>DPAD_RIGHT</code> <code>MISC1</code> <code>RIGHT_PADDLE1</code> <code>LEFT_PADDLE1</code> <code>RIGHT_PADDLE2</code> <code>LEFT_PADDLE2</code> <code>TOUCHPAD</code> <code>MISC2</code> <code>MISC3</code> <code>MISC4</code> <code>MISC5</code> <code>MISC6</code>, then <code>N1</code> to <code>N32</code></td><td><code>0</code> to <code>25</code>, then <code>32</code> to <code>63</code></td><td>the <code>press</code> family, <code>lock</code>, <code>scale</code>, transforms, <code>CatchFilter.watch</code>, <code>ClipTrigger</code></td></tr>
                <tr><td><A href="/library/types/enums#pad-axis"><code>PadAxis</code></A></td><td><code>LEFT_X</code> <code>LEFT_Y</code> <code>RIGHT_X</code> <code>RIGHT_Y</code> <code>LEFT_TRIGGER</code> <code>RIGHT_TRIGGER</code></td><td><code>0</code> to <code>5</code></td><td><code>lock</code>, <code>scale</code>, transforms, <code>CatchFilter.watch_pad_axis</code>, <code>ClipTrigger</code></td></tr>
                <tr><td><A href="/library/types/enums#pad-motion"><code>PadMotion</code></A></td><td><code>GYRO_X</code> <code>GYRO_Y</code> <code>GYRO_Z</code> <code>ACCEL_X</code> <code>ACCEL_Y</code> <code>ACCEL_Z</code></td><td><code>0</code> to <code>5</code></td><td><code>lock</code>, <code>scale</code>, transforms, <code>ClipTrigger</code></td></tr>
                <tr><td><A href="/library/types/enums#pad-touch"><code>PadTouch</code></A></td><td><code>FIRST</code> <code>SECOND</code></td><td><code class="nw">0, 1</code></td><td><code>move_finger</code>, the <code>press</code> family, <code>lock</code>, <code>scale</code>, transforms, <code>CatchFilter.watch</code>, <code>ClipTrigger</code></td></tr>
                <tr><td><A href="/library/types/enums#pad-motor"><code>PadMotor</code></A></td><td><code>LOW</code> <code>HIGH</code> <code>LEFT_TRIGGER</code> <code>RIGHT_TRIGGER</code></td><td><code>0</code> to <code>3</code></td><td><code>output</code>, <code>soft_release</code>, <code>lock</code>, <code>scale</code>, transforms, <code>CatchFilter.watch_pad_output</code>, <code>ClipTrigger</code>, <code>PadCaps.has_output</code></td></tr>
                <tr><td><A href="/library/types/enums#pad-haptic"><code>PadHaptic</code></A></td><td><code>LEFT</code> <code>RIGHT</code></td><td><code class="nw">4, 5</code></td><td><code>lock</code>, <code>scale</code>, <code>CatchFilter.watch_pad_output</code>, <code>ClipTrigger</code>, <code>PadCaps.has_output</code></td></tr>
                <tr><td><A href="/library/types/enums#pad-output"><code>PadOutput</code></A></td><td><code>MOTOR_LOW</code> <code>MOTOR_HIGH</code> <code>MOTOR_LEFT_TRIGGER</code> <code>MOTOR_RIGHT_TRIGGER</code> <code>HAPTIC_LEFT</code> <code>HAPTIC_RIGHT</code> <code>EFFECT_LEFT</code> <code>EFFECT_RIGHT</code> <code>LIGHT_COLOUR</code> <code>LIGHT_PLAYER</code> <code>LIGHT_MUTE</code> <code>LIGHT_GUIDE</code></td><td><code>0</code> to <code>11</code></td><td><code>CatchFilter.watch_pad_output</code>, <code>ClipTrigger</code>, <code>PadCaps.has_output</code></td></tr>
                <tr><td><A href="/library/types/enums#pad-stick"><code>PadStick</code></A></td><td><code>LEFT</code> <code>RIGHT</code></td><td><code class="nw">0, 1</code></td><td><code>move_stick</code></td></tr>
                <tr><td><A href="/library/types/enums#pad-trigger"><code>PadTrigger</code></A></td><td><code>LEFT</code> <code>RIGHT</code></td><td><code class="nw">0, 1</code></td><td><code>move_trigger</code> for its pull, <code>output</code> and <code>soft_release</code> for its effect</td></tr>
                <tr><td><A href="/library/types/enums#pad-touch-axis"><code>PadTouchAxis</code></A></td><td><code>FIRST_X</code> <code>FIRST_Y</code> <code>SECOND_X</code> <code>SECOND_Y</code></td><td><code>2</code> to <code>5</code></td><td>transforms, <code>ClipTrigger</code></td></tr>
                <tr><td><A href="/library/types/enums#pad-light"><code>PadLight</code></A></td><td><code>COLOUR</code> <code>PLAYER</code> <code>MUTE</code> <code>GUIDE</code></td><td><code>8</code> to <code>11</code></td><td><code>output</code>, <code>soft_release</code>, <code>CatchFilter.watch_pad_output</code>, <code>PadCaps.has_output</code>, <code>ClipTrigger</code>, and transforms for <code>MUTE</code> and <code>GUIDE</code></td></tr>
              </tbody>
            </table>
          </div>
        </Anchor>

        <Anchor id="pad-kind" label="PadKind">
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Member</th><th>Value</th><th>Member</th><th>Value</th></tr></thead>
              <tbody>
                <tr><td><code>NONE</code></td><td><code>0</code></td><td><code>DS4</code></td><td><code>4</code></td></tr>
                <tr><td><code>GIP</code></td><td><code>1</code></td><td><code>SWITCH_PRO</code></td><td><code>5</code></td></tr>
                <tr><td><code>XINPUT</code></td><td><code>2</code></td><td><code>STEAM</code></td><td><code>6</code></td></tr>
                <tr><td><code>DUAL_SENSE</code></td><td><code>3</code></td><td><code>GENERIC</code></td><td><code>7</code></td></tr>
              </tbody>
            </table>
          </div>
        </Anchor>

        <Anchor id="pad-effect-kind" label="PadEffectKind">
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Member</th><th>Value</th></tr></thead>
              <tbody>
                <tr><td><code>OFF</code></td><td><code>0</code></td></tr>
                <tr><td><code>FEEDBACK</code></td><td><code>1</code></td></tr>
                <tr><td><code>WEAPON</code></td><td><code>2</code></td></tr>
                <tr><td><code>VIBRATION</code></td><td><code>3</code></td></tr>
                <tr><td><code>OTHER</code></td><td><code>255</code></td></tr>
              </tbody>
            </table>
          </div>
        </Anchor>
      </DocSection>

      <DocSection id="led-admin-enums" title="LED & admin enums" caption="LedTarget · LedMode · RebootTarget">
        <p>See <A href="/native/commands/led">LED</A> and <A href="/native/commands/admin">Admin</A>.</p>

        <Anchor id="ledtarget" label="LedTarget">
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Member</th><th>Value</th></tr></thead>
              <tbody>
                <tr><td><code>DEVICE</code></td><td><code>0</code></td></tr>
                <tr><td><code>HOST</code></td><td><code>1</code></td></tr>
                <tr><td><code>BOTH</code></td><td><code>2</code></td></tr>
              </tbody>
            </table>
          </div>
        </Anchor>

        <Anchor id="ledmode" label="LedMode">
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Member</th><th>Value</th></tr></thead>
              <tbody>
                <tr><td><code>AUTO</code></td><td><code>0</code></td></tr>
                <tr><td><code>OFF</code></td><td><code>1</code></td></tr>
                <tr><td><code>SOLID</code></td><td><code>2</code></td></tr>
                <tr><td><code>BLINK</code></td><td><code>3</code></td></tr>
              </tbody>
            </table>
          </div>
        </Anchor>

        <Anchor id="reboottarget" label="RebootTarget">
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Member</th><th>Value</th></tr></thead>
              <tbody>
                <tr><td><code>DEVICE_DOWNLOAD</code></td><td><code>0</code></td></tr>
                <tr><td><code>HOST_DOWNLOAD</code></td><td><code>1</code></td></tr>
                <tr><td><code>DEVICE_RUN</code></td><td><code>2</code></td></tr>
                <tr><td><code>HOST_RUN</code></td><td><code>3</code></td></tr>
              </tbody>
            </table>
          </div>
        </Anchor>
      </DocSection>

      <DocSection id="emit-pace" title="Emit pace" caption="EmitMode · EmitPace">
        <p>
          Passed to <A href="/bindings/python/api#led-admin-options"><code>dev.set_emit_pace()</code></A>.
          See <A href="/library/options">Options</A>.
        </p>
        <Anchor id="emitmode" label="EmitMode">
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Member</th><th>Value</th></tr></thead>
              <tbody>
                <tr><td><code>LEARNED</code></td><td><code>0</code></td></tr>
                <tr><td><code>INTERVAL</code></td><td><code>1</code></td></tr>
                <tr><td><code>FIXED</code></td><td><code>2</code></td></tr>
              </tbody>
            </table>
          </div>
        </Anchor>
        <Anchor id="emitpace" label="EmitPace">
          <p>
            A frozen dataclass carrying <code>mode</code> and <code>hz</code>. Build it with{' '}
            <code>EmitPace.learned()</code>, <code>EmitPace.interval()</code>, or{' '}
            <code>EmitPace.fixed(hz)</code> (the rate snaps to <code>1000/n</code> and caps at 1 kHz).
          </p>
        </Anchor>
      </DocSection>

      <DocSection id="render" title="Render" caption="RenderMode">
        <p>
          Passed to <A href="/bindings/python/api#led-admin-options"><code>dev.set_render()</code></A>.
          See <A href="/library/options">Options</A>.
        </p>
        <Anchor id="rendermode" label="RenderMode">
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Member</th><th>Value</th></tr></thead>
              <tbody>
                <tr><td><code>OFF</code></td><td><code>0</code></td></tr>
                <tr><td><code>STOCK</code></td><td><code>1</code></td></tr>
                <tr><td><code>DESPIKED</code></td><td><code>2</code></td></tr>
                <tr><td><code>UNSMOOTHED</code></td><td><code>3</code></td></tr>
              </tbody>
            </table>
          </div>
        </Anchor>
      </DocSection>

      <DocSection id="clip-status" title="Clip" caption="ClipState · Edge · ClipAction · ClipTrigger · ClipSource · ClipSourceKind · ClipPacketTrigger · ClipSettings · ClipStatus">
        <p>Buffered-clip types. See <A href="/library/clip">Clip</A>.</p>
        <Anchor id="clipstate" label="ClipState">
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Member</th><th>Value</th><th>Meaning</th></tr></thead>
              <tbody>
                <tr><td><code>IDLE</code></td><td><code>0</code></td><td>No clip playing.</td></tr>
                <tr><td><code>PLAYING</code></td><td><code>1</code></td><td>Draining the ring, one entry per native frame.</td></tr>
                <tr><td><code>PAUSED</code></td><td><code>2</code></td><td>Halted mid-clip; the cursor and any held input are retained.</td></tr>
                <tr><td><code>FAULTED</code></td><td><code>3</code></td><td>An append was dropped or the ring overflowed; <code>clear</code> to recover.</td></tr>
              </tbody>
            </table>
          </div>
        </Anchor>
        <Anchor id="updatetarget" label="UpdateTarget">
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Member</th><th>Value</th><th>Meaning</th></tr></thead>
              <tbody>
                <tr><td><code>DEVICE</code></td><td><code>0</code></td><td>The PC-facing chip, written directly over the control port.</td></tr>
                <tr><td><code>HOST</code></td><td><code>1</code></td><td>The chip that reads the real device, relayed over the inter-chip link.</td></tr>
              </tbody>
            </table>
          </div>
        </Anchor>
        <Anchor id="imagestate" label="ImageState">
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Member</th><th>Value</th><th>Meaning</th></tr></thead>
              <tbody>
                <tr><td><code>NEW</code></td><td><code>0</code></td><td>Selected but not yet booted.</td></tr>
                <tr><td><code>PENDING_VERIFY</code></td><td><code>1</code></td><td>Booted and on probation (the <A href="/native/commands/update#rollback">rollback</A> window).</td></tr>
                <tr><td><code>VALID</code></td><td><code>2</code></td><td>Confirmed by the image itself.</td></tr>
                <tr><td><code>INVALID</code></td><td><code>3</code></td><td>The image asked to be rolled back.</td></tr>
                <tr><td><code>ABORTED</code></td><td><code>4</code></td><td>Booted once and never confirmed.</td></tr>
                <tr><td><code>UNKNOWN</code></td><td><code>0xFF</code></td><td>No entry for this slot.</td></tr>
              </tbody>
            </table>
          </div>
        </Anchor>
        <Anchor id="edge" label="Edge">
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Member</th><th>Value</th><th>Fires on</th></tr></thead>
              <tbody>
                <tr><td><code>BOTH</code></td><td><code>0</code></td><td>either edge of a usage</td></tr>
                <tr><td><code>PRESS</code></td><td><code>1</code></td><td>a usage pressed or lit, or a number past the trigger's level</td></tr>
                <tr><td><code>RELEASE</code></td><td><code>2</code></td><td>a usage released or dark, or a number back from the level</td></tr>
              </tbody>
            </table>
          </div>
          <p>Which edge of a <A href="/bindings/python/types#cliptrigger"><code>ClipTrigger</code></A> runs its action. A mouse axis takes <code>PRESS</code> alone, and a bus event fires on <code>PRESS</code> or <code>RELEASE</code>.</p>
        </Anchor>
        <Anchor id="clipaction" label="ClipAction">
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Member</th><th>Value</th><th>Runs</th></tr></thead>
              <tbody>
                <tr><td><code>START</code></td><td><code>0</code></td><td>rewind and play</td></tr>
                <tr><td><code>STOP</code></td><td><code>1</code></td><td>stop and release</td></tr>
                <tr><td><code>PAUSE</code></td><td><code>2</code></td><td>halt mid-clip</td></tr>
                <tr><td><code>RESUME</code></td><td><code>3</code></td><td>continue from the pause</td></tr>
                <tr><td><code>RESTART</code></td><td><code>4</code></td><td>force a rewind and play</td></tr>
                <tr><td><code>TOGGLE</code></td><td><code>5</code></td><td>play if idle/paused, stop if playing</td></tr>
              </tbody>
            </table>
          </div>
          <p>The action a bound trigger of either kind runs on the box, matching the <A href="/bindings/python/api#clip"><code>clip.start/stop/pause/resume/restart/toggle</code></A> methods.</p>
        </Anchor>
        <Anchor id="cliptrigger" label="ClipTrigger">
          <p>A dataclass binding a control, an output the game writes or a bus event to a clip action. Passed to <A href="/bindings/python/api#clip"><code>clip.bind()</code></A> and read back by <A href="/bindings/python/api#queries"><code>dev.query_clip_triggers()</code></A>.</p>
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Field</th><th>Type</th><th>Meaning</th></tr></thead>
              <tbody>
                <tr><td><code>on</code></td><td><A href="/bindings/python/types#clipsource"><code>ClipSource</code></A></td><td>what fires the trigger. Takes a <code>Usage</code> or an enum member too</td></tr>
                <tr><td><code>edge</code></td><td><A href="/bindings/python/types#edge"><code>Edge</code></A></td><td>which edge fires the action</td></tr>
                <tr><td><code>action</code></td><td><A href="/bindings/python/types#clipaction"><code>ClipAction</code></A></td><td>what the box runs, with no host round-trip</td></tr>
                <tr><td><code>consume</code></td><td><code>bool</code></td><td>hide the control, or keep a pad output from the pad, until it's back; acts only on <code>Edge.PRESS</code>, and is refused on a bus event (default <code>False</code>)</td></tr>
                <tr><td><code>level</code></td><td><code>int</code></td><td>what a number has to reach: a pad control's or output's value, or a mouse axis's counts in one report. Its sign picks the side of 0. A usage and a bus event have none (default <code>0</code>)</td></tr>
                <tr><td><code>once_per_run</code></td><td><code>bool</code></td><td>for a mouse axis: fire on the first of several reports in a row that reach the level (default <code>False</code>)</td></tr>
              </tbody>
            </table>
          </div>
          <p>The box holds one trigger for each source, edge and side of 0. What each source's number is, and the edges it takes, are on <A href="/library/clip#input-triggers">Clip</A>.</p>
          <div class="api-response-label">EXAMPLE</div>
          <pre><code class="language-python">{`from medius import (Axis, BusEventKind, Button, ClipAction, ClipTrigger, Edge, PadAxis)

clip = dev.clip()
clip.bind(ClipTrigger(Button.SIDE1, Edge.PRESS, ClipAction.TOGGLE, consume=True))
clip.bind(ClipTrigger(PadAxis.RIGHT_TRIGGER, Edge.PRESS, ClipAction.START, level=30000))
clip.bind(ClipTrigger(Axis.WHEEL, Edge.PRESS, ClipAction.TOGGLE, level=1, once_per_run=True))
clip.bind(ClipTrigger(BusEventKind.RESUME, Edge.PRESS, ClipAction.RESTART))

for t in dev.query_clip_triggers():
    print(t.on.kind.name, t.on.control, t.edge.name, t.level, t.action.name)

clip.unbind(PadAxis.RIGHT_TRIGGER, Edge.PRESS)`}</code></pre>
        </Anchor>
        <Anchor id="clipsource" label="ClipSource">
          <pre class="api-signature">{`ClipSource.usage(usage)         -> ClipSource       # any Usage; an id of 0xFFFF is its whole Class
ClipSource.axis(axis)           -> ClipSource       # an Axis
ClipSource.pad_axis(axis)       -> ClipSource       # a PadAxis
ClipSource.pad_motion(axis)     -> ClipSource       # a PadMotion
ClipSource.pad_touch_axis(axis) -> ClipSource       # a PadTouchAxis
ClipSource.pad_output(output)   -> ClipSource       # a PadOutput
ClipSource.bus(kind)            -> ClipSource       # a BusEventKind

source.kind                     -> ClipSourceKind   # read one back
source.control                  -> the Usage, or the enum member`}</pre>
          <p>
            What fires a <A href="/bindings/python/types#cliptrigger"><code>ClipTrigger</code></A>. A{' '}
            <code>PadMotor</code>, <code>PadHaptic</code> or <code>PadLight</code> member stands for the{' '}
            <code>PadOutput</code> it names.
          </p>
        </Anchor>
        <Anchor id="clipsourcekind" label="ClipSourceKind">
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Member</th><th>Value</th></tr></thead>
              <tbody>
                <tr><td><code>USAGE</code></td><td><code>0</code></td></tr>
                <tr><td><code>AXIS</code></td><td><code>1</code></td></tr>
                <tr><td><code>PAD_AXIS</code></td><td><code>2</code></td></tr>
                <tr><td><code>PAD_MOTION</code></td><td><code>3</code></td></tr>
                <tr><td><code>PAD_TOUCH_AXIS</code></td><td><code>4</code></td></tr>
                <tr><td><code>PAD_OUTPUT</code></td><td><code>5</code></td></tr>
                <tr><td><code>BUS</code></td><td><code>6</code></td></tr>
              </tbody>
            </table>
          </div>
          <p>Which builder made a <A href="/bindings/python/types#clipsource"><code>ClipSource</code></A>.</p>
        </Anchor>
        <Anchor id="clippackettrigger" label="ClipPacketTrigger">
          <p>A dataclass binding a matched packet to a clip action, keyed by <code>(traffic_class, id, direction, match_bytes, mask)</code>. Passed to <A href="/bindings/python/api#clip"><code>clip.bind_packet()</code></A> and read back by <code>clip.query_config()</code>. See <A href="/library/clip#packet-triggers">Clip</A>.</p>
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Field</th><th>Type</th><th>Meaning</th></tr></thead>
              <tbody>
                <tr><td><code>traffic_class</code></td><td><A href="/bindings/python/types#trafficclass"><code>TrafficClass</code></A></td><td>the surface the packet crosses: any member but <code>BUS</code> and <code>CLIP_TRANSFER</code></td></tr>
                <tr><td><code>id</code></td><td><code>int</code></td><td>the interface number for <code>HID_IN</code>, the endpoint number for the rest, or <code>ClipPacketTrigger.ANY_ID</code> (<code>0xFFFF</code>)</td></tr>
                <tr><td><code>direction</code></td><td><A href="/bindings/python/types#direction"><code>Direction</code></A></td><td><code>IN</code>, <code>OUT</code> or <code>BOTH</code></td></tr>
                <tr><td><code>action</code></td><td><A href="/bindings/python/types#clipaction"><code>ClipAction</code></A></td><td>what the box runs, on the frame clock's next tick</td></tr>
                <tr><td><code>match_bytes</code>, <code>mask</code></td><td><code>bytes</code></td><td>the head compare, both one length and ≤<code>PKT_MATCH_MAX</code>. A packet matches when <code>head[i] &amp; mask[i] == match_bytes[i]</code> for each byte. The default <code>b""</code> matches every packet on the address</td></tr>
                <tr><td><code>consume</code></td><td><code>bool</code></td><td>drop every packet this trigger matches as the top-ranked trigger, before the rewrite table sees it. The box holds a consuming trigger only under <code>allow_imperfect_clones</code>, and on any class but <code>CONTROL</code> (default <code>False</code>)</td></tr>
                <tr><td><code>once_per_run</code></td><td><code>bool</code></td><td>run the action on the first packet of a run of matching packets; needs a class other than <code>CONTROL</code>, a concrete <code>id</code>, and <code>IN</code> or <code>OUT</code> (default <code>False</code>)</td></tr>
                <tr><td><code>selector_len</code></td><td><code>int</code></td><td>with <code>once_per_run</code>: how many leading match bytes pick the run's stream (a report ID, for example); the remaining bytes are the condition (default <code>0</code>)</td></tr>
                <tr><td><code>hits</code></td><td><code>int</code></td><td>packets matched as the top-ranked trigger since the trigger was bound or overwritten (saturating). Read back by <code>query_config()</code>. <code>bind_packet()</code> does not send it, but raises <code>ValueError</code> outside 0..65535</td></tr>
              </tbody>
            </table>
          </div>
          <div class="api-response-label">EXAMPLE</div>
          <pre><code class="language-python">{`from medius import ClipAction, ClipPacketTrigger, ClipPacketTriggerError, Direction, TrafficClass

clip = dev.clip()

# Report ID 7 on interface 2 carries a button in bit 5 of its second byte. Start once per hold.
held = ClipPacketTrigger(TrafficClass.HID_IN, 2, Direction.IN, ClipAction.START,
                         match_bytes=b"\\x07\\x20", mask=b"\\xFF\\x20",
                         once_per_run=True, selector_len=1)
clip.bind_packet(held)

try:
    clip.bind_packet(ClipPacketTrigger(TrafficClass.CONTROL, 0, Direction.OUT,
                                       ClipAction.STOP, consume=True))
except ClipPacketTriggerError as e:
    print(e)                      # consume on CONTROL; nothing was sent

for t in clip.query_config().packet_triggers:
    print(t.traffic_class, t.id, t.action, t.hits)

clip.unbind_packet(held)          # by key
clip.clear_triggers()             # both kinds`}</code></pre>
        </Anchor>
        <Anchor id="clipsettings" label="ClipSettings (clip.query_config())">
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Field</th><th>Type</th><th>Meaning</th></tr></thead>
              <tbody>
                <tr><td><code>autolock</code></td><td><code>List[<A href="/bindings/python/types#blanket">Blanket</A>]</code></td><td>the input groups auto-locked while the clip plays</td></tr>
                <tr><td><code>loop</code></td><td><code>bool</code></td><td>playback loops at the clip end (retained mode only)</td></tr>
                <tr><td><code>retain</code></td><td><code>bool</code></td><td>the loaded clip is retained so it can rewind and replay</td></tr>
                <tr><td><code>finalized</code></td><td><code>bool</code></td><td>a retained clip's end is fixed, ready to replay and loop</td></tr>
                <tr><td><code>ride</code></td><td><code>bool</code></td><td>the clip's motion waits for a native move under <A href="/library/options#set-movement-riding">movement riding</A></td></tr>
                <tr><td><code>packet_triggers</code></td><td><code>List[<A href="/bindings/python/types#clippackettrigger">ClipPacketTrigger</A>]</code></td><td>the bound packet triggers (up to 8), in the order the box holds them, each with its <code>hits</code></td></tr>
              </tbody>
            </table>
          </div>
        </Anchor>
        <Anchor id="clipstatus" label="ClipStatus (clip.query_status())">
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Field / method</th><th>Type</th><th>Meaning</th></tr></thead>
              <tbody>
                <tr><td><code>state</code></td><td><A href="/bindings/python/types#clipstate"><code>ClipState</code></A></td><td>the lifecycle state</td></tr>
                <tr><td><code>free</code> / <code>total</code></td><td><code>int</code></td><td>ring bytes free (pace top-ups off this) / retained clip size in bytes (streaming: bytes buffered but not yet played)</td></tr>
                <tr><td><code>played</code></td><td><code>int</code></td><td>bytes played from the clip start (retained progress; ~0 while streaming)</td></tr>
                <tr><td><code>ticks</code></td><td><code>int</code></td><td>content frames played since the box booted (gap runs excluded)</td></tr>
                <tr><td><code>underruns</code> / <code>overruns</code> / <code>seq_gaps</code></td><td><code>int</code></td><td>empty-ring / ring-full / dropped-append counts</td></tr>
                <tr><td><code>xfers</code></td><td><code>int</code></td><td>clip transfers the real device completed</td></tr>
                <tr><td><code>xfer_errs</code></td><td><code>int</code></td><td>clip transfers that ended any other way: a refusal, no reply, no room in the box's queue, or dropped behind a transfer the real device did not reply to</td></tr>
                <tr><td><code>gated</code></td><td><code>int</code></td><td>raw reports and transfers the box discarded because the imperfect-clone opt-in was off</td></tr>
                <tr><td><code>held</code></td><td><code>List[Usage]</code></td><td>the usages the clip holds pressed and <code>dev.press</code> doesn't (one shape, like a <A href="/bindings/python/types#usagesnapshot"><code>UsageSnapshot</code></A>)</td></tr>
                <tr><td><code>is_held(usage)</code></td><td><code>bool</code></td><td>test one <A href="/bindings/python/types#input"><code>Usage</code></A> in <code>held</code></td></tr>
              </tbody>
            </table>
          </div>
        </Anchor>
        <Anchor id="clip-constants" label="CLIP CONSTANTS">
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Module constant</th><th>Value</th><th>Meaning</th></tr></thead>
              <tbody>
                <tr><td><code>CLIP_EDGES_MAX</code></td><td><code>8</code></td><td>the most edges one clip frame carries</td></tr>
                <tr><td><code>CLIP_RAW_MAX</code></td><td><code>8</code></td><td>the most raw reports one clip frame carries</td></tr>
                <tr><td><code>CLIP_MOVES_MAX</code></td><td><code>16</code></td><td>the most pad moves one clip frame carries</td></tr>
                <tr><td><code>CLIP_OUTPUTS_MAX</code></td><td><code>16</code></td><td>the most outputs one clip frame carries, set or released</td></tr>
                <tr><td><code>CLIP_ENTRY_MAX</code></td><td><code>512</code></td><td>the most bytes one clip frame encodes to: one <code>CLIP_APPEND</code> payload</td></tr>
                <tr><td><code>CLIP_TRIG_MAX</code></td><td><code>32</code></td><td>the most <A href="/bindings/python/types#cliptrigger"><code>ClipTrigger</code></A> bindings the box holds</td></tr>
                <tr><td><code>CLIP_PKT_TRIG_MAX</code></td><td><code>8</code></td><td>the most packet triggers the box holds beside those</td></tr>
                <tr><td><code>CLIP_PKT_MATCH_POOL</code></td><td><code>112</code></td><td>the match bytes the box holds across every packet trigger</td></tr>
                <tr><td><code>PKT_MATCH_MAX</code></td><td><code>16</code></td><td>the most match bytes one packet trigger compares</td></tr>
              </tbody>
            </table>
          </div>
        </Anchor>
      </DocSection>

      <DocSection id="stream-enums" title="Stream enums" caption="CatchClass · TrafficClass · Axis · CatchFilter · Capture · CatchEventKind · ClockDomain · BusEventKind · LogLevel">
        <p>See <A href="/native/commands/catch">Catch</A> and <A href="/library/diagnostics">Logs &amp; counters</A>; consuming events is on <A href="/bindings/python/streams">Streams</A>.</p>

        <Anchor id="catchclass" label="CatchClass">
          <p>
            The address class a <A href="/bindings/python/types#catchfilter"><code>CatchFilter</code></A>{' '}
            names: native input (<code>0</code> to <code>3</code>, <code>12</code> to <code>15</code>),
            byte-oriented traffic (<code>4</code> to <code>11</code>), or what the PC tells a pad and a
            keyboard's lights (<code>16</code>, <code>17</code>). <code>id</code> is class-specific.
          </p>
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Member</th><th>Value</th><th>id means</th><th>As a blanket</th></tr></thead>
              <tbody>
                <tr><td><code>BUTTON</code></td><td><code>0</code></td><td>a <A href="/bindings/python/types#button"><code>Button</code></A> slot</td><td>every button</td></tr>
                <tr><td><code>KEY</code></td><td><code>1</code></td><td>a HID keyboard usage</td><td>every key and modifier</td></tr>
                <tr><td><code>MEDIA</code></td><td><code>2</code></td><td>a 16-bit Consumer usage</td><td>every media usage</td></tr>
                <tr><td><code>AXIS</code></td><td><code>3</code></td><td>an <A href="/bindings/python/types#axis"><code>Axis</code></A></td><td>every axis</td></tr>
                <tr><td><code>HID_IN</code></td><td><code>4</code></td><td>an interface number</td><td>every HID interface</td></tr>
                <tr><td><code>HID_OUT</code></td><td><code>5</code></td><td>an endpoint number</td><td>every interrupt-OUT endpoint</td></tr>
                <tr><td><code>VENDOR_INTERRUPT</code></td><td><code>6</code></td><td>an endpoint number</td><td>every vendor interrupt endpoint</td></tr>
                <tr><td><code>VENDOR_BULK</code></td><td><code>7</code></td><td>an endpoint number</td><td>every vendor bulk endpoint</td></tr>
                <tr><td><code>CONTROL</code></td><td><code>8</code></td><td>an endpoint number (<code>0</code> = EP0; on EP0, every class and vendor request and each standard request the clone relays)</td><td>every control endpoint</td></tr>
                <tr><td><code>EMIT</code></td><td><code>9</code></td><td>an endpoint number</td><td>every emitting endpoint</td></tr>
                <tr><td><code>BUS</code></td><td><code>10</code></td><td>unused</td><td>the bus lifecycle</td></tr>
                <tr><td><code>CLIP_TRANSFER</code></td><td><code>11</code></td><td>the endpoint number (<code>0</code> = EP0) a <A href="/bindings/python/api#clip">clip</A>'s transfer ran on</td><td>every control endpoint</td></tr>
                <tr><td><code>PAD_BUTTON</code></td><td><code>12</code></td><td>a <A href="/bindings/python/types#pad-ids"><code>PadButton</code></A></td><td>every pad button</td></tr>
                <tr><td><code>PAD_AXIS</code></td><td><code>13</code></td><td>a <code>PadAxis</code>; an event carries all six</td><td>every stick axis and trigger</td></tr>
                <tr><td><code>PAD_MOTION</code></td><td><code>14</code></td><td>a <code>PadMotion</code>; an event carries all six</td><td>every motion axis</td></tr>
                <tr><td><code>PAD_TOUCH</code></td><td><code>15</code></td><td>a <code>PadTouch</code></td><td>both fingers</td></tr>
                <tr><td><code>PAD_OUTPUT</code></td><td><code>16</code></td><td>a <code>PadOutput</code></td><td>everything the game sends the pad</td></tr>
                <tr><td><code>KEY_LIGHT</code></td><td><code>17</code></td><td>a <A href="/bindings/python/types#keylight"><code>KeyLight</code></A></td><td>every light the keyboard has</td></tr>
              </tbody>
            </table>
          </div>
          <p>
            The every-class wildcard is <code>CatchFilter.everything()</code>, whose{' '}
            <code>catch_class</code> reads <code>None</code>. <code>cls.is_input()</code> is
            true for native input and <code>cls.is_traffic()</code> for the traffic;{' '}
            <code>PAD_OUTPUT</code> and <code>KEY_LIGHT</code> are neither.
          </p>
          <p>
            Where each class is tapped, and why a locked input still reports, is on{' '}
            <A href="/native/commands/catch#catch">Catch</A>.
          </p>
        </Anchor>

        <Anchor id="trafficclass" label="TrafficClass">
          <p>
            The byte-oriented half of the address space, values <code>4</code> to <code>11</code>{' '}
            under the same names as <A href="/bindings/python/types#catchclass"><code>CatchClass</code></A>.
          </p>
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Members</th><th>Values</th></tr></thead>
              <tbody>
                <tr><td><code>HID_IN</code> <code>HID_OUT</code></td><td><code class="nw">4, 5</code></td></tr>
                <tr><td><code>VENDOR_INTERRUPT</code> <code>VENDOR_BULK</code></td><td><code class="nw">6, 7</code></td></tr>
                <tr><td><code>CONTROL</code> <code>EMIT</code> <code>BUS</code></td><td><code>8</code>, <code>9</code>, <code>10</code></td></tr>
                <tr><td><code>CLIP_TRANSFER</code></td><td><code>11</code></td></tr>
              </tbody>
            </table>
          </div>
          <p>
            <code>CatchFilter.traffic</code> and <code>traffic_class</code> take a{' '}
            <code>TrafficClass</code>, so an input class can't be passed to a traffic constructor.
          </p>
        </Anchor>

        <Anchor id="axis" label="Axis">
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Member</th><th>Value</th></tr></thead>
              <tbody>
                <tr><td><code>X</code></td><td><code>0</code></td></tr>
                <tr><td><code>Y</code></td><td><code>1</code></td></tr>
                <tr><td><code>WHEEL</code></td><td><code>2</code></td></tr>
                <tr><td><code>PAN</code></td><td><code>3</code></td></tr>
              </tbody>
            </table>
          </div>
          <p>One relative axis, for <code>CatchFilter.watch_axis(axis)</code>. The values are the wire axis ids a catch or lock entry carries.</p>
        </Anchor>

        <Anchor id="catchfilter" label="CatchFilter">
          <p>
            One subscription entry: a class, an id inside it, a direction, and how many bytes to keep
            per event. Pass one or an iterable to{' '}
            <A href="/bindings/python/api#streams"><code>dev.catch_events()</code></A> or{' '}
            <A href="/bindings/python/streams#input"><code>dev.input_events()</code></A>. Instance
            methods return a new filter.
          </p>
          <pre class="api-signature">{`CatchFilter.watch(usage)               -> CatchFilter         # a Usage, or its enum member
CatchFilter.watch_axis(axis)           -> CatchFilter         # one Axis
CatchFilter.watch_class(input_class)   -> CatchFilter         # every usage in one Class
CatchFilter.watch_axes()               -> CatchFilter         # X, Y, the wheel and AC Pan
CatchFilter.watch_pad_axis(axis)       -> CatchFilter         # one PadAxis
CatchFilter.watch_pad_axes()           -> CatchFilter         # every stick axis and trigger
CatchFilter.watch_pad_motion()         -> CatchFilter         # the gyro and accelerometer
CatchFilter.watch_pad_output(output)   -> CatchFilter         # one PadOutput, PadMotor, PadHaptic or PadLight
CatchFilter.watch_pad_outputs()        -> CatchFilter         # everything the game sends the pad
CatchFilter.all_input()                -> List[CatchFilter]   # all eight input classes
CatchFilter.traffic(traffic_class, id) -> CatchFilter         # one endpoint, interface, or EP number
CatchFilter.traffic_class(tc)          -> CatchFilter         # every id in one TrafficClass
CatchFilter.everything()               -> CatchFilter         # every class, every id, one entry

  .with_direction(direction)           -> CatchFilter   # a Direction, default BOTH
  .with_capture(n)                     -> CatchFilter   # bytes kept per event, default 0 = all
  .on_press() / .on_release()          -> CatchFilter   # one edge of an input filter
  .inbound() / .outbound()             -> CatchFilter   # one flow of a traffic filter
  .same_address(other)                 -> bool          # same table entry, whatever the capture

CatchFilter.traffic(TrafficClass.VENDOR_INTERRUPT, 3).with_capture(16)`}</pre>
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Property</th><th>Type</th><th>Meaning</th></tr></thead>
              <tbody>
                <tr><td><code>catch_class</code></td><td><code>Optional[<A href="/bindings/python/types#catchclass">CatchClass</A>]</code></td><td>the address class, or <code>None</code> for the every-class wildcard</td></tr>
                <tr><td><code>id</code></td><td><code>Optional[int]</code></td><td>the class-specific id, or <code>None</code> for the every-id wildcard. An id of <code>0</code> is a real address, not a wildcard.</td></tr>
                <tr><td><code>direction</code></td><td><A href="/bindings/python/types#direction"><code>Direction</code></A></td><td>for a usage or a mouse axis, the edge or sign, as for a lock (a keyboard light's press is it turning on); a pad's values arrive whatever it is; for a traffic class, the transfer flow, where <code>POSITIVE</code> is IN (device to PC) and <code>NEGATIVE</code> is OUT (PC to device).</td></tr>
                <tr><td><code>capture</code></td><td><code>int</code></td><td>bytes captured per event; <code>0</code> = the whole packet</td></tr>
              </tbody>
            </table>
          </div>
          <p>
            The top-ranked entry supplies the <code>capture</code>; the ranking is on{' '}
            <A href="/native/commands/catch#matching">The table</A>.
          </p>
          <p>
            <code>same_address</code> is true across two filters that differ only in{' '}
            <code>capture</code>, and false once one is narrowed to a direction.
          </p>
          <p>
            Arguments are checked before ctypes: <code>with_direction</code>,{' '}
            <code>watch_axis</code>, <code>watch_class</code>, <code>traffic</code>, and{' '}
            <code>traffic_class</code> take a member of their enum, <code>with_capture</code> a
            byte; anything else raises a <code>ValueError</code> naming the argument.
          </p>
          <div class="callout callout--warning">
            <p>
              The box's table holds 32 entries;{' '}
              <A href="/bindings/python/api#streams"><code>catch_events()</code></A> raises{' '}
              <code>CatchTableFullError</code> when this process's subscriptions together exceed
              it. A box-side refusal (a class this firmware does not know) raises nothing: compare{' '}
              <A href="/bindings/python/types#catchstate"><code>CatchState.entries</code></A> from{' '}
              <A href="/bindings/python/api#queries"><code>dev.query_catch()</code></A> with what
              you sent.
            </p>
          </div>
        </Anchor>

        <Anchor id="capture" label="Capture">
          <pre class="api-signature">{`Capture.WHOLE      # 0, keep the whole packet
Capture.first(n)   # keep the first n bytes; first(0) is WHOLE`}</pre>
          <p>
            What <code>with_capture</code> takes. Traffic classes only: any other class carries no
            packet, so naming one with a capture raises{' '}
            <code>CaptureNotApplicableError</code>.
          </p>
          <p>
            A capture is a ceiling you request, not a guarantee. The box holds one entry per address
            and cuts once, so another subscriber asking for more of that address raises your capture
            too.
          </p>
        </Anchor>

        <Anchor id="catcheventkind" label="CatchEventKind">
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Member</th><th>Value</th><th><A href="/bindings/python/types#catchevent"><code>CatchEvent.payload</code></A> type</th><th>Fed by</th></tr></thead>
              <tbody>
                <tr><td><code>MOTION</code></td><td><code>0</code></td><td><A href="/bindings/python/types#motionevent"><code>MotionEvent</code></A></td><td><code>CatchClass.AXIS</code></td></tr>
                <tr><td><code>USAGES</code></td><td><code>1</code></td><td><A href="/bindings/python/types#usagesnapshot"><code>UsageSnapshot</code></A></td><td><code>BUTTON / KEY / MEDIA / PAD_BUTTON / PAD_TOUCH / KEY_LIGHT</code></td></tr>
                <tr><td><code>TRAFFIC</code></td><td><code>2</code></td><td><A href="/bindings/python/types#trafficevent"><code>TrafficEvent</code></A></td><td>every class from <code>HID_IN</code> to <code>CLIP_TRANSFER</code></td></tr>
                <tr><td><code>PAD_AXES</code></td><td><code>3</code></td><td><A href="/bindings/python/types#padaxisevent"><code>PadAxisEvent</code></A></td><td><code>CatchClass.PAD_AXIS</code></td></tr>
                <tr><td><code>PAD_MOTION</code></td><td><code>4</code></td><td><A href="/bindings/python/types#padmotionevent"><code>PadMotionEvent</code></A></td><td><code>CatchClass.PAD_MOTION</code></td></tr>
                <tr><td><code>PAD_TOUCH</code></td><td><code>5</code></td><td><A href="/bindings/python/types#padtouchevent"><code>PadTouchEvent</code></A></td><td><code>CatchClass.PAD_TOUCH</code></td></tr>
                <tr><td><code>PAD_OUTPUT</code></td><td><code>6</code></td><td><A href="/bindings/python/types#padoutputevent"><code>PadOutputEvent</code></A></td><td><code>CatchClass.PAD_OUTPUT</code></td></tr>
              </tbody>
            </table>
          </div>
        </Anchor>

        <Anchor id="clockdomain" label="ClockDomain">
          <p>
            Which of the box's two <A href="/native/architecture">chips</A> stamped an event's{' '}
            <code>ts_us</code>. The two{' '}
            <A href="/native/hardware">ESP32-S3s</A> boot independently, so nothing relates their
            timers.
          </p>
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Member</th><th>Value</th><th>Stamped</th><th>Covers</th></tr></thead>
              <tbody>
                <tr><td><code>HOST_CHIP</code></td><td><code>0</code></td><td>in USB interrupt context, when the real device's transfer completed</td><td>motion, usages other than <code>KEY_LIGHT</code>, a pad's input, <code>HID_IN</code>, and native IN transfers on <code>VENDOR_INTERRUPT / VENDOR_BULK</code></td></tr>
                <tr><td><code>DEVICE_CHIP</code></td><td><code>1</code></td><td>at the tap on the clone side, or as it sends the event</td><td>every <A href="/bindings/python/streams#subscribe">starting state</A>, <code>HID_OUT</code>, <code>PAD_OUTPUT</code>, <code>KEY_LIGHT</code>, every OUT transfer, a raw packet on a vendor IN endpoint, <code>CONTROL / EMIT / BUS / CLIP_TRANSFER</code>, and the releases on a bus reset or a configuration switch</td></tr>
              </tbody>
            </table>
          </div>
          <p>
            Compare stamps only within one domain. Both clocks are box-local, wrap every ~71.6
            minutes, and restart at zero when their chip reboots. A value below the previous one is
            a wrap, a reboot, or a domain change.
          </p>
          <p>
            A <A href="/bindings/python/streams#timeline"><code>Timeline</code></A> puts stamps on
            this machine's clock; to cross domains, apply the{' '}
            <A href="/bindings/python/types#clockestimate"><code>ClockEstimate</code></A> offset
            within its error bound.
          </p>
        </Anchor>

        <Anchor id="busevent" label="BusEventKind">
          <p>
            What a <code>CatchClass.BUS</code> event describes, and a bus event a{' '}
            <A href="/bindings/python/types#cliptrigger"><code>ClipTrigger</code></A> can fire on. These also drive{' '}
            <A href="/bindings/python/types#health"><code>Health</code></A> bits and{' '}
            <A href="/bindings/python/types#stats"><code>Stats</code></A> counters; catching them
            adds a timestamped ordering.
          </p>
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Member</th><th>Value</th><th>Payload fields</th></tr></thead>
              <tbody>
                <tr><td><code>RESET</code></td><td><code>0</code></td><td>-</td></tr>
                <tr><td><code>SUSPEND</code></td><td><code>1</code></td><td>-</td></tr>
                <tr><td><code>RESUME</code></td><td><code>2</code></td><td>-</td></tr>
                <tr><td><code>CONFIGURED</code></td><td><code>3</code></td><td><code>configuration</code></td></tr>
                <tr><td><code>DECONFIGURED</code></td><td><code>4</code></td><td>-</td></tr>
                <tr><td><code>SET_INTERFACE</code></td><td><code>5</code></td><td><code>interface</code>, <code>alt</code></td></tr>
                <tr><td><code>DEVICE_ATTACHED</code></td><td><code>6</code></td><td>-</td></tr>
                <tr><td><code>DEVICE_DETACHED</code></td><td><code>7</code></td><td>-</td></tr>
                <tr><td><code>CLONE_UP</code></td><td><code>8</code></td><td>-</td></tr>
                <tr><td><code>CLONE_DOWN</code></td><td><code>9</code></td><td>-</td></tr>
              </tbody>
            </table>
          </div>
          <p>
            <code>BusEvent</code> is the decoded dataclass{' '}
            <A href="/bindings/python/types#trafficevent"><code>TrafficEvent.bus_event()</code></A>{' '}
            returns: a <code>kind</code> plus <code>configuration</code>, <code>interface</code> and{' '}
            <code>alt</code>, each <code>0</code> for the kinds carrying none.
          </p>
        </Anchor>

        <Anchor id="loglevel" label="LogLevel">
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Member</th><th>Value</th></tr></thead>
              <tbody>
                <tr><td><code>ERROR</code></td><td><code>0</code></td></tr>
                <tr><td><code>WARN</code></td><td><code>1</code></td></tr>
                <tr><td><code>INFO</code></td><td><code>2</code></td></tr>
                <tr><td><code>DEBUG</code></td><td><code>3</code></td></tr>
                <tr><td><code>VERBOSE</code></td><td><code>4</code></td></tr>
              </tbody>
            </table>
          </div>
        </Anchor>
      </DocSection>

      <DocSection id="wire-enums" title="Wire enums" caption="MotionKind · MoveTiming · PendingMotion · Class · FrameType">
        <p>
          Mostly internal. <code>MotionKind</code> and <code>Class</code> tag the structs the{' '}
          <A href="/bindings/python/types#input">Usage</A> and <A href="/bindings/python/types#motion">Motion</A> builders produce; <code>FrameType</code> names a wire
          frame for <A href="/library/features/mock"><code>MockBox.saw()</code></A> and{' '}
          <A href="/bindings/python/types#recordedframe"><code>RecordedFrame.type</code></A>. Frame semantics are on{' '}
          <A href="/native/frame">Frames</A> and <A href="/library/types/frames">Library frames</A>.
        </p>

        <Anchor id="motionkind" label="MotionKind">
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Member</th><th>Value</th></tr></thead>
              <tbody>
                <tr><td><code>CURSOR</code></td><td><code>0</code></td></tr>
                <tr><td><code>WHEEL</code></td><td><code>1</code></td></tr>
                <tr><td><code>PAN</code></td><td><code>2</code></td></tr>
                <tr><td><code>STICK</code></td><td><code>3</code></td></tr>
                <tr><td><code>TRIGGER</code></td><td><code>4</code></td></tr>
                <tr><td><code>GYRO</code></td><td><code>5</code></td></tr>
                <tr><td><code>ACCEL</code></td><td><code>6</code></td></tr>
                <tr><td><code>FINGER</code></td><td><code>7</code></td></tr>
              </tbody>
            </table>
          </div>
        </Anchor>

        <Anchor id="movetiming" label="MoveTiming">
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Member</th><th>Value</th><th>A mouse axis</th><th>A pad control</th></tr></thead>
              <tbody>
                <tr><td><code>RIDE</code></td><td><code>0</code></td><td>follow movement riding: while it is on, wait for a native cursor move to carry the delta (the default)</td><td><A href="/library/options#set-spread">spread</A> the change over the command interval</td></tr>
                <tr><td><code>NOW</code></td><td><code>1</code></td><td>emit on the next mouse report, native or not, whatever <A href="/library/options#set-movement-riding">movement riding</A> is set to</td><td>emit the whole change on the pad's next report</td></tr>
              </tbody>
            </table>
          </div>
        </Anchor>

        <Anchor id="pendingmotion" label="PendingMotion">
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Member</th><th>Value</th><th>Meaning</th></tr></thead>
              <tbody>
                <tr><td><code>KEEP</code></td><td><code>0</code></td><td>leave motion held by riding as it is (the default)</td></tr>
                <tr><td><code>FLUSH</code></td><td><code>1</code></td><td>emit held motion now, ignoring the ride window</td></tr>
                <tr><td><code>DISCARD</code></td><td><code>2</code></td><td>drop held motion</td></tr>
              </tbody>
            </table>
          </div>
          <p>With a pad control's move, all three do nothing: a pad value never waits for a ride.</p>
        </Anchor>

        <Anchor id="class" label="Class">
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Member</th><th>Value</th></tr></thead>
              <tbody>
                <tr><td><code>BUTTON</code></td><td><code>0</code></td></tr>
                <tr><td><code>KEY</code></td><td><code>1</code></td></tr>
                <tr><td><code>MEDIA</code></td><td><code>2</code></td></tr>
                <tr><td><code>PAD_BUTTON</code></td><td><code>12</code></td></tr>
                <tr><td><code>PAD_TOUCH</code></td><td><code>15</code></td></tr>
                <tr><td><code>KEY_LIGHT</code></td><td><code>17</code></td></tr>
              </tbody>
            </table>
          </div>
        </Anchor>

        <Anchor id="frametype" label="FrameType">
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Member</th><th>Value</th><th>Member</th><th>Value</th></tr></thead>
              <tbody>
                <tr><td><code>MOVE</code></td><td><code>1</code></td><td><code>LOCK</code></td><td><code>10</code></td></tr>
                <tr><td><code>INJECT</code></td><td><code>3</code></td><td><code>CATCH</code></td><td><code>11</code></td></tr>
                <tr><td><code>RESET</code></td><td><code>4</code></td><td><code>MOTION_EVENT</code></td><td><code>12</code></td></tr>
                <tr><td><code>QUERY</code></td><td><code>5</code></td><td><code>USAGE_EVENT</code></td><td><code>15</code></td></tr>
                <tr><td><code>RESP</code></td><td><code>6</code></td><td><code>OPTION</code></td><td><code>17</code></td></tr>
                <tr><td><code>REBOOT_DL</code></td><td><code>7</code></td><td><code>CLIP_APPEND</code></td><td><code>18</code></td></tr>
                <tr><td><code>LOG</code></td><td><code>8</code></td><td><code>CLIP_CTRL</code></td><td><code>19</code></td></tr>
                <tr><td><code>LED</code></td><td><code>9</code></td><td><code>CLIP_SET</code></td><td><code>20</code></td></tr>
                <tr><td><code>CLIP_TRIGGER</code></td><td><code>21</code></td><td><code>TRAFFIC_EVENT</code></td><td><code>22</code></td></tr>
                <tr><td><code>UPDATE</code></td><td><code>23</code></td><td><code>REWRITE</code></td><td><code>28</code></td></tr>
                <tr><td><code>UPDATE_RESP</code></td><td><code>24</code></td><td><code>PATCH</code></td><td><code>29</code></td></tr>
                <tr><td><code>RAW</code></td><td><code>25</code></td><td><code>TRANSFORM</code></td><td><code>30</code></td></tr>
                <tr><td><code>TRANSFER</code></td><td><code>26</code></td><td><code>OUTPUT</code></td><td><code>31</code></td></tr>
                <tr><td><code>TRANSFER_RESP</code></td><td><code>27</code></td><td><code>PAD_EVENT</code></td><td><code>32</code></td></tr>
              </tbody>
            </table>
          </div>
        </Anchor>
      </DocSection>

      <DocSection id="builders" title="Parameter builders" caption="Usage · Motion · Touch · LockTarget · Rgb · TriggerEffect">
        <p>
          Build a <code>Usage</code>, <code>Motion</code> or <code>LockTarget</code> with its class
          methods, never field by field. A call taking a <code>Usage</code> or a{' '}
          <code>LockTarget</code> also takes the enum member: <code>dev.press(Key.A)</code>,{' '}
          <code>dev.scale(Axis.X, Direction.POSITIVE, 40)</code>.
        </p>

        <Anchor id="input" label="Usage">
          <pre class="api-signature">{`Usage.button(button)     -> Usage   # build
Usage.key(key)           -> Usage
Usage.media(media)       -> Usage
Usage.pad_button(button) -> Usage
Usage.pad_touch(finger)  -> Usage
Usage.key_light(light)   -> Usage   # for catch, transforms and clip triggers
Usage.new(kind, id)      -> Usage   # from a Class and an id

usage.kind               -> Class   # read one back
usage.id                 -> int`}</pre>
          <p>
            An injection target for <A href="/bindings/python/api#inject"><code>dev.inject(input, action)</code></A>, and what an{' '}
            <A href="/bindings/python/types#inputevent"><code>InputEvent</code></A> and a{' '}
            <A href="/bindings/python/types#usagesnapshot"><code>UsageSnapshot</code></A> return. It
            compares by value, hashes, and reprs as <code>Usage(kind=BUTTON, id=0)</code>.
          </p>
          <div class="api-response-label">EXAMPLE</div>
          <pre><code class="language-python">{`from medius import Button, Class, Usage

# Naming a button off the stream: id is the Button value, kind says which class it is.
if ev.usage is not None and ev.usage.kind is Class.BUTTON:
    print(Button(ev.usage.id).name)

# Or compare whole usages.
if ev.usage == Usage.button(Button.SIDE1):
    print("side button")`}</code></pre>
        </Anchor>

        <Anchor id="motion" label="Motion">
          <pre class="api-signature">{`Motion.cursor(dx, dy)          -> Motion   # a mouse axis, by a delta
Motion.wheel(delta)            -> Motion
Motion.pan(delta)              -> Motion
Motion.stick(stick, x, y)      -> Motion   # a pad control, to a value
Motion.trigger(trigger, value) -> Motion
Motion.gyro(x, y, z)           -> Motion
Motion.accel(x, y, z)          -> Motion
Motion.finger(finger, x, y)    -> Motion`}</pre>
          <p>
            One move for <A href="/bindings/python/api#move"><code>dev.move_axis(motion, timing, pending)</code></A>,
            with the arguments of the <code>dev</code> call for that control. A pad control's also goes in a{' '}
            <A href="/bindings/python/api#clip">clip frame</A>'s <code>moves</code>.
          </p>
        </Anchor>

        <Anchor id="touch" label="Touch">
          <pre class="api-signature">{`Touch(x, y)     -> Touch
Touch.at(x, y)  -> Touch`}</pre>
          <p>A finger's position in a <A href="/bindings/python/types#padtouchevent"><code>PadTouchEvent</code></A>. Each is 0 to 65535 from the top left of the touchpad.</p>
        </Anchor>

        <Anchor id="locktarget" label="LockTarget">
          <pre class="api-signature">{`LockTarget.x()                  -> LockTarget
LockTarget.y()                  -> LockTarget
LockTarget.wheel()              -> LockTarget
LockTarget.pan()                -> LockTarget
LockTarget.axis(axis)           -> LockTarget           # the four above, from an Axis
LockTarget.usage(usage)         -> LockTarget
LockTarget.button(button)       -> LockTarget
LockTarget.key(key)             -> LockTarget
LockTarget.media(media)         -> LockTarget
LockTarget.pad_button(button)   -> LockTarget
LockTarget.pad_touch(finger)    -> LockTarget
LockTarget.pad_axis(axis)       -> LockTarget
LockTarget.pad_motion(axis)     -> LockTarget
LockTarget.pad_motor(motor)     -> LockTarget
LockTarget.pad_haptic(haptic)   -> LockTarget
LockTarget.pad_touch_axis(axis) -> LockTarget           # this and the next two: transforms only
LockTarget.pad_light(light)     -> LockTarget
LockTarget.key_light(light)     -> LockTarget

target.kind                     -> LockTargetKind       # read one back
target.input                    -> Usage | None         # a usage kind
target.pad                      -> enum member | None   # a pad kind`}</pre>
          <p>What <A href="/bindings/python/api#lock"><code>dev.lock(target, direction)</code></A> weighs, or a <A href="/bindings/python/types#transform"><code>Transform</code></A> joins; <code>button</code>, <code>key</code>, <code>media</code>, <code>pad_button</code>, <code>pad_touch</code> and <code>key_light</code> wrap <code>usage()</code>. See <A href="/library/lock">Lock</A>.</p>
        </Anchor>

        <Anchor id="output-values" label="Output values">
          <p>
            What <A href="/bindings/python/api#output"><code>dev.output(target, value)</code></A> takes
            for each target. Each one's range is on <A href="/library/output#values">Output</A>.
          </p>
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Target</th><th>Value</th></tr></thead>
              <tbody>
                <tr><td>a <code>PadMotor</code></td><td><code>int</code></td></tr>
                <tr><td>a <code>PadTrigger</code></td><td><A href="/bindings/python/types#triggereffect"><code>TriggerEffect</code></A></td></tr>
                <tr><td><code>PadLight.COLOUR</code></td><td><A href="/bindings/python/types#rgb"><code>Rgb</code></A>, or a plain <code>(r, g, b)</code> tuple</td></tr>
                <tr><td><code>PadLight.PLAYER</code>, <code>MUTE</code>, <code>GUIDE</code></td><td><code>int</code></td></tr>
                <tr><td>a <code>KeyLight</code></td><td><code>bool</code></td></tr>
              </tbody>
            </table>
          </div>
        </Anchor>

        <Anchor id="rgb" label="Rgb">
          <pre class="api-signature">{`Rgb(r, g, b) -> Rgb   # 0 to 255 each`}</pre>
          <p>
            A <a href="https://docs.python.org/3/library/typing.html#typing.NamedTuple" target="_blank" rel="noreferrer"><code>NamedTuple</code></a>,
            also what <A href="/bindings/python/types#padoutputevent"><code>PadOutputEvent.colour</code></A> holds.
          </p>
        </Anchor>

        <Anchor id="triggereffect" label="TriggerEffect">
          <pre class="api-signature">{`TriggerEffect.off()                               -> TriggerEffect
TriggerEffect.feedback(start, end, strength)      -> TriggerEffect
TriggerEffect.weapon(start, end, strength)        -> TriggerEffect
TriggerEffect.vibration(start, end, strength, hz) -> TriggerEffect
TriggerEffect(kind, start, end, strength, hz)`}</pre>
          <p>
            A trigger effect to set; a <A href="/bindings/python/types#padeffect"><code>PadEffect</code></A>{' '}
            is one the game set. What each builder does, and the zones it takes, are on{' '}
            <A href="/library/output#trigger-effect">Output</A>.
          </p>
        </Anchor>
      </DocSection>

      <DocSection id="device-enums" title="Device enums" caption="DeviceKind">
        <p>
          The cloned device's kind, on <A href="/bindings/python/types#deviceinfo"><code>DeviceInfo.kind</code></A>, and what{' '}
          <A href="/bindings/python/api#discovery"><code>Device.find_mouse_box()</code></A> /{' '}
          <code>find_keyboard_box()</code> / <code>find_pad_box()</code> select on. See <A href="/library/types/enums#device-kind">DeviceKind</A>.
        </p>
        <Anchor id="devicekind" label="DeviceKind">
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Member</th><th>Value</th></tr></thead>
              <tbody>
                <tr><td><code>UNKNOWN</code></td><td><code>0</code></td></tr>
                <tr><td><code>KEYBOARD</code></td><td><code>1</code></td></tr>
                <tr><td><code>MOUSE</code></td><td><code>2</code></td></tr>
                <tr><td><code>PAD</code></td><td><code>3</code></td></tr>
              </tbody>
            </table>
          </div>
        </Anchor>
      </DocSection>

      <DocSection id="value-types" title="Identity & capability types" caption="Version · Health · DeviceInfo · Caps · PadCaps">
        <p><a href="https://docs.python.org/3/library/dataclasses.html" target="_blank" rel="noreferrer">Dataclasses</a> returned by the <A href="/bindings/python/api">queries</A>. Canonical field docs: <A href="/library/types/structs">Library structs</A>.</p>

        <Anchor id="version" label="Version (query_version())">
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Field / property</th><th>Type</th><th>Meaning</th></tr></thead>
              <tbody>
                <tr><td><code>proto_ver</code></td><td><code>int</code></td><td>control-protocol version</td></tr>
                <tr><td><code>fw_major</code></td><td><code>int</code></td><td>firmware major</td></tr>
                <tr><td><code>fw_minor</code></td><td><code>int</code></td><td>firmware minor</td></tr>
                <tr><td><code>fw_patch</code></td><td><code>int</code></td><td>firmware patch</td></tr>
                <tr><td><code>mac</code></td><td><code>bytes</code></td><td>the device chip's base MAC (6 bytes), a stable per-box id</td></tr>
                <tr><td><code>mac_hex</code></td><td><code>str</code></td><td>the MAC as 12 lowercase hex digits</td></tr>
                <tr><td><code>name</code></td><td><code>str</code></td><td>the box's human-readable name (a synthesised default when unset), set with <A href="/bindings/python/api#led-admin-options"><code>set_name</code></A></td></tr>
              </tbody>
            </table>
          </div>
        </Anchor>

        <Anchor id="health" label="Health (query_health())">
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Field</th><th>Type</th></tr></thead>
              <tbody>
                <tr><td><code>link_up</code></td><td><code>bool</code></td></tr>
                <tr><td><code>mouse_attached</code></td><td><code>bool</code></td></tr>
                <tr><td><code>clone_configured</code></td><td><code>bool</code></td></tr>
                <tr><td><code>injection_active</code></td><td><code>bool</code></td></tr>
                <tr><td><code>rate_confident</code></td><td><code>bool</code></td></tr>
                <tr><td><code>lock_on</code></td><td><code>bool</code></td></tr>
                <tr><td><code>catch_on</code></td><td><code>bool</code></td></tr>
                <tr><td><code>kbd_attached</code></td><td><code>bool</code></td></tr>
                <tr><td><code>rewrite_on</code></td><td><code>bool</code></td></tr>
                <tr><td><code>patch_on</code></td><td><code>bool</code></td></tr>
                <tr><td><code>transform_on</code></td><td><code>bool</code></td></tr>
                <tr><td><code>pad_attached</code></td><td><code>bool</code></td></tr>
              </tbody>
            </table>
          </div>
        </Anchor>

        <Anchor id="deviceinfo" label="DeviceInfo (device_info())">
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Field</th><th>Type</th><th>Meaning</th></tr></thead>
              <tbody>
                <tr><td><code>vid</code></td><td><code>int</code></td><td>USB vendor id</td></tr>
                <tr><td><code>pid</code></td><td><code>int</code></td><td>USB product id</td></tr>
                <tr><td><code>bcd_device</code></td><td><code>int</code></td><td>device release (BCD)</td></tr>
                <tr><td><code>bcd_usb</code></td><td><code>int</code></td><td>USB spec (BCD)</td></tr>
                <tr><td><code>has_serial</code></td><td><code>bool</code></td><td>exposes a serial string</td></tr>
                <tr><td><code>has_bos</code></td><td><code>bool</code></td><td>exposes a BOS descriptor</td></tr>
                <tr><td><code>kind</code></td><td><A href="/bindings/python/types#devicekind"><code>DeviceKind</code></A></td><td>the real device's primary kind</td></tr>
                <tr><td><code>product</code></td><td><code>str</code></td><td>the product string (empty when none)</td></tr>
                <tr><td><code>is_cloned()</code></td><td><code>bool</code></td><td>a device is cloned, including one with no HID interface (<code>n_hid</code> 0). With nothing cloned every field is zero</td></tr>
              </tbody>
            </table>
          </div>
        </Anchor>

        <Anchor id="caps" label="Caps (caps())">
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Field / method</th><th>Type</th><th>Meaning</th></tr></thead>
              <tbody>
                <tr><td><code>mouse</code></td><td><A href="/bindings/python/types#mousecaps"><code>MouseCaps</code></A></td><td>mouse capabilities</td></tr>
                <tr><td><code>keyboard</code></td><td><A href="/bindings/python/types#kbdcaps"><code>KbdCaps</code></A></td><td>keyboard capabilities</td></tr>
                <tr><td><code>mouse_change_driven</code></td><td><code>bool</code></td><td>mouse reports only on change</td></tr>
                <tr><td><code>kbd_change_driven</code></td><td><code>bool</code></td><td>keyboard reports only on change</td></tr>
                <tr><td><code>pad</code></td><td><A href="/bindings/python/types#padcaps"><code>PadCaps</code></A></td><td>game pad capabilities</td></tr>
                <tr><td><code>has_mouse()</code></td><td><code>bool</code></td><td>a mouse interface is present</td></tr>
                <tr><td><code>has_keyboard()</code></td><td><code>bool</code></td><td>a keyboard interface is present</td></tr>
                <tr><td><code>has_pad()</code></td><td><code>bool</code></td><td>the clone has a game pad, on a mouse or keyboard that also presents one too</td></tr>
                <tr><td><code>is_composite()</code></td><td><code>bool</code></td><td>the clone has more than one HID interface (<code>n_hid &gt; 1</code>)</td></tr>
              </tbody>
            </table>
          </div>
        </Anchor>

        <Anchor id="mousecaps" label="MouseCaps">
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Field</th><th>Type</th><th>Meaning</th></tr></thead>
              <tbody>
                <tr><td><code>n_buttons</code></td><td><code>int</code></td><td>button count</td></tr>
                <tr><td><code>has_x</code></td><td><code>bool</code></td><td>X axis present</td></tr>
                <tr><td><code>has_y</code></td><td><code>bool</code></td><td>Y axis present</td></tr>
                <tr><td><code>has_wheel</code></td><td><code>bool</code></td><td>wheel present</td></tr>
                <tr><td><code>pan</code></td><td><code>bool</code></td><td>AC Pan (horizontal scroll) present</td></tr>
                <tr><td><code>has_report_id</code></td><td><code>bool</code></td><td>reports carry a report id</td></tr>
                <tr><td><code>n_hid</code></td><td><code>int</code></td><td>HID interface count</td></tr>
              </tbody>
            </table>
          </div>
        </Anchor>

        <Anchor id="kbdcaps" label="KbdCaps">
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Field / method</th><th>Type</th><th>Meaning</th></tr></thead>
              <tbody>
                <tr><td><code>n_keys</code></td><td><code>int</code></td><td>rollover key count</td></tr>
                <tr><td><code>nkro</code></td><td><code>bool</code></td><td>n-key rollover</td></tr>
                <tr><td><code>has_consumer</code></td><td><code>bool</code></td><td>Consumer (media) page</td></tr>
                <tr><td><code>has_system</code></td><td><code>bool</code></td><td>System-control page</td></tr>
                <tr><td><code>has_report_id</code></td><td><code>bool</code></td><td>reports carry a report id</td></tr>
                <tr><td><code>lights</code></td><td><code>int</code></td><td>the lights it has, one bit for each LED usage</td></tr>
                <tr><td><code>has_light(light)</code></td><td><code>bool</code></td><td>whether it has that <A href="/bindings/python/types#keylight"><code>KeyLight</code></A></td></tr>
              </tbody>
            </table>
          </div>
        </Anchor>

        <Anchor id="padcaps" label="PadCaps">
          <p>
            One bit for each control's id, all zero with no pad. The methods test a bit by enum
            member.
          </p>
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Field / method</th><th>Type</th><th>Meaning</th></tr></thead>
              <tbody>
                <tr><td><code>kind</code></td><td><A href="/bindings/python/types#pad-kind"><code>PadKind</code></A></td><td>which kind of pad</td></tr>
                <tr><td><code>buttons</code></td><td><code>int</code></td><td>the buttons it has</td></tr>
                <tr><td><code>axes</code></td><td><code>int</code></td><td>the stick axes and triggers it has</td></tr>
                <tr><td><code>motion</code></td><td><code>int</code></td><td>the gyro and accelerometer axes it has</td></tr>
                <tr><td><code>touch</code></td><td><code>int</code></td><td>the fingers it reports</td></tr>
                <tr><td><code>outputs</code></td><td><code>int</code></td><td>the motors, haptic actuators, trigger effects and lights it has</td></tr>
                <tr><td><code>has_button(button)</code> / <code>has_axis(axis)</code> / <code>has_motion(axis)</code> / <code>has_touch(finger)</code></td><td><code>bool</code></td><td>whether the pad has that control</td></tr>
                <tr><td><code>has_output(output)</code></td><td><code>bool</code></td><td>the same for a <code>PadOutput</code>, <code>PadMotor</code>, <code>PadHaptic</code> or <code>PadLight</code></td></tr>
              </tbody>
            </table>
          </div>
        </Anchor>
      </DocSection>

      <DocSection id="state-types" title="State & telemetry types" caption="Rate · Stats · Locks · CatchState · CatchEntry · ClockEstimate · ImperfectStatus · Counters · PortInfo">
        <p>More query results, plus <A href="/bindings/python/types#portinfo"><code>PortInfo</code></A> from <A href="/bindings/python/api#module"><code>find_ports()</code></A>. Canonical field docs: <A href="/library/types/structs">Library structs</A>.</p>

        <Anchor id="chipfirmware" label="ChipFirmware">
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Field</th><th>Type</th><th>Meaning</th></tr></thead>
              <tbody>
                <tr><td><code>major</code>, <code>minor</code>, <code>patch</code></td><td><code>int</code></td><td>the version this chip is running</td></tr>
                <tr><td><code>slot</code></td><td><code>int</code></td><td>which app slot it booted, <code>0</code> or <code>1</code></td></tr>
                <tr><td><code>state</code></td><td><A href="/bindings/python/types#imagestate"><code>ImageState</code></A></td><td>confirmed, on probation, or rolled back</td></tr>
              </tbody>
            </table>
          </div>
        </Anchor>

        <Anchor id="firmwareinfo" label="FirmwareInfo (firmware_info())">
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Field</th><th>Type</th><th>Meaning</th></tr></thead>
              <tbody>
                <tr><td><code>device</code></td><td><A href="/bindings/python/types#chipfirmware"><code>ChipFirmware</code></A></td><td>the PC-facing chip</td></tr>
                <tr><td><code>host</code></td><td><code>ChipFirmware | None</code></td><td><code>None</code> when the host chip has not replied over the link</td></tr>
                <tr><td><code>slot_size</code></td><td><code>int</code></td><td>usable bytes in a spare slot, the same on both chips</td></tr>
                <tr><td><code>device_staged</code></td><td><code>bool</code></td><td>an image is written and waiting to be activated</td></tr>
                <tr><td><code>host_staged</code></td><td><code>bool</code></td><td>the same, for the host chip</td></tr>
                <tr><td><code>any_pending()</code></td><td><code>bool</code></td><td>either chip has not confirmed the image it booted, so an update is refused</td></tr>
              </tbody>
            </table>
          </div>
        </Anchor>

        <Anchor id="rate" label="Rate (query_rate())">
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Field / method</th><th>Type</th><th>Meaning</th></tr></thead>
              <tbody>
                <tr><td><code>native_period_us</code></td><td><code>int</code></td><td>the active input's report period, µs</td></tr>
                <tr><td><code>poll_period_us</code></td><td><code>int</code></td><td>poll period, µs</td></tr>
                <tr><td><code>confident</code></td><td><code>bool</code></td><td>estimate is settled</td></tr>
                <tr><td><code>change_driven</code></td><td><code>bool</code></td><td>reports only on change</td></tr>
                <tr><td><code>native_hz()</code></td><td><code>float | None</code></td><td>rate in Hz, or <code>None</code> if unknown</td></tr>
              </tbody>
            </table>
          </div>
        </Anchor>

        <Anchor id="stats" label="Stats (query_stats())">
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Field</th><th>Type</th><th>Meaning</th></tr></thead>
              <tbody>
                <tr><td><code>inject_emits</code></td><td><code>int</code></td><td>injected reports emitted</td></tr>
                <tr><td><code>tx_drops</code></td><td><code>int</code></td><td>reports the clone's IN queue, or the host chip's forwarder or link, could not take, and reports cut short when their stream stopped (a setting switch, a halt, a suspend)</td></tr>
                <tr><td><code>tx_merges</code></td><td><code>int</code></td><td>coalesced TX frames</td></tr>
                <tr><td><code>tx_maxdepth</code></td><td><code>int</code></td><td>peak TX queue depth</td></tr>
                <tr><td><code>tx_wedges</code></td><td><code>int</code></td><td>wedged-endpoint recoveries</td></tr>
                <tr><td><code>wakeups</code></td><td><code>int</code></td><td>remote wakeups the clone signalled to the game PC, for the real device or an injection</td></tr>
                <tr><td><code>reset_count</code></td><td><code>int</code></td><td>resets seen</td></tr>
                <tr><td><code>config_count</code></td><td><code>int</code></td><td>clone configures</td></tr>
                <tr><td><code>link_rx_drops</code></td><td><code>int</code></td><td>input frames the device chip could not take off the link from the host chip</td></tr>
                <tr><td><code>host_rx_drops</code></td><td><code>int</code></td><td>the same count on the host chip, relayed over the link</td></tr>
                <tr><td><code>relay_drops</code></td><td><code>int</code></td><td>relayed traffic and commands that went no further, never native input. One count each for: a vendor IN packet the host chip's link would not carry, or whose endpoint queue was full of the control PC's <code>RAW</code> packets; a native zero-length packet answering a poll the PC never made (the box runs one poll ahead of a suspended PC); an OUT packet with no room in the queue, that failed three times on the real device's bus, or that a bus reset or <code>SET_INTERFACE</code> overtook; a <code>RAW</code> OUT packet with no room to wait; a relayed request, or a packet or step of one, the box could not queue (the request then ends, NAKed until the game PC gives up); a flagged <code>MOVE</code> the motion batch could not take; a frame other than native input that either chip's link receive ring dropped; a control-PC frame its receive ring had no room for. A control-port UART overrun counts once, however many frames it cost</td></tr>
                <tr><td><code>session</code></td><td><code>int</code></td><td>times the box released some or all of the session state a host set, or a pad connected after the box discarded input for it. 0 at boot; it wraps, so compare for inequality. The library watches it for <A href="/library/lifecycle#restart">session recovery</A></td></tr>
                <tr><td><code>host_restarts</code></td><td><code>int</code></td><td>restarts of the host chip since the device chip booted. A host-chip restart is too short to drop the inter-chip link, so nothing else counts it. Should stay 0 outside an <A href="/bindings/python/api#update"><code>update_firmware()</code></A> or a <A href="/bindings/python/api#led-admin-options"><code>reboot()</code></A></td></tr>
                <tr><td><code>audio_in_drops</code></td><td><code>int</code></td><td>audio packets lost from the real device to the PC, such as a pad's microphone. Should stay 0 with <A href="/library/options#set-exact-polling">exact polling</A> on</td></tr>
                <tr><td><code>audio_out_drops</code></td><td><code>int</code></td><td>audio packets lost from the PC to the real device, such as a pad's speaker and haptics. Should stay 0 with exact polling on</td></tr>
              </tbody>
            </table>
          </div>
        </Anchor>

        <Anchor id="locks" label="Locks (query_locks())">
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Field / method</th><th>Type</th><th>Meaning</th></tr></thead>
              <tbody>
                <tr><td><code>entries</code></td><td><code>List[LockEntry]</code></td><td>one <A href="/bindings/python/types#lockentry"><code>LockEntry</code></A> per weighed direction</td></tr>
                <tr><td><code>scale_of(target, direction)</code></td><td><code>int</code></td><td>percent of the native value kept on that target and direction, 100 when nothing weighs it. <code>BOTH</code> reports the scale of smallest magnitude across every direction (a negative one on a tie): a block outranks a reversal of any size, and a pass outranks a reversal past -100. A delta meets a different figure: its fixed-sign scale times its relative scale</td></tr>
                <tr><td><code>is_locked(target, direction)</code></td><td><code>bool</code></td><td>whether that target/direction is blocked outright; a direction merely weighed is not locked. Also true when a whole-class blanket covers it. <code>BOTH</code> asks about the two fixed signs only (the positive one alone on a trigger, motor or haptic actuator), so name <code>WITH</code> or <code>AGAINST</code> to ask about one of those</td></tr>
              </tbody>
            </table>
          </div>
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Readback case</th><th>What <code>entries</code> holds</th></tr></thead>
              <tbody>
                <tr><td>a blanket key lock</td><td>one entry per blocked edge, never <code>BOTH</code></td></tr>
                <tr><td>a media lock, blanket or specific</td><td><code>BOTH</code>, always</td></tr>
                <tr><td>a pad lock, blanket or specific</td><td>one entry per control and direction, never <code>BOTH</code></td></tr>
                <tr><td>a relative direction under <A href="/bindings/python/types#bearing-mode"><code>BearingMode.VECTOR</code></A></td><td>the effective scale, the lower of X's and Y's, on both axes, and the same for each of a pad's sticks</td></tr>
                <tr><td>85 entries reached</td><td>entries past 85 are left out, and nothing marks the cut; see the native <A href="/native/commands/requests#locks">LOCKS</A> budget</td></tr>
              </tbody>
            </table>
          </div>
        </Anchor>

        <Anchor id="scale-constants" label="SCALE CONSTANTS">
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Module constant</th><th>Value</th><th>Meaning</th></tr></thead>
              <tbody>
                <tr><td><code>LOCK_SCALE_BLOCK</code></td><td><code>0</code></td><td>keep none of the native value</td></tr>
                <tr><td><code>LOCK_SCALE_PASS</code></td><td><code>100</code></td><td>keep all of it, untouched</td></tr>
                <tr><td><code>LOCK_SCALE_MAX</code></td><td><code>255</code></td><td>2.55×, the ceiling</td></tr>
                <tr><td><code>LOCK_SCALE_MIN</code></td><td><code>-255</code></td><td>2.55× reversed, the floor; a negative reverses what it keeps (-100 inverts an axis). Mouse axes, stick axes and motion axes only</td></tr>
              </tbody>
            </table>
          </div>
        </Anchor>

        <Anchor id="lockentry" label="LockEntry">
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Field</th><th>Type</th><th>Meaning</th></tr></thead>
              <tbody>
                <tr><td><code>target</code></td><td><A href="/bindings/python/types#locktarget"><code>LockTarget</code></A></td><td>what is weighed</td></tr>
                <tr><td><code>is_blanket</code></td><td><code>bool</code></td><td>a whole-class entry, where <code>target</code> names only the class</td></tr>
                <tr><td><code>direction</code></td><td><A href="/bindings/python/types#direction"><code>Direction</code></A></td><td>which direction of the target this entry weighs</td></tr>
                <tr><td><code>scale</code></td><td><code>int</code></td><td>percent of the native value kept, signed: a negative one reverses what it keeps. A usage is one bit, so the box stores a block or a pass: never a value between, never negative</td></tr>
                <tr><td><code>is_block</code></td><td><code>bool</code></td><td><code>scale == 0</code>: blocked outright rather than weighed</td></tr>
              </tbody>
            </table>
          </div>
        </Anchor>

        <Anchor id="bearing" label="Bearing (query_bearing())">
          <p>
            What <code>Direction.WITH</code> and <code>Direction.AGAINST</code> are measured against;
            see the native <A href="/native/commands/lock#bearing">bearing</A>.
          </p>
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Field / property</th><th>Type</th><th>Meaning</th></tr></thead>
              <tbody>
                <tr><td><code>window_ms</code></td><td><code>Optional[int]</code></td><td>how long an axis holds the direction of its last injected delta; <code>None</code> is off, leaving both relative directions inert</td></tr>
                <tr><td><code>mode</code></td><td><A href="/bindings/python/types#bearing-mode"><code>BearingMode</code></A></td><td>how the bearing is read</td></tr>
                <tr><td><code>is_live</code></td><td><code>bool</code></td><td>whether a bearing is held at all</td></tr>
              </tbody>
            </table>
          </div>
          <p>
            Module constant <code>BEARING_WINDOW_DEFAULT_MS</code> (20) is the factory window; a box
            that has been set boots at its stored value.
          </p>
        </Anchor>

        <Anchor id="catchstate" label="CatchState (query_catch())">
          <p>
            The live subscription table: the only view of which filters the box holds, since{' '}
            <A href="/bindings/python/api#streams"><code>catch_events()</code></A> gets no reply.
          </p>
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Field</th><th>Type</th><th>Meaning</th></tr></thead>
              <tbody>
                <tr><td><code>table_full</code></td><td><code>bool</code></td><td>an entry was refused because the 32-entry table was full</td></tr>
                <tr><td><code>dropped</code></td><td><code>int</code></td><td>box-wide events that could not be queued</td></tr>
                <tr><td><code>clock</code></td><td><A href="/bindings/python/types#clockestimate"><code>ClockEstimate</code></A></td><td>the measured relationship between the two chips' clocks</td></tr>
                <tr><td><code>entries</code></td><td><code>List[<A href="/bindings/python/types#catchentry">CatchEntry</A>]</code></td><td>one entry per live subscription, up to 32</td></tr>
              </tbody>
            </table>
          </div>
        </Anchor>

        <Anchor id="catchentry" label="CatchEntry">
          <p>
            One row of the box's table: the <A href="/bindings/python/types#catchfilter"><code>CatchFilter</code></A>{' '}
            you sent, with its drop count.
          </p>
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Field</th><th>Type</th><th>Meaning</th></tr></thead>
              <tbody>
                <tr><td><code>filter</code></td><td><A href="/bindings/python/types#catchfilter"><code>CatchFilter</code></A></td><td>the entry as the box stored it; a class blanket stays one entry, never expanded per id, and a filter on a usage has its whole class here</td></tr>
                <tr><td><code>dropped</code></td><td><code>int</code></td><td>events <em>this</em> entry could not queue</td></tr>
              </tbody>
            </table>
          </div>
        </Anchor>

        <Anchor id="clockestimate" label="ClockEstimate (CatchState.clock)">
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Field / member</th><th>Type</th><th>Meaning</th></tr></thead>
              <tbody>
                <tr><td><code>offset_us</code></td><td><code>int</code></td><td>the host chip's clock minus the device chip's, in µs (signed)</td></tr>
                <tr><td><code>rate_ppb</code></td><td><code>Optional[int]</code></td><td>relative drift between the two chips, parts per billion (signed), or <code>None</code> when the box fitted no rate</td></tr>
                <tr><td><code>delay_us</code></td><td><code>int</code></td><td>the best measured round trip in the window; the offset is good to ~half of it</td></tr>
                <tr><td><code>age_ms</code></td><td><code>Optional[int]</code></td><td>age of the estimate, or <code>None</code> when there is no estimate yet</td></tr>
                <tr><td><code>error_bound_us</code></td><td><code>int</code></td><td>half <code>delay_us</code>: the bound on how wrong <code>offset_us</code> can be</td></tr>
                <tr><td><code>to_host_domain(device_us)</code></td><td><code>Optional[int]</code></td><td>a device-chip stamp on the host chip's timeline, or <code>None</code> when there is no estimate to apply</td></tr>
              </tbody>
            </table>
          </div>
          <p>
            The two chips' crystals drift the offset by up to 20 µs/s; extrapolate with{' '}
            <code>rate_ppb</code>.
          </p>
          <div class="callout callout--info">
            <p>
              Applying the offset is optional: each event's{' '}
              <A href="/bindings/python/types#clockdomain"><code>clock</code></A> stays
              authoritative.
            </p>
          </div>
        </Anchor>

        <Anchor id="imperfectstatus" label="ImperfectStatus (query_imperfect())">
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Field</th><th>Type</th><th>Meaning</th></tr></thead>
              <tbody>
                <tr><td><code>allowed</code></td><td><code>bool</code></td><td>imperfect clones opted in</td></tr>
                <tr><td><code>over_capacity</code></td><td><code>bool</code></td><td>the real device has &gt;4 IN endpoints live at once (the box has four transmit FIFOs), or &gt;6 HID interfaces. <code>False</code> for one refused for anything else, its audio included</td></tr>
                <tr><td><code>clone_imperfect</code></td><td><code>bool</code></td><td>the live clone is imperfect: an opted-in device the box can't clone faithfully, a forced rate, or an applied patch set. Also <code>True</code> with nothing cloned, if the box refused the attached device because it could only clone it imperfectly</td></tr>
              </tbody>
            </table>
          </div>
          <p>See <A href="/library/options">Options</A>.</p>
        </Anchor>

        <Anchor id="emitpacestatus" label="EmitPaceStatus (query_emit_pace())">
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Field</th><th>Type</th><th>Meaning</th></tr></thead>
              <tbody>
                <tr><td><code>mode</code></td><td><A href="/bindings/python/types#emitpace"><code>EmitPace</code></A></td><td>the pace</td></tr>
                <tr><td><code>resolved_hz</code></td><td><code>int</code></td><td>the ceiling in effect; 0 = learned/adaptive or no device yet, 1000 once the renderer has a profile</td></tr>
                <tr><td><code>force_hz</code></td><td><code>int | None</code></td><td>the forced wire rate requested; None leaves native</td></tr>
                <tr><td><code>advertised_hz</code></td><td><code>int</code></td><td>what the clone's input endpoints advertise now, forced or native; 0 = no clone</td></tr>
                <tr><td><code>force_active</code></td><td><code>bool</code></td><td>whether a forced interval is written into the descriptor being served</td></tr>
              </tbody>
            </table>
          </div>
          <p>See <A href="/library/options">Options</A>.</p>
        </Anchor>

        <Anchor id="renderstatus" label="RenderStatus (query_render())">
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Field</th><th>Type</th><th>Meaning</th></tr></thead>
              <tbody>
                <tr><td><code>mode</code></td><td><A href="/bindings/python/types#rendermode"><code>RenderMode</code></A></td><td>the texture motion is rendered with; OFF is the paced fill</td></tr>
                <tr><td><code>full</code></td><td><code>bool</code></td><td>whether native motion is rendered by the model rather than relayed</td></tr>
                <tr><td><code>ready</code></td><td><code>bool</code></td><td>whether a profile has armed for the real device; nothing is rendered until it has</td></tr>
              </tbody>
            </table>
          </div>
          <p>See <A href="/library/options">Options</A>.</p>
        </Anchor>

        <Anchor id="spreadstatus" label="SpreadStatus (query_spread())">
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Field</th><th>Type</th><th>Meaning</th></tr></thead>
              <tbody>
                <tr><td><code>percent</code></td><td><code>int</code></td><td>share of the command interval an injected change is spread over; 0 is the whole change on the next report</td></tr>
                <tr><td><code>span_us</code></td><td><code>int</code></td><td>the interval cursor motion is spread over now, in microseconds; 0 when it isn't spread. A pad's intervals aren't read back</td></tr>
              </tbody>
            </table>
          </div>
          <p>See <A href="/library/options">Options</A>.</p>
        </Anchor>

        <Anchor id="counters" label="Counters (counters())">
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Field</th><th>Type</th><th>Meaning</th></tr></thead>
              <tbody>
                <tr><td><code>frames_tx</code></td><td><code>int</code></td><td>host-side frames sent</td></tr>
                <tr><td><code>frames_rx</code></td><td><code>int</code></td><td>host-side frames received</td></tr>
                <tr><td><code>crc_drops</code></td><td><code>int</code></td><td>frames dropped on CRC</td></tr>
                <tr><td><code>reconnects</code></td><td><code>int</code></td><td>link reconnects</td></tr>
                <tr><td><code>restarts</code></td><td><code>int</code></td><td>device-chip restarts the library <A href="/library/lifecycle#restart">recovered</A> from; a session release does not count here</td></tr>
              </tbody>
            </table>
          </div>
        </Anchor>

        <Anchor id="portinfo" label="PortInfo (find_ports())">
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Field</th><th>Type</th><th>Meaning</th></tr></thead>
              <tbody>
                <tr><td><code>path</code></td><td><code>str</code></td><td>serial path, e.g. <code>/dev/ttyACM0</code> or <code>COM3</code></td></tr>
                <tr><td><code>vid</code></td><td><code>int</code></td><td>USB vendor id</td></tr>
                <tr><td><code>pid</code></td><td><code>int</code></td><td>USB product id</td></tr>
                <tr><td><code>serial</code></td><td><code>Optional[str]</code></td><td>the CH343 adapter's serial, when it serves one</td></tr>
              </tbody>
            </table>
          </div>
          <p>Pass <code>path</code> to <A href="/bindings/python/api#connect"><code>Device.open(path)</code></A>. Canonical: <A href="/library/types/structs#port-info">PortInfo</A>.</p>
        </Anchor>

        <Anchor id="boxinfo" label="BoxInfo (list_boxes())">
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Field / property</th><th>Type</th><th>Meaning</th></tr></thead>
              <tbody>
                <tr><td><code>port</code></td><td><A href="/bindings/python/types#portinfo"><code>PortInfo</code></A></td><td>the box's control port</td></tr>
                <tr><td><code>version</code></td><td><A href="/bindings/python/types#version"><code>Version</code></A></td><td>its firmware version and control protocol, with the box MAC and name</td></tr>
                <tr><td><code>device</code></td><td><code>Optional[<A href="/bindings/python/types#deviceinfo">DeviceInfo</A>]</code></td><td>the real device it clones; <code>None</code> for a box on another control protocol (opening that box raises <code>BadProtoVerError</code>)</td></tr>
                <tr><td><code>id</code></td><td><code>str</code></td><td>the box identity (the MAC hex)</td></tr>
                <tr><td><code>name</code></td><td><code>str</code></td><td>the box's name, <code>Medius-XXXX</code> until one is set</td></tr>
                <tr><td><code>serial</code></td><td><code>Optional[str]</code></td><td>the CH343 serial</td></tr>
              </tbody>
            </table>
          </div>
          <p>Pass <code>id</code> or <code>serial</code> to <A href="/bindings/python/api#discovery"><code>Device.open_by_id(id)</code></A>. Canonical: <A href="/library/types/structs#box-info">BoxInfo</A>.</p>
          <pre><code class="language-python">{`import medius

for b in medius.list_boxes():
    if b.device is None:
        print(f"{b.id} speaks protocol {b.version.proto_ver}: update its firmware")
    else:
        print(b.id, b.device.kind.name, b.device.product)`}</code></pre>
        </Anchor>
      </DocSection>

      <DocSection id="events" title="Event & log types" caption="Yielded by the streams">
        <p>
          <A href="/bindings/python/streams">Stream</A> payloads:{' '}
          <A href="/bindings/python/api#streams"><code>dev.catch_events()</code></A> yields <A href="/bindings/python/types#catchevent"><code>CatchEvent</code></A>,{' '}
          <A href="/bindings/python/api#streams"><code>dev.input_events()</code></A> yields <A href="/bindings/python/types#inputevent"><code>InputEvent</code></A>, and{' '}
          <A href="/bindings/python/api#streams"><code>dev.logs()</code></A> yields <A href="/bindings/python/types#logline"><code>LogLine</code></A>. What catch
          reports is on <A href="/library/catch">Catch</A>.
        </p>

        <Anchor id="catchevent" label="CatchEvent">
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Field / member</th><th>Type</th><th>Meaning</th></tr></thead>
              <tbody>
                <tr><td><code>kind</code></td><td><A href="/bindings/python/types#catcheventkind"><code>CatchEventKind</code></A></td><td>which payload is set</td></tr>
                <tr><td><code>payload</code></td><td><code>MotionEvent | UsageSnapshot | TrafficEvent | PadAxisEvent | PadMotionEvent | PadTouchEvent | PadOutputEvent</code></td><td>the decoded event</td></tr>
                <tr><td><code>ts_us</code></td><td><code>int</code></td><td>When the event happened, in box microseconds: the report's arrival for input, the tap firing for traffic, the send for a starting state. Box-local and wraps every ~71.6 minutes, so compare it only with other box stamps. See <A href="/library/catch#timestamps">Catch timestamps</A>.</td></tr>
                <tr><td><code>clock</code></td><td><A href="/bindings/python/types#clockdomain"><code>ClockDomain</code></A></td><td>which chip stamped <code>ts_us</code>. Two stamps are directly comparable only when this matches; across domains, apply <A href="/bindings/python/types#clockestimate"><code>CatchState.clock</code></A>.</td></tr>
                <tr><td><code>motion</code></td><td><A href="/bindings/python/types#motionevent"><code>MotionEvent</code></A><code> | None</code></td><td>payload when <code>kind == MOTION</code></td></tr>
                <tr><td><code>usages</code></td><td><A href="/bindings/python/types#usagesnapshot"><code>UsageSnapshot</code></A><code> | None</code></td><td>payload when <code>kind == USAGES</code></td></tr>
                <tr><td><code>traffic</code></td><td><A href="/bindings/python/types#trafficevent"><code>TrafficEvent</code></A><code> | None</code></td><td>payload when <code>kind == TRAFFIC</code></td></tr>
                <tr><td><code>pad_axes</code></td><td><A href="/bindings/python/types#padaxisevent"><code>PadAxisEvent</code></A><code> | None</code></td><td>payload when <code>kind == PAD_AXES</code></td></tr>
                <tr><td><code>pad_motion</code></td><td><A href="/bindings/python/types#padmotionevent"><code>PadMotionEvent</code></A><code> | None</code></td><td>payload when <code>kind == PAD_MOTION</code></td></tr>
                <tr><td><code>pad_touch</code></td><td><A href="/bindings/python/types#padtouchevent"><code>PadTouchEvent</code></A><code> | None</code></td><td>payload when <code>kind == PAD_TOUCH</code></td></tr>
                <tr><td><code>pad_output</code></td><td><A href="/bindings/python/types#padoutputevent"><code>PadOutputEvent</code></A><code> | None</code></td><td>payload when <code>kind == PAD_OUTPUT</code></td></tr>
              </tbody>
            </table>
          </div>
        </Anchor>

        <Anchor id="motionevent" label="MotionEvent">
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Field</th><th>Type</th><th>Meaning</th></tr></thead>
              <tbody>
                <tr><td><code>dx</code></td><td><code>int</code></td><td>X delta</td></tr>
                <tr><td><code>dy</code></td><td><code>int</code></td><td>Y delta</td></tr>
                <tr><td><code>dz</code></td><td><code>int</code></td><td>wheel delta</td></tr>
                <tr><td><code>pan</code></td><td><code>int</code></td><td>AC Pan (horizontal scroll) delta</td></tr>
              </tbody>
            </table>
          </div>
          <p>The enclosing <A href="/bindings/python/types#catchevent"><code>CatchEvent</code></A> carries the stamp and domain.</p>
        </Anchor>

        <Anchor id="usagesnapshot" label="UsageSnapshot">
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Field / method</th><th>Type</th><th>Meaning</th></tr></thead>
              <tbody>
                <tr><td><code>usages</code></td><td><code>List[Usage]</code></td><td>every held <A href="/bindings/python/types#input"><code>Usage</code></A> (modifiers are key usages <code>0xE0</code> to <code>0xE7</code>; a light is held while lit)</td></tr>
                <tr><td><code>cls</code></td><td><A href="/bindings/python/types#class"><code>Class</code></A></td><td>the one class this snapshot covers, from the frame header</td></tr>
                <tr><td><code>direction</code></td><td><A href="/bindings/python/types#direction"><code>Direction</code></A></td><td>the edge that produced it, or <code>BOTH</code> on the <A href="/bindings/python/streams#subscribe">starting state</A></td></tr>
                <tr><td><code>is_held(usage)</code></td><td><code>bool</code></td><td>test a <A href="/bindings/python/types#input"><code>Usage</code></A> in the snapshot</td></tr>
              </tbody>
            </table>
          </div>
          <p>
            Only usages your filters match appear, and a change to any other sends no event. A
            one-button subscription stays sparse while the mouse reports at 1 kHz.
          </p>
          <p>
            An empty snapshot still names its class: <code>cls</code> and <code>direction</code>{' '}
            come from the frame header, not the entries.
          </p>
        </Anchor>

        <Anchor id="padaxisevent" label="PadAxisEvent">
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Field</th><th>Type</th><th>Meaning</th></tr></thead>
              <tbody>
                <tr><td><code>left_x</code>, <code>left_y</code>, <code>right_x</code>, <code>right_y</code></td><td><code>int</code></td><td>the sticks, -32768 to 32767 (right and down positive)</td></tr>
                <tr><td><code>left_trigger</code>, <code>right_trigger</code></td><td><code>int</code></td><td>the triggers, 0 at rest to 65535 fully pulled</td></tr>
              </tbody>
            </table>
          </div>
          <p>It carries all six, whichever changed. An axis the pad lacks reads <code>0</code>.</p>
        </Anchor>

        <Anchor id="padmotionevent" label="PadMotionEvent">
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Field</th><th>Type</th><th>Meaning</th></tr></thead>
              <tbody>
                <tr><td><code>gyro_x</code>, <code>gyro_y</code>, <code>gyro_z</code></td><td><code>int</code></td><td>turn rate, in thousandths of a degree a second</td></tr>
                <tr><td><code>accel_x</code>, <code>accel_y</code>, <code>accel_z</code></td><td><code>int</code></td><td>acceleration, in millionths of g</td></tr>
              </tbody>
            </table>
          </div>
        </Anchor>

        <Anchor id="padtouchevent" label="PadTouchEvent">
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Field</th><th>Type</th><th>Meaning</th></tr></thead>
              <tbody>
                <tr><td><code>finger</code></td><td><A href="/bindings/python/types#pad-ids"><code>PadTouch</code></A></td><td>which finger</td></tr>
                <tr><td><code>down</code></td><td><code>bool</code></td><td>whether it is on the touchpad</td></tr>
                <tr><td><code>at</code></td><td><A href="/bindings/python/types#touch"><code>Touch</code></A></td><td>its position, or the last one once it lifts</td></tr>
              </tbody>
            </table>
          </div>
        </Anchor>

        <Anchor id="padoutputevent" label="PadOutputEvent">
          <p>
            A motor, haptic, trigger effect or light the game set. <code>output</code> names it, and
            which other field to read.
          </p>
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th><code>output</code></th><th>Read</th><th>Value</th></tr></thead>
              <tbody>
                <tr><td><code>MOTOR_LOW</code>, <code>MOTOR_HIGH</code>, <code>MOTOR_LEFT_TRIGGER</code>, <code>MOTOR_RIGHT_TRIGGER</code></td><td><code>level</code>, <code>duration_ms</code></td><td>0 to 65535; <code>None</code> lasts until the game changes it</td></tr>
                <tr><td><code>HAPTIC_LEFT</code>, <code>HAPTIC_RIGHT</code></td><td><code>level</code></td><td>the loudest sample, 0 to 32768</td></tr>
                <tr><td><code>EFFECT_LEFT</code>, <code>EFFECT_RIGHT</code></td><td><code>effect</code></td><td>a <A href="/bindings/python/types#padeffect"><code>PadEffect</code></A></td></tr>
                <tr><td><code>LIGHT_COLOUR</code></td><td><code>colour</code></td><td>an <A href="/bindings/python/types#rgb"><code>Rgb</code></A></td></tr>
                <tr><td><code>LIGHT_PLAYER</code></td><td><code>level</code></td><td>one bit for each player light</td></tr>
                <tr><td><code>LIGHT_MUTE</code></td><td><code>level</code></td><td>0 off, 1 on, 2 pulsing</td></tr>
                <tr><td><code>LIGHT_GUIDE</code></td><td><code>level</code></td><td>the guide light's brightness</td></tr>
              </tbody>
            </table>
          </div>
        </Anchor>

        <Anchor id="padeffect" label="PadEffect">
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Field</th><th>Type</th><th>Meaning</th></tr></thead>
              <tbody>
                <tr><td><code>kind</code></td><td><A href="/bindings/python/types#pad-effect-kind"><code>PadEffectKind</code></A></td><td>what the trigger does</td></tr>
                <tr><td><code>start</code>, <code>end</code></td><td><code>int</code></td><td>the effect's first and last zone; a zone is a tenth of the trigger's travel, 0 at rest to 9</td></tr>
                <tr><td><code>strength</code></td><td><code>int</code></td><td>the strongest zone's, 1 to 8; 0 when the kind has none</td></tr>
                <tr><td><code>hz</code></td><td><code>int</code></td><td>the vibration's frequency; 0 for any other kind</td></tr>
                <tr><td><code>raw</code></td><td><code>bytes</code></td><td>the 11 bytes the game wrote</td></tr>
              </tbody>
            </table>
          </div>
        </Anchor>

        <Anchor id="trafficevent" label="TrafficEvent">
          <p>
            The payload for every byte-oriented <A href="/bindings/python/types#catchclass"><code>CatchClass</code></A>{' '}
            from <code>HID_IN</code> to <code>CLIP_TRANSFER</code>: one packet, one control
            transaction, or one bus event, with whatever the entry's <code>capture</code> let through.
          </p>
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Field / method</th><th>Type</th><th>Meaning</th></tr></thead>
              <tbody>
                <tr><td><code>catch_class</code></td><td><A href="/bindings/python/types#catchclass"><code>CatchClass</code></A></td><td>which class produced it</td></tr>
                <tr><td><code>id</code></td><td><code>int</code></td><td>endpoint number or interface number, per the class</td></tr>
                <tr><td><code>direction</code></td><td><A href="/bindings/python/types#direction"><code>Direction</code></A></td><td><code>IN</code> (device to PC) or <code>OUT</code> (PC to device)</td></tr>
                <tr><td><code>flags</code></td><td><code>int</code></td><td>class-specific, see the table below</td></tr>
                <tr><td><code>true_len</code></td><td><code>int</code></td><td>the packet's length <em>before</em> capture truncation</td></tr>
                <tr><td><code>bytes</code></td><td><code>bytes</code></td><td>the captured bytes, at most 180 of them</td></tr>
                <tr><td><code>truncated()</code></td><td><code>bool</code></td><td><code>len(bytes) &lt; true_len</code>: bytes were cut</td></tr>
                <tr><td><code>setup()</code></td><td><code>Optional[bytes]</code></td><td>the 8-byte setup packet of a <code>CONTROL</code> or <code>CLIP_TRANSFER</code> event; <code>None</code> for another class or a shorter capture</td></tr>
                <tr><td><code>data()</code></td><td><code>bytes</code></td><td>the data stage of a <code>CONTROL</code> event, the reply of a <code>CLIP_TRANSFER</code> one (empty on an OUT request with a data stage), the whole packet for any other class</td></tr>
                <tr><td><code>control_status()</code></td><td><code>Optional[<A href="/bindings/python/types#controlstatus">ControlStatus</A>]</code></td><td>the handshake the game PC received, <code>flags</code> bits 0-1; <code>None</code> for any class but <code>CONTROL</code></td></tr>
                <tr><td><code>rule_acted()</code></td><td><code>bool</code></td><td>whether a rewrite rule changed, dropped, answered or refused the packet: <code>flags</code> bit 7 on <code>HID_IN</code>, <code>HID_OUT</code>, the vendor classes, <code>CONTROL</code> and <code>EMIT</code></td></tr>
                <tr><td><code>transfer_status()</code></td><td><code>Optional[TransferStatus | int]</code></td><td>how the transfer ended, as a <A href="/bindings/python/types#transfer-outcome"><code>TransferStatus</code></A> (<code>NO_ANSWER</code> when no answer came in 4 s) or the raw byte for a status no member names; <code>None</code> for any class but <code>CLIP_TRANSFER</code></td></tr>
                <tr><td><code>bus_event()</code></td><td><code>Optional[<A href="/bindings/python/types#busevent">BusEvent</A>]</code></td><td>the decoded lifecycle event; <code>None</code> for a class other than <code>BUS</code>, or an unknown kind</td></tr>
                <tr><td><code>zlp()</code></td><td><code>bool</code></td><td>whether the event is a zero-length packet (<code>flags</code> bit 1 on the packet classes). On a HID endpoint, a <code>HID_IN</code> or <code>EMIT</code> event also returns true when a ZLP ended the report after its bytes</td></tr>
                <tr><td><code>bulk_end_of_transfer()</code></td><td><code>bool</code></td><td>whether a <code>VENDOR_BULK</code> event is the last of its transfer, <code>flags</code> bit 0</td></tr>
              </tbody>
            </table>
          </div>
          <div class="api-response-label">FLAGS, BY CLASS</div>
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Class</th><th>flags</th><th>Read it with</th></tr></thead>
              <tbody>
                <tr><td><code>HID_IN</code>, <code>EMIT</code></td><td>b1 a zero-length packet (on a HID endpoint, possibly one that ended the report after the event's bytes); b7 a rewrite rule acted on the packet</td><td><code>zlp()</code>, <code>rule_acted()</code></td></tr>
                <tr><td><code>HID_OUT</code>, <code>VENDOR_INTERRUPT</code></td><td>b1 a zero-length packet, b7 a rule acted</td><td><code>zlp()</code>, <code>rule_acted()</code></td></tr>
                <tr><td><code>VENDOR_BULK</code></td><td>b0 end-of-transfer, b1 zero-length packet, b7 a rule acted</td><td><code>bulk_end_of_transfer()</code>, <code>zlp()</code>, <code>rule_acted()</code></td></tr>
                <tr><td><code>CONTROL</code></td><td>b0-b1 the handshake the game PC received, a <A href="/bindings/python/types#controlstatus"><code>ControlStatus</code></A>; b7 a rule acted</td><td><code>control_status()</code>, <code>rule_acted()</code></td></tr>
                <tr><td><code>CLIP_TRANSFER</code></td><td>how the transfer ended, a <A href="/bindings/python/types#transfer-outcome"><code>TransferStatus</code></A> byte; <code>NO_ANSWER</code> (<code>0xFE</code>) when no answer came in 4 s</td><td><code>transfer_status()</code></td></tr>
                <tr><td><code>BUS</code></td><td>the <A href="/bindings/python/types#busevent"><code>BusEventKind</code></A>; the bytes hold its arguments</td><td><code>bus_event()</code></td></tr>
                <tr><td>everything else</td><td><code>0</code></td><td>-</td></tr>
              </tbody>
            </table>
          </div>
          <p>
            A <code>CONTROL</code> event is one transaction, not one stage, raised when it ends. A{' '}
            <code>CLIP_TRANSFER</code> event is one transfer a clip ran. <code>bytes</code> is{' '}
            <code>[setup 8][data...]</code> (the reply on <code>CLIP_TRANSFER</code>, empty on an OUT
            request with a data stage). <code>direction</code> says which way the data stage went.
          </p>
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th><code>CONTROL</code> data</th><th>Holds</th></tr></thead>
              <tbody>
                <tr><td>IN</td><td>the reply the game PC received, after a <code>REPLY_PATCH</code> or <code>REPLY_REPLACE</code> rule, or an <code>ANSWER</code> rule's payload</td></tr>
                <tr><td>OUT</td><td>the data stage the game PC sent, before a <code>PATCH</code> or <code>REPLACE</code> rule rewrote it for the real device</td></tr>
              </tbody>
            </table>
          </div>
          <p>
            A <code>CONTROL</code> event is the transaction as the game PC received it, on any control
            endpoint. Requests the box serves from its value cache still produce one.
          </p>
        </Anchor>

        <Anchor id="controlstatus" label="ControlStatus">
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Member</th><th>Value</th><th>Meaning</th></tr></thead>
              <tbody>
                <tr><td><code>OK</code></td><td><code>0</code></td><td>the transaction completed</td></tr>
                <tr><td><code>STALLED</code></td><td><code>1</code></td><td>the game PC got a STALL: the real device STALLed the request, or a <code>STALL</code> rule refused it</td></tr>
                <tr><td><code>NAKED</code></td><td><code>2</code></td><td>NAKed until the PC gave up: the real device left the request unanswered; it failed on the real device's bus; a <code>NAK</code> rule matched it; the PC abandoned it before the real device finished; a SET_INTERFACE on its interface, a configuration change or a suspend ended it; or the box had no room to pass a step of it on (for a request the PC abandoned, the event comes when the PC's next SETUP on that endpoint replaces it, or 250-300 ms after the PC stopped polling it, whichever is first)</td></tr>
                <tr><td><code>OTHER</code></td><td><code>3</code></td><td>a handshake value this build does not know; read it off <code>TrafficEvent.flags</code> bits 0-1</td></tr>
              </tbody>
            </table>
          </div>
        </Anchor>

        <Anchor id="inputevent" label="InputEvent">
          <p>
            One decoded input: a press edge, a release edge, a motion report, or a game pad's
            values. Yielded by{' '}
            <A href="/bindings/python/streams#input"><code>dev.input_events()</code></A>.
          </p>
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Field / property</th><th>Type</th><th>Meaning</th></tr></thead>
              <tbody>
                <tr><td><code>kind</code></td><td><A href="/bindings/python/types#inputkind"><code>InputKind</code></A></td><td>which arm is populated</td></tr>
                <tr><td><code>usage</code></td><td><code>Optional[<A href="/bindings/python/types#input">Usage</A>]</code></td><td>the usage that changed; <code>None</code> unless <code>kind</code> is <code>PRESS</code> or <code>RELEASE</code></td></tr>
                <tr><td><code>dx</code> / <code>dy</code> / <code>dz</code> / <code>pan</code></td><td><code>int</code></td><td>right / down / wheel-up / pan-right deltas this report; <code>0</code> unless <code>kind</code> is <code>MOTION</code></td></tr>
                <tr><td><code>pad_axes</code> / <code>pad_motion</code> / <code>pad_touch</code></td><td><code>Optional</code></td><td>the <A href="/bindings/python/types#padaxisevent"><code>PadAxisEvent</code></A>, <code>PadMotionEvent</code> or <code>PadTouchEvent</code>; <code>None</code> unless <code>kind</code> names that field</td></tr>
                <tr><td><code>ts_us</code></td><td><code>int</code></td><td>the box stamp, as on a <A href="/bindings/python/types#catchevent"><code>CatchEvent</code></A></td></tr>
                <tr><td><code>clock</code></td><td><A href="/bindings/python/types#clockdomain"><code>ClockDomain</code></A></td><td>which chip stamped it</td></tr>
                <tr><td><code>is_press</code> / <code>is_release</code></td><td><code>bool</code></td><td>shorthand for the <code>kind</code> test</td></tr>
              </tbody>
            </table>
          </div>
        </Anchor>

        <Anchor id="inputkind" label="InputKind">
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Member</th><th>Value</th><th>Populates</th></tr></thead>
              <tbody>
                <tr><td><code>PRESS</code></td><td><code>0</code></td><td><code>usage</code>, a momentary usage going down</td></tr>
                <tr><td><code>RELEASE</code></td><td><code>1</code></td><td><code>usage</code>, the same coming up</td></tr>
                <tr><td><code>MOTION</code></td><td><code>2</code></td><td><code>dx</code>, <code>dy</code>, <code>dz</code>, <code>pan</code></td></tr>
                <tr><td><code>PAD_AXES</code></td><td><code>3</code></td><td><code>pad_axes</code></td></tr>
                <tr><td><code>PAD_MOTION</code></td><td><code>4</code></td><td><code>pad_motion</code></td></tr>
                <tr><td><code>PAD_TOUCH</code></td><td><code>5</code></td><td><code>pad_touch</code></td></tr>
              </tbody>
            </table>
          </div>
        </Anchor>

        <Anchor id="stamped" label="Stamped">
          <p>
            One event placed on this machine's clock by a{' '}
            <A href="/bindings/python/streams#timeline"><code>Timeline</code></A>.
          </p>
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Field</th><th>Type</th><th>Meaning</th></tr></thead>
              <tbody>
                <tr><td><code>host_ns</code></td><td><code>int</code></td><td>when the event happened, on the same monotonic scale passed as <code>now_ns</code></td></tr>
                <tr><td><code>box_us</code></td><td><code>int</code></td><td>the event's stamp, unwrapped past the 32-bit rollover</td></tr>
                <tr><td><code>excess_ns</code></td><td><code>int</code></td><td>how much later than the measured floor this event arrived. Jitter, not latency.</td></tr>
              </tbody>
            </table>
          </div>
        </Anchor>

        <Anchor id="logline" label="LogLine">
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Field</th><th>Type</th><th>Meaning</th></tr></thead>
              <tbody>
                <tr><td><code>level</code></td><td><A href="/bindings/python/types#loglevel"><code>LogLevel</code></A></td><td>severity</td></tr>
                <tr><td><code>text</code></td><td><code>str</code></td><td>the log message</td></tr>
              </tbody>
            </table>
          </div>
        </Anchor>

        <Anchor id="recordedframe" label="RecordedFrame (MockBox.recorded_frame(idx))">
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Field</th><th>Type</th><th>Meaning</th></tr></thead>
              <tbody>
                <tr><td><code>type</code></td><td><A href="/bindings/python/types#frametype"><code>FrameType</code></A><code> | int</code></td><td>frame type (raw <code>int</code> if unknown)</td></tr>
                <tr><td><code>seq</code></td><td><code>int</code></td><td>frame sequence byte</td></tr>
                <tr><td><code>payload</code></td><td><code>bytes</code></td><td>raw frame payload</td></tr>
              </tbody>
            </table>
          </div>
          <p>Only meaningful with the <A href="/library/features/mock">mock</A> feature.</p>
        </Anchor>
      </DocSection>

      <DocSection id="advanced-types" title="Advanced control layer types" caption="Setup · TransferOutcome · RewriteRule · Patch">
        <p>Value types for the imperfect-clone advanced control layer. See <A href="/library/advanced/raw">Raw injection</A>, <A href="/library/advanced/transfer">Control transfers</A>, <A href="/library/advanced/rewrite">Rewrite rules</A>, and <A href="/library/advanced/patch">Descriptor patches</A>.</p>

        <div id="setup">
          <div class="api-response-label">Setup</div>
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Field</th><th>Type</th><th>Meaning</th></tr></thead>
              <tbody>
                <tr><td><code>request_type</code></td><td><code>int</code></td><td><code>bmRequestType</code>: direction in bit 7 (set = device-to-host).</td></tr>
                <tr><td><code>request</code></td><td><code>int</code></td><td><code>bRequest</code>.</td></tr>
                <tr><td><code>value</code></td><td><code>int</code></td><td><code>wValue</code>.</td></tr>
                <tr><td><code>index</code></td><td><code>int</code></td><td><code>wIndex</code>.</td></tr>
                <tr><td><code>length</code></td><td><code>int</code></td><td><code>wLength</code>: the data-stage length.</td></tr>
              </tbody>
            </table>
          </div>
        </div>

        <div id="transfer-outcome">
          <div class="api-response-label">TransferOutcome</div>
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Field</th><th>Type</th><th>Meaning</th></tr></thead>
              <tbody>
                <tr><td><code>status</code></td><td><code>TransferStatus | int</code></td><td>How the transfer ended: a member below, or the raw byte for a status no member names. A status other than <code>OK</code> is returned, not raised.</td></tr>
                <tr><td><code>stage</code></td><td><code>TransferStage | int</code></td><td>Where it ended: a member below, or the raw byte for a stage no member names.</td></tr>
                <tr><td><code>data</code></td><td><code>bytes</code></td><td>The IN data stage as the box received it, whole at any length. It includes bytes before a STALL, and bytes past <code>wLength</code> the real device sent in the packets a host asks for. For an OUT transfer or one with <code>wLength</code> 0, what the real device sent where the status stage was due (≤1 packet, usually none). Meaningful on any status.</td></tr>
                <tr><td><code>is_ok</code></td><td><code>bool</code></td><td>A property: whether the transfer completed.</td></tr>
              </tbody>
            </table>
          </div>
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th><code>TransferStatus</code></th><th>Value</th><th>Meaning</th></tr></thead>
              <tbody>
                <tr><td><code>OK</code></td><td><code>0x00</code></td><td>Completed.</td></tr>
                <tr><td><code>BUSY</code></td><td><code>0xF9</code></td><td>The game PC had the pipe: its transfer held it until the timeout and nothing was sent (stage <code>SETUP</code>), or its next request on that endpoint, or a bus event it caused, took the pipe in the stage named.</td></tr>
                <tr><td><code>SUSPENDED</code></td><td><code>0xFA</code></td><td>The game PC has suspended the clone, and the real device with it. Nothing was sent.</td></tr>
                <tr><td><code>ERROR</code></td><td><code>0xFB</code></td><td>The real device's packets were corrupt past three tries or ran past the buffer the host asked for, or the host chip had no channel free to send the transfer on.</td></tr>
                <tr><td><code>REFUSED</code></td><td><code>0xFC</code></td><td>Never sent: the opt-in is off, <code>ep</code> names no control endpoint the real device declares, another transfer is outstanding, or the box had no room for it then (the link between its chips was full, or an earlier transfer's reply still held its place, for up to 1 s).</td></tr>
                <tr><td><code>STALL</code></td><td><code>0xFD</code></td><td>The real device STALLed, in the stage named.</td></tr>
                <tr><td><code>NO_ANSWER</code></td><td><code>0xFE</code></td><td>The real device NAKed until the timeout, in the stage named; or the host chip's reply was lost between the chips; or the reply's next chunk waited 1 s to be passed on to the control port, in the data stage.</td></tr>
                <tr><td><code>NO_DEVICE</code></td><td><code>0xFF</code></td><td>No real device attached.</td></tr>
              </tbody>
            </table>
          </div>
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th><code>TransferStage</code></th><th>Value</th><th>Meaning</th></tr></thead>
              <tbody>
                <tr><td><code>SETUP</code></td><td><code>0</code></td><td>The setup packet.</td></tr>
                <tr><td><code>DATA</code></td><td><code>1</code></td><td>The data stage.</td></tr>
                <tr><td><code>STATUS</code></td><td><code>2</code></td><td>The status stage, where a completed transfer ends.</td></tr>
              </tbody>
            </table>
          </div>
          <p><code>TRANSFER_OUT_MAX</code> (501) is the most OUT data one <code>dev.transfer</code> carries: one frame less its header.</p>
        </div>

        <div id="rewrite-rule">
          <div class="api-response-label">RewriteRule / RewriteEntry / RewriteTable</div>
          <p><code>RewriteRule</code> is what <A href="/bindings/python/api#advanced"><code>dev.set_rewrite</code></A> takes and <code>query_rewrite_entry</code> returns, keyed by <code>(rewrite_class, id, direction, match_bytes, mask)</code>. <code>query_rewrite</code> returns a <code>RewriteTable</code> (<code>table_full</code>, <code>generation</code>, <code>entries</code>) of <code>RewriteEntry</code> summaries. <code>table_full</code> says the box refused the last new rule or overwrite for lack of room (32 rules, or the 2048-byte payload pool full). The next change to the table, or a clear, resets it.</p>
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Field</th><th>Type</th><th>Meaning</th></tr></thead>
              <tbody>
                <tr><td><code>rewrite_class</code></td><td><code>RewriteClass</code></td><td><code>HID_IN</code> 4, <code>HID_OUT</code> 5, <code>VENDOR_INTERRUPT</code> 6, <code>VENDOR_BULK</code> 7, <code>CONTROL</code> 8, <code>EMIT</code> 9, <code>ANY</code> 0xFF.</td></tr>
                <tr><td><code>id</code></td><td><code>int</code></td><td>Interface number or endpoint number.</td></tr>
                <tr><td><code>direction</code></td><td><A href="/bindings/python/types#direction"><code>Direction</code></A></td><td><code>BOTH</code> / <code>POSITIVE</code> / <code>NEGATIVE</code>.</td></tr>
                <tr><td><code>action</code></td><td><code>RewriteAction</code></td><td><code>PASS</code> 0, <code>DROP</code> 1, <code>PATCH</code> 2, <code>REPLACE</code> 3, <code>ANSWER</code> 4, <code>STALL</code> 5, <code>NAK</code> 6, <code>REPLY_PATCH</code> 7, <code>REPLY_REPLACE</code> 8.</td></tr>
                <tr><td><code>offset</code></td><td><code>int</code></td><td>Where a patching action writes.</td></tr>
                <tr><td><code>match_bytes</code>, <code>mask</code>, <code>payload</code></td><td><code>bytes</code></td><td>The head compare (equal length) and the action's payload. A <code>RewriteEntry</code> has the lengths in their place: <code>match_len</code> and <code>payload_len</code>, each an <code>int</code>.</td></tr>
                <tr><td><code>hits</code></td><td><code>int</code></td><td><code>RewriteEntry</code> only: packets the rule matched as the top-ranked rule since it was installed or last overwritten, saturating.</td></tr>
              </tbody>
            </table>
          </div>
        </div>

        <div id="patch">
          <div class="api-response-label">Patch / PatchEntry / PatchSet</div>
          <p><code>Patch</code> is what <A href="/bindings/python/api#advanced"><code>dev.set_patch</code></A> takes, keyed by <code>(section, cfg, index, offset)</code>; empty <code>bytes</code> removes it. <code>query_patches</code> returns a <code>PatchSet</code> (<code>applied</code>, <code>pending</code>, <code>refused</code>, <code>table_full</code>, <code>entries</code>) of <code>PatchEntry</code> summaries; the four flags read as on <A href="/library/types/structs#patch-set"><code>PatchSet</code></A>.</p>
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Field</th><th>Type</th><th>Meaning</th></tr></thead>
              <tbody>
                <tr><td><code>section</code></td><td><code>PatchSection</code></td><td><code>DEVICE</code> 0, <code>CONFIG</code> 1, <code>REPORT</code> 2, <code>STRING</code> 3, <code>BOS</code> 4.</td></tr>
                <tr><td><code>cfg</code></td><td><code>int</code></td><td>Configuration index, for <code>CONFIG</code>/<code>REPORT</code>. <code>0</code> is the first configuration, not <code>bConfigurationValue</code>.</td></tr>
                <tr><td><code>index</code></td><td><code>int</code></td><td>Interface or string index, for <code>REPORT</code>/<code>STRING</code>.</td></tr>
                <tr><td><code>offset</code></td><td><code>int</code></td><td>Byte offset within the descriptor.</td></tr>
                <tr><td><code>bytes</code></td><td><code>bytes</code></td><td>The overwrite bytes; empty removes the patch. A <code>PatchEntry</code> has <code>len</code>, an <code>int</code>, in their place.</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      </DocSection>

      <DocSection id="transform" title="Transform types" caption="Transform · TransformOp · Transforms">
        <p>
          For the <A href="/bindings/python/api#transforms"><code>dev.transform</code></A> calls. What each
          pair of controls does is on <A href="/library/transform#pairs">Transform</A>.
        </p>
        <div id="transforms">
          <pre class="api-signature">{`Transform.remap(source, dest, level=0, amount=None, factor=None) -> Transform
Transform.copy(source, dest, level=0, amount=None, factor=None)  -> Transform
Transform.swap(a, b, amount=None, factor=None)                   -> Transform
Transform(op, source, dest, level=0, amount=None)`}</pre>
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Field</th><th>Type</th><th>Meaning</th></tr></thead>
              <tbody>
                <tr><td><code>op</code></td><td><code>TransformOp</code></td><td><code>REMAP</code> 0, <code>SWAP</code> 1, <code>COPY</code> 2.</td></tr>
                <tr><td><code>source</code></td><td><A href="/bindings/python/types#locktarget"><code>LockTarget</code></A></td><td>The control the transform reads.</td></tr>
                <tr><td><code>dest</code></td><td><A href="/bindings/python/types#locktarget"><code>LockTarget</code></A></td><td>The control it gives that to.</td></tr>
                <tr><td><code>level</code></td><td><code>int</code></td><td>For a switch as <code>dest</code>: how far a value goes, or how many counts a mouse axis moves for each press. Its sign picks the side of 0. <code>0</code> for any other pair.</td></tr>
                <tr><td><code>amount</code></td><td><code>int | None</code></td><td>What a switch as <code>source</code> gives a value or a mouse axis; there's no default for one. For any other source, a factor in 65536ths, where <code>None</code> is ×1.</td></tr>
              </tbody>
            </table>
          </div>
          <p>
            <code>factor</code> is the amount as a <code>float</code>, for a source that isn't a switch:{' '}
            <code>0.5</code> halves, <code>-1</code> reverses. A level or amount the pair needs and lacks,
            or has and doesn't use, raises <A href="/bindings/python/types#subclasses"><code>TransformValueError</code></A>.
          </p>
          <div class="api-response-label">EXAMPLE</div>
          <pre><code class="language-python">{`from medius import PadAxis, PadButton, PadMotor, Transform

dev.transform(Transform.copy(PadAxis.RIGHT_TRIGGER, PadMotor.LOW, factor=0.5))
dev.transform(Transform.remap(PadAxis.LEFT_X, PadButton.DPAD_LEFT, level=-16000))
dev.transform(Transform.remap(PadButton.DPAD_UP, PadAxis.LEFT_Y, amount=-32768))   # full tilt up

for t in dev.query_transforms().entries:
    print(t.op.name, t.source, t.dest, t.level, t.amount)`}</code></pre>
          <p><code>Transforms</code> carries <code>table_full</code> (bool) and <code>entries</code> (a list of <code>Transform</code>, up to 32).</p>
        </div>
      </DocSection>

      <DocSection id="errors" title="Errors" caption="MediusError, its subclasses, and the Status codes">
        <p>
          Every <span class="api-badge api-badge--responded">Blocks</span> call (and any that fails
          on the wire) raises a <code>MediusError</code> or a subclass; catch the base class for
          all of them. Canonical mapping: <A href="/library/types/errors">Library errors</A>.
        </p>

        <Anchor id="mediuserror" label="MediusError (Exception)">
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Attribute</th><th>Type</th><th>Meaning</th></tr></thead>
              <tbody>
                <tr><td><code>status</code></td><td><A href="/bindings/python/types#status"><code>Status</code></A></td><td>the failure code</td></tr>
                <tr><td><code>message</code></td><td><code>str</code></td><td>the last error text</td></tr>
                <tr><td><code>proto_ver</code></td><td><code>int</code></td><td>offending version byte (bad-proto-version only)</td></tr>
              </tbody>
            </table>
          </div>
          <pre><code class="language-python">{`from medius import Device, MediusError, NotFoundError

try:
    dev = Device.find()
except NotFoundError:
    ...                      # no box plugged in
except MediusError as e:     # any other failure
    print(e.status, e.message)`}</code></pre>
        </Anchor>

        <Anchor id="subclasses" label="Subclass per Status">
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Exception</th><th>Raised on</th></tr></thead>
              <tbody>
                <tr><td><code>IoError</code></td><td><code>ERR_IO</code></td></tr>
                <tr><td><code>NotFoundError</code></td><td><code>ERR_NOT_FOUND</code></td></tr>
                <tr><td><code>NoReplyError</code></td><td><code>ERR_NO_REPLY</code></td></tr>
                <tr><td><code>BadProtoVerError</code></td><td><code>ERR_BAD_PROTO_VER</code></td></tr>
                <tr><td><code>QueryTimeoutError</code></td><td><code>ERR_QUERY_TIMEOUT</code></td></tr>
                <tr><td><code>DisconnectedError</code></td><td><code>ERR_DISCONNECTED</code></td></tr>
                <tr><td><code>FrameTooLongError</code></td><td><code>ERR_FRAME_TOO_LONG</code></td></tr>
                <tr><td><A href="/bindings/python/types#updateerror"><code>UpdateError</code></A></td><td><code>ERR_UPDATE</code></td></tr>
                <tr><td><code>InvalidArgError</code></td><td><code>ERR_INVALID_ARG</code></td></tr>
                <tr><td><code>PanicError</code></td><td><code>ERR_PANIC</code></td></tr>
                <tr><td><code>CatchTableFullError</code></td><td><code>ERR_CATCH_TABLE_FULL</code></td></tr>
                <tr><td><code>EmptySubscriptionError</code></td><td><code>ERR_EMPTY_SUBSCRIPTION</code></td></tr>
                <tr><td><code>CaptureNotApplicableError</code></td><td><code>ERR_CAPTURE_NOT_APPLICABLE</code></td></tr>
                <tr><td><code>NotAnInputFilterError</code></td><td><code>ERR_NOT_AN_INPUT_FILTER</code></td></tr>
                <tr><td><code>WildcardNotInputError</code></td><td><code>ERR_WILDCARD_NOT_INPUT</code></td></tr>
                <tr><td><code>HalfEdgeInputFilterError</code></td><td><code>ERR_HALF_EDGE_INPUT_FILTER</code></td></tr>
                <tr><td><code>ReservedIdError</code></td><td><code>ERR_RESERVED_ID</code></td></tr>
                <tr><td><code>RelativeDirectionError</code></td><td><code>ERR_RELATIVE_DIRECTION</code></td></tr>
                <tr><td><code>LockScaleRangeError</code></td><td><code>ERR_LOCK_SCALE_RANGE</code></td></tr>
                <tr><td><code>LockScaleUsageError</code></td><td><code>ERR_LOCK_SCALE_USAGE</code></td></tr>
                <tr><td><code>ImperfectRequiredError</code></td><td><code>ERR_IMPERFECT_REQUIRED</code></td></tr>
                <tr><td><code>RewriteMaskLengthError</code></td><td><code>ERR_REWRITE_MASK_LENGTH</code></td></tr>
                <tr><td><code>RewriteActionClassError</code></td><td><code>ERR_REWRITE_ACTION_CLASS</code></td></tr>
                <tr><td><code>RewritePayloadTooLargeError</code></td><td><code>ERR_REWRITE_PAYLOAD_TOO_LARGE</code></td></tr>
                <tr><td><code>RewriteTableFullError</code></td><td><code>ERR_REWRITE_TABLE_FULL</code></td></tr>
                <tr><td><code>TransformOpFieldsError</code></td><td><code>ERR_TRANSFORM_OP_FIELDS</code></td></tr>
                <tr><td><code>TransformTableFullError</code></td><td><code>ERR_TRANSFORM_TABLE_FULL</code></td></tr>
                <tr><td><code>RawDirectionError</code></td><td><code>ERR_RAW_DIRECTION</code></td></tr>
                <tr><td><code>ClipFrameCountError</code></td><td><code>ERR_CLIP_FRAME_COUNT</code></td></tr>
                <tr><td><code>ClipFrameTooLongError</code></td><td><code>ERR_CLIP_FRAME_TOO_LONG</code></td></tr>
                <tr><td><code>TransferDataError</code></td><td><code>ERR_TRANSFER_DATA</code></td></tr>
                <tr><td><code>ClipPacketTriggerError</code></td><td><code>ERR_CLIP_PACKET_TRIGGER</code></td></tr>
                <tr><td><code>RewriteMatchTooLongError</code></td><td><code>ERR_REWRITE_MATCH_TOO_LONG</code></td></tr>
                <tr><td><code>RewritePoolFullError</code></td><td><code>ERR_REWRITE_POOL_FULL</code></td></tr>
                <tr><td><code>TransferTimeoutRangeError</code></td><td><code>ERR_TRANSFER_TIMEOUT_RANGE</code></td></tr>
                <tr><td><code>TransferReplyIncompleteError</code></td><td><code>ERR_TRANSFER_REPLY_INCOMPLETE</code></td></tr>
                <tr><td><code>PortBusyError</code></td><td><code>ERR_PORT_BUSY</code></td></tr>
                <tr><td><code>TransformValueError</code></td><td><code>ERR_TRANSFORM_VALUE</code></td></tr>
                <tr><td><code>LockDirectionError</code></td><td><code>ERR_LOCK_DIRECTION</code></td></tr>
                <tr><td><code>AutolockBlanketError</code></td><td><code>ERR_AUTOLOCK_BLANKET</code></td></tr>
                <tr><td><code>ClipTriggerError</code></td><td><code>ERR_CLIP_TRIGGER</code></td></tr>
              </tbody>
            </table>
          </div>
          <p>
            Those below are argument refusals, raised before a frame reaches the box.
          </p>
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Refusal</th><th>Raised on</th></tr></thead>
              <tbody>
                <tr><td><code>InvalidArgError</code></td><td>an <A href="/bindings/python/types#output-values">output value</A> of the wrong kind or out of its target's range; a keyboard light in <code>press</code>, <code>force_release</code> or <code>inject</code>, or as a <code>Usage</code> in <code>soft_release</code>; a keyboard light, pad light or finger axis in <code>lock</code> or <code>scale</code>; a <code>Usage</code> no device has in a transform or clip trigger</td></tr>
                <tr><td><code>CatchTableFullError</code></td><td>this process's subscriptions together need more than the box's 32 entries</td></tr>
                <tr><td><code>EmptySubscriptionError</code></td><td>a subscription with no filters, which would never yield an event</td></tr>
                <tr><td><code>CaptureNotApplicableError</code></td><td>a <A href="/bindings/python/types#capture"><code>Capture</code></A> on an input class, which carries no packet</td></tr>
                <tr><td><code>NotAnInputFilterError</code></td><td>a traffic class, <code>PAD_OUTPUT</code> or <code>KEY_LIGHT</code> passed to <code>input_events</code>, which cannot decode one</td></tr>
                <tr><td><code>WildcardNotInputError</code></td><td><code>CatchFilter.everything()</code> passed to <code>input_events</code>; it covers traffic too</td></tr>
                <tr><td><code>HalfEdgeInputFilterError</code></td><td>an input filter narrowed to one edge of a usage or one sign of an axis; it must cover both</td></tr>
                <tr><td><code>ReservedIdError</code></td><td>an exact id equal to the blanket sentinel, which would address the whole class instead</td></tr>
                <tr><td><code>RelativeDirectionError</code></td><td><code>Direction.WITH</code> or <code>AGAINST</code> where only a fixed sign or edge can be addressed; they resolve against the <A href="/native/commands/lock#bearing">bearing</A> at emit time, after the call. A usage or a haptic actuator has no bearing</td></tr>
                <tr><td><code>LockScaleRangeError</code></td><td>a lock scale outside <code>LOCK_SCALE_MIN</code> to <code>LOCK_SCALE_MAX</code></td></tr>
                <tr><td><code>LockScaleUsageError</code></td><td>a negative (reversing) lock scale on a usage, trigger, motor or haptic actuator, which has nothing to reverse</td></tr>
                <tr><td><code>ImperfectRequiredError</code></td><td><code>set_rewrite</code> or <code>apply_patch</code> with the imperfect-clone opt-in off</td></tr>
                <tr><td><code>RewriteMaskLengthError</code></td><td>a rewrite rule whose <code>match</code> and <code>mask</code> are different lengths</td></tr>
                <tr><td><code>RewriteActionClassError</code></td><td>a rewrite action that its rule's class does not accept</td></tr>
                <tr><td><code>RewritePayloadTooLargeError</code></td><td>a rewrite payload larger than the head the box holds for its class</td></tr>
                <tr><td><code>TransformOpFieldsError</code></td><td>a transform with one control as both ends, a swap of two <A href="/library/transform#kinds">kinds</A>, or a control a transform can't take</td></tr>
                <tr><td><code>RewriteTableFullError</code></td><td>a rewrite rule past the table's capacity</td></tr>
                <tr><td><code>TransformTableFullError</code></td><td>a transform past the table's capacity</td></tr>
                <tr><td><code>RawDirectionError</code></td><td>a raw injection direction other than <code>Direction.IN</code> or <code>Direction.OUT</code></td></tr>
                <tr><td><code>ClipFrameCountError</code></td><td>a clip frame with more than <A href="/bindings/python/types#clip-constants"><code>CLIP_EDGES_MAX</code></A> edges, <code>CLIP_RAW_MAX</code> raw reports, <code>CLIP_MOVES_MAX</code> moves, or <code>CLIP_OUTPUTS_MAX</code> outputs</td></tr>
                <tr><td><code>ClipFrameTooLongError</code></td><td>a clip frame that encodes to more than <code>CLIP_ENTRY_MAX</code> bytes</td></tr>
                <tr><td><code>TransferDataError</code></td><td>a control transfer, or a clip's, whose data is not what its setup packet announces: <code>length</code> bytes for an OUT request, none for an IN one</td></tr>
                <tr><td><code>ClipPacketTriggerError</code></td><td>a <A href="/bindings/python/types#clippackettrigger"><code>ClipPacketTrigger</code></A> the box would refuse; the message says why</td></tr>
                <tr><td><code>RewriteMatchTooLongError</code></td><td>a rewrite rule with more than 16 match bytes</td></tr>
                <tr><td><code>RewritePoolFullError</code></td><td>a rewrite payload larger than the room the held rules leave in the box's 2048-byte payload pool; an overwrite counts the bytes it replaces as free</td></tr>
                <tr><td><code>TransferTimeoutRangeError</code></td><td>a <code>timeout_ms</code> outside 1-65535 passed to <code>dev.transfer</code> (a negative one, or one past 32 bits, raises <code>ValueError</code> first)</td></tr>
                <tr><td><code>TransformValueError</code></td><td>a <A href="/bindings/python/types#transform"><code>Transform</code></A> with a level or an amount its pair needs and lacks, or has and doesn't use</td></tr>
                <tr><td><code>LockDirectionError</code></td><td><code>Direction.NEGATIVE</code> on a trigger, motor or haptic actuator, which has no negative side</td></tr>
                <tr><td><code>AutolockBlanketError</code></td><td><code>Blanket.PAD_MOTORS</code> passed to <code>set_autolock</code></td></tr>
                <tr><td><code>ClipTriggerError</code></td><td>a <A href="/bindings/python/types#cliptrigger"><code>ClipTrigger</code></A> with a level its source needs and lacks, or has and doesn't use; an edge other than <code>PRESS</code> on a mouse axis; <code>BOTH</code> on anything but a usage; <code>consume</code> on a bus event; <code>once_per_run</code> on anything but a mouse axis</td></tr>
              </tbody>
            </table>
          </div>
          <div class="callout callout--info">
            <p>
              <code>DisconnectedError</code> ends a <A href="/bindings/python/streams">stream</A>{' '}
              iteration instead of propagating. <code>OK</code> and{' '}
              <code>ERR_UNKNOWN</code> have no subclass; <code>ERR_UNKNOWN</code> raises
              the base <code>MediusError</code>.
            </p>
          </div>
        </Anchor>

        <Anchor id="updateerror" label="UpdateError (MediusError)">
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Attribute</th><th>Type</th><th>Meaning</th></tr></thead>
              <tbody>
                <tr><td><code>op</code></td><td><code>int | None</code></td><td>the refused op: 0 begin, 1 data, 2 end, 3 abort, 4 activate; 0 after a confirm that timed out</td></tr>
                <tr><td><code>update_status</code></td><td><code>int | None</code></td><td>the box's <A href="/native/commands/update#resp">update status</A> for it, such as <code>0x1B</code> for a chip on probation</td></tr>
                <tr><td><code>arg</code></td><td><code>int | None</code></td><td>the status argument</td></tr>
              </tbody>
            </table>
          </div>
          <p>All three are <code>None</code> when the library raised it without a detail from the box.</p>
        </Anchor>

        <Anchor id="status" label="Status">
          <div class="table-scroll">
            <table class="api-params">
              <thead><tr><th>Member</th><th>Value</th><th>Member</th><th>Value</th></tr></thead>
              <tbody>
                <tr><td><code>OK</code></td><td><code>0</code></td><td><code>ERR_DISCONNECTED</code></td><td><code>6</code></td></tr>
                <tr><td><code>ERR_IO</code></td><td><code>1</code></td><td><code>ERR_FRAME_TOO_LONG</code></td><td><code>7</code></td></tr>
                <tr><td><code>ERR_NOT_FOUND</code></td><td><code>2</code></td><td><code>ERR_UPDATE</code></td><td><code>8</code></td></tr>
                <tr><td><code>ERR_NO_REPLY</code></td><td><code>3</code></td><td><code>ERR_INVALID_ARG</code></td><td><code>9</code></td></tr>
                <tr><td><code>ERR_BAD_PROTO_VER</code></td><td><code>4</code></td><td><code>ERR_PANIC</code></td><td><code>10</code></td></tr>
                <tr><td><code>ERR_QUERY_TIMEOUT</code></td><td><code>5</code></td><td><code>ERR_UNKNOWN</code></td><td><code>11</code></td></tr>
                <tr><td><code>ERR_CATCH_TABLE_FULL</code></td><td><code>12</code></td><td><code>ERR_WILDCARD_NOT_INPUT</code></td><td><code>16</code></td></tr>
                <tr><td><code>ERR_EMPTY_SUBSCRIPTION</code></td><td><code>13</code></td><td><code>ERR_HALF_EDGE_INPUT_FILTER</code></td><td><code>17</code></td></tr>
                <tr><td><code>ERR_CAPTURE_NOT_APPLICABLE</code></td><td><code>14</code></td><td><code>ERR_RESERVED_ID</code></td><td><code>18</code></td></tr>
                <tr><td><code>ERR_NOT_AN_INPUT_FILTER</code></td><td><code>15</code></td><td><code>ERR_RELATIVE_DIRECTION</code></td><td><code>19</code></td></tr>
                <tr><td><code>ERR_LOCK_SCALE_RANGE</code></td><td><code>20</code></td><td><code>ERR_TRANSFORM_OP_FIELDS</code></td><td><code>27</code></td></tr>
                <tr><td><code>ERR_LOCK_SCALE_USAGE</code></td><td><code>21</code></td><td><code>ERR_TRANSFORM_TABLE_FULL</code></td><td><code>28</code></td></tr>
                <tr><td><code>ERR_IMPERFECT_REQUIRED</code></td><td><code>22</code></td><td><code>ERR_RAW_DIRECTION</code></td><td><code>29</code></td></tr>
                <tr><td><code>ERR_REWRITE_MASK_LENGTH</code></td><td><code>23</code></td><td><code>ERR_CLIP_FRAME_COUNT</code></td><td><code>30</code></td></tr>
                <tr><td><code>ERR_REWRITE_ACTION_CLASS</code></td><td><code>24</code></td><td><code>ERR_CLIP_FRAME_TOO_LONG</code></td><td><code>31</code></td></tr>
                <tr><td><code>ERR_REWRITE_PAYLOAD_TOO_LARGE</code></td><td><code>25</code></td><td><code>ERR_TRANSFER_DATA</code></td><td><code>32</code></td></tr>
                <tr><td><code>ERR_REWRITE_TABLE_FULL</code></td><td><code>26</code></td><td><code>ERR_CLIP_PACKET_TRIGGER</code></td><td><code>33</code></td></tr>
                <tr><td><code>ERR_REWRITE_MATCH_TOO_LONG</code></td><td><code>34</code></td><td><code>ERR_REWRITE_POOL_FULL</code></td><td><code>35</code></td></tr>
                <tr><td><code>ERR_TRANSFER_TIMEOUT_RANGE</code></td><td><code>36</code></td><td><code>ERR_TRANSFER_REPLY_INCOMPLETE</code></td><td><code>37</code></td></tr>
                <tr><td><code>ERR_PORT_BUSY</code></td><td><code>38</code></td><td><code>ERR_TRANSFORM_VALUE</code></td><td><code>39</code></td></tr>
                <tr><td><code>ERR_LOCK_DIRECTION</code></td><td><code>40</code></td><td><code>ERR_AUTOLOCK_BLANKET</code></td><td><code>41</code></td></tr>
                <tr><td><code>ERR_CLIP_TRIGGER</code></td><td><code>42</code></td><td></td><td></td></tr>
              </tbody>
            </table>
          </div>
        </Anchor>
      </DocSection>
    </>
  );
};

export default Types;
