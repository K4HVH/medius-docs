import type { Component } from 'solid-js';
import { A } from '@solidjs/router';
import { PageHeader } from '../../shell/PageHeader';
import { DocSection } from '../../shell/DocSection';
import { Anchor } from '../../shell/Anchor';

const Injection: Component = () => {
  return (
    <>
      <PageHeader>
        <p>
          A device is a set of <em>fields</em>, each an <em>Axis</em> (relative motion: X, Y, wheel),
          a <em>Usage</em> (a momentary button, key, finger, or media control), a <em>Value</em> (a
          stick, trigger, or sensor), or an <em>Output</em> (a motor or a light).
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Device</th><th>Axes, values (<A href="/native/commands/move"><code>MOVE</code></A>)</th><th>Momentary (<A href="/native/commands/inject#inject"><code>INJECT</code></A>)</th><th>Outputs (<A href="/native/commands/output"><code>OUTPUT</code></A>)</th></tr>
            </thead>
            <tbody>
              <tr><td>mouse</td><td>cursor X/Y, wheel</td><td>buttons</td><td>none</td></tr>
              <tr><td>keyboard</td><td>none</td><td>keys, modifiers</td><td>lights</td></tr>
              <tr><td>media</td><td>none</td><td>volume, play/pause, ...</td><td>none</td></tr>
              <tr><td>controller</td><td>sticks, triggers, gyro, accelerometer, finger positions</td><td>buttons, touchpad fingers</td><td>motors, trigger effects, lights</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          Injected input is <em>added to</em> native input:
        </p>
        <pre class="diagram">{`  native input    (real device)  --+
                                   +-->  one combined report  -->  game PC
  injected input  (control PC)   --+`}</pre>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Sent</th><th>Clone emits</th></tr>
            </thead>
            <tbody>
              <tr><td>a <code>MOVE</code> while the mouse moves</td><td>The sum of both.</td></tr>
              <tr><td>a <code>MOVE</code> on a stick that's already tilted</td><td>The sum of both, clamped to the stick's range.</td></tr>
              <tr><td>an <code>INJECT</code> press with nothing held on the real device</td><td>The injected press.</td></tr>
              <tr><td>nothing</td><td>Native input only.</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          An <code>OUTPUT</code> goes the other way, to the real device, and replaces what the PC wrote.
        </p>
        <div class="callout callout--info">
          <p>
            <A href="/native/commands/inject#inject"><code>INJECT</code></A>,{' '}
            <A href="/native/commands/output#output"><code>OUTPUT</code></A>,{' '}
            <A href="/native/commands/lock#lock"><code>LOCK</code></A>,{' '}
            <A href="/native/commands/catch#catch"><code>CATCH</code></A>, and{' '}
            <A href="/native/commands/transform#transform"><code>TRANSFORM</code></A> name a
            control by the same <A href="/native/commands/usage"><code>(class, id)</code></A>. <code>INJECT</code>{' '}
            takes buttons, keys, media and fingers, <code>OUTPUT</code> takes motors, trigger effects and lights,
            and the rest take every class.
          </p>
        </div>
      </PageHeader>

      <DocSection id="fire-and-forget" title="Fire-and-forget" caption="No per-command acknowledgement">
        <p>
          Command frames get no echo or acknowledgement, so input streams at up to ~1
          command/ms. <A href="/native/commands/requests#requests"><code>QUERY</code></A> returns one reply
          frame, and <A href="/native/commands/transfer#transfer"><code>TRANSFER</code></A> one or
          more. <A href="/native/commands/update#update"><code>UPDATE</code></A> replies to every op
          except <code>DATA</code>. <code>DATA</code> chunks get one acknowledgement per window, plus
          one reply per refused chunk.
        </p>
        <p>Correctness comes from:</p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Mechanism</th><th>Effect</th></tr>
            </thead>
            <tbody>
              <tr>
                <td>frame <A href="/native/frame#crc">checksum</A></td>
                <td>Drops corrupted frames.</td>
              </tr>
              <tr>
                <td><A href="/native/injection#safety">safety rules</A></td>
                <td>Keep a dropped command from leaving the box stuck.</td>
              </tr>
              <tr>
                <td><A href="/native/commands/requests#health"><code>HEALTH</code></A></td>
                <td>Reads the box's actual state.</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p>A lost <code>MOVE</code> frame costs one millisecond of motion, or leaves a stick where the last one put it.</p>
      </DocSection>

      <DocSection id="state" title="Tracked state" caption="Pending motion, held usages, values and outputs">
        <p>
          Pending state the box carries between reports, separate from native input.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>State</th><th>Holds</th></tr>
            </thead>
            <tbody>
              <tr>
                <td>riding accumulator</td>
                <td>
                  Injected motion and scroll not yet emitted. An ordinary{' '}
                  <A href="/native/commands/move#move"><code>MOVE</code></A> (cursor or wheel) adds to
                  it. Drains into emitted reports. With{' '}
                  <A href="/native/commands/option#move-ride">movement riding</A> on, it waits to ride
                  a native motion report instead.
                </td>
              </tr>
              <tr>
                <td>immediate accumulator</td>
                <td>
                  The same, for motion that never waits: a <code>MOVE</code> carrying{' '}
                  <A href="/native/commands/move#flags"><code>NOW</code> or <code>FLUSH</code></A>, and
                  unrendered <A href="/native/commands/clip">clip</A> motion with <code>ride</code> off.
                  Both accumulators always exist. Movement riding decides whether the riding accumulator
                  drains, not which accumulator a <code>MOVE</code> lands in.
                </td>
              </tr>
              <tr>
                <td>usage override</td>
                <td>
                  Per usage (button, key, media, or finger): forced active, forced inactive, or left native.
                  Set by <A href="/native/commands/inject#inject"><code>INJECT</code></A> actions:
                  press forces active, force-release forces inactive, soft-release clears both.
                </td>
              </tr>
              <tr>
                <td>value</td>
                <td>
                  The last <A href="/native/commands/move#stick"><code>MOVE</code></A> for each stick,
                  trigger, sensor and finger, held until the next one.
                </td>
              </tr>
              <tr>
                <td>output</td>
                <td>
                  The last <A href="/native/commands/output#output"><code>OUTPUT</code></A> for each motor,
                  trigger effect and light, held until it's released.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <p>
          A large injected move emits what fits the native field width. The rest stays in its
          accumulator and is emitted over as many reports as it takes. Nothing is clipped
          (<code>total seen = total sent</code>).
        </p>
      </DocSection>

      <DocSection id="emission" title="Report emission" caption="At native report rate, only on activity">
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>When</th><th>Emits</th></tr>
            </thead>
            <tbody>
              <tr>
                <td>a mouse reported</td>
                <td>Native motion plus the drained accumulator. Buttons combine native state and overrides.</td>
              </tr>
              <tr>
                <td>a keyboard or controller reported</td>
                <td>The native report, with injected input merged in.</td>
              </tr>
              <tr>
                <td>the mouse was still, with motion pending</td>
                <td>Only the drained accumulator, paced to native report rate (not every millisecond). With <A href="/native/commands/option#move-ride">movement riding</A> on, only motion that <A href="/native/commands/move#flags">bypassed riding</A> is emitted this way.</td>
              </tr>
              <tr>
                <td>an <A href="/native/commands/inject#inject"><code>INJECT</code></A> or <A href="/native/commands/admin#reset"><code>RESET</code></A> changed a usage</td>
                <td>One report with the new state.</td>
              </tr>
              <tr>
                <td>a <A href="/native/commands/move"><code>MOVE</code></A> changed a controller's value</td>
                <td>Native reports carry it, <A href="/native/commands/option#spread">spread</A> across the command interval by default. A controller that reports only on change gets reports from the box.</td>
              </tr>
              <tr>
                <td>nothing changed, and the real device is silent</td>
                <td>Nothing. A held usage is one report, the edge, until it changes.</td>
              </tr>
              <tr>
                <td>the game PC has the clone suspended</td>
                <td>An injection wakes the PC if the PC armed remote wakeup, counted in <A href="/native/commands/requests#stats"><code>wakeups</code></A>.</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p>
          <A href="/native/commands/option#emit"><code>OPTION(EMIT)</code></A> paces the reports the box
          makes while the mouse is still, by default at the learnt native report rate.{' '}
          <A href="/native/commands/option#render"><code>OPTION(RENDER)</code></A>, on by default, shapes
          motion through a live per-device model.
        </p>
        <div class="api-response-label">ORDER</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>A report from the box is waiting, and</th><th>The next poll takes</th></tr></thead>
            <tbody>
              <tr><td>no native report can be ready for the poll</td><td>The box's report, so no native report moves to a later poll.</td></tr>
              <tr><td>a native report arrives first</td><td>The native report, carrying the box's motion and button changes.</td></tr>
              <tr><td>that native report already carries injected motion</td><td>The native report. The box's report takes a <A href="/native/injection#separate-poll">separate poll</A>, so two injections don't share one report.</td></tr>
              <tr><td>two of the box's reports are already waiting</td><td>The native report, carrying both.</td></tr>
              <tr><td>the box's report spans several packets</td><td>The box's report, once the real device has been still for 12 ms.</td></tr>
              <tr><td>native reports arrive under another report ID on the endpoint</td><td>Theirs for ≤2 polls. While they fill every poll, the box's report takes the next one and they keep 2 polls in 3.</td></tr>
            </tbody>
          </table>
        </div>
        <Anchor id="separate-poll" label="SEPARATE POLL">
          <p>
            The box's report takes a separate poll when all of these hold. Otherwise the native report
            carries it.
          </p>
          <ul>
            <li>The real device reports less often than every poll.</li>
            <li>No other report ID has reported in the last 12 ms.</li>
            <li>The report fits one packet.</li>
            <li>The box's report matches the native one in everything but motion.</li>
          </ul>
        </Anchor>
        <div class="api-response-label">WAITING CHANGES</div>
        <p>
          A change waits until the PC collects the report carrying the previous one, so a press and its
          release never cancel and changes arrive in the order sent. Past these limits the oldest change
          goes ahead of the report it waits for, and order and final state still hold.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Changes</th><th>Limit</th></tr></thead>
            <tbody>
              <tr><td>keys</td><td>160: 80 characters at 2 changes each, or 4 for a capital typed with Shift</td></tr>
              <tr><td>controller buttons and fingers</td><td>160</td></tr>
              <tr><td>mouse buttons and media</td><td>16</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="safety" title="Safety" caption="Injected state never sticks">
        <p>
          A <A href="/native/commands/inject#inject">force-release</A> always writes 0: it clears an
          injected hold and masks a native press.
        </p>
        <p>
          The box clears all injection (every override, value, output and pending move) and returns to passthrough
          on any of these:
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Trigger</th><th>Condition</th></tr>
            </thead>
            <tbody>
              <tr>
                <td>silence timeout</td>
                <td>No valid frame for <code>1000 ms</code>. If a program crashes holding a button, the button releases a second later.</td>
              </tr>
              <tr>
                <td>link drop</td>
                <td>The host-chip link drops.</td>
              </tr>
              <tr>
                <td>device unplugged</td>
                <td>The real device detaches.</td>
              </tr>
              <tr>
                <td>controller disconnected</td>
                <td>A controller leaves its dongle or puck. The box clears that controller's buttons, fingers, values and outputs, and nothing else.</td>
              </tr>
              <tr>
                <td>re-clone</td>
                <td>The box clones again: another device attaches, or a <A href="/native/commands/patch#presentation">patch presentation</A> or an <A href="/native/commands/update">update</A> takes the clone down.</td>
              </tr>
              <tr>
                <td><A href="/native/commands/admin#reset"><code>RESET</code></A></td>
                <td>An explicit reset command.</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p>
          To hold an injected button, keep the link busy. Any valid frame resets the timer, so a
          periodic{' '}
          <A href="/native/commands/requests#health"><code>QUERY(HEALTH)</code></A> is enough.
        </p>
        <p>
          Each release moves the <A href="/native/commands/requests#stats"><code>session</code></A> count,
          so a polling host knows when to reapply its state.
        </p>
        <div class="callout callout--info">
          <p>
            The <A href="/library/lifecycle">medius library</A> automates this: keepalives while
            something is held, and reconnect plus state re-apply if the link drops.
          </p>
        </div>
      </DocSection>
    </>
  );
};

export default Injection;
