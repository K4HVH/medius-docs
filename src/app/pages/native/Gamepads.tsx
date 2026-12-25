import type { Component } from 'solid-js';
import { A } from '@solidjs/router';
import { PageHeader } from '../../shell/PageHeader';
import { DocSection } from '../../shell/DocSection';
import { LINKS } from '../../site';

const Gamepads: Component = () => {
  return (
    <>
      <PageHeader>
        <p>
          The box clones a game pad the way it clones a mouse or a keyboard. The same commands drive
          it: <A href="/native/commands/inject#pad-button"><code>INJECT</code></A> for buttons,{' '}
          <A href="/native/commands/move#pad-values"><code>MOVE</code></A> for sticks, triggers, motion
          and fingers, and <A href="/native/commands/output#output"><code>OUTPUT</code></A> for motors,
          trigger effects and lights.
        </p>
      </PageHeader>

      <DocSection id="kinds" title="Supported pads" caption="Kinds and test coverage">
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Pad</th><th><A href="/native/commands/requests#pad-kind"><code>pad_kind</code></A></th><th>Checked on</th></tr>
            </thead>
            <tbody>
              <tr><td>Xbox One, Xbox Series and licensed pads</td><td><code>GIP</code></td><td>A real PowerA pad. Microsoft's pads were only simulated.</td></tr>
              <tr><td>Xbox Elite, its paddles included</td><td><code>GIP</code></td><td>A simulated pad only.</td></tr>
              <tr><td>Xbox 360, and pads in XInput mode</td><td><code>XINPUT</code></td><td>A simulated pad only.</td></tr>
              <tr><td>DualSense</td><td><code>DUALSENSE</code></td><td>A real pad.</td></tr>
              <tr><td>DualSense Edge</td><td><code>DUALSENSE</code></td><td>A simulated pad only.</td></tr>
              <tr><td>DualShock 4</td><td><code>DS4</code></td><td>A simulated pad only.</td></tr>
              <tr><td>Switch Pro Controller</td><td><code>SWITCH_PRO</code></td><td>A simulated pad only.</td></tr>
              <tr><td>Steam Controller, 2015 (cable or dongle) and 2026 (cable or puck)</td><td><code>STEAM</code></td><td>A simulated pad only, on a cable and on the 2015 dongle.</td></tr>
              <tr><td>Any other HID joystick or game pad</td><td><code>GENERIC</code></td><td>A simulated pad only.</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          If you own an Xbox Elite pad or a Steam Controller and can test it, get in touch on{' '}
          <a href={LINKS.discord} target="_blank" rel="noreferrer">Discord</a>.
        </p>
      </DocSection>

      <DocSection id="commands" title="Commands" caption="Accepted commands by control">
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr>
                <th>Control</th>
                <th><A href="/native/commands/inject#pad-button"><code>INJECT</code></A></th>
                <th><A href="/native/commands/move#pad-values"><code>MOVE</code></A></th>
                <th><A href="/native/commands/output#output"><code>OUTPUT</code></A></th>
                <th><A href="/native/commands/lock#pad"><code>LOCK</code></A></th>
                <th><A href="/native/commands/catch#pad-classes"><code>CATCH</code></A></th>
                <th><A href="/native/commands/transform#kinds"><code>TRANSFORM</code></A></th>
                <th><A href="/native/commands/clip#entries">Clip</A></th>
                <th><A href="/native/commands/clip#trigger">Clip trigger</A></th>
              </tr>
            </thead>
            <tbody>
              <tr><td><A href="/native/commands/usage#pad-buttons">Buttons</A></td><td>press, release</td><td>no</td><td>no</td><td>by edge</td><td>edges</td><td>as a switch</td><td>edges</td><td>press, release</td></tr>
              <tr><td><A href="/native/commands/usage#pad-axes">Sticks, triggers</A></td><td>no</td><td>value</td><td>no</td><td>by scale</td><td>values</td><td>as a value</td><td>values</td><td>past a level</td></tr>
              <tr><td><A href="/native/commands/usage#pad-motion">Gyro, accelerometer</A></td><td>no</td><td>value</td><td>no</td><td>by scale</td><td>values</td><td>as a value</td><td>values</td><td>past a level</td></tr>
              <tr><td><A href="/native/commands/usage#pad-touch">Finger contact</A></td><td>down, up</td><td>no</td><td>no</td><td>by edge</td><td>edges</td><td>as a switch</td><td>edges</td><td>down, up</td></tr>
              <tr><td><A href="/native/commands/usage#pad-touch">Finger position</A></td><td>no</td><td>position</td><td>no</td><td>no</td><td>position</td><td>as a value</td><td>positions</td><td>past a level</td></tr>
              <tr><td><A href="/native/commands/usage#pad-outputs">Motors</A></td><td>no</td><td>no</td><td>level</td><td>by scale</td><td>levels</td><td>as a value</td><td>levels</td><td>past a level</td></tr>
              <tr><td><A href="/native/commands/usage#pad-outputs">Haptic actuators</A></td><td>no</td><td>no</td><td>no</td><td>by scale</td><td>levels</td><td>no</td><td>no</td><td>past a level</td></tr>
              <tr><td><A href="/native/commands/usage#pad-outputs">Trigger effects, colour, player lights</A></td><td>no</td><td>no</td><td>value</td><td>no</td><td>values</td><td>no</td><td>values</td><td>past a level</td></tr>
              <tr><td><A href="/native/commands/usage#pad-outputs">Mute light, guide light</A></td><td>no</td><td>no</td><td>value</td><td>no</td><td>values</td><td>as a value</td><td>values</td><td>past a level</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          Where the table says "no", the command changes nothing and gets no reply. A control the pad
          lacks is skipped, except in <code>TRANSFORM</code>, which refuses it.
        </p>
      </DocSection>

      <DocSection id="reading" title="Reading the pad" caption="Queries and events">
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>To find</th><th>Read</th></tr>
            </thead>
            <tbody>
              <tr><td>whether a pad is attached</td><td><A href="/native/commands/requests#health"><code>HEALTH</code></A> <code>PAD_ATT</code></td></tr>
              <tr><td>its kind and controls</td><td><A href="/native/commands/requests#caps"><code>CAPS</code></A> <code>pad_kind</code> and the pad masks</td></tr>
              <tr><td>its report interval</td><td><A href="/native/commands/requests#rate"><code>RATE</code></A></td></tr>
              <tr><td>lost audio</td><td><A href="/native/commands/requests#stats"><code>STATS</code></A> <code>audio_in_drops</code>, <code>audio_out_drops</code></td></tr>
              <tr><td>rumble, trigger effects and lights as the game sets them</td><td><A href="/native/commands/catch#pad-event"><code>PAD_EVENT</code></A></td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="audio" title="Audio and haptics" caption="Relay support by pad">
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Pad</th><th>Through the box</th></tr>
            </thead>
            <tbody>
              <tr><td>DualSense, DualShock 4, and Xbox pads whose audio fits</td><td>The speaker, headset jack and microphone work.</td></tr>
              <tr><td>DualSense haptics</td><td>They work. They're part of the pad's USB audio.</td></tr>
              <tr><td>DualSense with a motor set above <code>0</code> by <A href="/native/commands/output#motors"><code>OUTPUT</code></A></td><td>The haptics stop until the motor is at <code>0</code> or released.</td></tr>
              <tr><td>Xbox pads with audio on an endpoint numbered 7 or above, most PowerA pads among them</td><td>Refused by default. With <A href="/native/commands/option#audio">imperfect clones</A> allowed, the pad works and its headset jack is silent.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="limits" title="Limits" caption="Differences from the pad plugged straight in">
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Pad</th><th>Limit</th></tr>
            </thead>
            <tbody>
              <tr><td>DualSense</td><td>It runs at 12 Mbit/s. Plugged straight in, it runs at 480 Mbit/s.</td></tr>
              <tr><td>DualSense</td><td>A program that verifies each report can refuse one the box changed. Linux, SDL and DS4Windows don't verify them. Steam and Sony's library are untested.</td></tr>
              <tr><td>DualSense</td><td>While a trigger effect is active, an injected trigger value can disagree with the position the pad reports for that effect.</td></tr>
              <tr><td>DualSense, DualShock 4</td><td>The L2 and R2 buttons follow the trigger's value: pressed at any pull above <code>0</code>.</td></tr>
              <tr><td>DualSense Edge</td><td>It reports at 250 Hz. Plugged straight in, it reports at 1000 Hz.</td></tr>
              <tr><td>Xbox Series pads with latency counters</td><td>A report the box adds carries estimated counters. No such pad has been tested.</td></tr>
              <tr><td>Pads with programmable back buttons</td><td>A back button that sends nothing until it's programmed can't be read.</td></tr>
              <tr><td>Steam Controller on its dongle or puck</td><td>Refused by default. With <A href="/native/commands/option#imperfect">imperfect clones</A> allowed, the pad works on a simulated dongle. The puck is untested.</td></tr>
              <tr><td>Several pads on one dongle or puck</td><td>The commands act on the first pad to connect. The others are relayed.</td></tr>
              <tr><td>Any pad paired to the PC over Bluetooth</td><td>It bypasses the box. Connect the pad, or its dongle, to the box by USB.</td></tr>
              <tr><td>Steam Deck</td><td>Its controls are built in, so they can't be plugged into the box.</td></tr>
              <tr><td>Any pad on a console</td><td>Consoles aren't supported.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>
    </>
  );
};

export default Gamepads;
