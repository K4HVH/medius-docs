import type { Component } from 'solid-js';
import { A } from '@solidjs/router';
import { PageHeader } from '../../../shell/PageHeader';
import { DocSection } from '../../../shell/DocSection';

const Usage: Component = () => {
  return (
    <>
      <PageHeader>
        <p>
          <A href="/native/commands/inject#inject"><code>INJECT</code></A>,{' '}
          <A href="/native/commands/lock#lock"><code>LOCK</code></A>,{' '}
          <A href="/native/commands/catch#catch"><code>CATCH</code></A>,{' '}
          <A href="/native/commands/transform#transform"><code>TRANSFORM</code></A> and{' '}
          <A href="/native/commands/output#output"><code>OUTPUT</code></A> name a control by its{' '}
          <code>class</code> and an <code>id</code>:
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Control</th><th><code>class</code></th><th><code>id</code> is</th></tr>
            </thead>
            <tbody>
              <tr><td>mouse button</td><td><code>0</code></td><td>a <A href="/native/commands/usage#buttons">button id</A></td></tr>
              <tr><td>key</td><td><code>1</code></td><td>a <A href="/native/commands/usage#keycodes">HID keyboard usage</A></td></tr>
              <tr><td>media key</td><td><code>2</code></td><td>a 16-bit <A href="/native/commands/usage#consumer">Consumer usage</A></td></tr>
              <tr><td>cursor, wheel, pan</td><td><code>3</code></td><td>0=X 1=Y 2=wheel 3=pan</td></tr>
              <tr><td>pad button</td><td><code>12</code></td><td>a <A href="/native/commands/usage#pad-buttons">pad button id</A></td></tr>
              <tr><td>stick, trigger</td><td><code>13</code></td><td>a <A href="/native/commands/usage#pad-axes">pad axis id</A></td></tr>
              <tr><td>gyro, accelerometer</td><td><code>14</code></td><td>a <A href="/native/commands/usage#pad-motion">pad motion id</A></td></tr>
              <tr><td>finger on a touchpad</td><td><code>15</code></td><td>a <A href="/native/commands/usage#pad-touch">pad finger id</A></td></tr>
              <tr><td>motor, haptic actuator, trigger effect, pad light</td><td><code>16</code></td><td>a <A href="/native/commands/usage#pad-outputs">pad output id</A></td></tr>
              <tr><td>keyboard light</td><td><code>17</code></td><td>a <A href="/native/commands/usage#key-lights">HID LED usage</A></td></tr>
            </tbody>
          </table>
        </div>
      </PageHeader>

      <DocSection id="buttons" title="Button ids" caption="Mouse buttons (class = button)">
        <p>
          A semantic id, bound to the mouse's buttons at clone time and shared by{' '}
          <A href="/native/commands/inject#button"><code>INJECT</code></A> and{' '}
          <A href="/native/commands/lock#lock"><code>LOCK</code></A>. The first five are named.
          Each further declared button gets a numeric id, up to{' '}
          <A href="/native/commands/requests#caps"><code>CAPS</code></A> <code>n_buttons</code>.
          An id past that count is a no-op, so read <code>n_buttons</code> first.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Button</th><th><code>id</code></th></tr></thead>
            <tbody>
              <tr><td>Left</td><td><code>0</code></td></tr>
              <tr><td>Right</td><td><code>1</code></td></tr>
              <tr><td>Middle</td><td><code>2</code></td></tr>
              <tr><td>Side1 (first thumb)</td><td><code>3</code></td></tr>
              <tr><td>Side2 (second thumb)</td><td><code>4</code></td></tr>
              <tr><td>further declared buttons</td><td><code>5 .. n_buttons - 1</code></td></tr>
            </tbody>
          </table>
        </div>
        <p>
          The Rust library names the five as{' '}
          <A href="/library/types/structs#button"><code>Button</code></A> constants
          (<code>Button::LEFT</code> to <code>Button::SIDE2</code>) and takes further ids up to the
          declared count.
        </p>
      </DocSection>

      <DocSection id="keycodes" title="HID keyboard usages" caption="Keys and modifiers (class = key)">
        <p>
          A HID Keyboard/Keypad usage from the{' '}
          <a href="https://www.usb.org/sites/default/files/hut1_5.pdf" target="_blank" rel="noreferrer">USB HID Usage Tables</a>{' '}
          (page 0x07). <code>0xE0</code>-<code>0xE7</code> are modifiers and fold into the
          modifier byte. Any other usage fills a keycode slot. Common ones:
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Key</th><th>Usage</th></tr></thead>
            <tbody>
              <tr><td><code>A</code> .. <code>Z</code></td><td><code>0x04</code> .. <code>0x1D</code></td></tr>
              <tr><td><code>1</code> .. <code>9</code></td><td><code>0x1E</code> .. <code>0x26</code></td></tr>
              <tr><td><code>0</code></td><td><code>0x27</code></td></tr>
              <tr><td>Enter / Escape / Backspace / Tab</td><td><code>0x28</code> / <code>0x29</code> / <code>0x2A</code> / <code>0x2B</code></td></tr>
              <tr><td>Space</td><td><code>0x2C</code></td></tr>
              <tr><td>Caps Lock</td><td><code>0x39</code></td></tr>
              <tr><td><code>F1</code> .. <code>F12</code></td><td><code>0x3A</code> .. <code>0x45</code></td></tr>
              <tr><td>Insert / Home / Page Up</td><td><code>0x49</code> / <code>0x4A</code> / <code>0x4B</code></td></tr>
              <tr><td>Delete / End / Page Down</td><td><code>0x4C</code> / <code>0x4D</code> / <code>0x4E</code></td></tr>
              <tr><td>Right / Left / Down / Up</td><td><code>0x4F</code> / <code>0x50</code> / <code>0x51</code> / <code>0x52</code></td></tr>
            </tbody>
          </table>
        </div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Modifier</th><th>Usage</th></tr></thead>
            <tbody>
              <tr><td>Left Ctrl / Shift / Alt / GUI</td><td><code>0xE0</code> / <code>0xE1</code> / <code>0xE2</code> / <code>0xE3</code></td></tr>
              <tr><td>Right Ctrl / Shift / Alt / GUI</td><td><code>0xE4</code> / <code>0xE5</code> / <code>0xE6</code> / <code>0xE7</code></td></tr>
            </tbody>
          </table>
        </div>
        <p>
          The Rust library exposes these as named{' '}
          <A href="/library/types/structs#key"><code>Key</code></A> constants
          (<code>Key::A</code>, <code>Key::LEFT_SHIFT</code>, ...).
        </p>
      </DocSection>

      <DocSection id="consumer" title="Consumer usages" caption="Media keys (class = media)">
        <p>
          A 16-bit usage from the Consumer page (0x0C) of the{' '}
          <a href="https://www.usb.org/sites/default/files/hut1_5.pdf" target="_blank" rel="noreferrer">USB HID Usage Tables</a>.
          Available only on a board with a Consumer collection (the{' '}
          <A href="/native/commands/requests#caps"><code>CAPS</code></A> <code>CONSUMER</code>{' '}
          flag). Common transport controls:
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Media key</th><th>Usage</th></tr></thead>
            <tbody>
              <tr><td>Play / Pause toggle</td><td><code>0x00CD</code></td></tr>
              <tr><td>Play</td><td><code>0x00B0</code></td></tr>
              <tr><td>Pause</td><td><code>0x00B1</code></td></tr>
              <tr><td>Stop</td><td><code>0x00B7</code></td></tr>
              <tr><td>Next track</td><td><code>0x00B5</code></td></tr>
              <tr><td>Previous track</td><td><code>0x00B6</code></td></tr>
              <tr><td>Mute</td><td><code>0x00E2</code></td></tr>
              <tr><td>Volume up</td><td><code>0x00E9</code></td></tr>
              <tr><td>Volume down</td><td><code>0x00EA</code></td></tr>
            </tbody>
          </table>
        </div>
        <p>
          The Rust library exposes these as named{' '}
          <A href="/library/types/structs#media-key"><code>MediaKey</code></A> constants
          (<code>MediaKey::VOLUME_UP</code>, ...).
        </p>
      </DocSection>

      <DocSection id="pad-buttons" title="Pad button ids" caption="Game pad buttons (class = 12, PAD_BTN)">
        <p>
          The numbers are SDL3's, the same for every kind of pad.{' '}
          <A href="/native/commands/requests#caps"><code>CAPS</code></A> <code>pad_buttons</code> has
          one bit for each id the pad has.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th><code>id</code></th><th>Name</th><th>On the pad</th></tr></thead>
            <tbody>
              <tr><td><code>0</code></td><td><code>SOUTH</code></td><td>lower face button: A on Xbox, cross on PlayStation</td></tr>
              <tr><td><code>1</code></td><td><code>EAST</code></td><td>right face button: B, circle</td></tr>
              <tr><td><code>2</code></td><td><code>WEST</code></td><td>left face button: X, square</td></tr>
              <tr><td><code>3</code></td><td><code>NORTH</code></td><td>upper face button: Y, triangle</td></tr>
              <tr><td><code>4</code></td><td><code>BACK</code></td><td>View on Xbox, Create on DualSense, minus on Switch</td></tr>
              <tr><td><code>5</code></td><td><code>GUIDE</code></td><td>the Xbox, PS, Home or Steam button</td></tr>
              <tr><td><code>6</code></td><td><code>START</code></td><td>Menu on Xbox, Options on PlayStation, plus on Switch</td></tr>
              <tr><td><code class="nw">7 / 8</code></td><td><code>LEFT_STICK</code> / <code>RIGHT_STICK</code></td><td>stick pressed in</td></tr>
              <tr><td><code class="nw">9 / 10</code></td><td><code>LEFT_SHOULDER</code> / <code>RIGHT_SHOULDER</code></td><td>LB and RB, L1 and R1, L and R</td></tr>
              <tr><td><code class="nw">11 / 12</code></td><td><code>DPAD_UP</code> / <code>DPAD_DOWN</code></td><td>D-pad</td></tr>
              <tr><td><code class="nw">13 / 14</code></td><td><code>DPAD_LEFT</code> / <code>DPAD_RIGHT</code></td><td>D-pad</td></tr>
              <tr><td><code>15</code></td><td><code>MISC1</code></td><td>Share on Xbox Series, mute on DualSense, Capture on Switch</td></tr>
              <tr><td><code class="nw">16 / 17</code></td><td><code>RIGHT_PADDLE1</code> / <code>LEFT_PADDLE1</code></td><td>back buttons, first pair</td></tr>
              <tr><td><code class="nw">18 / 19</code></td><td><code>RIGHT_PADDLE2</code> / <code>LEFT_PADDLE2</code></td><td>back buttons, second pair</td></tr>
              <tr><td><code>20</code></td><td><code>TOUCHPAD</code></td><td>touchpad pressed in</td></tr>
              <tr><td><code class="nw">21 .. 25</code></td><td><code>MISC2</code> .. <code>MISC6</code></td><td>further buttons</td></tr>
              <tr><td><code class="nw">32 .. 63</code></td><td>button 1 .. button 32</td><td>a generic pad's buttons in the order it lists them; it doesn't say which one is A</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="pad-axes" title="Pad axis ids" caption="Sticks and triggers (class = 13, PAD_AXIS)">
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th><code>id</code></th><th>Name</th><th>Range</th></tr></thead>
            <tbody>
              <tr><td><code>0</code></td><td><code>LEFTX</code></td><td><code>-32768</code> to <code>32767</code>, <span class="nw">+ = right</span></td></tr>
              <tr><td><code>1</code></td><td><code>LEFTY</code></td><td><code>-32768</code> to <code>32767</code>, <span class="nw">+ = down</span></td></tr>
              <tr><td><code>2</code></td><td><code>RIGHTX</code></td><td>as <code>LEFTX</code></td></tr>
              <tr><td><code>3</code></td><td><code>RIGHTY</code></td><td>as <code>LEFTY</code></td></tr>
              <tr><td><code>4</code></td><td><code>LEFT_TRIGGER</code></td><td><code>0</code> (at rest) to <code>65535</code></td></tr>
              <tr><td><code>5</code></td><td><code>RIGHT_TRIGGER</code></td><td>as <code>LEFT_TRIGGER</code></td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="pad-motion" title="Pad motion ids" caption="Gyro and accelerometer (class = 14, PAD_MOTION)">
        <p>
          Axes and signs are SDL3's, seen from the player with the pad held level.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th><code>id</code></th><th>Name</th><th>Unit</th><th>Positive</th></tr></thead>
            <tbody>
              <tr><td><code>0</code></td><td><code>GYRO_X</code>, pitch</td><td>thousandths of a degree a second</td><td>the far edge rises</td></tr>
              <tr><td><code>1</code></td><td><code>GYRO_Y</code>, yaw</td><td>as <code>GYRO_X</code></td><td>the pad turns left</td></tr>
              <tr><td><code>2</code></td><td><code>GYRO_Z</code>, roll</td><td>as <code>GYRO_X</code></td><td>the right side rises</td></tr>
              <tr><td><code>3</code></td><td><code>ACCEL_X</code></td><td>millionths of g</td><td>right. Reads <code>1000000</code> with the right side straight up.</td></tr>
              <tr><td><code>4</code></td><td><code>ACCEL_Y</code></td><td>as <code>ACCEL_X</code></td><td>up. Reads <code>1000000</code> lying flat.</td></tr>
              <tr><td><code>5</code></td><td><code>ACCEL_Z</code></td><td>as <code>ACCEL_X</code></td><td>towards the player. Reads <code>1000000</code> with the near edge straight up.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="pad-touch" title="Pad finger ids" caption="Fingers on the touchpad (class = 15, PAD_TOUCH)">
        <p>
          <A href="/native/commands/move#finger"><code>MOVE</code></A> and{' '}
          <A href="/native/commands/catch#pad-event"><code>PAD_EVENT</code></A> give a finger's
          position as X and Y, each <code>0</code> to <code>65535</code> across the touchpad,
          + = right and down.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th><code>id</code></th><th>Name</th><th>Value</th><th>On a Steam Controller</th></tr></thead>
            <tbody>
              <tr><td><code>0</code></td><td><code>FIRST</code></td><td>the first finger's contact, down or up</td><td>left trackpad</td></tr>
              <tr><td><code>1</code></td><td><code>SECOND</code></td><td>the second finger's contact</td><td>right trackpad</td></tr>
              <tr><td><code class="nw">2 / 3</code></td><td><code>FIRST_X</code> / <code>FIRST_Y</code></td><td>the first finger's offset from the touchpad's centre, <code>-32768</code> to <code>32767</code>, + = right or down; <code>0</code> while it's up</td><td>left trackpad</td></tr>
              <tr><td><code class="nw">4 / 5</code></td><td><code>SECOND_X</code> / <code>SECOND_Y</code></td><td>as <code>FIRST_X</code> / <code>FIRST_Y</code>, for the second finger</td><td>right trackpad</td></tr>
            </tbody>
          </table>
        </div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Command</th><th>Ids <code class="nw">2-5</code></th></tr></thead>
            <tbody>
              <tr><td><A href="/native/commands/transform#kinds"><code>TRANSFORM</code></A>, <A href="/native/commands/clip#trigger">clip triggers</A></td><td>accepted</td></tr>
              <tr><td><A href="/native/commands/catch#catch"><code>CATCH</code></A></td><td>accepted, but no event matches one</td></tr>
              <tr><td>every other command</td><td>refused</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="pad-outputs" title="Pad output ids" caption="Motors, haptics, trigger effects and lights (class = 16, PAD_OUT)">
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th><code>id</code></th><th>Name</th><th>Value</th></tr></thead>
            <tbody>
              <tr><td><code>0</code></td><td><code>MOTOR_LOW</code>, the heavy motor, on the left in Xbox and Sony pads</td><td><code>0</code> to <code>65535</code> (full strength)</td></tr>
              <tr><td><code>1</code></td><td><code>MOTOR_HIGH</code>, the light motor, on the right in them</td><td>as <code>MOTOR_LOW</code></td></tr>
              <tr><td><code class="nw">2 / 3</code></td><td><code>MOTOR_LEFT_TRIGGER</code> / <code>MOTOR_RIGHT_TRIGGER</code>, the motors in an Xbox pad's triggers</td><td>as <code>MOTOR_LOW</code></td></tr>
              <tr><td><code class="nw">4 / 5</code></td><td><code>HAPTIC_LEFT</code> / <code>HAPTIC_RIGHT</code></td><td>the audio samples that drive the actuator</td></tr>
              <tr><td><code class="nw">6 / 7</code></td><td><code>EFFECT_LEFT</code> / <code>EFFECT_RIGHT</code></td><td>the <A href="/native/commands/catch#trigger-effects">trigger effect</A> in force</td></tr>
              <tr><td><code>8</code></td><td><code>LIGHT_COLOUR</code></td><td>red, green, blue</td></tr>
              <tr><td><code>9</code></td><td><code>LIGHT_PLAYER</code></td><td>one bit a light, b0 the first</td></tr>
              <tr><td><code>10</code></td><td><code>LIGHT_MUTE</code></td><td><code>0</code> off, <code>1</code> on, <code>2</code> pulsing</td></tr>
              <tr><td><code>11</code></td><td><code>LIGHT_GUIDE</code></td><td>brightness, <code>0</code> = off</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="key-lights" title="Keyboard light ids" caption="Num Lock, Caps Lock and other lights (class = 17, KEY_LIGHT)">
        <p>
          A usage from the LED page (0x08) of the{' '}
          <a href="https://www.usb.org/sites/default/files/hut1_5.pdf" target="_blank" rel="noreferrer">USB HID Usage Tables</a>.{' '}
          <A href="/native/commands/requests#caps"><code>CAPS</code></A> <code>key_lights</code> has a
          bit for each one the keyboard declares in an output report of ≤64 bytes, report ID included.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th><code>id</code></th><th>Name</th></tr></thead>
            <tbody>
              <tr><td><code>1</code></td><td><code>NUM_LOCK</code></td></tr>
              <tr><td><code>2</code></td><td><code>CAPS_LOCK</code></td></tr>
              <tr><td><code>3</code></td><td><code>SCROLL_LOCK</code></td></tr>
              <tr><td><code>4</code></td><td><code>COMPOSE</code></td></tr>
              <tr><td><code>5</code></td><td><code>KANA</code></td></tr>
              <tr><td><code class="nw">6-63</code></td><td>any other LED usage the keyboard declares</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>
    </>
  );
};

export default Usage;
