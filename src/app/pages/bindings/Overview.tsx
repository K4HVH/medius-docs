import type { Component } from 'solid-js';
import { A } from '@solidjs/router';
import { PageHeader } from '../../shell/PageHeader';
import { DocSection } from '../../shell/DocSection';

const Overview: Component = () => {
  return (
    <>
      <PageHeader>
        <p>
          A <A href="/native/hardware">Medius box</A> sits between a mouse, keyboard or game pad and a PC: it relays native
          reports untouched, and your program <A href="/native/injection">injects input</A> over a{' '}
          <A href="/native/transport">USB-serial link</A>.
        </p>
        <p>
          With the bindings, that program is <A href="/bindings/c">C / C++</A> or{' '}
          <A href="/bindings/python">Python</A> instead of{' '}
          <a href="https://crates.io/crates/medius" target="_blank" rel="noreferrer">Rust</a> and
          sends the same frames.
        </p>
        <pre class="diagram">{`        your program   ( C / C++ / Python )
                       │
        ┌──────────────▼──────────────┐
        │      language binding       │   ◀ these pages
        └──────────────┬──────────────┘
                       │   C ABI · medius.h + libmedius_capi
        ┌──────────────▼──────────────┐
        │     medius (Rust core)      │   ◀ the client library
        └──────────────┬──────────────┘
                       │   6 Mbaud USB-serial frames
        ┌──────────────▼──────────────┐
        │       the Medius box        │   ▶ real device + game PC
        └─────────────────────────────┘`}</pre>
        <div class="callout callout--info">
          <p>
            C and C++ are one binding: the header, <A href="/bindings/c"><code>medius.h</code></A>,
            compiles as both. The{' '}
            <A href="/native/quickstart">Quickstart</A> covers what the box does; the{' '}
            <A href="/library">Rust Library</A> and <A href="/native">Native API</A> define each
            command.
          </p>
        </div>
      </PageHeader>

      <DocSection id="pick" title="Languages" caption="Install, errors and cleanup per language">
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Language</th><th>Install</th><th>Errors</th><th>Cleanup</th><th>Use for</th></tr>
            </thead>
            <tbody>
              <tr>
                <td><A href="/bindings/python"><code>Python</code></A></td>
                <td><code><a href="https://pip.pypa.io" target="_blank" rel="noreferrer">pip</a> install medius</code></td>
                <td>raises <A href="/bindings/python/types#errors"><code>MediusError</code></A></td>
                <td>automatic (<code><a href="https://docs.python.org/3/reference/datamodel.html#context-managers" target="_blank" rel="noreferrer">with</a></code> / <a href="https://docs.python.org/3/glossary.html#term-garbage-collection" target="_blank" rel="noreferrer">GC</a>)</td>
                <td>scripts, automation, prototyping</td>
              </tr>
              <tr>
                <td><A href="/bindings/c"><code>C / C++</code></A></td>
                <td>download the prebuilt library</td>
                <td>returns <A href="/bindings/c/types#errors"><code>MediusStatus</code></A></td>
                <td>manual (<A href="/bindings/c/api"><code>*_free</code></A>)</td>
                <td>C or C++ apps, embedding, a base for another <a href="https://en.wikipedia.org/wiki/Foreign_function_interface" target="_blank" rel="noreferrer">FFI</a></td>
              </tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="coverage" title="Coverage" caption="Capability per language">
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Capability</th><th>C / C++</th><th>Python</th></tr>
            </thead>
            <tbody>
              <tr><td><A href="/library/connection">Connect, find, clone the link</A></td><td>yes</td><td>yes</td></tr>
              <tr><td><A href="/library/move">Move &amp; wheel</A></td><td>yes</td><td>yes</td></tr>
              <tr><td><A href="/library/inject">Inject buttons, keys, media, pad buttons</A></td><td>yes</td><td>yes</td></tr>
              <tr><td><A href="/library/move#move-stick">Move sticks, triggers, motion sensors, fingers</A></td><td>yes</td><td>yes</td></tr>
              <tr><td><A href="/library/output">Set motors, trigger effects, lights</A></td><td>yes</td><td>yes</td></tr>
              <tr><td><A href="/library/lock">Lock native input</A></td><td>yes</td><td>yes</td></tr>
              <tr><td><A href="/library/transform">Transform one control into another</A></td><td>yes</td><td>yes</td></tr>
              <tr><td><A href="/library/catch">Catch live input (streams)</A></td><td>yes</td><td>yes</td></tr>
              <tr><td><A href="/library/clip">Buffered clip playback</A></td><td>yes</td><td>yes</td></tr>
              <tr><td><A href="/library/options">Options &amp; LED</A></td><td>yes</td><td>yes</td></tr>
              <tr><td><A href="/library/requests">Queries (version, health, caps)</A></td><td>yes</td><td>yes</td></tr>
              <tr><td><A href="/library/features/mock">Mock box (testing)</A></td><td>build flag</td><td>build flag</td></tr>
              <tr><td><A href="/library/update">Update firmware</A></td><td>yes</td><td>yes</td></tr>
              <tr><td><A href="/library/features/async">Async</A></td><td colspan="2">sync only; build async on the stream timeouts (see each Streams page)</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          Mock is off by default; each binding's <strong>Build &amp; features</strong>{' '}
          page shows how to turn it on.
        </p>
      </DocSection>

      <DocSection id="names" title="Names" caption="Calls and constants spelled differently">
        <p>
          Every other name keeps its words: <code>PadAxis::RightX</code> is{' '}
          <code>MEDIUS_PAD_AXIS_RIGHT_X</code> and <code>PadAxis.RIGHT_X</code>, and{' '}
          <code>device.move_rel</code> is <code>medius_device_move_rel</code> and{' '}
          <code>dev.move_rel</code>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>What</th><th>Rust</th><th>C / C++</th><th>Python</th></tr>
            </thead>
            <tbody>
              <tr><td><A href="/library/discovery">List boxes</A></td><td><code>Device::list()</code></td><td><code>medius_list(out, cap, &amp;total)</code></td><td><code>medius.list_boxes()</code></td></tr>
              <tr><td><A href="/library/discovery">List serial ports</A></td><td><code>find_medius()</code></td><td><code>medius_find_ports(out, cap, &amp;total)</code></td><td><code>medius.find_ports()</code></td></tr>
              <tr><td><A href="/library/connection">Close the link</A></td><td><code>drop(device)</code></td><td><code>medius_device_free(dev)</code></td><td><code>dev.close()</code></td></tr>
              <tr><td><A href="/library/inject#press">Soft release</A></td><td><code>device.release(usage)</code></td><td><code>medius_device_soft_release(dev, usage)</code></td><td><code>dev.soft_release(usage)</code></td></tr>
              <tr><td><A href="/library/output#release">Release an output</A></td><td><code>device.release(target)</code></td><td><code>medius_device_release_output(dev, target)</code></td><td><code>dev.soft_release(target)</code></td></tr>
              <tr><td><A href="/library/clip#builder">Soft release in a clip</A></td><td><code>ClipBuilder::release</code></td><td><code>medius_clip_builder_release</code></td><td><code>ClipBuilder.release</code></td></tr>
              <tr><td><A href="/library/clip#builder">Cursor motion in a clip</A></td><td><code>ClipBuilder::move_by</code></td><td><code>medius_clip_builder_move</code></td><td><code>ClipBuilder.move</code></td></tr>
              <tr><td><A href="/library/clip#frame">One clip frame of several changes</A></td><td><code>ClipFrame</code></td><td><code>MediusClipFrame</code></td><td><code>ClipBuilder.frame(...)</code></td></tr>
              <tr><td><A href="/library/clip#input-triggers">Unbind one side of a control's trigger</A></td><td><code>clip.unbind_past(on, edge, level)</code></td><td><code>medius_clip_unbind_past(clip, on, edge, level)</code></td><td><code>clip.unbind(on, edge, level=n)</code></td></tr>
              <tr><td><A href="/library/advanced/transfer">Transfer with a timeout</A></td><td><code>transfer_timeout(...)</code></td><td><code>medius_device_transfer_timeout(...)</code></td><td><code>transfer(..., timeout_ms=n)</code></td></tr>
              <tr><td><A href="/library/types/enums#class">Input class, for <code>watch_class</code> and <code>held</code></A></td><td><code>Class::Button</code>, <code>Class::PadButton</code></td><td><code>MEDIUS_CLASS_BUTTON</code>, <code>MEDIUS_CLASS_PAD_BUTTON</code></td><td><code>Class.BUTTON</code>, <code>Class.PAD_BUTTON</code></td></tr>
              <tr><td><A href="/library/types/enums#catch-class">The same two in a filter</A></td><td><code>CatchClass::Button</code>, <code>CatchClass::PadButton</code></td><td><code>MEDIUS_CATCH_CLASS_BTN</code>, <code>MEDIUS_CATCH_CLASS_PAD_BTN</code></td><td><code>CatchClass.BUTTON</code>, <code>CatchClass.PAD_BUTTON</code></td></tr>
              <tr><td><A href="/library/types/enums#traffic-class">Traffic class</A></td><td><code>TrafficClass::HidIn</code></td><td><code>MEDIUS_CATCH_CLASS_HID_IN</code></td><td><code>TrafficClass.HID_IN</code></td></tr>
              <tr><td><A href="/library/update">Chip to update</A></td><td><code>UpdateTarget::Device</code>, <code>UpdateTarget::Host</code></td><td><code>0</code>, <code>1</code></td><td><code>UpdateTarget.DEVICE</code>, <code>UpdateTarget.HOST</code></td></tr>
              <tr><td><A href="/library/types/enums#pad-kind">DualSense</A></td><td><code>PadKind::DualSense</code></td><td><code>MEDIUS_PAD_KIND_DUAL_SENSE</code></td><td><code>PadKind.DUAL_SENSE</code></td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>
    </>
  );
};

export default Overview;
