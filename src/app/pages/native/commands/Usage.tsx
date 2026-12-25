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
              <tr><td>controller button</td><td><code>12</code></td><td>a <A href="/native/commands/usage#pad-buttons">controller button id</A></td></tr>
              <tr><td>stick, trigger</td><td><code>13</code></td><td>a <A href="/native/commands/usage#pad-axes">stick or trigger id</A></td></tr>
              <tr><td>gyro, accelerometer</td><td><code>14</code></td><td>a <A href="/native/commands/usage#pad-motion">gyro or accelerometer id</A></td></tr>
              <tr><td>finger on a touchpad</td><td><code>15</code></td><td>a <A href="/native/commands/usage#pad-touch">finger id</A></td></tr>
              <tr><td>motor, haptic, trigger effect, controller light</td><td><code>16</code></td><td>a <A href="/native/commands/usage#pad-outputs">controller output id</A></td></tr>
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

      <DocSection id="pad-buttons" title="Controller button ids" caption="Face buttons, D-pad, bumpers and more (class = controller button)">
        <p>
          SDL3's numbers, the same on every kind of controller.{' '}
          <A href="/native/commands/requests#caps"><code>CAPS</code></A> <code>pad_buttons</code> has
          a bit for each one the controller has.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Button</th><th><code>id</code></th><th>On the controller</th></tr></thead>
            <tbody>
              <tr><td><code>SOUTH</code></td><td><code>0</code></td><td>A, cross</td></tr>
              <tr><td><code>EAST</code></td><td><code>1</code></td><td>B, circle</td></tr>
              <tr><td><code>WEST</code></td><td><code>2</code></td><td>X, square</td></tr>
              <tr><td><code>NORTH</code></td><td><code>3</code></td><td>Y, triangle</td></tr>
              <tr><td><code>BACK</code></td><td><code>4</code></td><td>View, Create, minus</td></tr>
              <tr><td><code>GUIDE</code></td><td><code>5</code></td><td>Xbox, PS, Home, Steam</td></tr>
              <tr><td><code>START</code></td><td><code>6</code></td><td>Menu, Options, plus</td></tr>
              <tr><td><code>LEFT_STICK</code> / <code>RIGHT_STICK</code></td><td><code class="nw">7 / 8</code></td><td>stick pressed in</td></tr>
              <tr><td><code>LEFT_SHOULDER</code> / <code>RIGHT_SHOULDER</code></td><td><code class="nw">9 / 10</code></td><td>LB / RB, L1 / R1</td></tr>
              <tr><td><code>DPAD_UP</code> / <code>DPAD_DOWN</code></td><td><code class="nw">11 / 12</code></td><td>D-pad</td></tr>
              <tr><td><code>DPAD_LEFT</code> / <code>DPAD_RIGHT</code></td><td><code class="nw">13 / 14</code></td><td>D-pad</td></tr>
              <tr><td><code>MISC1</code></td><td><code>15</code></td><td>Share, mute, Capture</td></tr>
              <tr><td><code>RIGHT_PADDLE1</code> / <code>LEFT_PADDLE1</code></td><td><code class="nw">16 / 17</code></td><td>first pair of back buttons</td></tr>
              <tr><td><code>RIGHT_PADDLE2</code> / <code>LEFT_PADDLE2</code></td><td><code class="nw">18 / 19</code></td><td>second pair of back buttons</td></tr>
              <tr><td><code>TOUCHPAD</code></td><td><code>20</code></td><td>touchpad pressed in</td></tr>
              <tr><td><code>MISC2</code> .. <code>MISC6</code></td><td><code class="nw">21 .. 25</code></td><td>further buttons</td></tr>
              <tr><td>button 1 .. button 32</td><td><code class="nw">32 .. 63</code></td><td>a generic controller's, in the order it declares them</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          The Rust library names them as{' '}
          <A href="/library/types/enums#pad-button"><code>PadButton</code></A> variants
          (<code>PadButton::South</code>, ...).
        </p>
      </DocSection>

      <DocSection id="pad-axes" title="Stick and trigger ids" caption="Sticks and triggers (class = stick, trigger)">
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Axis</th><th><code>id</code></th><th>Range</th></tr></thead>
            <tbody>
              <tr><td><code>LEFTX</code> / <code>LEFTY</code></td><td><code class="nw">0 / 1</code></td><td><code>-32768</code> to <code>32767</code>, + = right or down</td></tr>
              <tr><td><code>RIGHTX</code> / <code>RIGHTY</code></td><td><code class="nw">2 / 3</code></td><td><code>-32768</code> to <code>32767</code>, + = right or down</td></tr>
              <tr><td><code>LEFT_TRIGGER</code> / <code>RIGHT_TRIGGER</code></td><td><code class="nw">4 / 5</code></td><td><code>0</code> (at rest) to <code>65535</code></td></tr>
            </tbody>
          </table>
        </div>
        <p>
          The Rust library names them as{' '}
          <A href="/library/types/enums#pad-axis"><code>PadAxis</code></A> variants
          (<code>PadAxis::LeftX</code>, ...).
        </p>
      </DocSection>

      <DocSection id="pad-motion" title="Gyro and accelerometer ids" caption="Motion sensor axes (class = gyro, accelerometer)">
        <p>
          SDL3's axes and signs, seen by the user with the controller held level.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Axis</th><th><code>id</code></th><th>Unit</th><th>Positive</th></tr></thead>
            <tbody>
              <tr><td><code>GYRO_X</code>, pitch</td><td><code>0</code></td><td>thousandths of a degree a second</td><td>the far edge rises</td></tr>
              <tr><td><code>GYRO_Y</code>, yaw</td><td><code>1</code></td><td>thousandths of a degree a second</td><td>the controller turns left</td></tr>
              <tr><td><code>GYRO_Z</code>, roll</td><td><code>2</code></td><td>thousandths of a degree a second</td><td>the right side rises</td></tr>
              <tr><td><code>ACCEL_X</code></td><td><code>3</code></td><td>millionths of g</td><td>right</td></tr>
              <tr><td><code>ACCEL_Y</code></td><td><code>4</code></td><td>millionths of g</td><td>up (<code>1000000</code> lying flat)</td></tr>
              <tr><td><code>ACCEL_Z</code></td><td><code>5</code></td><td>millionths of g</td><td>towards the user</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          The Rust library names them as{' '}
          <A href="/library/types/enums#pad-motion"><code>PadMotion</code></A> variants
          (<code>PadMotion::GyroX</code>, ...).
        </p>
      </DocSection>

      <DocSection id="pad-touch" title="Finger ids" caption="Fingers on the touchpad (class = finger)">
        <p>
          On a Steam Controller, the first finger is the left trackpad and the second is the right.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Finger</th><th><code>id</code></th><th>Range</th></tr></thead>
            <tbody>
              <tr><td><code>FIRST</code> / <code>SECOND</code></td><td><code class="nw">0 / 1</code></td><td>down or up</td></tr>
              <tr><td><code>FIRST_X</code> / <code>FIRST_Y</code></td><td><code class="nw">2 / 3</code></td><td><code>-32768</code> to <code>32767</code> from the touchpad's centre, + = right or down</td></tr>
              <tr><td><code>SECOND_X</code> / <code>SECOND_Y</code></td><td><code class="nw">4 / 5</code></td><td><code>-32768</code> to <code>32767</code> from the touchpad's centre, + = right or down</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          The Rust library names them as{' '}
          <A href="/library/types/enums#pad-touch"><code>PadTouch</code></A> and{' '}
          <A href="/library/types/enums#pad-touch-axis"><code>PadTouchAxis</code></A> variants.
        </p>
      </DocSection>

      <DocSection id="pad-outputs" title="Controller output ids" caption="Motors, haptics, trigger effects and lights (class = controller output)">
        <p>
          <A href="/native/commands/transform#pairs"><code>TRANSFORM</code></A> and{' '}
          <A href="/native/commands/clip#trigger">clip triggers</A> read each output as one number.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Output</th><th><code>id</code></th><th>As a number</th></tr></thead>
            <tbody>
              <tr><td><code>MOTOR_LOW</code>, the heavy motor</td><td><code>0</code></td><td>level, <code>0</code> to <code>65535</code></td></tr>
              <tr><td><code>MOTOR_HIGH</code>, the light motor</td><td><code>1</code></td><td>level, <code>0</code> to <code>65535</code></td></tr>
              <tr><td><code>MOTOR_LEFT_TRIGGER</code> / <code>MOTOR_RIGHT_TRIGGER</code></td><td><code class="nw">2 / 3</code></td><td>level, <code>0</code> to <code>65535</code></td></tr>
              <tr><td><code>HAPTIC_LEFT</code> / <code>HAPTIC_RIGHT</code></td><td><code class="nw">4 / 5</code></td><td>loudest audio sample, <code>0</code> to <code>32768</code></td></tr>
              <tr><td><code>EFFECT_LEFT</code> / <code>EFFECT_RIGHT</code>, the trigger effects</td><td><code class="nw">6 / 7</code></td><td>strength, <code>0</code> to <code>8</code></td></tr>
              <tr><td><code>LIGHT_COLOUR</code></td><td><code>8</code></td><td>the brightest of red, green and blue, <code>0</code> to <code>255</code></td></tr>
              <tr><td><code>LIGHT_PLAYER</code></td><td><code>9</code></td><td>one bit a light, <code>b0</code> the first</td></tr>
              <tr><td><code>LIGHT_MUTE</code></td><td><code>10</code></td><td>0=off 1=on 2=pulsing</td></tr>
              <tr><td><code>LIGHT_GUIDE</code></td><td><code>11</code></td><td>brightness, <code>0</code> to <code>255</code></td></tr>
            </tbody>
          </table>
        </div>
        <p>
          The Rust library names them as{' '}
          <A href="/library/types/enums#pad-output"><code>PadOutput</code></A> variants
          (<code>PadOutput::MotorLow</code>, ...).
        </p>
      </DocSection>

      <DocSection id="key-lights" title="Keyboard light ids" caption="Num Lock, Caps Lock and other lights (class = keyboard light)">
        <p>
          A usage from the LED page (0x08) of the{' '}
          <a href="https://www.usb.org/sites/default/files/hut1_5.pdf" target="_blank" rel="noreferrer">USB HID Usage Tables</a>.{' '}
          <A href="/native/commands/requests#caps"><code>CAPS</code></A> <code>key_lights</code> has a
          bit for each one the keyboard has.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Light</th><th>Usage</th></tr></thead>
            <tbody>
              <tr><td>Num Lock</td><td><code>1</code></td></tr>
              <tr><td>Caps Lock</td><td><code>2</code></td></tr>
              <tr><td>Scroll Lock</td><td><code>3</code></td></tr>
              <tr><td>Compose</td><td><code>4</code></td></tr>
              <tr><td>Kana</td><td><code>5</code></td></tr>
              <tr><td>any other the keyboard declares</td><td><code>6 .. 63</code></td></tr>
            </tbody>
          </table>
        </div>
        <p>
          The Rust library names them as{' '}
          <A href="/library/types/enums#key-light"><code>KeyLight</code></A> variants
          (<code>KeyLight::CapsLock</code>, ...).
        </p>
      </DocSection>
    </>
  );
};

export default Usage;
