import type { Component } from 'solid-js';
import { A } from '@solidjs/router';
import { PageHeader } from '../../../shell/PageHeader';
import { DocSection } from '../../../shell/DocSection';

const Types: Component = () => {
  return (
    <>
      <PageHeader>
        <p>
          The <code>Medius*</code> types and <code>MEDIUS_*</code> enumerators from{' '}
          <A href="/bindings/c"><code>medius.h</code></A>.
          Calls are on <A href="/bindings/c/api">API index</A> and streams on{' '}
          <A href="/bindings/c/streams">Streams</A>. What each value means is in the{' '}
          <A href="/library">Rust Library</A> and <A href="/native">Native API</A> sections.
        </p>
        <div class="callout callout--info">
          <p>
            Enum backing: <A href="/bindings/c/types#errors"><code>MediusStatus</code></A> is{' '}
            <code>int32_t</code>, every other enum <code>uint8_t</code>.
          </p>
          <p>
            On{' '}
            <a href="https://en.cppreference.com/w/c/language/enum" target="_blank" rel="noreferrer">C23</a>{' '}
            and <a href="https://en.cppreference.com/w/cpp/language/enum" target="_blank" rel="noreferrer">C++</a>{' '}
            the tag carries that underlying type directly (<code>enum MediusButton : uint8_t</code>). On{' '}
            <a href="https://en.cppreference.com/w/c/language/history" target="_blank" rel="noreferrer">C99</a>{' '}
            the tag is{' '}
            <a href="https://en.cppreference.com/w/c/language/typedef" target="_blank" rel="noreferrer"><code>typedef</code></a>'d
            to the integer and you pass the prefixed enumerators
            (<code>MEDIUS_BUTTON_LEFT</code>).
          </p>
          <p>
            Structs are plain PODs with no heap allocation: pass by value, read fields directly. Only
            opaque handles have a <A href="/bindings/c/api"><code>*_free</code></A>.
          </p>
          <p>
            Variable-length wire data is an inline fixed-size array with a count, never a pointer
            you must free. These layouts are ABI version <code>13</code> (<code>MEDIUS_ABI_VERSION</code> in
            the header). Compare it with{' '}
            <A href="/bindings/c/api#module"><code>medius_abi_version()</code></A> once at{' '}
            <A href="/bindings/c#verify">start-up</A>.
          </p>
        </div>
      </PageHeader>

      <DocSection id="capacities" title="Sizing constants" caption="Fixed-cap arrays sized to the wire limits">
        <p>
          Event, lock and log PODs embed arrays sized to the protocol limits, with a count of live
          slots. <code>char</code> arrays are NUL-terminated.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Macro</th><th>Value</th><th>Caps</th></tr></thead>
            <tbody>
              <tr><td><code>MEDIUS_MAX_USAGES</code></td><td><code>256</code></td><td><A href="/bindings/c/types#usage-event"><code>MediusUsageEvent.usages</code></A>, <A href="/bindings/c/types#clip-status"><code>MediusClipStatus.held</code></A></td></tr>
              <tr><td><code>MEDIUS_MAX_LOCKS</code></td><td><code>256</code></td><td><A href="/bindings/c/types#locks"><code>MediusLocks.entries</code></A></td></tr>
              <tr><td><code>MEDIUS_MAX_REWRITE_ENTRIES</code></td><td><code>32</code></td><td><A href="/bindings/c/types#rewrite-table"><code>MediusRewriteTable.entries</code></A></td></tr>
              <tr><td><code>MEDIUS_MAX_REWRITE_MATCH</code></td><td><code>16</code></td><td><A href="/bindings/c/types#rewrite-rule"><code>MediusRewriteRule.match_bytes</code></A> and <code>.mask</code></td></tr>
              <tr><td><code>MEDIUS_MAX_PATCH_ENTRIES</code></td><td><code>16</code></td><td><A href="/bindings/c/types#patch-set"><code>MediusPatchSet.entries</code></A></td></tr>
              <tr><td><code>MEDIUS_MAX_TRANSFORM_ENTRIES</code></td><td><code>32</code></td><td><A href="/bindings/c/types#transforms"><code>MediusTransforms.entries</code></A></td></tr>
              <tr><td><code>MEDIUS_MAX_DEV_PAYLOAD</code></td><td><code>512</code></td><td><code>MediusRewriteRule.payload</code> and <A href="/bindings/c/types#patch"><code>MediusPatch.bytes</code></A></td></tr>
              <tr><td><code>MEDIUS_MAX_PATH</code></td><td><code>512</code></td><td><A href="/bindings/c/types#portinfo"><code>MediusPortInfo.path</code></A></td></tr>
              <tr><td><code>MEDIUS_MAX_LOG_TEXT</code></td><td><code>512</code></td><td><A href="/bindings/c/types#log-line"><code>MediusLogLine.text</code></A></td></tr>
              <tr><td><code>MEDIUS_MAX_PRODUCT</code></td><td><code>128</code></td><td><A href="/bindings/c/types#device-info"><code>MediusDeviceInfo.product</code></A></td></tr>
              <tr><td><code>MEDIUS_MAX_SERIAL</code></td><td><code>128</code></td><td><A href="/bindings/c/types#portinfo"><code>MediusPortInfo.serial</code></A></td></tr>
              <tr><td><code>MEDIUS_MAX_NAME</code></td><td><code>33</code></td><td><A href="/bindings/c/types#version"><code>MediusVersion.name</code></A></td></tr>
              <tr><td><code>MEDIUS_CLIP_TRIG_MAX</code></td><td><code>32</code></td><td><A href="/bindings/c/types#clip-triggers"><code>MediusClipTriggers.entries</code></A></td></tr>
              <tr><td><code>MEDIUS_CLIP_PKT_TRIG_MAX</code></td><td><code>8</code></td><td><A href="/bindings/c/types#clip-settings"><code>MediusClipSettings.packet_triggers</code></A></td></tr>
              <tr><td><code>MEDIUS_CLIP_PKT_MATCH_POOL</code></td><td><code>112</code></td><td>Match bytes the box holds across every <A href="/bindings/c/types#clip-packet-trigger"><code>MediusClipPacketTrigger</code></A></td></tr>
              <tr><td><code>MEDIUS_REWRITE_PAYLOAD_POOL</code></td><td><code>2048</code></td><td>Payload bytes the box holds across every <A href="/bindings/c/types#rewrite-rule"><code>MediusRewriteRule</code></A></td></tr>
              <tr><td><code>MEDIUS_MAX_PKT_MATCH</code></td><td><code>16</code></td><td><A href="/bindings/c/types#clip-packet-trigger"><code>MediusClipPacketTrigger.match_bytes</code></A> and <code>.mask</code></td></tr>
              <tr><td><code>MEDIUS_CLIP_EDGES_MAX</code></td><td><code>8</code></td><td>Edges in one <A href="/bindings/c/api#clip"><code>MediusClipFrame</code></A></td></tr>
              <tr><td><code>MEDIUS_CLIP_RAW_MAX</code></td><td><code>8</code></td><td>Raw reports in one <A href="/bindings/c/api#clip"><code>MediusClipFrame</code></A></td></tr>
              <tr><td><code>MEDIUS_CLIP_MOVES_MAX</code></td><td><code>16</code></td><td>Controller moves in one <A href="/bindings/c/api#clip"><code>MediusClipFrame</code></A></td></tr>
              <tr><td><code>MEDIUS_CLIP_OUTPUTS_MAX</code></td><td><code>16</code></td><td>Outputs in one <A href="/bindings/c/api#clip"><code>MediusClipFrame</code></A></td></tr>
              <tr><td><code>MEDIUS_PAD_EFFECT_BYTES</code></td><td><code>11</code></td><td>Bytes of <A href="/bindings/c/types#pad-output-event"><code>MediusPadEffect.raw</code></A></td></tr>
              <tr><td><code>MEDIUS_CLIP_ENTRY_MAX</code></td><td><code>512</code></td><td>Encoded bytes of one <A href="/bindings/c/api#clip"><code>MediusClipFrame</code></A>: one <code>CLIP_APPEND</code> payload</td></tr>
              <tr><td><code>MEDIUS_ALL_INPUT_FILTERS</code></td><td><code>8</code></td><td>Filters <A href="/bindings/c/api#catch-filters"><code>medius_catch_filter_all_input</code></A> writes</td></tr>
              <tr><td><code>MEDIUS_MAX_CATCH_ENTRIES</code></td><td><code>32</code></td><td><A href="/bindings/c/types#catch-state"><code>MediusCatchState.entries</code></A></td></tr>
              <tr><td><code>MEDIUS_MAX_TRAFFIC_BYTES</code></td><td><code>180</code></td><td><A href="/bindings/c/types#traffic-event"><code>MediusTrafficEvent.bytes</code></A></td></tr>
              <tr><td><code>MEDIUS_MAX_TRANSFER_OUT</code></td><td><code>501</code></td><td>OUT data in one <A href="/bindings/c/api#advanced"><code>medius_device_transfer</code></A>: one frame less its header</td></tr>
              <tr><td><code>MEDIUS_MAX_TRANSFER_REPLY</code></td><td><code>65536</code></td><td>Reply bytes one transfer brings back (<code>wLength</code> 65535 rounded up to whole 64-byte packets): a <code>reply</code> buffer this size holds any</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          <code>MEDIUS_MAX_CATCH_ENTRIES</code> is the box's subscription table size, so a{' '}
          <A href="/bindings/c/types#catch-state"><code>MediusCatchState</code></A> always carries
          the whole live table.
        </p>
        <p>
          <code>MEDIUS_MAX_TRAFFIC_BYTES</code> is the largest payload one traffic event carries, so
          the inline array never truncates. A short <code>len</code> means your <code>capture</code>{' '}
          cut the packet.
        </p>
      </DocSection>

      <DocSection id="enums" title="Enums" caption="uint8_t-backed selectors (MediusStatus is int32_t)">
        <p>
          Each value is a wire byte; meanings are on{' '}
          <A href="/library/types/enums">Enums</A>. The <code>*Kind</code> enums and{' '}
          <A href="/bindings/c/types#input-kind"><code>MediusClass</code></A> tag which arm is set in
          a built value (<A href="/bindings/c/types#input"><code>MediusUsage</code></A>,{' '}
          <A href="/bindings/c/types#motion"><code>MediusMotion</code></A>,{' '}
          <A href="/bindings/c/types#catch-event"><code>MediusCatchEvent</code></A>).
        </p>
      </DocSection>

      <DocSection id="device-kind" title="MediusDeviceKind" caption="Cloned device's primary kind">
        <pre class="api-signature">{`enum MediusDeviceKind : uint8_t`}</pre>
        <p>
          The <code>kind</code> field of a{' '}
          <A href="/bindings/c/types#device-info"><code>MediusDeviceInfo</code></A>, by the box's{' '}
          <A href="/native/commands/requests#device-info">kind rules</A>.{' '}
          <A href="/bindings/c/api#discovery"><code>medius_device_find_mouse_box</code></A> /{' '}
          <code>_find_keyboard_box</code> / <code>_find_pad_box</code> select on this field. See <A href="/library/types/enums#device-kind">DeviceKind</A>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Enumerator</th><th>Value</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>MEDIUS_DEVICE_KIND_UNKNOWN</code></td><td><code>0</code></td><td>Nothing cloned, or a clone that is not a mouse, keyboard or controller (a device with no HID interface reads this). <A href="/bindings/c/api#inspectors"><code>medius_device_info_is_cloned</code></A> tells them apart.</td></tr>
              <tr><td><code>MEDIUS_DEVICE_KIND_KEYBOARD</code></td><td><code>1</code></td><td>The real device is a keyboard.</td></tr>
              <tr><td><code>MEDIUS_DEVICE_KIND_MOUSE</code></td><td><code>2</code></td><td>The real device is a mouse.</td></tr>
              <tr><td><code>MEDIUS_DEVICE_KIND_PAD</code></td><td><code>3</code></td><td>The real device is a controller.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="button" title="MediusButton" caption="Mouse button id">
        <pre class="api-signature">{`enum MediusButton : uint8_t   /* values match the firmware button id */`}</pre>
        <p>
          The button an <A href="/library/inject">inject</A> call drives. Ids on{' '}
          <A href="/native/commands/usage#buttons">Usage IDs</A>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Enumerator</th><th>Value</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>MEDIUS_BUTTON_LEFT</code></td><td><code>0</code></td><td>Left button.</td></tr>
              <tr><td><code>MEDIUS_BUTTON_RIGHT</code></td><td><code>1</code></td><td>Right button.</td></tr>
              <tr><td><code>MEDIUS_BUTTON_MIDDLE</code></td><td><code>2</code></td><td>Middle button.</td></tr>
              <tr><td><code>MEDIUS_BUTTON_SIDE1</code></td><td><code>3</code></td><td>First thumb button.</td></tr>
              <tr><td><code>MEDIUS_BUTTON_SIDE2</code></td><td><code>4</code></td><td>Second thumb button.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="axis" title="MediusAxis" caption="Relative axis id">
        <pre class="api-signature">{`enum MediusAxis : uint8_t   /* values match the wire axis id */`}</pre>
        <p>
          The axis a{' '}
          <A href="/bindings/c/api#catch-filters"><code>medius_catch_filter_watch_axis</code></A>{' '}
          subscribes to: the same ids a <A href="/library/catch">catch</A> or{' '}
          <A href="/library/lock">lock</A> entry carries on the wire.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Enumerator</th><th>Value</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>MEDIUS_AXIS_X</code></td><td><code>0</code></td><td>Horizontal cursor motion.</td></tr>
              <tr><td><code>MEDIUS_AXIS_Y</code></td><td><code>1</code></td><td>Vertical cursor motion.</td></tr>
              <tr><td><code>MEDIUS_AXIS_WHEEL</code></td><td><code>2</code></td><td>The scroll wheel.</td></tr>
              <tr><td><code>MEDIUS_AXIS_PAN</code></td><td><code>3</code></td><td>AC Pan (horizontal scroll).</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="action" title="MediusAction" caption="Press / release tri-state">
        <pre class="api-signature">{`enum MediusAction : uint8_t`}</pre>
        <p>
          The override action of <A href="/library/inject">inject</A> calls on a momentary usage. See the{' '}
          <A href="/native/injection">injection model</A>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Enumerator</th><th>Value</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>MEDIUS_ACTION_SOFT_RELEASE</code></td><td><code>0</code></td><td>Drop the <A href="/native/hardware">box</A>'s press or force release. A hold on the real device stays down.</td></tr>
              <tr><td><code>MEDIUS_ACTION_PRESS</code></td><td><code>1</code></td><td>Force the input down.</td></tr>
              <tr><td><code>MEDIUS_ACTION_FORCE_RELEASE</code></td><td><code>2</code></td><td>Force the input up, masking a hold on the real device.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="input-kind" title="MediusClass" caption="Which arm of a MediusUsage is set">
        <pre class="api-signature">{`enum MediusClass : uint8_t`}</pre>
        <p>
          The <code>kind</code> tag of a <A href="/bindings/c/types#input"><code>MediusUsage</code></A> you build with{' '}
          <A href="/bindings/c/api#builders"><code>medius_usage_*</code></A>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Enumerator</th><th>Value</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>MEDIUS_CLASS_BUTTON</code></td><td><code>0</code></td><td><code>id</code> is a mouse button id.</td></tr>
              <tr><td><code>MEDIUS_CLASS_KEY</code></td><td><code>1</code></td><td><code>id</code> is a HID keyboard usage.</td></tr>
              <tr><td><code>MEDIUS_CLASS_MEDIA</code></td><td><code>2</code></td><td><code>id</code> is a 16-bit Consumer usage.</td></tr>
              <tr><td><code>MEDIUS_CLASS_PAD_BUTTON</code></td><td><code>12</code></td><td><code>id</code> is a <A href="/bindings/c/types#pad-button"><code>MediusPadButton</code></A>.</td></tr>
              <tr><td><code>MEDIUS_CLASS_PAD_TOUCH</code></td><td><code>15</code></td><td><code>id</code> is a <A href="/bindings/c/types#pad-touch"><code>MediusPadTouch</code></A>.</td></tr>
              <tr><td><code>MEDIUS_CLASS_KEY_LIGHT</code></td><td><code>17</code></td><td><code>id</code> is a <A href="/bindings/c/types#key-light"><code>MediusKeyLight</code></A>.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="pad-button" title="MediusPadButton" caption="Controller button">
        <pre class="api-signature">{`enum MediusPadButton : uint8_t`}</pre>
        <p>The names are the same on every controller, and <A href="/native/commands/usage#pad-buttons">controller button ids</A> gives each one's label. <code>N1</code> to <code>N32</code> are a generic controller's buttons, in the order it lists them.</p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Enumerator</th><th>Value</th><th>Enumerator</th><th>Value</th></tr></thead>
            <tbody>
              <tr><td><code>MEDIUS_PAD_BUTTON_SOUTH</code></td><td><code>0</code></td><td><code>MEDIUS_PAD_BUTTON_DPAD_LEFT</code></td><td><code>13</code></td></tr>
              <tr><td><code>MEDIUS_PAD_BUTTON_EAST</code></td><td><code>1</code></td><td><code>MEDIUS_PAD_BUTTON_DPAD_RIGHT</code></td><td><code>14</code></td></tr>
              <tr><td><code>MEDIUS_PAD_BUTTON_WEST</code></td><td><code>2</code></td><td><code>MEDIUS_PAD_BUTTON_MISC1</code></td><td><code>15</code></td></tr>
              <tr><td><code>MEDIUS_PAD_BUTTON_NORTH</code></td><td><code>3</code></td><td><code>MEDIUS_PAD_BUTTON_RIGHT_PADDLE1</code></td><td><code>16</code></td></tr>
              <tr><td><code>MEDIUS_PAD_BUTTON_BACK</code></td><td><code>4</code></td><td><code>MEDIUS_PAD_BUTTON_LEFT_PADDLE1</code></td><td><code>17</code></td></tr>
              <tr><td><code>MEDIUS_PAD_BUTTON_GUIDE</code></td><td><code>5</code></td><td><code>MEDIUS_PAD_BUTTON_RIGHT_PADDLE2</code></td><td><code>18</code></td></tr>
              <tr><td><code>MEDIUS_PAD_BUTTON_START</code></td><td><code>6</code></td><td><code>MEDIUS_PAD_BUTTON_LEFT_PADDLE2</code></td><td><code>19</code></td></tr>
              <tr><td><code>MEDIUS_PAD_BUTTON_LEFT_STICK</code></td><td><code>7</code></td><td><code>MEDIUS_PAD_BUTTON_TOUCHPAD</code></td><td><code>20</code></td></tr>
              <tr><td><code>MEDIUS_PAD_BUTTON_RIGHT_STICK</code></td><td><code>8</code></td><td><code>MEDIUS_PAD_BUTTON_MISC2</code></td><td><code>21</code></td></tr>
              <tr><td><code>MEDIUS_PAD_BUTTON_LEFT_SHOULDER</code></td><td><code>9</code></td><td><code>MEDIUS_PAD_BUTTON_MISC3</code></td><td><code>22</code></td></tr>
              <tr><td><code>MEDIUS_PAD_BUTTON_RIGHT_SHOULDER</code></td><td><code>10</code></td><td><code>MEDIUS_PAD_BUTTON_MISC4</code></td><td><code>23</code></td></tr>
              <tr><td><code>MEDIUS_PAD_BUTTON_DPAD_UP</code></td><td><code>11</code></td><td><code>MEDIUS_PAD_BUTTON_MISC5</code></td><td><code>24</code></td></tr>
              <tr><td><code>MEDIUS_PAD_BUTTON_DPAD_DOWN</code></td><td><code>12</code></td><td><code>MEDIUS_PAD_BUTTON_MISC6</code></td><td><code>25</code></td></tr>
              <tr><td><code>MEDIUS_PAD_BUTTON_N1</code></td><td><code>32</code></td><td><code>MEDIUS_PAD_BUTTON_N32</code></td><td><code>63</code></td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="pad-axis" title="MediusPadAxis" caption="Stick axis or trigger">
        <pre class="api-signature">{`enum MediusPadAxis : uint8_t`}</pre>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Enumerator</th><th>Value</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>MEDIUS_PAD_AXIS_LEFT_X</code></td><td><code>0</code></td><td>Left stick, <code>-32768</code> to <code>32767</code>, right positive.</td></tr>
              <tr><td><code>MEDIUS_PAD_AXIS_LEFT_Y</code></td><td><code>1</code></td><td>Left stick, down positive.</td></tr>
              <tr><td><code>MEDIUS_PAD_AXIS_RIGHT_X</code></td><td><code>2</code></td><td>Right stick, right positive.</td></tr>
              <tr><td><code>MEDIUS_PAD_AXIS_RIGHT_Y</code></td><td><code>3</code></td><td>Right stick, down positive.</td></tr>
              <tr><td><code>MEDIUS_PAD_AXIS_LEFT_TRIGGER</code></td><td><code>4</code></td><td>Left trigger, <code>0</code> at rest to <code>65535</code>.</td></tr>
              <tr><td><code>MEDIUS_PAD_AXIS_RIGHT_TRIGGER</code></td><td><code>5</code></td><td>Right trigger, the same.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="pad-stick" title="MediusPadStick" caption="Stick of a controller">
        <pre class="api-signature">{`enum MediusPadStick : uint8_t`}</pre>
        <p>What <A href="/bindings/c/api#move"><code>medius_device_move_stick</code></A> moves, both axes together.</p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Enumerator</th><th>Value</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>MEDIUS_PAD_STICK_LEFT</code></td><td><code>0</code></td><td>Left stick.</td></tr>
              <tr><td><code>MEDIUS_PAD_STICK_RIGHT</code></td><td><code>1</code></td><td>Right stick.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="pad-trigger" title="MediusPadTrigger" caption="Trigger of a controller">
        <pre class="api-signature">{`enum MediusPadTrigger : uint8_t`}</pre>
        <p>Whose pull <A href="/bindings/c/api#move"><code>medius_device_move_trigger</code></A> adds to, or whose effect <A href="/bindings/c/api#inject"><code>medius_device_output</code></A> sets.</p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Enumerator</th><th>Value</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>MEDIUS_PAD_TRIGGER_LEFT</code></td><td><code>0</code></td><td>Left trigger.</td></tr>
              <tr><td><code>MEDIUS_PAD_TRIGGER_RIGHT</code></td><td><code>1</code></td><td>Right trigger.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="pad-motion" title="MediusPadMotion" caption="Gyro or accelerometer axis">
        <pre class="api-signature">{`enum MediusPadMotion : uint8_t`}</pre>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Enumerator</th><th>Value</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>MEDIUS_PAD_MOTION_GYRO_X</code></td><td><code>0</code></td><td>Pitch, in thousandths of a degree a second. Positive as the far edge rises.</td></tr>
              <tr><td><code>MEDIUS_PAD_MOTION_GYRO_Y</code></td><td><code>1</code></td><td>Yaw. Positive as the controller turns left.</td></tr>
              <tr><td><code>MEDIUS_PAD_MOTION_GYRO_Z</code></td><td><code>2</code></td><td>Roll. Positive as the right side rises.</td></tr>
              <tr><td><code>MEDIUS_PAD_MOTION_ACCEL_X</code></td><td><code>3</code></td><td>Acceleration to the right, in millionths of g.</td></tr>
              <tr><td><code>MEDIUS_PAD_MOTION_ACCEL_Y</code></td><td><code>4</code></td><td>Acceleration upwards. Reads <code>1000000</code> lying flat.</td></tr>
              <tr><td><code>MEDIUS_PAD_MOTION_ACCEL_Z</code></td><td><code>5</code></td><td>Acceleration towards the user.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="pad-touch" title="MediusPadTouch" caption="Finger on the touchpad">
        <pre class="api-signature">{`enum MediusPadTouch : uint8_t`}</pre>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Enumerator</th><th>Value</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>MEDIUS_PAD_TOUCH_FIRST</code></td><td><code>0</code></td><td>The first finger, or a Steam Controller's left trackpad.</td></tr>
              <tr><td><code>MEDIUS_PAD_TOUCH_SECOND</code></td><td><code>1</code></td><td>The second finger, or a Steam Controller's right trackpad.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="pad-touch-axis" title="MediusPadTouchAxis" caption="Axis of a finger's position">
        <pre class="api-signature">{`enum MediusPadTouchAxis : uint8_t`}</pre>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Enumerator</th><th>Value</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>MEDIUS_PAD_TOUCH_AXIS_FIRST_X</code></td><td><code>2</code></td><td>The first finger's offset from the touchpad's centre, <code>-32768</code> to <code>32767</code>, right positive.</td></tr>
              <tr><td><code>MEDIUS_PAD_TOUCH_AXIS_FIRST_Y</code></td><td><code>3</code></td><td>The same, down positive.</td></tr>
              <tr><td><code>MEDIUS_PAD_TOUCH_AXIS_SECOND_X</code></td><td><code>4</code></td><td>The second finger, right positive.</td></tr>
              <tr><td><code>MEDIUS_PAD_TOUCH_AXIS_SECOND_Y</code></td><td><code>5</code></td><td>The second finger, down positive.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="pad-output" title="MediusPadOutput" caption="Motor, haptic, trigger effect or light">
        <pre class="api-signature">{`enum MediusPadOutput : uint8_t`}</pre>
        <p>Everything the PC sets on a controller.</p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Enumerator</th><th>Value</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>MEDIUS_PAD_OUTPUT_MOTOR_LOW</code></td><td><code>0</code></td><td>The heavy motor's level, <code>0</code> to <code>65535</code>.</td></tr>
              <tr><td><code>MEDIUS_PAD_OUTPUT_MOTOR_HIGH</code></td><td><code>1</code></td><td>The light motor's level.</td></tr>
              <tr><td><code>MEDIUS_PAD_OUTPUT_MOTOR_LEFT_TRIGGER</code></td><td><code>2</code></td><td>The left trigger motor's level.</td></tr>
              <tr><td><code>MEDIUS_PAD_OUTPUT_MOTOR_RIGHT_TRIGGER</code></td><td><code>3</code></td><td>The right trigger motor's level.</td></tr>
              <tr><td><code>MEDIUS_PAD_OUTPUT_HAPTIC_LEFT</code></td><td><code>4</code></td><td>The loudest sample of the left haptic's audio, <code>0</code> to <code>32768</code>.</td></tr>
              <tr><td><code>MEDIUS_PAD_OUTPUT_HAPTIC_RIGHT</code></td><td><code>5</code></td><td>The same for the right haptic.</td></tr>
              <tr><td><code>MEDIUS_PAD_OUTPUT_EFFECT_LEFT</code></td><td><code>6</code></td><td>The left trigger effect's strength, <code>0</code> to <code>8</code>.</td></tr>
              <tr><td><code>MEDIUS_PAD_OUTPUT_EFFECT_RIGHT</code></td><td><code>7</code></td><td>The right trigger effect's strength.</td></tr>
              <tr><td><code>MEDIUS_PAD_OUTPUT_LIGHT_COLOUR</code></td><td><code>8</code></td><td>The colour light's brightest part, <code>0</code> to <code>255</code>.</td></tr>
              <tr><td><code>MEDIUS_PAD_OUTPUT_LIGHT_PLAYER</code></td><td><code>9</code></td><td>The player lights, one bit a light.</td></tr>
              <tr><td><code>MEDIUS_PAD_OUTPUT_LIGHT_MUTE</code></td><td><code>10</code></td><td>The mute button's light: <code>0</code> off, <code>1</code> on, <code>2</code> pulsing.</td></tr>
              <tr><td><code>MEDIUS_PAD_OUTPUT_LIGHT_GUIDE</code></td><td><code>11</code></td><td>The guide button's light: its brightness, <code>0</code> off.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="pad-motor" title="MediusPadMotor" caption="Controller motor">
        <pre class="api-signature">{`enum MediusPadMotor : uint8_t`}</pre>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Enumerator</th><th>Value</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>MEDIUS_PAD_MOTOR_LOW</code></td><td><code>0</code></td><td>The heavy motor.</td></tr>
              <tr><td><code>MEDIUS_PAD_MOTOR_HIGH</code></td><td><code>1</code></td><td>The light motor.</td></tr>
              <tr><td><code>MEDIUS_PAD_MOTOR_LEFT_TRIGGER</code></td><td><code>2</code></td><td>The motor in the left trigger.</td></tr>
              <tr><td><code>MEDIUS_PAD_MOTOR_RIGHT_TRIGGER</code></td><td><code>3</code></td><td>The motor in the right trigger.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="pad-haptic" title="MediusPadHaptic" caption="Haptic, driven by audio">
        <pre class="api-signature">{`enum MediusPadHaptic : uint8_t`}</pre>
        <p>A haptic plays the PC's audio, so <code>medius_device_output</code> can't set one.</p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Enumerator</th><th>Value</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>MEDIUS_PAD_HAPTIC_LEFT</code></td><td><code>4</code></td><td>Left haptic.</td></tr>
              <tr><td><code>MEDIUS_PAD_HAPTIC_RIGHT</code></td><td><code>5</code></td><td>Right haptic.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="pad-light" title="MediusPadLight" caption="Light on a controller">
        <pre class="api-signature">{`enum MediusPadLight : uint8_t`}</pre>
        <p><A href="/library/output#values">Output</A> lists what each one takes.</p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Enumerator</th><th>Value</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>MEDIUS_PAD_LIGHT_COLOUR</code></td><td><code>8</code></td><td>The colour light.</td></tr>
              <tr><td><code>MEDIUS_PAD_LIGHT_PLAYER</code></td><td><code>9</code></td><td>The player lights.</td></tr>
              <tr><td><code>MEDIUS_PAD_LIGHT_MUTE</code></td><td><code>10</code></td><td>The mute button's light.</td></tr>
              <tr><td><code>MEDIUS_PAD_LIGHT_GUIDE</code></td><td><code>11</code></td><td>The guide button's light.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="key-light" title="MediusKeyLight" caption="Light on a keyboard">
        <pre class="api-signature">{`enum MediusKeyLight : uint8_t`}</pre>
        <p>A HID LED usage. Pass the usage itself for any other light, up to <code>63</code>; <A href="/bindings/c/types#kbd-caps"><code>MediusKbdCaps.lights</code></A> tells which the keyboard has.</p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Enumerator</th><th>Value</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>MEDIUS_KEY_LIGHT_NUM_LOCK</code></td><td><code>1</code></td><td>Num Lock.</td></tr>
              <tr><td><code>MEDIUS_KEY_LIGHT_CAPS_LOCK</code></td><td><code>2</code></td><td>Caps Lock.</td></tr>
              <tr><td><code>MEDIUS_KEY_LIGHT_SCROLL_LOCK</code></td><td><code>3</code></td><td>Scroll Lock.</td></tr>
              <tr><td><code>MEDIUS_KEY_LIGHT_COMPOSE</code></td><td><code>4</code></td><td>Compose.</td></tr>
              <tr><td><code>MEDIUS_KEY_LIGHT_KANA</code></td><td><code>5</code></td><td>Kana.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="pad-kind" title="MediusPadKind" caption="Kind of controller">
        <pre class="api-signature">{`enum MediusPadKind : uint8_t`}</pre>
        <p>The <code>kind</code> of a <A href="/bindings/c/types#pad-caps"><code>MediusPadCaps</code></A>. See <A href="/guide/compatibility#controllers">Compatibility</A>.</p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Enumerator</th><th>Value</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>MEDIUS_PAD_KIND_NONE</code></td><td><code>0</code></td><td>No controller.</td></tr>
              <tr><td><code>MEDIUS_PAD_KIND_GIP</code></td><td><code>1</code></td><td>An Xbox One or Xbox Series controller, or one licensed for them.</td></tr>
              <tr><td><code>MEDIUS_PAD_KIND_XINPUT</code></td><td><code>2</code></td><td>An Xbox 360 controller, or one in that mode.</td></tr>
              <tr><td><code>MEDIUS_PAD_KIND_DUAL_SENSE</code></td><td><code>3</code></td><td>A DualSense or DualSense Edge.</td></tr>
              <tr><td><code>MEDIUS_PAD_KIND_DS4</code></td><td><code>4</code></td><td>A DualShock 4.</td></tr>
              <tr><td><code>MEDIUS_PAD_KIND_SWITCH_PRO</code></td><td><code>5</code></td><td>A Switch Pro Controller.</td></tr>
              <tr><td><code>MEDIUS_PAD_KIND_STEAM</code></td><td><code>6</code></td><td>A Steam Controller, 2015 or 2026.</td></tr>
              <tr><td><code>MEDIUS_PAD_KIND_GENERIC</code></td><td><code>7</code></td><td>Any other HID joystick or controller.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="pad-effect-kind" title="MediusPadEffectKind" caption="Kind of trigger effect">
        <pre class="api-signature">{`enum MediusPadEffectKind : uint8_t`}</pre>
        <p>The <code>kind</code> of a <A href="/bindings/c/types#trigger-effect"><code>MediusTriggerEffect</code></A> or a <A href="/bindings/c/types#pad-output-event"><code>MediusPadEffect</code></A>.</p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Enumerator</th><th>Value</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>MEDIUS_PAD_EFFECT_KIND_OFF</code></td><td><code>0</code></td><td>No resistance.</td></tr>
              <tr><td><code>MEDIUS_PAD_EFFECT_KIND_FEEDBACK</code></td><td><code>1</code></td><td>Resistance from <code>start</code> to <code>end</code>.</td></tr>
              <tr><td><code>MEDIUS_PAD_EFFECT_KIND_WEAPON</code></td><td><code>2</code></td><td>Resistance from <code>start</code> that gives way at <code>end</code>.</td></tr>
              <tr><td><code>MEDIUS_PAD_EFFECT_KIND_VIBRATION</code></td><td><code>3</code></td><td>Vibration from <code>start</code> to <code>end</code>, at <code>hz</code>.</td></tr>
              <tr><td><code>MEDIUS_PAD_EFFECT_KIND_OTHER</code></td><td><code>255</code></td><td>Any other effect the PC sends, in <code>raw</code>.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="motion-kind" title="MediusMotionKind" caption="Which arm of a MediusMotion is set">
        <pre class="api-signature">{`enum MediusMotionKind : uint8_t`}</pre>
        <p>
          Tags the <A href="/bindings/c/types#motion"><code>MediusMotion</code></A> you build with{' '}
          <A href="/bindings/c/api#builders"><code>medius_motion_*</code></A>. See <A href="/library/move">Move</A>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Enumerator</th><th>Value</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>MEDIUS_MOTION_KIND_CURSOR</code></td><td><code>0</code></td><td><code>dx</code>/<code>dy</code> apply.</td></tr>
              <tr><td><code>MEDIUS_MOTION_KIND_WHEEL</code></td><td><code>1</code></td><td><code>wheel</code> applies.</td></tr>
              <tr><td><code>MEDIUS_MOTION_KIND_PAN</code></td><td><code>2</code></td><td><code>pan</code> applies (AC Pan, horizontal scroll).</td></tr>
              <tr><td><code>MEDIUS_MOTION_KIND_STICK</code></td><td><code>3</code></td><td><code>id</code>, <code>x</code> and <code>y</code> apply.</td></tr>
              <tr><td><code>MEDIUS_MOTION_KIND_TRIGGER</code></td><td><code>4</code></td><td><code>id</code> applies, and <code>x</code> is the value.</td></tr>
              <tr><td><code>MEDIUS_MOTION_KIND_GYRO</code></td><td><code>5</code></td><td><code>x</code>, <code>y</code> and <code>z</code> apply.</td></tr>
              <tr><td><code>MEDIUS_MOTION_KIND_ACCEL</code></td><td><code>6</code></td><td><code>x</code>, <code>y</code> and <code>z</code> apply.</td></tr>
              <tr><td><code>MEDIUS_MOTION_KIND_FINGER</code></td><td><code>7</code></td><td><code>id</code>, <code>x</code> and <code>y</code> apply.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="lock-target-kind" title="MediusLockTargetKind" caption="Which control a MediusLockTarget addresses">
        <pre class="api-signature">{`enum MediusLockTargetKind : uint8_t`}</pre>
        <p>
          The <code>kind</code> of a <A href="/bindings/c/types#lock-target"><code>MediusLockTarget</code></A>.
          See <A href="/library/lock">Lock</A>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Enumerator</th><th>Value</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>MEDIUS_LOCK_TARGET_KIND_X</code></td><td><code>0</code></td><td>Horizontal motion.</td></tr>
              <tr><td><code>MEDIUS_LOCK_TARGET_KIND_Y</code></td><td><code>1</code></td><td>Vertical motion.</td></tr>
              <tr><td><code>MEDIUS_LOCK_TARGET_KIND_WHEEL</code></td><td><code>2</code></td><td>Scroll wheel.</td></tr>
              <tr><td><code>MEDIUS_LOCK_TARGET_KIND_PAN</code></td><td><code>3</code></td><td>AC Pan (horizontal scroll).</td></tr>
              <tr><td><code>MEDIUS_LOCK_TARGET_KIND_USAGE</code></td><td><code>4</code></td><td>A momentary usage (the struct's <code>usage</code> field selects which).</td></tr>
              <tr><td><code>MEDIUS_LOCK_TARGET_KIND_PAD_AXIS</code></td><td><code>5</code></td><td>A stick axis or trigger (the struct's <code>id</code> field selects which).</td></tr>
              <tr><td><code>MEDIUS_LOCK_TARGET_KIND_PAD_MOTION</code></td><td><code>6</code></td><td>A gyro or accelerometer axis.</td></tr>
              <tr><td><code>MEDIUS_LOCK_TARGET_KIND_PAD_MOTOR</code></td><td><code>7</code></td><td>A motor.</td></tr>
              <tr><td><code>MEDIUS_LOCK_TARGET_KIND_PAD_HAPTIC</code></td><td><code>8</code></td><td>A haptic.</td></tr>
              <tr><td><code>MEDIUS_LOCK_TARGET_KIND_PAD_TOUCH_AXIS</code></td><td><code>9</code></td><td>One axis of a finger's position.</td></tr>
              <tr><td><code>MEDIUS_LOCK_TARGET_KIND_PAD_LIGHT</code></td><td><code>10</code></td><td>A controller's light.</td></tr>
              <tr><td><code>MEDIUS_LOCK_TARGET_KIND_PAD_EFFECT</code></td><td><code>11</code></td><td>The effect on a trigger.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="direction" title="MediusDirection" caption="Axis sign, usage edge, or transfer direction">
        <pre class="api-signature">{`enum MediusDirection : uint8_t`}</pre>
        <p>
          Its meaning depends on what it is attached to. The transfer direction applies to a{' '}
          <A href="/bindings/c/types#catch-filter"><code>MediusCatchFilter</code></A> naming a
          byte-oriented <A href="/bindings/c/types#catch-class">catch class</A>.
          See <A href="/native/commands/lock">LOCK</A> and <A href="/library/catch">Catch</A>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Enumerator</th><th>Value</th><th>Axis or value</th><th>Usage</th><th>Traffic-class filter</th></tr></thead>
            <tbody>
              <tr><td><code>MEDIUS_DIRECTION_BOTH</code></td><td><code>0</code></td><td>Both signs. A scale sets the two fixed signs and passes <code>WITH</code> / <code>AGAINST</code> in full.</td><td>Press and release.</td><td>Both directions.</td></tr>
              <tr><td><code>MEDIUS_DIRECTION_POSITIVE</code></td><td><code>1</code></td><td>Positive (<code>+</code>).</td><td>The press edge.</td><td>IN, device to PC.</td></tr>
              <tr><td><code>MEDIUS_DIRECTION_NEGATIVE</code></td><td><code>2</code></td><td>Negative (<code>-</code>).</td><td>The release edge.</td><td>OUT, PC to device.</td></tr>
              <tr><td><code>MEDIUS_DIRECTION_WITH</code></td><td><code>3</code></td><td>The sign the box is injecting.</td><td>Refused.</td><td>No meaning.</td></tr>
              <tr><td><code>MEDIUS_DIRECTION_AGAINST</code></td><td><code>4</code></td><td>The sign opposing it.</td><td>Refused.</td><td>No meaning.</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          Only an axis or value has a bearing, so <code>WITH</code> or <code>AGAINST</code> on a lock of
          a usage is <code>MEDIUS_STATUS_ERR_RELATIVE_DIRECTION</code>.
        </p>
        <div class="api-response-label">UNNAMED DIRECTION BYTES</div>
        <p>
          Direction parameters and struct fields are declared <code>uint8_t</code>, so a value no
          enumerator names can be passed. The library handles it at the boundary; it never reaches
          the wire.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Call</th><th>Comes back as</th></tr></thead>
            <tbody>
              <tr><td>Any call returning a <A href="/bindings/c/types#errors"><code>MediusStatus</code></A></td><td><code>MEDIUS_STATUS_ERR_INVALID_ARG</code>; no frame is sent.</td></tr>
              <tr><td><code>medius_locks_scale_of</code></td><td>It names no entry, so <code>MEDIUS_LOCK_SCALE_PASS</code>.</td></tr>
              <tr><td><code>medius_locks_is_locked</code></td><td>Unlocked, for the same reason.</td></tr>
              <tr><td><code>medius_catch_filter_with_direction</code></td><td>Stored, then refused at subscribe time, where there is a status to carry it.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="edge" title="MediusEdge" caption="Which edge of a source fires a clip trigger">
        <pre class="api-signature">{`enum MediusEdge : uint8_t`}</pre>
        <p>
          The edge of a <A href="/bindings/c/types#clip-trigger"><code>MediusClipTrigger</code></A>'s{' '}
          <code>on</code> source that runs its action. Same wire values as{' '}
          <A href="/bindings/c/types#direction"><code>MediusDirection</code></A>. A mouse axis or bus event has one edge, which reads back as <code>PRESS</code>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Enumerator</th><th>Value</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>MEDIUS_EDGE_BOTH</code></td><td><code>0</code></td><td>Both edges.</td></tr>
              <tr><td><code>MEDIUS_EDGE_PRESS</code></td><td><code>1</code></td><td>A usage goes down, or a value goes past <code>level</code>.</td></tr>
              <tr><td><code>MEDIUS_EDGE_RELEASE</code></td><td><code>2</code></td><td>A usage comes up, or a value comes back from <code>level</code>.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="clip-action" title="MediusClipAction" caption="Engine action a clip trigger drives">
        <pre class="api-signature">{`enum MediusClipAction : uint8_t`}</pre>
        <p>
          What a bound <A href="/bindings/c/types#clip-trigger"><code>MediusClipTrigger</code></A> or{' '}
          <A href="/bindings/c/types#clip-packet-trigger"><code>MediusClipPacketTrigger</code></A> does to
          the clip when it fires. The verbs match the <A href="/bindings/c/api#clip"><code>medius_clip_start/_stop/...</code></A> calls. See <A href="/library/clip">Clip</A>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Enumerator</th><th>Value</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>MEDIUS_CLIP_ACTION_START</code></td><td><code>0</code></td><td>Rewind and play (resume from a pause).</td></tr>
              <tr><td><code>MEDIUS_CLIP_ACTION_STOP</code></td><td><code>1</code></td><td>Stop and release what the clip holds and the auto-lock.</td></tr>
              <tr><td><code>MEDIUS_CLIP_ACTION_PAUSE</code></td><td><code>2</code></td><td>Halt mid-clip, retaining the cursor and what the clip holds.</td></tr>
              <tr><td><code>MEDIUS_CLIP_ACTION_RESUME</code></td><td><code>3</code></td><td>Continue from the paused cursor.</td></tr>
              <tr><td><code>MEDIUS_CLIP_ACTION_RESTART</code></td><td><code>4</code></td><td>Force a rewind and play, even mid-playback.</td></tr>
              <tr><td><code>MEDIUS_CLIP_ACTION_TOGGLE</code></td><td><code>5</code></td><td>Play if idle/paused, stop if playing.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="blanket" title="MediusBlanket" caption="Whole-group lock selector">
        <pre class="api-signature">{`enum MediusBlanket : uint8_t`}</pre>
        <p>A whole group: what <A href="/bindings/c/api#lock"><code>medius_device_lock_all/_unlock_all</code></A> block in one call, and what <A href="/bindings/c/api#clip"><code>medius_clip_set_autolock</code></A> locks while a clip plays. See <A href="/library/lock">Lock</A>.</p>
        <p>A clip's auto-lock scope is a mask of <code>1 &lt;&lt; MEDIUS_BLANKET_*</code> bits.</p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Enumerator</th><th>Value</th><th>Meaning</th><th>Direction</th></tr></thead>
            <tbody>
              <tr><td><code>MEDIUS_BLANKET_AIM</code></td><td><code>0</code></td><td>The X and Y cursor axes.</td><td>A sign or the relative pair, on each axis.</td></tr>
              <tr><td><code>MEDIUS_BLANKET_WHEEL</code></td><td><code>1</code></td><td>The wheel. A clip's auto-lock takes pan with it.</td><td>A sign or the relative pair.</td></tr>
              <tr><td><code>MEDIUS_BLANKET_BUTTONS</code></td><td><code>2</code></td><td>Every mouse button.</td><td>An edge, on each button.</td></tr>
              <tr><td><code>MEDIUS_BLANKET_KEYS</code></td><td><code>3</code></td><td>Every keyboard key and modifier.</td><td>An edge: <code>POSITIVE</code> blocks presses, <code>NEGATIVE</code> releases, <code>BOTH</code> both.</td></tr>
              <tr><td><code>MEDIUS_BLANKET_MEDIA</code></td><td><code>4</code></td><td>Every media (Consumer) usage.</td><td>An edge, as <code>KEYS</code>.</td></tr>
              <tr><td><code>MEDIUS_BLANKET_PAD_BUTTONS</code></td><td><code>5</code></td><td>Every controller button.</td><td>An edge, on each button.</td></tr>
              <tr><td><code>MEDIUS_BLANKET_PAD_AXES</code></td><td><code>6</code></td><td>Every stick axis and trigger.</td><td>A sign or the relative pair, on each axis.</td></tr>
              <tr><td><code>MEDIUS_BLANKET_PAD_MOTION</code></td><td><code>7</code></td><td>Every gyro and accelerometer axis.</td><td>A sign or the relative pair, on each axis.</td></tr>
              <tr><td><code>MEDIUS_BLANKET_PAD_TOUCH</code></td><td><code>8</code></td><td>Both fingers and their positions.</td><td>An edge on each finger, a sign on each position.</td></tr>
              <tr><td><code>MEDIUS_BLANKET_PAD_OUTPUTS</code></td><td><code>9</code></td><td>Every motor, haptic, trigger effect and light on a controller.</td><td>A sign, on each output.</td></tr>
              <tr><td><code>MEDIUS_BLANKET_KEY_LIGHTS</code></td><td><code>10</code></td><td>Every keyboard light.</td><td>An edge, on each light.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="led-target" title="MediusLedTarget" caption="Which chip's status LED to drive">
        <pre class="api-signature">{`enum MediusLedTarget : uint8_t`}</pre>
        <p>See <A href="/native/commands/led">LED</A>.</p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Enumerator</th><th>Value</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>MEDIUS_LED_TARGET_DEVICE</code></td><td><code>0</code></td><td>The device chip's LED.</td></tr>
              <tr><td><code>MEDIUS_LED_TARGET_HOST</code></td><td><code>1</code></td><td>The host chip's LED, relayed over the inter-chip link.</td></tr>
              <tr><td><code>MEDIUS_LED_TARGET_BOTH</code></td><td><code>2</code></td><td>Both LEDs at once.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="led-mode" title="MediusLedMode" caption="What to drive the LED to">
        <pre class="api-signature">{`enum MediusLedMode : uint8_t`}</pre>
        <p>See <A href="/library/led">LED</A>. <code>Solid</code> / <code>Blink</code> use the command's <code>level</code>.</p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Enumerator</th><th>Value</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>MEDIUS_LED_MODE_AUTO</code></td><td><code>0</code></td><td>Restore the chip's status display.</td></tr>
              <tr><td><code>MEDIUS_LED_MODE_OFF</code></td><td><code>1</code></td><td>LED dark.</td></tr>
              <tr><td><code>MEDIUS_LED_MODE_SOLID</code></td><td><code>2</code></td><td>Lit steadily at <code>level</code>.</td></tr>
              <tr><td><code>MEDIUS_LED_MODE_BLINK</code></td><td><code>3</code></td><td>Blinks at <code>level</code>.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="reboot-target" title="MediusRebootTarget" caption="Which chip to restart, and how">
        <pre class="api-signature">{`enum MediusRebootTarget : uint8_t`}</pre>
        <p>See <A href="/native/commands/admin">Admin</A>.</p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Enumerator</th><th>Value</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>MEDIUS_REBOOT_TARGET_DEVICE_DOWNLOAD</code></td><td><code>0</code></td><td>Device chip into ROM download mode (flash over the serial link).</td></tr>
              <tr><td><code>MEDIUS_REBOOT_TARGET_HOST_DOWNLOAD</code></td><td><code>1</code></td><td>Host chip into ROM download mode (flash over USB3).</td></tr>
              <tr><td><code>MEDIUS_REBOOT_TARGET_DEVICE_RUN</code></td><td><code>2</code></td><td>Restart the device chip and run its firmware.</td></tr>
              <tr><td><code>MEDIUS_REBOOT_TARGET_HOST_RUN</code></td><td><code>3</code></td><td>Restart the host chip and run its firmware.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="emit-mode" title="MediusEmitMode" caption="What paces injected motion">
        <pre class="api-signature">{`enum MediusEmitMode : uint8_t`}</pre>
        <p>See <A href="/library/options">Options</A>.</p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Enumerator</th><th>Value</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>MEDIUS_EMIT_MODE_LEARNED</code></td><td><code>0</code></td><td>Pace to the learnt native report rate (the default).</td></tr>
              <tr><td><code>MEDIUS_EMIT_MODE_INTERVAL</code></td><td><code>1</code></td><td>Pace to the clone's declared poll rate (its bInterval).</td></tr>
              <tr><td><code>MEDIUS_EMIT_MODE_FIXED</code></td><td><code>2</code></td><td>Pace to a fixed rate in Hz (snapped to 1000/n, capped 1 kHz).</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="render-mode" title="MediusRenderMode" caption="Texture the box renders motion with">
        <pre class="api-signature">{`enum MediusRenderMode : uint8_t`}</pre>
        <p>
          Passed to <A href="/bindings/c/api#led-admin-options"><code>medius_device_set_render</code></A>{' '}
          and returned in{' '}
          <A href="/bindings/c/types#render-status"><code>MediusRenderStatus</code></A>. See{' '}
          <A href="/library/options">Options</A>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Enumerator</th><th>Value</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>MEDIUS_RENDER_MODE_OFF</code></td><td><code>0</code></td><td>Even fill at the paced rate, no model.</td></tr>
              <tr><td><code>MEDIUS_RENDER_MODE_STOCK</code></td><td><code>1</code></td><td>Render with the bit-exact triangular smoother.</td></tr>
              <tr><td><code>MEDIUS_RENDER_MODE_DESPIKED</code></td><td><code>2</code></td><td>Render with the smoother's onset ramped rather than stepped. The boot default.</td></tr>
              <tr><td><code>MEDIUS_RENDER_MODE_UNSMOOTHED</code></td><td><code>3</code></td><td>Render with no smoother; the model receives the raw injection.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="catch-event-kind" title="MediusCatchEventKind" caption="Which arm of a MediusCatchEvent is set">
        <pre class="api-signature">{`enum MediusCatchEventKind : uint8_t`}</pre>
        <p>
          Which member of the <A href="/bindings/c/types#catch-event"><code>MediusCatchEvent</code></A>{' '}
          union to read. The last column lists the{' '}
          <A href="/bindings/c/types#catch-class"><code>MediusCatchClass</code></A> values that raise
          each kind. See <A href="/library/catch">Catch</A>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Enumerator</th><th>Value</th><th>Read</th><th>Raised by</th></tr></thead>
            <tbody>
              <tr><td><code>MEDIUS_CATCH_EVENT_KIND_MOTION</code></td><td><code>0</code></td><td><code>data.motion</code></td><td><code>AXIS</code></td></tr>
              <tr><td><code>MEDIUS_CATCH_EVENT_KIND_USAGES</code></td><td><code>1</code></td><td><code>data.usages</code></td><td><code>BTN</code>, <code>KEY</code>, <code>MEDIA</code>, <code>PAD_BTN</code>, <code>PAD_TOUCH</code>, <code>KEY_LIGHT</code></td></tr>
              <tr><td><code>MEDIUS_CATCH_EVENT_KIND_TRAFFIC</code></td><td><code>2</code></td><td><code>data.traffic</code></td><td><code>HID_IN</code>, <code>HID_OUT</code>, <code>VENDOR_INTERRUPT</code>, <code>VENDOR_BULK</code>, <code>CONTROL</code>, <code>EMIT</code>, <code>BUS</code>, <code>CLIP_TRANSFER</code></td></tr>
              <tr><td><code>MEDIUS_CATCH_EVENT_KIND_PAD_AXES</code></td><td><code>3</code></td><td><code>data.pad_axes</code></td><td><code>PAD_AXIS</code></td></tr>
              <tr><td><code>MEDIUS_CATCH_EVENT_KIND_PAD_MOTION</code></td><td><code>4</code></td><td><code>data.pad_motion</code></td><td><code>PAD_MOTION</code></td></tr>
              <tr><td><code>MEDIUS_CATCH_EVENT_KIND_PAD_TOUCH</code></td><td><code>5</code></td><td><code>data.pad_touch</code></td><td><code>PAD_TOUCH</code></td></tr>
              <tr><td><code>MEDIUS_CATCH_EVENT_KIND_PAD_OUTPUT</code></td><td><code>6</code></td><td><code>data.pad_output</code></td><td><code>PAD_OUTPUT</code></td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="clock-domain" title="MediusClockDomain" caption="Which chip's clock stamped an event">
        <pre class="api-signature">{`enum MediusClockDomain : uint8_t`}</pre>
        <p>
          The <code>clock</code> field of a <A href="/bindings/c/types#catch-event"><code>MediusCatchEvent</code></A>,
          beside <code>ts_us</code>. Where an event is tapped fixes its domain.
        </p>
        <p>
          The <A href="/native/hardware">box</A> is two ESP32-S3s (a{' '}
          <A href="/native/architecture">device chip and a host chip</A>) that boot independently.
          A stamp only compares with stamps from the <em>same</em> domain.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Enumerator</th><th>Value</th><th>Stamped</th><th>Carries</th></tr></thead>
            <tbody>
              <tr><td><code>MEDIUS_CLOCK_DOMAIN_HOST_CHIP</code></td><td><code>0</code></td><td>In USB interrupt context on the host chip, when the real device's transfer completed.</td><td>Input events, <code>HID_IN</code>, and native IN traffic on <code>VENDOR_INTERRUPT</code> / <code>VENDOR_BULK</code>.</td></tr>
              <tr><td><code>MEDIUS_CLOCK_DOMAIN_DEVICE_CHIP</code></td><td><code>1</code></td><td>At the tap on the device chip, the side facing the game PC.</td><td><code>HID_OUT</code>, <code>PAD_OUTPUT</code>, <code>KEY_LIGHT</code>, OUT traffic on <code>VENDOR_INTERRUPT</code> / <code>VENDOR_BULK</code>, a raw packet on a vendor IN endpoint, <code>CONTROL</code>, <code>EMIT</code>, <code>BUS</code>, <code>CLIP_TRANSFER</code>, and a <A href="/bindings/c/streams#start">starting state</A> the box sends.</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          Each clock is a box-local <code>uint32_t</code> of microseconds. It wraps every ~71.6
          minutes and returns to zero when its chip reboots. A stamp below the previous one is a
          wrap, a reboot, or a domain change.
        </p>
        <p>
          A <A href="/bindings/c/streams#timeline"><code>MediusTimeline</code></A> puts both on this
          machine's clock. The clock estimate in{' '}
          <A href="/bindings/c/types#catch-state"><code>MediusCatchState</code></A> relates the two
          box domains directly.
        </p>
      </DocSection>

      <DocSection id="input-event-kind" title="MediusInputKind" caption="Which arm of a MediusInputEvent is set">
        <pre class="api-signature">{`enum MediusInputKind : uint8_t`}</pre>
        <p>
          Tags a <A href="/bindings/c/types#input-event"><code>MediusInputEvent</code></A> off the{' '}
          <A href="/bindings/c/streams#input">decoded-input stream</A>. The box sends held-usage
          snapshots; the stream diffs them into these edges.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Enumerator</th><th>Value</th><th>Read</th></tr></thead>
            <tbody>
              <tr><td><code>MEDIUS_INPUT_KIND_PRESS</code></td><td><code>0</code></td><td><code>usage</code>: a momentary usage went down.</td></tr>
              <tr><td><code>MEDIUS_INPUT_KIND_RELEASE</code></td><td><code>1</code></td><td><code>usage</code>: a momentary usage came up.</td></tr>
              <tr><td><code>MEDIUS_INPUT_KIND_MOTION</code></td><td><code>2</code></td><td><code>dx</code> / <code>dy</code> / <code>dz</code> / <code>pan</code>: one relative-motion report.</td></tr>
              <tr><td><code>MEDIUS_INPUT_KIND_PAD_AXES</code></td><td><code>3</code></td><td><code>pad_axes</code>: the sticks and triggers.</td></tr>
              <tr><td><code>MEDIUS_INPUT_KIND_PAD_MOTION</code></td><td><code>4</code></td><td><code>pad_motion</code>: the gyro and accelerometer.</td></tr>
              <tr><td><code>MEDIUS_INPUT_KIND_PAD_TOUCH</code></td><td><code>5</code></td><td><code>pad_touch</code>: a finger's contact and position.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="log-level" title="MediusLogLevel" caption="Severity tag on a log line">
        <pre class="api-signature">{`enum MediusLogLevel : uint8_t`}</pre>
        <p>The severity of a <A href="/bindings/c/types#log-line"><code>MediusLogLine</code></A>. See <A href="/library/diagnostics">Logs &amp; counters</A>.</p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Enumerator</th><th>Value</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>MEDIUS_LOG_LEVEL_ERROR</code></td><td><code>0</code></td><td>A failure the box couldn't recover from.</td></tr>
              <tr><td><code>MEDIUS_LOG_LEVEL_WARN</code></td><td><code>1</code></td><td>Something off that the box handled.</td></tr>
              <tr><td><code>MEDIUS_LOG_LEVEL_INFO</code></td><td><code>2</code></td><td>Normal operational notices.</td></tr>
              <tr><td><code>MEDIUS_LOG_LEVEL_DEBUG</code></td><td><code>3</code></td><td>Detail for diagnosing a problem.</td></tr>
              <tr><td><code>MEDIUS_LOG_LEVEL_VERBOSE</code></td><td><code>4</code></td><td>The finest-grained trace output.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="catch-class" title="MediusCatchClass" caption="What a catch filter addresses">
        <pre class="api-signature">{`typedef uint8_t MediusCatchClass;   /* one MEDIUS_CATCH_CLASS_* value */`}</pre>
        <p>
          The class half of a <A href="/bindings/c/types#catch-filter"><code>MediusCatchFilter</code></A>,
          and the <code>class_</code> field of both{' '}
          <A href="/bindings/c/types#traffic-event"><code>MediusTrafficEvent</code></A> and{' '}
          <A href="/bindings/c/types#catch-state"><code>MediusCatchEntry</code></A>.
        </p>
        <p>
          Classes <code>0</code> to <code>3</code> and <code>12</code> to <code>17</code> are the same
          vocabulary <A href="/library/lock">Lock</A> uses; the rest address USB interfaces, endpoints and the bus, and arrive
          as byte-oriented traffic. See <A href="/library/catch">Catch</A>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Enumerator</th><th>Value</th><th><code>id</code> addresses</th><th>With <code>MEDIUS_CATCH_ID_ANY</code></th></tr></thead>
            <tbody>
              <tr><td><code>MEDIUS_CATCH_CLASS_BTN</code></td><td><code>0</code></td><td>A mouse button id.</td><td>Every button.</td></tr>
              <tr><td><code>MEDIUS_CATCH_CLASS_KEY</code></td><td><code>1</code></td><td>A HID keyboard usage (modifiers are <code>0xE0</code> to <code>0xE7</code>).</td><td>Every key and modifier.</td></tr>
              <tr><td><code>MEDIUS_CATCH_CLASS_MEDIA</code></td><td><code>2</code></td><td>A 16-bit Consumer usage.</td><td>Every media usage.</td></tr>
              <tr><td><code>MEDIUS_CATCH_CLASS_AXIS</code></td><td><code>3</code></td><td>A <A href="/bindings/c/types#axis"><code>MediusAxis</code></A>: X, Y, the wheel, or AC Pan.</td><td>Every axis.</td></tr>
              <tr><td><code>MEDIUS_CATCH_CLASS_HID_IN</code></td><td><code>4</code></td><td>A cloned HID interface number.</td><td>Every HID interface.</td></tr>
              <tr><td><code>MEDIUS_CATCH_CLASS_HID_OUT</code></td><td><code>5</code></td><td>An interrupt-OUT endpoint number.</td><td>Every interrupt-OUT endpoint.</td></tr>
              <tr><td><code>MEDIUS_CATCH_CLASS_VENDOR_INTERRUPT</code></td><td><code>6</code></td><td>A vendor interrupt endpoint number.</td><td>Every vendor interrupt endpoint.</td></tr>
              <tr><td><code>MEDIUS_CATCH_CLASS_VENDOR_BULK</code></td><td><code>7</code></td><td>A vendor bulk endpoint number.</td><td>Every vendor bulk endpoint.</td></tr>
              <tr><td><code>MEDIUS_CATCH_CLASS_CONTROL</code></td><td><code>8</code></td><td>A control endpoint number (<code>0</code> is EP0; on EP0, every class and vendor request and each standard request the clone relays).</td><td>Every control endpoint.</td></tr>
              <tr><td><code>MEDIUS_CATCH_CLASS_EMIT</code></td><td><code>9</code></td><td>An emitting endpoint number.</td><td>Every emitting endpoint.</td></tr>
              <tr><td><code>MEDIUS_CATCH_CLASS_BUS</code></td><td><code>10</code></td><td>Nothing; pass <code>MEDIUS_CATCH_ID_ANY</code>.</td><td>Every bus event.</td></tr>
              <tr><td><code>MEDIUS_CATCH_CLASS_CLIP_TRANSFER</code></td><td><code>11</code></td><td>The control endpoint number (<code>0</code> is EP0) a <A href="/bindings/c/api#clip">clip</A>'s transfer ran on.</td><td>Every control endpoint.</td></tr>
              <tr><td><code>MEDIUS_CATCH_CLASS_PAD_BTN</code></td><td><code>12</code></td><td>A <A href="/bindings/c/types#pad-button"><code>MediusPadButton</code></A>.</td><td>Every button.</td></tr>
              <tr><td><code>MEDIUS_CATCH_CLASS_PAD_AXIS</code></td><td><code>13</code></td><td>A <A href="/bindings/c/types#pad-axis"><code>MediusPadAxis</code></A>: a stick axis or trigger.</td><td>Every stick axis and trigger.</td></tr>
              <tr><td><code>MEDIUS_CATCH_CLASS_PAD_MOTION</code></td><td><code>14</code></td><td>A <A href="/bindings/c/types#pad-motion"><code>MediusPadMotion</code></A>: a gyro or accelerometer axis.</td><td>Every axis of both.</td></tr>
              <tr><td><code>MEDIUS_CATCH_CLASS_PAD_TOUCH</code></td><td><code>15</code></td><td>A <A href="/bindings/c/types#pad-touch"><code>MediusPadTouch</code></A>: a finger.</td><td>Both fingers.</td></tr>
              <tr><td><code>MEDIUS_CATCH_CLASS_PAD_OUTPUT</code></td><td><code>16</code></td><td>A <A href="/bindings/c/types#pad-output"><code>MediusPadOutput</code></A>: a motor, haptic, trigger effect or light.</td><td>Every output.</td></tr>
              <tr><td><code>MEDIUS_CATCH_CLASS_KEY_LIGHT</code></td><td><code>17</code></td><td>A <A href="/bindings/c/types#key-light"><code>MediusKeyLight</code></A>.</td><td>Every light.</td></tr>
              <tr><td><code>MEDIUS_CATCH_CLASS_ANY</code></td><td><code>0xFF</code></td><td>Nothing; must be <code>MEDIUS_CATCH_ID_ANY</code>.</td><td>Every class at once.</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          Test one with{' '}
          <A href="/bindings/c/api#inspectors"><code>medius_catch_class_is_input</code></A> (the eight
          parsed classes, which arrive decoded and carry no packet) or{' '}
          <A href="/bindings/c/api#inspectors"><code>medius_catch_class_is_traffic</code></A> (the
          eight byte-oriented ones).
        </p>
        <p>
          Where each class is tapped, and why a locked input still reports, is on{' '}
          <A href="/native/commands/catch#catch">Catch</A>.
        </p>
      </DocSection>

      <DocSection id="catch-filter" title="MediusCatchFilter" caption="One subscription entry: class, id, direction, capture">
        <pre class="api-signature">{`struct MediusCatchFilter {
    MediusCatchClass class_;      /* MEDIUS_CATCH_CLASS_*                   */
    uint16_t         id;          /* class-specific, or MEDIUS_CATCH_ID_ANY */
    uint8_t          direction;   /* MEDIUS_DIRECTION_*: edge, sign, or flow */
    uint8_t          capture;     /* 0 = whole packet; traffic classes only */
};`}</pre>
        <p>
          The array passed to{' '}
          <A href="/bindings/c/api#streams"><code>medius_device_catch_events</code></A> or{' '}
          <A href="/bindings/c/api#streams"><code>medius_device_input_events</code></A>. Build each
          with a <A href="/bindings/c/api#catch-filters"><code>medius_catch_filter_*</code></A>{' '}
          helper and narrow it with a modifier.
        </p>
        <p>
          Each element becomes one entry in the box's table; read the accepted set back with{' '}
          <A href="/bindings/c/api#queries"><code>medius_device_query_catch</code></A>. The field is{' '}
          <code>class_</code> because <code>class</code> is a C++ keyword.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>C type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>class_</code></td><td><A href="/bindings/c/types#catch-class"><code>MediusCatchClass</code></A></td><td>Which address space this entry subscribes in.</td></tr>
              <tr><td><code>id</code></td><td><code>uint16_t</code></td><td>The id inside that class, or <code>MEDIUS_CATCH_ID_ANY</code> for every id in it.</td></tr>
              <tr><td><code>direction</code></td><td><code>uint8_t</code>, a <A href="/bindings/c/types#direction"><code>MEDIUS_DIRECTION_*</code></A> value</td><td>For an input class, the press/release edge or the sign, as for a lock. For a traffic class, the transfer direction: <code>POSITIVE</code> is IN (device to PC), <code>NEGATIVE</code> is OUT (PC to device). No class is both, so the byte is unambiguous.</td></tr>
              <tr><td><code>capture</code></td><td><code>uint8_t</code></td><td>Bytes kept per event; <code>0</code> keeps the whole packet. Traffic classes only: any other class carries no packet, so a non-zero <code>capture</code> on one is refused with <code>MEDIUS_STATUS_ERR_CAPTURE_NOT_APPLICABLE</code>.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">SENTINELS AND CAPACITY</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Macro</th><th>Value</th><th>Means</th></tr></thead>
            <tbody>
              <tr><td><code>MEDIUS_CATCH_ID_ANY</code></td><td><code>65535</code></td><td>Every id in the class, as one table entry rather than one per id.</td></tr>
              <tr><td><code>MEDIUS_CATCH_CLASS_ANY</code></td><td><code>255</code></td><td>Every class. A real <code>id</code> beside it addresses nothing and is refused.</td></tr>
              <tr><td><code>MEDIUS_MAX_CATCH_ENTRIES</code></td><td><code>32</code></td><td>Entries the box's table holds; more fails the call with <code>MEDIUS_STATUS_ERR_CATCH_TABLE_FULL</code>.</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          <code>capture</code> is per entry, not box-wide: keep a 64-byte vendor interrupt report
          whole, and only 16 bytes of a bulk pipe traced for framing.
        </p>
        <p>
          The top-ranked matching entry's <code>capture</code> applies, so "everything at 16 bytes,
          except endpoint <code>3</code> in full" is two entries. Ranking:{' '}
          <A href="/native/commands/catch#matching">The table</A>.
        </p>
        <pre class="diagram">{`  a report arrives on VENDOR_INTERRUPT endpoint 3
          │
          ├─ exact   { class_ = VENDOR_INTERRUPT, id = 3 }       ──▶ resolves first
          ├─ blanket { class_ = VENDOR_INTERRUPT, id = ID_ANY }  ──▶ used if no exact entry
          └─ any     { class_ = ANY,              id = ID_ANY }  ──▶ used if neither matched
                     inside one tier: a named direction, then the earlier entry in your array`}</pre>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-c">{`/* every class and id, first 16 bytes only */
MediusCatchFilter blanket =
    medius_catch_filter_with_capture(medius_catch_filter_everything(), 16);

/* except this endpoint's IN traffic, kept whole */
MediusCatchFilter whole = medius_catch_filter_inbound(
    medius_catch_filter_traffic(MEDIUS_CATCH_CLASS_VENDOR_INTERRUPT, 3));

MediusCatchFilter filters[2] = { blanket, whole };
MediusEventStream *events = NULL;
medius_device_catch_events(dev, filters, 2, &events);`}</code></pre>
        <p>
          A malformed entry fails the whole call with a distinct{' '}
          <A href="/bindings/c/types#errors"><code>MediusStatus</code></A>.{' '}
          <A href="/bindings/c/api#inspectors"><code>medius_catch_filter_same_address</code></A> tests
          whether two filters name the same table entry, whatever their captures.
        </p>
      </DocSection>

      <DocSection id="key" title="MediusKey" caption="HID keyboard/keypad usage">
        <pre class="api-signature">{`typedef uint8_t MediusKey;   /* modifiers are 0xE0 to 0xE7 */`}</pre>
        <p>
          A raw{' '}
          <a href="https://www.usb.org/document-library/hid-usage-tables-14" target="_blank" rel="noreferrer">HID keyboard usage</a>{' '}
          for the <A href="/library/inject">key</A> calls: any usage byte, or a{' '}
          <code>MEDIUS_KEY_*</code> macro. Full set:{' '}
          <A href="/native/commands/usage#keycodes">Usage IDs</A>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Macro group</th><th>Example</th><th>Usage</th></tr></thead>
            <tbody>
              <tr><td>Letters</td><td><code>MEDIUS_KEY_A</code> .. <code>MEDIUS_KEY_Z</code></td><td><code>4</code> to <code>29</code></td></tr>
              <tr><td>Digits</td><td><code>MEDIUS_KEY_1</code> .. <code>MEDIUS_KEY_0</code></td><td><code>30</code> to <code>39</code></td></tr>
              <tr><td>Function</td><td><code>MEDIUS_KEY_F1</code> .. <code>MEDIUS_KEY_F12</code></td><td><code>58</code> to <code>69</code></td></tr>
              <tr><td>Editing / nav</td><td><code>MEDIUS_KEY_ENTER</code>, <code>_ESCAPE</code>, <code>_TAB</code>, <code>_SPACE</code>, <code>_INSERT</code>, <code>_HOME</code>, <code>_DELETE</code>, arrows</td><td>various</td></tr>
              <tr><td>Modifiers</td><td><code>MEDIUS_KEY_LEFT_CTRL</code> .. <code>MEDIUS_KEY_RIGHT_GUI</code></td><td><code>224</code> to <code>231</code> (<code>0xE0</code> to <code>0xE7</code>)</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="media-key" title="MediusMediaKey" caption="16-bit HID Consumer usage">
        <pre class="api-signature">{`typedef uint16_t MediusMediaKey;`}</pre>
        <p>
          A raw Consumer usage for the <A href="/library/inject">media</A> calls: any 16-bit usage,
          or a <code>MEDIUS_MEDIA_*</code> macro. Full set:{' '}
          <A href="/native/commands/usage#consumer">Usage IDs</A>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Macro</th><th>Usage</th><th>Macro</th><th>Usage</th></tr></thead>
            <tbody>
              <tr><td><code>MEDIUS_MEDIA_PLAY_PAUSE</code></td><td><code>205</code></td><td><code>MEDIUS_MEDIA_MUTE</code></td><td><code>226</code></td></tr>
              <tr><td><code>MEDIUS_MEDIA_NEXT_TRACK</code></td><td><code>181</code></td><td><code>MEDIUS_MEDIA_VOLUME_UP</code></td><td><code>233</code></td></tr>
              <tr><td><code>MEDIUS_MEDIA_PREV_TRACK</code></td><td><code>182</code></td><td><code>MEDIUS_MEDIA_VOLUME_DOWN</code></td><td><code>234</code></td></tr>
              <tr><td><code>MEDIUS_MEDIA_STOP</code></td><td><code>183</code></td><td><code>MEDIUS_MEDIA_PLAY</code></td><td><code>176</code></td></tr>
              <tr><td><code>MEDIUS_MEDIA_PAUSE</code></td><td><code>177</code></td><td></td><td></td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="frame-type" title="MediusFrameType" caption="Wire frame TYPE byte (mock only)">
        <pre class="api-signature">{`enum MediusFrameType : uint8_t   /* always defined; read only by the mock recorder */`}</pre>
        <p>
          The TYPE byte of a wire <A href="/native/frame">frame</A>, used with the mock recorder
          (<A href="/bindings/c/api#mock"><code>medius_mock_saw</code></A> / <A href="/bindings/c/api#mock"><code>medius_mock_recorded_frame</code></A>). See the{' '}
          <A href="/library/features/mock">mock feature</A>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Enumerator</th><th>Value</th><th>Enumerator</th><th>Value</th></tr></thead>
            <tbody>
              <tr><td><code>MEDIUS_FRAME_TYPE_MOVE</code></td><td><code>1</code></td><td><code>MEDIUS_FRAME_TYPE_LOCK</code></td><td><code>10</code></td></tr>
              <tr><td><code>MEDIUS_FRAME_TYPE_INJECT</code></td><td><code>3</code></td><td><code>MEDIUS_FRAME_TYPE_CATCH</code></td><td><code>11</code></td></tr>
              <tr><td><code>MEDIUS_FRAME_TYPE_RESET</code></td><td><code>4</code></td><td><code>MEDIUS_FRAME_TYPE_MOTION_EVENT</code></td><td><code>12</code></td></tr>
              <tr><td><code>MEDIUS_FRAME_TYPE_QUERY</code></td><td><code>5</code></td><td><code>MEDIUS_FRAME_TYPE_USAGE_EVENT</code></td><td><code>15</code></td></tr>
              <tr><td><code>MEDIUS_FRAME_TYPE_RESP</code></td><td><code>6</code></td><td><code>MEDIUS_FRAME_TYPE_OPTION</code></td><td><code>17</code></td></tr>
              <tr><td><code>MEDIUS_FRAME_TYPE_REBOOT_DL</code></td><td><code>7</code></td><td><code>MEDIUS_FRAME_TYPE_CLIP_APPEND</code></td><td><code>18</code></td></tr>
              <tr><td><code>MEDIUS_FRAME_TYPE_LOG</code></td><td><code>8</code></td><td><code>MEDIUS_FRAME_TYPE_CLIP_CTRL</code></td><td><code>19</code></td></tr>
              <tr><td><code>MEDIUS_FRAME_TYPE_LED</code></td><td><code>9</code></td><td><code>MEDIUS_FRAME_TYPE_CLIP_SET</code></td><td><code>20</code></td></tr>
              <tr><td><code>MEDIUS_FRAME_TYPE_TRAFFIC_EVENT</code></td><td><code>22</code></td><td><code>MEDIUS_FRAME_TYPE_CLIP_TRIGGER</code></td><td><code>21</code></td></tr>
              <tr><td><code>MEDIUS_FRAME_TYPE_UPDATE</code></td><td><code>23</code></td><td><code>MEDIUS_FRAME_TYPE_REWRITE</code></td><td><code>28</code></td></tr>
              <tr><td><code>MEDIUS_FRAME_TYPE_UPDATE_RESP</code></td><td><code>24</code></td><td><code>MEDIUS_FRAME_TYPE_PATCH</code></td><td><code>29</code></td></tr>
              <tr><td><code>MEDIUS_FRAME_TYPE_RAW</code></td><td><code>25</code></td><td><code>MEDIUS_FRAME_TYPE_TRANSFORM</code></td><td><code>30</code></td></tr>
              <tr><td><code>MEDIUS_FRAME_TYPE_TRANSFER</code></td><td><code>26</code></td><td><code>MEDIUS_FRAME_TYPE_OUTPUT</code></td><td><code>31</code></td></tr>
              <tr><td><code>MEDIUS_FRAME_TYPE_TRANSFER_RESP</code></td><td><code>27</code></td><td><code>MEDIUS_FRAME_TYPE_PAD_EVENT</code></td><td><code>32</code></td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="arguments" title="Argument structs" caption="Tagged values you build, then pass in">
        <p>
          PODs built with a helper and passed to a call; the <code>medius_*_*</code>{' '}
          constructors set the <code>kind</code> tag and the matching field.
        </p>
      </DocSection>

      <DocSection id="input" title="MediusUsage" caption="One momentary usage">
        <p>
          What <A href="/bindings/c/api#inject"><code>medius_device_inject</code></A> drives. Build with{' '}
          <A href="/bindings/c/api#builders"><code>medius_usage_button(...)</code></A>, <code>_key(...)</code>, <code>_media(...)</code>, <code>_pad_button(...)</code>, <code>_pad_touch(...)</code>, or <code>_key_light(...)</code>;{' '}
          <code>id</code> holds the button id or usage per <A href="/bindings/c/types#input-kind"><code>kind</code></A>.
          See <A href="/library/inject">Inject</A>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>C type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>kind</code></td><td><code>uint8_t</code></td><td>Which class <code>id</code> names, a <A href="/bindings/c/types#input-kind"><code>MediusClass</code></A> value.</td></tr>
              <tr><td><code>id</code></td><td><code>uint16_t</code></td><td>Button id, key usage, media usage, finger, or keyboard light.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="move-timing" title="MediusMoveTiming" caption="When a move is emitted">
        <pre class="api-signature">{`enum MediusMoveTiming : uint8_t`}</pre>
        <p>
          The <code>timing</code> argument of <A href="/bindings/c/api#move"><code>medius_device_move_axis</code></A>:
          follow <A href="/library/options#set-movement-riding">movement riding</A> and{' '}
          <A href="/library/options#set-spread">spreading</A>, or bypass both. See <A href="/library/move">Move</A>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Enumerator</th><th>Value</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>MEDIUS_MOVE_TIMING_RIDE</code></td><td><code>0</code></td><td>Follow both. While riding is on, wait for a native cursor move to carry the delta.</td></tr>
              <tr><td><code>MEDIUS_MOVE_TIMING_NOW</code></td><td><code>1</code></td><td>Emit whole on the next report, native or not, whatever either is set to.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="pending-motion" title="MediusPendingMotion" caption="What a move does to held motion">
        <pre class="api-signature">{`enum MediusPendingMotion : uint8_t`}</pre>
        <p>
          The <code>pending</code> argument of <A href="/bindings/c/api#move"><code>medius_device_move_axis</code></A>.
          <code>_FLUSH</code> and <code>_DISCARD</code> also skip <A href="/library/options#set-spread">spreading</A> for this move. See <A href="/library/move">Move</A>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Enumerator</th><th>Value</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>MEDIUS_PENDING_MOTION_KEEP</code></td><td><code>0</code></td><td>Leave motion held by riding as it is.</td></tr>
              <tr><td><code>MEDIUS_PENDING_MOTION_FLUSH</code></td><td><code>1</code></td><td>Emit held motion now, ignoring the ride window.</td></tr>
              <tr><td><code>MEDIUS_PENDING_MOTION_DISCARD</code></td><td><code>2</code></td><td>Drop held motion.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="motion" title="MediusMotion" caption="One control and its move for move_axis">
        <p>
          What <A href="/bindings/c/api#move"><code>medius_device_move_axis</code></A> moves. Build with a{' '}
          <A href="/bindings/c/api#builders"><code>medius_motion_*</code></A> helper. See{' '}
          <A href="/library/move">Move</A>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>C type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>kind</code></td><td><code>uint8_t</code></td><td>A <A href="/bindings/c/types#motion-kind"><code>MEDIUS_MOTION_KIND_*</code></A> value, which names the live fields.</td></tr>
              <tr><td><code>dx</code></td><td><code>int16_t</code></td><td>X motion (Cursor only).</td></tr>
              <tr><td><code>dy</code></td><td><code>int16_t</code></td><td>Y motion (Cursor only).</td></tr>
              <tr><td><code>wheel</code></td><td><code>int16_t</code></td><td>Scroll delta (Wheel only).</td></tr>
              <tr><td><code>pan</code></td><td><code>int16_t</code></td><td>AC Pan delta (Pan only).</td></tr>
              <tr><td><code>id</code></td><td><code>uint8_t</code></td><td>The <A href="/bindings/c/types#pad-stick"><code>MediusPadStick</code></A>, <A href="/bindings/c/types#pad-trigger"><code>MediusPadTrigger</code></A> or <A href="/bindings/c/types#pad-touch"><code>MediusPadTouch</code></A> (Stick, Trigger and Finger only).</td></tr>
              <tr><td><code>x</code>, <code>y</code>, <code>z</code></td><td><code>int32_t</code></td><td>The value of a stick, trigger (<code>x</code>), sensor or finger, in the units of <A href="/library/move">Move</A>.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="lock-target" title="MediusLockTarget" caption="What a lock or transform acts on">
        <p>
          Passed to <A href="/bindings/c/api#lock"><code>medius_device_lock</code></A> / <code>_unlock</code> and the{' '}
          <A href="/bindings/c/api#transforms">transform calls</A>. Build it with a{' '}
          <A href="/bindings/c/api#builders"><code>medius_lock_target_*</code></A> helper. See <A href="/library/lock">Lock</A>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>C type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>kind</code></td><td><code>uint8_t</code></td><td>Which control, a <A href="/bindings/c/types#lock-target-kind"><code>MediusLockTargetKind</code></A> value.</td></tr>
              <tr><td><code>usage</code></td><td><A href="/bindings/c/types#input"><code>MediusUsage</code></A></td><td>The momentary usage, when <code>kind == USAGE</code>.</td></tr>
              <tr><td><code>id</code></td><td><code>uint16_t</code></td><td>The axis, motor, haptic, trigger or light, when <code>kind</code> is a <code>PAD</code> kind.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="output-target" title="MediusOutputTarget" caption="Which motor, trigger effect or light to set">
        <p>
          Passed to <A href="/bindings/c/api#inject"><code>medius_device_output</code></A> and{' '}
          <code>medius_device_release_output</code>. Build it with a{' '}
          <A href="/bindings/c/api#builders"><code>medius_output_target_*</code></A> helper.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>C type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>kind</code></td><td><code>uint8_t</code></td><td>A <code>MEDIUS_OUTPUT_TARGET_KIND_*</code> value, below.</td></tr>
              <tr><td><code>id</code></td><td><code>uint16_t</code></td><td>The control, in the ids <code>kind</code> names.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th><code>MEDIUS_OUTPUT_TARGET_KIND_*</code></th><th>Number</th><th><code>id</code></th><th>Takes</th></tr></thead>
            <tbody>
              <tr><td><code>_PAD_MOTOR</code></td><td><code>0</code></td><td><A href="/bindings/c/types#pad-motor"><code>MediusPadMotor</code></A></td><td>A level.</td></tr>
              <tr><td><code>_PAD_TRIGGER</code></td><td><code>1</code></td><td><A href="/bindings/c/types#pad-trigger"><code>MediusPadTrigger</code></A></td><td>An effect.</td></tr>
              <tr><td><code>_PAD_LIGHT</code></td><td><code>2</code></td><td><A href="/bindings/c/types#pad-light"><code>MediusPadLight</code></A></td><td>A colour for <code>_COLOUR</code>, a level for the others.</td></tr>
              <tr><td><code>_KEY_LIGHT</code></td><td><code>3</code></td><td><A href="/bindings/c/types#key-light"><code>MediusKeyLight</code></A></td><td>On or off.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="output-value" title="MediusOutputValue" caption="What to set an output to">
        <p>
          Build it with a <A href="/bindings/c/api#builders"><code>medius_output_value_*</code></A>{' '}
          helper, which fills the field <code>kind</code> names and sets the rest to <code>0</code>.
          Each target's range is on <A href="/library/output#values">Output</A>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>C type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>kind</code></td><td><code>uint8_t</code></td><td>Which field is live: <code>MEDIUS_OUTPUT_VALUE_KIND_LEVEL</code> 0, <code>_ON</code> 1, <code>_COLOUR</code> 2 or <code>_EFFECT</code> 3.</td></tr>
              <tr><td><code>level</code></td><td><code>int32_t</code></td><td>A motor's level, or a player, mute or guide light's value.</td></tr>
              <tr><td><code>on</code></td><td><code>uint8_t</code></td><td>A keyboard light: 1 lit, 0 dark.</td></tr>
              <tr><td><code>r</code>, <code>g</code>, <code>b</code></td><td><code>uint8_t</code></td><td>A colour light's red, green and blue.</td></tr>
              <tr><td><code>effect</code></td><td><A href="/bindings/c/types#trigger-effect"><code>MediusTriggerEffect</code></A></td><td>A trigger's effect.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="trigger-effect" title="MediusTriggerEffect" caption="Trigger effect to set">
        <p>
          Build it with a <A href="/bindings/c/api#builders"><code>medius_trigger_effect_*</code></A>{' '}
          helper. The effect the PC set is a{' '}
          <A href="/bindings/c/types#pad-output-event"><code>MediusPadEffect</code></A>. The zones each
          kind takes are on <A href="/library/output#trigger-effect">Output</A>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>C type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>kind</code></td><td><code>uint8_t</code></td><td>A <A href="/bindings/c/types#pad-effect-kind"><code>MediusPadEffectKind</code></A> value, any but <code>_OTHER</code>.</td></tr>
              <tr><td><code>start</code>, <code>end</code></td><td><code>uint8_t</code></td><td>The effect's first and last zone. A zone is a tenth of the trigger's pull, <code>0</code> at rest.</td></tr>
              <tr><td><code>strength</code></td><td><code>uint8_t</code></td><td><code>1</code> to <code>8</code>.</td></tr>
              <tr><td><code>hz</code></td><td><code>uint8_t</code></td><td>A vibration's frequency, <code>1</code> to <code>255</code>.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="values" title="Query values" caption="PODs written through a query's out-param">
        <p>
          Each <A href="/bindings/c/api#queries"><code>medius_device_query_*</code></A> / <code>_caps</code> / <code>_counters</code> call
          fills one of these by value. Canonical field docs are on{' '}
          <A href="/library/types/structs">Structs</A>; query semantics on{' '}
          <A href="/native/commands/requests#requests">Requests</A>.
        </p>
      </DocSection>

      <DocSection id="version" title="MediusVersion" caption="Decoded firmware version and box name">
        <p>From <A href="/bindings/c/api#queries"><code>medius_device_query_version</code></A>. Set the box's <code>name</code> with <A href="/bindings/c/api#led-admin-options"><code>medius_device_set_name</code></A>.</p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>C type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>proto_ver</code></td><td><code>uint8_t</code></td><td>Wire-protocol version the firmware speaks.</td></tr>
              <tr><td><code>fw_major</code></td><td><code>uint8_t</code></td><td>Firmware major version.</td></tr>
              <tr><td><code>fw_minor</code></td><td><code>uint8_t</code></td><td>Firmware minor version.</td></tr>
              <tr><td><code>fw_patch</code></td><td><code>uint8_t</code></td><td>Firmware patch version.</td></tr>
              <tr><td><code>mac</code></td><td><code>uint8_t[6]</code></td><td>The device chip's base MAC, a stable per-box id.</td></tr>
              <tr><td><code>name</code></td><td><code>char[MEDIUS_MAX_NAME]</code></td><td>The box's human-readable name (NUL-terminated; a synthesised default when unset).</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="health" title="MediusHealth" caption="Box readiness flags (each 0 or 1)">
        <p>From <A href="/bindings/c/api#queries"><code>medius_device_query_health</code></A>.</p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>C type</th><th>True (1) when</th></tr></thead>
            <tbody>
              <tr><td><code>link_up</code></td><td><code>uint8_t</code></td><td>The link to the host chip is up.</td></tr>
              <tr><td><code>mouse_attached</code></td><td><code>uint8_t</code></td><td>A real mouse is plugged in.</td></tr>
              <tr><td><code>clone_configured</code></td><td><code>uint8_t</code></td><td>The PC has set up the clone.</td></tr>
              <tr><td><code>injection_active</code></td><td><code>uint8_t</code></td><td>At least one injected press, move or output is held.</td></tr>
              <tr><td><code>rate_confident</code></td><td><code>uint8_t</code></td><td>A mouse or controller is bound and the native-rate estimator window is full.</td></tr>
              <tr><td><code>lock_on</code></td><td><code>uint8_t</code></td><td>At least one input is not at a full pass (blocked or weighed).</td></tr>
              <tr><td><code>catch_on</code></td><td><code>uint8_t</code></td><td>A catch subscription is streaming.</td></tr>
              <tr><td><code>kbd_attached</code></td><td><code>uint8_t</code></td><td>A keyboard is attached, cloned, and injectable.</td></tr>
              <tr><td><code>rewrite_on</code></td><td><code>uint8_t</code></td><td>The rewrite-rule table is non-empty.</td></tr>
              <tr><td><code>patch_on</code></td><td><code>uint8_t</code></td><td>A descriptor-patch set is applied to the clone.</td></tr>
              <tr><td><code>transform_on</code></td><td><code>uint8_t</code></td><td>A field transform is active.</td></tr>
              <tr><td><code>pad_attached</code></td><td><code>uint8_t</code></td><td>A controller is attached. Behind a dongle, one is connected to it.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="device-info" title="MediusDeviceInfo" caption="Cloned device's USB identity, kind, and product">
        <p>From <A href="/bindings/c/api#queries"><code>medius_device_device_info</code></A>. All-zero/empty when nothing is cloned, which <A href="/bindings/c/api#inspectors"><code>medius_device_info_is_cloned</code></A> tests. A clone with no HID interface (<code>n_hid</code> 0) still has its identity filled in. <code>product</code> is NUL-terminated ASCII, with <code>?</code> for each non-ASCII character.</p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>C type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>vid</code></td><td><code>uint16_t</code></td><td>USB vendor id (idVendor).</td></tr>
              <tr><td><code>pid</code></td><td><code>uint16_t</code></td><td>USB product id (idProduct).</td></tr>
              <tr><td><code>bcd_device</code></td><td><code>uint16_t</code></td><td>Device release (bcdDevice).</td></tr>
              <tr><td><code>bcd_usb</code></td><td><code>uint16_t</code></td><td>USB version (bcdUSB), e.g. <code>0x0200</code>.</td></tr>
              <tr><td><code>has_serial</code></td><td><code>uint8_t</code></td><td>The clone serves a serial string.</td></tr>
              <tr><td><code>has_bos</code></td><td><code>uint8_t</code></td><td>The clone serves a BOS descriptor.</td></tr>
              <tr><td><code>kind</code></td><td><code>uint8_t</code></td><td>The real device's primary kind, a <A href="/bindings/c/types#device-kind"><code>MEDIUS_DEVICE_KIND_*</code></A> value.</td></tr>
              <tr><td><code>product</code></td><td><code>char[MEDIUS_MAX_PRODUCT]</code></td><td>The product string (NUL-terminated; empty when none).</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="caps" title="MediusCaps" caption="Whole cloned device's capabilities">
        <p>
          From <A href="/bindings/c/api#queries"><code>medius_device_caps</code></A>: a mouse, a keyboard and a controller part plus the
          change-driven flags. Test it with <A href="/bindings/c/api#inspectors"><code>medius_caps_has_mouse</code></A>,{' '}
          <A href="/bindings/c/api#inspectors"><code>medius_caps_has_keyboard</code></A>, <A href="/bindings/c/api#inspectors"><code>medius_caps_has_pad</code></A>, <A href="/bindings/c/api#inspectors"><code>medius_caps_is_composite</code></A>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>C type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>mouse</code></td><td><A href="/bindings/c/types#mouse-caps"><code>MediusMouseCaps</code></A></td><td>The mouse half (all-zero when no mouse is bound).</td></tr>
              <tr><td><code>keyboard</code></td><td><A href="/bindings/c/types#kbd-caps"><code>MediusKbdCaps</code></A></td><td>The keyboard half (all-zero when no keyboard is bound).</td></tr>
              <tr><td><code>mouse_change_driven</code></td><td><code>uint8_t</code></td><td>Always 0: mouse motion is continuous, so it has a learned cadence.</td></tr>
              <tr><td><code>kbd_change_driven</code></td><td><code>uint8_t</code></td><td>1 when a keyboard is bound: it reports only on a key change.</td></tr>
              <tr><td><code>pad</code></td><td><A href="/bindings/c/types#pad-caps"><code>MediusPadCaps</code></A></td><td>The controller part (all-zero when no controller is bound).</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="mouse-caps" title="MediusMouseCaps" caption="What the cloned mouse can do">
        <p>The mouse half of <A href="/bindings/c/types#caps"><code>MediusCaps</code></A>; all-zero when no mouse interface is bound.</p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>C type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>n_buttons</code></td><td><code>uint8_t</code></td><td>Buttons the mouse report carries.</td></tr>
              <tr><td><code>has_x</code></td><td><code>uint8_t</code></td><td>The report carries an X axis.</td></tr>
              <tr><td><code>has_y</code></td><td><code>uint8_t</code></td><td>The report carries a Y axis.</td></tr>
              <tr><td><code>has_wheel</code></td><td><code>uint8_t</code></td><td>The report carries a wheel.</td></tr>
              <tr><td><code>pan</code></td><td><code>uint8_t</code></td><td>The report carries AC Pan (horizontal scroll).</td></tr>
              <tr><td><code>has_report_id</code></td><td><code>uint8_t</code></td><td>The mouse report sits behind a HID report ID.</td></tr>
              <tr><td><code>n_hid</code></td><td><code>uint8_t</code></td><td>Cloned HID interfaces; <code>&gt;1</code> = composite.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="kbd-caps" title="MediusKbdCaps" caption="What the cloned keyboard can do">
        <p>
          The keyboard half of <A href="/bindings/c/types#caps"><code>MediusCaps</code></A>; all-zero
          when no keyboard is bound. <code>n_keys == 0xFF</code> signals an NKRO bitmap.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>C type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>n_keys</code></td><td><code>uint8_t</code></td><td>Keycode-array slots, or <code>0xFF</code> for an NKRO bitmap.</td></tr>
              <tr><td><code>nkro</code></td><td><code>uint8_t</code></td><td>The keyboard reports an NKRO bitmap.</td></tr>
              <tr><td><code>has_consumer</code></td><td><code>uint8_t</code></td><td>A Consumer collection is present (media injectable).</td></tr>
              <tr><td><code>has_system</code></td><td><code>uint8_t</code></td><td>A system-control collection is present (relayed only).</td></tr>
              <tr><td><code>has_report_id</code></td><td><code>uint8_t</code></td><td>The keyboard report sits behind a HID report ID.</td></tr>
              <tr><td><code>lights</code></td><td><code>uint64_t</code></td><td>The lights it has, one bit per <A href="/bindings/c/types#key-light"><code>MediusKeyLight</code></A>.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="pad-caps" title="MediusPadCaps" caption="What the cloned controller has">
        <p>
          The controller part of <A href="/bindings/c/types#caps"><code>MediusCaps</code></A>; all-zero when no controller is bound.
          Each mask has one bit per id: <code>caps.pad.buttons &gt;&gt; MEDIUS_PAD_BUTTON_SOUTH &amp; 1</code>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>C type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>kind</code></td><td><code>uint8_t</code></td><td>Which kind of controller, a <A href="/bindings/c/types#pad-kind"><code>MediusPadKind</code></A> value.</td></tr>
              <tr><td><code>buttons</code></td><td><code>uint64_t</code></td><td>The buttons it has, by <A href="/bindings/c/types#pad-button"><code>MediusPadButton</code></A>.</td></tr>
              <tr><td><code>axes</code></td><td><code>uint8_t</code></td><td>The stick axes and triggers, by <A href="/bindings/c/types#pad-axis"><code>MediusPadAxis</code></A>.</td></tr>
              <tr><td><code>motion</code></td><td><code>uint8_t</code></td><td>The gyro and accelerometer axes, by <A href="/bindings/c/types#pad-motion"><code>MediusPadMotion</code></A>.</td></tr>
              <tr><td><code>touch</code></td><td><code>uint8_t</code></td><td>The fingers its touchpad reports, by <A href="/bindings/c/types#pad-touch"><code>MediusPadTouch</code></A>.</td></tr>
              <tr><td><code>outputs</code></td><td><code>uint16_t</code></td><td>The motors, haptics, trigger effects and lights, by <A href="/bindings/c/types#pad-output"><code>MediusPadOutput</code></A>.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="rate" title="MediusRate" caption="Native report rate and clone poll period">
        <p>
          From <A href="/bindings/c/api#queries"><code>medius_device_query_rate</code></A>. Convert to Hz with{' '}
          <A href="/bindings/c/api#inspectors"><code>medius_rate_native_hz(rate, &amp;hz)</code></A> (returns false when there's no
          continuous cadence).
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>C type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>native_period_us</code></td><td><code>uint16_t</code></td><td>Realised native period in µs; <code>0</code> = not learned, or change-driven.</td></tr>
              <tr><td><code>poll_period_us</code></td><td><code>uint16_t</code></td><td>Poll period of the clone's inject endpoint, in µs.</td></tr>
              <tr><td><code>confident</code></td><td><code>uint8_t</code></td><td>The estimator window is full and the value is trustworthy.</td></tr>
              <tr><td><code>change_driven</code></td><td><code>uint8_t</code></td><td>The active input is event-driven (keyboard, media, or a controller that reports on change), so there is no continuous cadence.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="chipfirmware" title="MediusChipFirmware" caption="What one chip is running">
        <p>
          One chip's half of{' '}
          <A href="/bindings/c/api#update"><code>medius_device_firmware_info</code></A>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>C type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>major</code>, <code>minor</code>, <code>patch</code></td><td><code>uint8_t</code></td><td>The firmware version this chip is running.</td></tr>
              <tr><td><code>slot</code></td><td><code>uint8_t</code></td><td>Which app slot it booted: <code>0</code> or <code>1</code>.</td></tr>
              <tr><td><code>state</code></td><td><code>uint8_t</code></td><td>Image state: <code>0</code> new, <code>1</code> pending-verify, <code>2</code> valid, <code>3</code> invalid, <code>4</code> aborted, <code>0xFF</code> unknown. See <A href="/native/commands/update#rollback">rollback</A>.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="firmwareinfo" title="MediusFirmwareInfo" caption="Both chips, and what is staged">
        <p>
          From <A href="/bindings/c/api#update"><code>medius_device_firmware_info</code></A>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>C type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>device</code></td><td><A href="/bindings/c/types#chipfirmware"><code>MediusChipFirmware</code></A></td><td>The PC-facing chip.</td></tr>
              <tr><td><code>host_present</code></td><td><code>uint8_t</code></td><td><code>0</code> when the host chip has not replied over the inter-chip link; <code>host</code> is then meaningless.</td></tr>
              <tr><td><code>host</code></td><td><A href="/bindings/c/types#chipfirmware"><code>MediusChipFirmware</code></A></td><td>The chip that reads the real device.</td></tr>
              <tr><td><code>slot_size</code></td><td><code>uint32_t</code></td><td>Usable bytes in a spare slot; the same on both chips.</td></tr>
              <tr><td><code>device_staged</code></td><td><code>uint8_t</code></td><td>An image is written and waiting to be activated.</td></tr>
              <tr><td><code>host_staged</code></td><td><code>uint8_t</code></td><td>The same, for the host chip.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="update-error" title="MediusUpdateError" caption="Update op the box refused, and why">
        <p>
          From <A href="/bindings/c/api#update"><code>medius_last_error_update</code></A> after{' '}
          <code>MEDIUS_STATUS_ERR_UPDATE</code>. A confirm that timed out gives op 0 and status{' '}
          <code>0x1B</code>, the refusal the next update would meet.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>C type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>op</code></td><td><code>uint8_t</code></td><td>0 begin, 1 data, 2 end, 3 abort, 4 activate.</td></tr>
              <tr><td><code>status</code></td><td><code>uint8_t</code></td><td>The <A href="/native/commands/update#resp">update status</A>, such as <code>0x1B</code> for a chip on probation.</td></tr>
              <tr><td><code>arg</code></td><td><code>uint32_t</code></td><td>The status argument; what it holds depends on the status.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="stats" title="MediusStats" caption="Box-side delivery / telemetry counters">
        <p>From <A href="/bindings/c/api#queries"><code>medius_device_query_stats</code></A>. Nonzero <code>tx_drops</code>: input was lost between the box and the game PC. Nonzero <code>tx_wedges</code>: an endpoint to the game PC stalled and the box recovered it. Nonzero <code>link_rx_drops</code> or <code>host_rx_drops</code>: input was lost between the box's two chips. <code>relay_drops</code> counts relayed traffic and commands that went no further, never lost native input.</p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>C type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>inject_emits</code></td><td><code>uint32_t</code></td><td>Pure-injection reports emitted.</td></tr>
              <tr><td><code>tx_drops</code></td><td><code>uint16_t</code></td><td>Reports never emitted to the game PC: one the clone's IN queue could not hold, one the host chip's forwarder or link could not take, or one cut short when a setting switch, a halt or a suspend stopped its stream (should stay 0).</td></tr>
              <tr><td><code>tx_merges</code></td><td><code>uint16_t</code></td><td>Backed-up reports merged instead of queued.</td></tr>
              <tr><td><code>tx_maxdepth</code></td><td><code>uint8_t</code></td><td>Deepest the TX queue has reached.</td></tr>
              <tr><td><code>tx_wedges</code></td><td><code>uint8_t</code></td><td>Wedged-endpoint recoveries.</td></tr>
              <tr><td><code>wakeups</code></td><td><code>uint16_t</code></td><td>Remote wakeups the clone signalled to the game PC, for the real device or an injection.</td></tr>
              <tr><td><code>reset_count</code></td><td><code>uint16_t</code></td><td>USB bus resets seen.</td></tr>
              <tr><td><code>config_count</code></td><td><code>uint16_t</code></td><td>SET_CONFIGURATION events (re-enumerations).</td></tr>
              <tr><td><code>link_rx_drops</code></td><td><code>uint32_t</code></td><td>Input frames the device chip could not take off the link from the host chip, and frames that came damaged (should stay 0).</td></tr>
              <tr><td><code>host_rx_drops</code></td><td><code>uint32_t</code></td><td>The same count on the host chip, relayed over the link (should stay 0).</td></tr>
              <tr><td><code>relay_drops</code></td><td><code>uint32_t</code></td><td>Relayed traffic and commands that went no further, none of it native input. See <A href="/native/commands/requests#relay-drops">what counts</A>.</td></tr>
              <tr><td><code>session</code></td><td><code>uint16_t</code></td><td>Times the box released some or all of the session state a host set. 0 at boot; it wraps, so compare for inequality. The library watches it for <A href="/library/lifecycle#restart">session recovery</A>.</td></tr>
              <tr><td><code>host_restarts</code></td><td><code>uint16_t</code></td><td>Restarts of the host chip since the device chip booted. A host-chip restart is too short to drop the inter-chip link, so nothing else counts it. Should stay 0 outside a <A href="/bindings/c/api#update"><code>medius_device_update_firmware</code></A> or a <A href="/bindings/c/api#led-admin-options"><code>medius_device_reboot</code></A>.</td></tr>
              <tr><td><code>audio_in_drops</code></td><td><code>uint32_t</code></td><td>Audio packets lost from the real device to the PC, such as a controller's microphone. Should stay 0 with <A href="/library/options#set-exact-polling">exact polling</A> on.</td></tr>
              <tr><td><code>audio_out_drops</code></td><td><code>uint32_t</code></td><td>Audio packets lost from the PC to the real device, such as a controller's speaker. Should stay 0 with exact polling on.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="locks" title="MediusLocks & MediusLockEntry" caption="Active scales, as an entry list">
        <p>
          From <A href="/bindings/c/api#queries"><code>medius_device_query_locks</code></A>: <code>entries[0..n]</code>. Read one with{' '}
          <A href="/bindings/c/api#inspectors"><code>medius_locks_scale_of(&amp;locks, target, dir)</code></A>, or test for an outright block with <code>medius_locks_is_locked</code>. Both take a covering whole-class (<code>is_blanket</code>) entry into account. Wire layout on the native{' '}
          <A href="/native/commands/requests#requests">LOCKS</A> reply.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Asked with <code>MEDIUS_DIRECTION_BOTH</code></th><th>Reports</th></tr></thead>
            <tbody>
              <tr><td><code>medius_locks_scale_of</code></td><td>The scale of smallest magnitude across every direction, <code>WITH</code> and <code>AGAINST</code> included (a negative one on a tie). A block outranks a reversal of any size; a pass outranks a reversal past -100. A delta meets a different figure: its fixed-sign scale times its relative scale.</td></tr>
              <tr><td><code>medius_locks_is_locked</code></td><td>The two fixed signs only. Name <code>_WITH</code> or <code>_AGAINST</code> to ask about one of those.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>C type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>n</code></td><td><code>uint16_t</code></td><td>Live entries in <code>entries</code>.</td></tr>
              <tr><td><code>entries</code></td><td><code>MediusLockEntry[MEDIUS_MAX_LOCKS]</code></td><td>The weighed controls.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">SCALE CONSTANTS</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Macro</th><th>Value</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>MEDIUS_LOCK_SCALE_BLOCK</code></td><td><code>0</code></td><td>Keep none of the native value.</td></tr>
              <tr><td><code>MEDIUS_LOCK_SCALE_PASS</code></td><td><code>100</code></td><td>Keep all of it, untouched.</td></tr>
              <tr><td><code>MEDIUS_LOCK_SCALE_MAX</code></td><td><code>255</code></td><td>2.55×, the ceiling.</td></tr>
              <tr><td><code>MEDIUS_LOCK_SCALE_MIN</code></td><td><code>-255</code></td><td>2.55× reversed, the floor. A negative reverses what it keeps (-100 inverts an axis); usages refuse one.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">MEDIUSLOCKENTRY</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>C type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>target</code></td><td><A href="/bindings/c/types#lock-target"><code>MediusLockTarget</code></A></td><td>The weighed control.</td></tr>
              <tr><td><code>is_blanket</code></td><td><code>bool</code></td><td>The entry covers a whole class; <code>target.usage.kind</code> names it and <code>target.usage.id</code> is unused.</td></tr>
              <tr><td><code>direction</code></td><td><code>uint8_t</code>, a <A href="/bindings/c/types#direction"><code>MEDIUS_DIRECTION_*</code></A> value</td><td>Which direction of the target this entry weighs.</td></tr>
              <tr><td><code>scale</code></td><td><code>int16_t</code></td><td>Percent of the native value kept; <code>0</code> is blocked and a negative reverses what it keeps. A momentary usage is one bit, so the box stores a block or a pass: never a value between, never negative.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">READBACK</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Case</th><th>Contents</th></tr></thead>
            <tbody>
              <tr><td>A control with one scale on both fixed directions and a pass on the relative pair</td><td>One entry, <code>MEDIUS_DIRECTION_BOTH</code>.</td></tr>
              <tr><td>Any other weighed control</td><td>One entry per weighed direction.</td></tr>
              <tr><td>A blanket key or media lock</td><td>One entry with <code>is_blanket</code> set.</td></tr>
              <tr><td>Any other blanket lock</td><td>One entry per control it covers.</td></tr>
              <tr><td>A relative direction under <code>MEDIUS_BEARING_MODE_VECTOR</code></td><td>The effective scale, the lower of X's and Y's, on both axes of the cursor or a stick.</td></tr>
              <tr><td>The wire cap</td><td>One reply carries ≤85 entries, fewer than <code>MEDIUS_MAX_LOCKS</code>. Entries past 85 are left out, and nothing marks the cut. See the native <A href="/native/commands/requests#locks">LOCKS</A> budget.</td></tr>
              <tr><td>A <code>direction</code> byte no constant names</td><td>The entry is dropped and <code>n</code> excludes it.</td></tr>
            </tbody>
          </table>
        </div>

      </DocSection>

      <DocSection id="bearing" title="MediusBearing & MediusBearingMode" caption="What WITH and AGAINST are measured against">
        <pre class="api-signature">{`struct MediusBearing {
    uint16_t          window_ms;  /* 0 = off */
    MediusBearingMode mode;
};`}</pre>
        <p>
          From <A href="/bindings/c/api#queries"><code>medius_device_query_bearing</code></A>, set
          with <code>medius_device_set_bearing</code>. See the native{' '}
          <A href="/native/commands/lock#bearing">bearing</A>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>C type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>window_ms</code></td><td><code>uint16_t</code></td><td>How long an axis holds the direction of its last injected delta. <code>0</code> is off, leaving <code>WITH</code> and <code>AGAINST</code> inert whatever their scale.</td></tr>
              <tr><td><code>mode</code></td><td><code>MediusBearingMode</code></td><td>How the bearing is read; see below.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">MEDIUSBEARINGMODE</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Enumerator</th><th>Value</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>MEDIUS_BEARING_MODE_PER_AXIS</code></td><td><code>0</code></td><td>Each axis compares its sign against its bearing, independently. The default.</td></tr>
              <tr><td><code>MEDIUS_BEARING_MODE_VECTOR</code></td><td><code>1</code></td><td>The native delta is projected onto the injected XY vector. The relative scale weighs only the part along that vector; the fixed-sign scales still apply to what is left on each axis. One relative scale (the lower of X's and Y's) governs X and Y as one vector, and <A href="/bindings/c/types#locks"><code>MediusLocks</code></A> reports it.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">CONSTANT</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Macro</th><th>Value</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>MEDIUS_BEARING_WINDOW_DEFAULT_MS</code></td><td><code>20</code></td><td>The factory window; a box that has been set boots at its stored value.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="catch-state" title="MediusCatchState & MediusCatchEntry" caption="Live subscription table, plus the inter-chip clock estimate">
        <p>
          From <A href="/bindings/c/api#queries"><code>medius_device_query_catch</code></A>: a header,
          then <code>entries[0..n]</code>, one per accepted{' '}
          <A href="/bindings/c/types#catch-filter"><code>MediusCatchFilter</code></A>. The inline
          cap, <A href="/bindings/c/types#capacities"><code>MEDIUS_MAX_CATCH_ENTRIES</code></A>{' '}
          (32), is the box's table size, so the reply always carries the whole table.
        </p>
        <p>
          Entries are in acceptance order, not match order; each event is matched by the{' '}
          <A href="/native/commands/catch#matching">ranking</A>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>C type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>table_full</code></td><td><code>uint8_t</code></td><td>1 when an entry was refused because the table was already full.</td></tr>
              <tr><td><code>dropped</code></td><td><code>uint32_t</code></td><td>Events shed under back-pressure, box-wide.</td></tr>
              <tr><td><code>clock</code></td><td><code>MediusClockEstimate</code></td><td>The measured difference between the two chips' clocks (below).</td></tr>
              <tr><td><code>n</code></td><td><code>uint16_t</code></td><td>Live entries in <code>entries</code>; 0 means nothing is subscribed.</td></tr>
              <tr><td><code>entries</code></td><td><code>MediusCatchEntry[MEDIUS_MAX_CATCH_ENTRIES]</code></td><td>One per accepted filter, in insertion order.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">MEDIUSCATCHENTRY</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>C type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>filter</code></td><td><A href="/bindings/c/types#catch-filter"><code>MediusCatchFilter</code></A></td><td>The accepted subscription: class, id, direction, and the <code>capture</code> that applies when this entry is the match.</td></tr>
              <tr><td><code>dropped</code></td><td><code>uint16_t</code></td><td>Events <em>this entry</em> could not queue.</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          Delivery is ranked: under a busy mouse, bulk can go completely undrained (queue order:{' '}
          <A href="/native/commands/catch#delivery">Delivery</A>). The header's <code>dropped</code>{' '}
          says events are being lost; the per-entry one says <em>which subscription</em> loses them.
        </p>
        <div class="api-response-label">MEDIUSCLOCKESTIMATE</div>
        <p>
          The box measures the difference with a four-timestamp exchange across the inter-chip link.
          Each frame is stamped as it reaches the wire, not when queued, because queueing is that
          link's largest and most variable delay.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>C type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>offset_us</code></td><td><code>int32_t</code></td><td>The host chip's clock minus the device chip's. Add it to a <code>DEVICE_CHIP</code> stamp to read that stamp on the <A href="/bindings/c/types#clock-domain"><code>HOST_CHIP</code></A> timeline; subtract to go the other way.</td></tr>
              <tr><td><code>rate_ppb</code></td><td><code>int32_t</code></td><td>Relative drift in parts per billion, for extrapolating between exchanges. <code>MEDIUS_CLOCK_RATE_NONE</code> means no drift was fitted, which differs from a fitted <code>0</code>.</td></tr>
              <tr><td><code>delay_us</code></td><td><code>uint16_t</code></td><td>The best round trip measured in the window. The offset is good to ~half of it, which tells you whether a cross-domain comparison is worth making.</td></tr>
              <tr><td><code>age_ms</code></td><td><code>uint32_t</code></td><td>How old the estimate is. <code>MEDIUS_CLOCK_AGE_NONE</code> means never measured. Never measured and a measured zero offset both read <code>offset_us == 0</code>; only the measured one is usable.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="imperfect-status" title="MediusImperfectStatus" caption="Imperfect-clone state (each 0 or 1)">
        <p>From <A href="/bindings/c/api#queries"><code>medius_device_query_imperfect</code></A>. See <A href="/library/options">Options</A>.</p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>C type</th><th>True (1) when</th></tr></thead>
            <tbody>
              <tr><td><code>allowed</code></td><td><code>uint8_t</code></td><td>The opt-in toggle; cloning a device the box can't clone faithfully is allowed.</td></tr>
              <tr><td><code>over_capacity</code></td><td><code>uint8_t</code></td><td>The real device has &gt;4 IN endpoints live at once (the box has four transmit FIFOs), or &gt;6 HID interfaces.</td></tr>
              <tr><td><code>clone_imperfect</code></td><td><code>uint8_t</code></td><td>The live clone is imperfect: an opted-in device the box can't clone faithfully, a forced rate, or an applied patch set. Also 1 while the box refuses a device it could only clone imperfectly.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="emit-pace-status" title="MediusEmitPaceStatus" caption="Emit-rate pacing state">
        <p>From <A href="/bindings/c/api#queries"><code>medius_device_query_emit_pace</code></A>. See <A href="/library/options">Options</A>.</p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>C type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>mode</code></td><td><A href="/bindings/c/types#emit-mode"><code>MediusEmitMode</code></A></td><td>The pace.</td></tr>
              <tr><td><code>fixed_hz</code></td><td><code>uint16_t</code></td><td>The rate requested for <code>FIXED</code> (0 otherwise).</td></tr>
              <tr><td><code>resolved_hz</code></td><td><code>uint16_t</code></td><td>The ceiling in effect. 0 = learnt/adaptive, or <code>INTERVAL</code> with no device yet; 1000 once the renderer has a profile.</td></tr>
              <tr><td><code>force_hz</code></td><td><code>uint16_t</code></td><td>The forced wire rate requested; 0 leaves the native interval.</td></tr>
              <tr><td><code>advertised_hz</code></td><td><code>uint16_t</code></td><td>What the clone's input endpoints advertise now, forced or native; 0 = no clone.</td></tr>
              <tr><td><code>force_active</code></td><td><code>uint8_t</code></td><td>1 when a forced interval is written into the descriptor being served.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="render-status" title="MediusRenderStatus" caption="Rendering texture">
        <p>From <A href="/bindings/c/api#queries"><code>medius_device_query_render</code></A>. See <A href="/library/options">Options</A>.</p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>C type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>mode</code></td><td><A href="/bindings/c/types#render-mode"><code>MediusRenderMode</code></A></td><td>The texture stored on the box.</td></tr>
              <tr><td><code>full</code></td><td><code>uint8_t</code></td><td>1 when native motion is rendered by the model rather than relayed.</td></tr>
              <tr><td><code>ready</code></td><td><code>uint8_t</code></td><td>1 once a profile has armed for the real device. Nothing is rendered until it has.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="spread-status" title="MediusSpreadStatus" caption="How far an injected delta is spread in time">
        <p>From <A href="/bindings/c/api#queries"><code>medius_device_query_spread</code></A>. See <A href="/library/options">Options</A>.</p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>C type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>percent</code></td><td><code>uint16_t</code></td><td>Share of the command interval a delta is released across; 0 is the whole delta on the next report.</td></tr>
              <tr><td><code>span_us</code></td><td><code>uint32_t</code></td><td>The interval in effect, in microseconds; 0 when nothing is released across an interval.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="counters" title="MediusCountersSnapshot" caption="Host-side always-on link counters">
        <p>From <A href="/bindings/c/api#queries"><code>medius_device_counters</code></A>. See <A href="/library/diagnostics">Logs &amp; counters</A>.</p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>C type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>frames_tx</code></td><td><code>uint64_t</code></td><td>Frames sent to the box.</td></tr>
              <tr><td><code>frames_rx</code></td><td><code>uint64_t</code></td><td>Frames received from the box.</td></tr>
              <tr><td><code>crc_drops</code></td><td><code>uint64_t</code></td><td>Inbound frames dropped as damaged: a failed <A href="/native/frame#crc">checksum</A>, or an end that never came.</td></tr>
              <tr><td><code>reconnects</code></td><td><code>uint64_t</code></td><td>Times the library reopened the port.</td></tr>
              <tr><td><code>restarts</code></td><td><code>uint64_t</code></td><td>Device-chip restarts the library recovered from by re-sending the state it holds. A session release (counted in <A href="/bindings/c/types#stats"><code>MediusStats.session</code></A>) does not count here. See <A href="/library/lifecycle#restart">session recovery</A>.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="portinfo" title="MediusPortInfo" caption="Discovered medius serial port">
        <p>
          Filled by <A href="/bindings/c/api#connect"><code>medius_find_ports</code></A>. Canonical
          docs on <A href="/library/types/structs#port-info"><code>PortInfo</code></A>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>C type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>path</code></td><td><code>char[MEDIUS_MAX_PATH]</code></td><td>Serial port path (NUL-terminated).</td></tr>
              <tr><td><code>vid</code></td><td><code>uint16_t</code></td><td>USB vendor id (<code>0x1A86</code>).</td></tr>
              <tr><td><code>pid</code></td><td><code>uint16_t</code></td><td>USB product id (<code>0x55D3</code>).</td></tr>
              <tr><td><code>serial</code></td><td><code>char[MEDIUS_MAX_SERIAL]</code></td><td>The CH343 adapter's serial (NUL-terminated); empty when <code>has_serial == 0</code>.</td></tr>
              <tr><td><code>has_serial</code></td><td><code>uint8_t</code></td><td>Whether the adapter serves a serial string.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="box-info" title="MediusBoxInfo" caption="One discovered box: port, version, and cloned device">
        <p>
          Filled by <A href="/bindings/c/api#discovery"><code>medius_list</code></A>: one entry per
          connected box, each read in turn. See <A href="/library/types/structs#box-info"><code>BoxInfo</code></A>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>C type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>port</code></td><td><A href="/bindings/c/types#portinfo"><code>MediusPortInfo</code></A></td><td>The box's control port (path + CH343 serial).</td></tr>
              <tr><td><code>version</code></td><td><A href="/bindings/c/types#version"><code>MediusVersion</code></A></td><td>Its firmware version and control protocol, with the box MAC and name.</td></tr>
              <tr><td><code>device</code></td><td><A href="/bindings/c/types#device-info"><code>MediusDeviceInfo</code></A></td><td>The device it clones; zeroed when <code>has_device</code> is 0.</td></tr>
              <tr><td><code>has_device</code></td><td><code>uint8_t</code></td><td>0 for a box whose <code>version.proto_ver</code> isn't the library's protocol; opening it returns <code>MEDIUS_STATUS_ERR_BAD_PROTO_VER</code>.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-c">{`MediusBoxInfo boxes[8];
uintptr_t total = 0;
uintptr_t n = medius_list(boxes, 8, &total);
for (uintptr_t i = 0; i < n; i++) {
    const MediusBoxInfo *b = &boxes[i];
    if (b->has_device)
        printf("%s  %04x:%04x %s\\n", b->port.path, b->device.vid, b->device.pid, b->device.product);
    else
        printf("%s  protocol %u: update its firmware\\n", b->port.path, b->version.proto_ver);
}`}</code></pre>
      </DocSection>

      <DocSection id="events" title="Event & log types" caption="Fixed-size PODs off the streams">
        <p>
          Values off the <A href="/bindings/c/streams">catch and log streams</A>. Semantics on{' '}
          <A href="/library/catch">Catch</A>; canonical docs on{' '}
          <A href="/library/types/structs">Structs</A>.
        </p>
      </DocSection>

      <DocSection id="motion-event" title="MediusMotionEvent" caption="One native relative-axis snapshot">
        <p>
          Native motion at the merge point, before locks or injection apply. The{' '}
          <code>Motion</code> arm of a <A href="/bindings/c/types#catch-event"><code>MediusCatchEvent</code></A>,
          raised by a <A href="/bindings/c/types#catch-class"><code>MEDIUS_CATCH_CLASS_AXIS</code></A>{' '}
          subscription.
        </p>
        <p>
          The enclosing event's <code>ts_us</code> and{' '}
          <A href="/bindings/c/types#clock-domain"><code>clock</code></A> stamp it; for motion the
          domain is always <code>MEDIUS_CLOCK_DOMAIN_HOST_CHIP</code>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>C type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>dx</code></td><td><code>int16_t</code></td><td>Relative X this report (right positive).</td></tr>
              <tr><td><code>dy</code></td><td><code>int16_t</code></td><td>Relative Y this report (down positive).</td></tr>
              <tr><td><code>dz</code></td><td><code>int16_t</code></td><td>Wheel delta this report (up positive).</td></tr>
              <tr><td><code>pan</code></td><td><code>int16_t</code></td><td>AC Pan (horizontal-scroll) delta this report (right positive).</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="usage-event" title="MediusUsageEvent" caption="One held-usage snapshot for a class">
        <p>
          The held usages of one class in <code>usages[0..n]</code>, one
          shape for every class. Modifiers are key usages <code>0xE0 to 0xE7</code>. Test one with <A href="/bindings/c/api#inspectors"><code>medius_usage_event_is_held(&amp;event, usage)</code></A>.
          Raised by a <A href="/bindings/c/types#catch-class"><code>BTN</code></A>,{' '}
          <code>KEY</code>, <code>MEDIA</code>, <code>PAD_BTN</code>, <code>PAD_TOUCH</code>, or <code>KEY_LIGHT</code> subscription.
        </p>
        <p>
          Like motion, it is stamped by the enclosing event's <code>ts_us</code> and{' '}
          <A href="/bindings/c/types#clock-domain"><code>clock</code></A>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>C type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>class_</code></td><td><code>uint8_t</code></td><td>Which <A href="/bindings/c/types#input-kind"><code>MediusClass</code></A> this snapshot is of; carried here because an <code>n == 0</code> snapshot has no entry to read it from.</td></tr>
              <tr><td><code>direction</code></td><td><code>uint8_t</code>, a <A href="/bindings/c/types#direction"><code>MEDIUS_DIRECTION_*</code></A> value</td><td>The edge that produced it: the subscribed set grew (<code>POSITIVE</code>) or shrank (<code>NEGATIVE</code>). <code>BOTH</code> is the <A href="/bindings/c/streams#start">starting state</A>.</td></tr>
              <tr><td><code>n</code></td><td><code>uint16_t</code></td><td>Live usages in <code>usages</code>.</td></tr>
              <tr><td><code>usages</code></td><td><code>MediusUsage[MEDIUS_MAX_USAGES]</code></td><td>The held <A href="/bindings/c/types#input"><code>MediusUsage</code></A> usages.</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          The <A href="/bindings/c/streams#input">decoded-input stream</A> diffs successive snapshots
          into press and release edges.
        </p>
      </DocSection>

      <DocSection id="traffic-event" title="MediusTrafficEvent" caption="One captured packet off a traffic class">
        <pre class="api-signature">{`struct MediusTrafficEvent {
    MediusCatchClass class_;
    uint16_t         id;
    uint8_t          direction;
    uint8_t          flags;
    uint16_t         true_len;   /* length before capture truncation */
    uint16_t         len;        /* bytes actually kept              */
    uint8_t          bytes[MEDIUS_MAX_TRAFFIC_BYTES];
};`}</pre>
        <p>
          The <code>Traffic</code> arm of a{' '}
          <A href="/bindings/c/types#catch-event"><code>MediusCatchEvent</code></A>, raised by any of
          the byte-oriented <A href="/bindings/c/types#catch-class">catch classes</A>.
        </p>
        <p>
          <code>bytes</code> is an inline array capped at{' '}
          <A href="/bindings/c/types#capacities"><code>MEDIUS_MAX_TRAFFIC_BYTES</code></A> (180), so
          the event is a fixed-size POD to copy, queue, and drop with nothing to free.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>C type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>class_</code></td><td><A href="/bindings/c/types#catch-class"><code>MediusCatchClass</code></A></td><td>Which class produced the event; it also selects how <code>flags</code> reads.</td></tr>
              <tr><td><code>id</code></td><td><code>uint16_t</code></td><td>The endpoint number or interface number, per the class.</td></tr>
              <tr><td><code>direction</code></td><td><code>uint8_t</code>, a <A href="/bindings/c/types#direction"><code>MEDIUS_DIRECTION_*</code></A> value</td><td><code>POSITIVE</code> = IN (device to PC), <code>NEGATIVE</code> = OUT (PC to device).</td></tr>
              <tr><td><code>flags</code></td><td><code>uint8_t</code></td><td>Class-specific; see the table below. <code>0</code> for classes that define none.</td></tr>
              <tr><td><code>true_len</code></td><td><code>uint16_t</code></td><td>The packet's length on the bus, before <code>capture</code> cut it.</td></tr>
              <tr><td><code>len</code></td><td><code>uint16_t</code></td><td>Bytes actually captured; the live prefix of <code>bytes</code>.</td></tr>
              <tr><td><code>bytes</code></td><td><code>uint8_t[MEDIUS_MAX_TRAFFIC_BYTES]</code></td><td>The capture, valid over <code>bytes[0..len]</code>.</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          <code>true_len</code> separates a packet cut at your <code>capture</code> from a short one;{' '}
          <A href="/bindings/c/api#inspectors"><code>medius_traffic_event_truncated(&amp;ev)</code></A>{' '}
          makes that comparison.
        </p>
        <div class="api-response-label">FLAGS, BY CLASS</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Class</th><th><code>flags</code> reads as</th><th>Decode it with</th></tr></thead>
            <tbody>
              <tr><td><code>MEDIUS_CATCH_CLASS_HID_IN</code>, <code>_EMIT</code></td><td>Bit 1: a zero-length packet (on a HID endpoint, possibly one that ended the report after the event's bytes). Bit 7: a rewrite rule changed, dropped, answered or refused the packet.</td><td><code>medius_traffic_event_zlp</code>, <code>medius_traffic_event_rule_acted</code></td></tr>
              <tr><td><code>MEDIUS_CATCH_CLASS_HID_OUT</code>, <code>_VENDOR_INTERRUPT</code></td><td>Bit 1: a zero-length packet. Bit 7: a rule acted.</td><td><code>medius_traffic_event_zlp</code>, <code>medius_traffic_event_rule_acted</code></td></tr>
              <tr><td><code>MEDIUS_CATCH_CLASS_VENDOR_BULK</code></td><td>Bit 0: end of transfer. Bit 1: a zero-length packet. Bit 7: a rule acted.</td><td><code>medius_traffic_event_bulk_end_of_transfer</code>, <code>medius_traffic_event_zlp</code>, <code>medius_traffic_event_rule_acted</code></td></tr>
              <tr><td><code>MEDIUS_CATCH_CLASS_CONTROL</code></td><td>Bits 0-1: the handshake the game PC received, below. Bit 7: a rule acted.</td><td><code>medius_traffic_event_control_status</code>, into a <code>MediusControlStatus</code>; <code>medius_traffic_event_rule_acted</code></td></tr>
              <tr><td><code>MEDIUS_CATCH_CLASS_CLIP_TRANSFER</code></td><td>How the transfer ended, a <A href="/bindings/c/types#transfer-outcome"><code>MEDIUS_TRANSFER_STATUS_*</code></A> byte; <code>_NO_ANSWER</code> (<code>0xFE</code>) when no answer came in 4 s.</td><td><code>medius_traffic_event_transfer_status</code></td></tr>
              <tr><td><code>MEDIUS_CATCH_CLASS_BUS</code></td><td>The bus event kind (table below).</td><td><code>medius_traffic_event_bus_event</code>, into a <code>MediusBusEvent</code></td></tr>
              <tr><td>every other class</td><td><code>0</code>.</td><td>-</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">CONTROL EVENTS</div>
        <p>
          A <code>CONTROL</code> event is one transaction, not one stage, raised when it ends. A{' '}
          <code>CLIP_TRANSFER</code> event is one transfer a clip ran. <code>bytes</code> holds the
          8-byte SETUP packet, then the data (the reply on <code>CLIP_TRANSFER</code>, empty on an OUT
          request with a data stage). <code>direction</code> is the data stage's direction. Split them
          with{' '}
          <A href="/bindings/c/api#inspectors"><code>medius_traffic_event_setup</code></A> and{' '}
          <code>medius_traffic_event_data</code>.
        </p>
        <p>
          A <code>CONTROL</code> event is the transaction as the game PC received it, on any control
          endpoint. IN data is the reply the PC received, after any reply rule or ANSWER. OUT data is
          what the PC sent, before any rule rewrote it. A request the box served from its value cache
          still produces an event.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th><code>MediusControlStatus</code></th><th>Bits 0-1</th><th>PC received</th></tr></thead>
            <tbody>
              <tr><td><code>MEDIUS_CONTROL_STATUS_OK</code></td><td><code>0</code></td><td>The transaction completed.</td></tr>
              <tr><td><code>MEDIUS_CONTROL_STATUS_STALLED</code></td><td><code>1</code></td><td>A STALL: the real device STALLed the request, or a <code>STALL</code> rule refused it.</td></tr>
              <tr><td><code>MEDIUS_CONTROL_STATUS_NAKED</code></td><td><code>2</code></td><td>NAKs until the PC gave up: the real device left the request unanswered; it failed on the real device's bus; a <code>NAK</code> rule matched it; the PC abandoned it before the real device finished; a SET_INTERFACE on its interface, a configuration change or a suspend ended it; or the box had no room to pass a step of it on. For a request the PC abandoned, the event comes when the PC's next SETUP on that endpoint replaces it, or 250-300 ms after the PC stopped polling it, whichever is first.</td></tr>
              <tr><td><code>MEDIUS_CONTROL_STATUS_OTHER</code></td><td><code>3</code></td><td>A value this build does not know; read <code>flags</code> for it.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">BUS EVENT KINDS</div>
        <p>
          A <code>BUS</code> event puts the kind in <code>flags</code> and up to two operands in{' '}
          <code>bytes</code>. <code>medius_traffic_event_bus_event</code> decodes both into a{' '}
          <code>MediusBusEvent</code>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th><code>MediusBusEventKind</code></th><th><code>flags</code></th><th>Operands</th></tr></thead>
            <tbody>
              <tr><td><code>MEDIUS_BUS_EVENT_KIND_RESET</code></td><td><code>0</code></td><td>none</td></tr>
              <tr><td><code>MEDIUS_BUS_EVENT_KIND_SUSPEND</code></td><td><code>1</code></td><td>none</td></tr>
              <tr><td><code>MEDIUS_BUS_EVENT_KIND_RESUME</code></td><td><code>2</code></td><td>none</td></tr>
              <tr><td><code>MEDIUS_BUS_EVENT_KIND_CONFIGURED</code></td><td><code>3</code></td><td><code>configuration</code></td></tr>
              <tr><td><code>MEDIUS_BUS_EVENT_KIND_DECONFIGURED</code></td><td><code>4</code></td><td>none</td></tr>
              <tr><td><code>MEDIUS_BUS_EVENT_KIND_SET_INTERFACE</code></td><td><code>5</code></td><td><code>interface</code>, <code>alt</code></td></tr>
              <tr><td><code>MEDIUS_BUS_EVENT_KIND_DEVICE_ATTACHED</code></td><td><code>6</code></td><td>none</td></tr>
              <tr><td><code>MEDIUS_BUS_EVENT_KIND_DEVICE_DETACHED</code></td><td><code>7</code></td><td>none</td></tr>
              <tr><td><code>MEDIUS_BUS_EVENT_KIND_CLONE_UP</code></td><td><code>8</code></td><td>none</td></tr>
              <tr><td><code>MEDIUS_BUS_EVENT_KIND_CLONE_DOWN</code></td><td><code>9</code></td><td>none</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          A chip <em>reboot</em> restarts its stamping clock. Call{' '}
          <A href="/bindings/c/streams#timeline"><code>medius_timeline_reset</code></A> for a chip
          that restarted; a device-chip restart raises{' '}
          <A href="/bindings/c/types#counters"><code>MediusCountersSnapshot.restarts</code></A>.
        </p>
      </DocSection>

      <DocSection id="pad-axis-event" title="MediusPadAxisEvent" caption="Sticks and triggers">
        <p>
          The <code>pad_axes</code> arm of a{' '}
          <A href="/bindings/c/types#catch-event"><code>MediusCatchEvent</code></A>. It carries all six
          whichever changed, <code>0</code> for one the controller lacks.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>C type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>left_x</code>, <code>left_y</code></td><td><code>int16_t</code></td><td>The left stick (right and down positive).</td></tr>
              <tr><td><code>right_x</code>, <code>right_y</code></td><td><code>int16_t</code></td><td>The right stick (right and down positive).</td></tr>
              <tr><td><code>left_trigger</code>, <code>right_trigger</code></td><td><code>uint16_t</code></td><td>The triggers, <code>0</code> at rest to <code>65535</code> fully pulled.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>
      <DocSection id="pad-motion-event" title="MediusPadMotionEvent" caption="Gyro and accelerometer of one report">
        <p>
          The <code>pad_motion</code> arm of a <A href="/bindings/c/types#catch-event"><code>MediusCatchEvent</code></A>, one per native
          report.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>C type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>gyro_x</code>, <code>gyro_y</code>, <code>gyro_z</code></td><td><code>int32_t</code></td><td>Turn rate, in thousandths of a degree a second.</td></tr>
              <tr><td><code>accel_x</code>, <code>accel_y</code>, <code>accel_z</code></td><td><code>int32_t</code></td><td>Acceleration, in millionths of g.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>
      <DocSection id="pad-touch-event" title="MediusPadTouchEvent" caption="One finger on the touchpad">
        <p>
          The <code>pad_touch</code> arm of a <A href="/bindings/c/types#catch-event"><code>MediusCatchEvent</code></A>. A finger landing or
          lifting also raises a <A href="/bindings/c/types#usage-event"><code>MediusUsageEvent</code></A>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>C type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>finger</code></td><td><code>uint8_t</code></td><td>Which finger, a <A href="/bindings/c/types#pad-touch"><code>MediusPadTouch</code></A> value.</td></tr>
              <tr><td><code>down</code></td><td><code>uint8_t</code></td><td>Whether the finger is on the touchpad.</td></tr>
              <tr><td><code>x</code>, <code>y</code></td><td><code>uint16_t</code></td><td>Its position, <code>0</code> at the top left to <code>65535</code>; the last one once it lifts.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>
      <DocSection id="pad-output-event" title="MediusPadOutputEvent & MediusPadEffect" caption="Motor, haptic, trigger effect or light the PC set">
        <pre class="api-signature">{`struct MediusPadOutputEvent {
    uint8_t         output;        /* MEDIUS_PAD_OUTPUT_*                  */
    uint16_t        level;
    uint16_t        duration_ms;   /* or MEDIUS_PAD_DURATION_NONE (65535)  */
    uint8_t         r, g, b;
    MediusPadEffect effect;
};
struct MediusPadEffect {
    uint8_t kind;                  /* MEDIUS_PAD_EFFECT_KIND_* */
    uint8_t start, end;
    uint8_t strength;
    uint8_t hz;
    uint8_t raw[MEDIUS_PAD_EFFECT_BYTES];
};`}</pre>
        <p>
          The <code>pad_output</code> arm of a <A href="/bindings/c/types#catch-event"><code>MediusCatchEvent</code></A>: what the PC set, before a
          lock, transform or output changes it. <code>output</code> names the live fields.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th><code>output</code></th><th>Read</th><th>Value</th></tr></thead>
            <tbody>
              <tr><td><code>MEDIUS_PAD_OUTPUT_MOTOR_*</code></td><td><code>level</code>, <code>duration_ms</code></td><td><code>0</code> to <code>65535</code>. <code>MEDIUS_PAD_DURATION_NONE</code> lasts until the PC changes it.</td></tr>
              <tr><td><code>MEDIUS_PAD_OUTPUT_HAPTIC_*</code></td><td><code>level</code></td><td>The loudest sample, <code>0</code> to <code>32768</code>.</td></tr>
              <tr><td><code>MEDIUS_PAD_OUTPUT_EFFECT_*</code></td><td><code>effect</code></td><td>A <code>MediusPadEffect</code>, below.</td></tr>
              <tr><td><code>MEDIUS_PAD_OUTPUT_LIGHT_COLOUR</code></td><td><code>r</code>, <code>g</code>, <code>b</code></td><td><code>0</code> to <code>255</code> each.</td></tr>
              <tr><td><code>MEDIUS_PAD_OUTPUT_LIGHT_PLAYER</code></td><td><code>level</code></td><td>One bit for each player light.</td></tr>
              <tr><td><code>MEDIUS_PAD_OUTPUT_LIGHT_MUTE</code></td><td><code>level</code></td><td><code>0</code> off, <code>1</code> on, <code>2</code> pulsing.</td></tr>
              <tr><td><code>MEDIUS_PAD_OUTPUT_LIGHT_GUIDE</code></td><td><code>level</code></td><td>Its brightness, <code>0</code> off.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">MEDIUSPADEFFECT</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>C type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>kind</code></td><td><code>uint8_t</code></td><td>A <A href="/bindings/c/types#pad-effect-kind"><code>MediusPadEffectKind</code></A> value.</td></tr>
              <tr><td><code>start</code>, <code>end</code></td><td><code>uint8_t</code></td><td>The effect's first and last zone. A zone is a tenth of the trigger's pull, <code>0</code> at rest.</td></tr>
              <tr><td><code>strength</code></td><td><code>uint8_t</code></td><td><code>1</code> to <code>8</code>, or <code>0</code> when the kind has none.</td></tr>
              <tr><td><code>hz</code></td><td><code>uint8_t</code></td><td>A vibration's frequency.</td></tr>
              <tr><td><code>raw</code></td><td><code>uint8_t[11]</code></td><td>The effect as the PC wrote it.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="catch-event" title="MediusCatchEvent" caption="One catch-stream event (a tagged union)">
        <pre class="api-signature">{`struct MediusCatchEvent {
    MediusCatchEventKind kind;
    uint32_t             ts_us;
    MediusClockDomain    clock;
    union MediusCatchEventData {
        MediusMotionEvent  motion;
        MediusUsageEvent   usages;
        MediusTrafficEvent traffic;
        MediusPadAxisEvent   pad_axes;
        MediusPadMotionEvent pad_motion;
        MediusPadTouchEvent  pad_touch;
        MediusPadOutputEvent pad_output;
    } data;
}`}</pre>
        <p>
          Written by <A href="/bindings/c/api#streams"><code>medius_event_stream_recv</code></A> and its variants. Read the union member named
          by <A href="/bindings/c/types#catch-event-kind"><code>kind</code></A>. See{' '}
          <A href="/bindings/c/types#clock-domain"><code>MediusClockDomain</code></A> for which class
          lands in which domain.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>C type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>kind</code></td><td><A href="/bindings/c/types#catch-event-kind"><code>MediusCatchEventKind</code></A></td><td>Which union member is live.</td></tr>
              <tr><td><code>ts_us</code></td><td><code>uint32_t</code></td><td>When the report or packet was seen, in box microseconds. Wraps every ~71.6 minutes and restarts at a chip reboot. See <A href="/library/catch#timestamps">Catch timestamps</A>.</td></tr>
              <tr><td><code>clock</code></td><td><A href="/bindings/c/types#clock-domain"><code>MediusClockDomain</code></A></td><td>Which chip's clock <code>ts_us</code> came from. Compare stamps only within one domain, or map both onto this machine's clock with a <A href="/bindings/c/streams#timeline"><code>MediusTimeline</code></A>.</td></tr>
              <tr><td><code>data.motion</code></td><td><A href="/bindings/c/types#motion-event"><code>MediusMotionEvent</code></A></td><td>Read when <code>kind == MOTION</code>.</td></tr>
              <tr><td><code>data.usages</code></td><td><A href="/bindings/c/types#usage-event"><code>MediusUsageEvent</code></A></td><td>Read when <code>kind == USAGES</code>.</td></tr>
              <tr><td><code>data.traffic</code></td><td><A href="/bindings/c/types#traffic-event"><code>MediusTrafficEvent</code></A></td><td>Read when <code>kind == TRAFFIC</code>.</td></tr>
              <tr><td><code>data.pad_axes</code></td><td><A href="/bindings/c/types#pad-axis-event"><code>MediusPadAxisEvent</code></A></td><td>Read when <code>kind == PAD_AXES</code>.</td></tr>
              <tr><td><code>data.pad_motion</code></td><td><A href="/bindings/c/types#pad-motion-event"><code>MediusPadMotionEvent</code></A></td><td>Read when <code>kind == PAD_MOTION</code>.</td></tr>
              <tr><td><code>data.pad_touch</code></td><td><A href="/bindings/c/types#pad-touch-event"><code>MediusPadTouchEvent</code></A></td><td>Read when <code>kind == PAD_TOUCH</code>.</td></tr>
              <tr><td><code>data.pad_output</code></td><td><A href="/bindings/c/types#pad-output-event"><code>MediusPadOutputEvent</code></A></td><td>Read when <code>kind == PAD_OUTPUT</code>.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EVENT SIZE</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Part</th><th>Bytes</th><th>Made of</th></tr></thead>
            <tbody>
              <tr><td><code>data.motion</code></td><td><code>8</code></td><td>Four <code>int16_t</code> deltas.</td></tr>
              <tr><td><code>data.traffic</code></td><td><code>190</code></td><td>10 bytes of header once padded, plus <code>bytes[180]</code>.</td></tr>
              <tr><td><code>data.usages</code></td><td><code>1028</code></td><td><code>class_</code>, <code>direction</code>, <code>n</code>, plus 256 × 4-byte <code>MediusUsage</code> = 1024.</td></tr>
              <tr><td>the union</td><td><code>1028</code></td><td>The largest arm, so <code>usages</code> sets it.</td></tr>
              <tr><td><code>MediusCatchEvent</code></td><td><code>1040</code></td><td><code>kind</code>, <code>ts_us</code>, <code>clock</code>, their padding, and the union.</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          An event is 1040 bytes whichever arm is live. Padding is the compiler's; use{' '}
          <code>sizeof</code> for the exact number.
        </p>
      </DocSection>

      <DocSection id="log-line" title="MediusLogLine" caption="One device log line">
        <p>Written by <A href="/bindings/c/api#streams"><code>medius_log_stream_recv</code></A>; <code>text</code> is NUL-terminated.</p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>C type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>level</code></td><td><A href="/bindings/c/types#log-level"><code>MediusLogLevel</code></A></td><td>Severity tag.</td></tr>
              <tr><td><code>text</code></td><td><code>char[MEDIUS_MAX_LOG_TEXT]</code></td><td>The decoded message (NUL-terminated).</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>


      <DocSection id="input-event" title="MediusInputEvent" caption="One decoded press, release, or motion report">
        <pre class="api-signature">{`struct MediusInputEvent {
    MediusInputKind   kind;    /* names the live fields, below         */
    uint32_t          ts_us;
    MediusClockDomain clock;   /* which chip stamped ts_us             */
    MediusUsage       usage;   /* PRESS and RELEASE                    */
    int16_t           dx, dy, dz, pan;          /* MOTION     */
    MediusPadAxisEvent   pad_axes;              /* PAD_AXES   */
    MediusPadMotionEvent pad_motion;            /* PAD_MOTION */
    MediusPadTouchEvent  pad_touch;             /* PAD_TOUCH  */
};`}</pre>
        <p>
          Written by <A href="/bindings/c/streams#input"><code>medius_input_stream_recv</code></A> and
          its non-blocking siblings, as edges diffed from the box's held-usage snapshots.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>C type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>kind</code></td><td><A href="/bindings/c/types#input-event-kind"><code>MediusInputKind</code></A></td><td>Which fields are live.</td></tr>
              <tr><td><code>ts_us</code></td><td><code>uint32_t</code></td><td>The report's arrival stamp, in the <code>clock</code> chip's microseconds.</td></tr>
              <tr><td><code>clock</code></td><td><A href="/bindings/c/types#clock-domain"><code>MediusClockDomain</code></A></td><td><code>MEDIUS_CLOCK_DOMAIN_HOST_CHIP</code>, or <code>_DEVICE_CHIP</code> for a <A href="/bindings/c/streams#start">starting state</A> the box sends.</td></tr>
              <tr><td><code>usage</code></td><td><A href="/bindings/c/types#input"><code>MediusUsage</code></A></td><td>The usage that changed, for <code>PRESS</code> and <code>RELEASE</code>.</td></tr>
              <tr><td><code>dx</code>, <code>dy</code>, <code>dz</code>, <code>pan</code></td><td><code>int16_t</code></td><td>Relative X, Y, wheel, and AC Pan this report; zero unless <code>kind</code> is <code>MOTION</code>.</td></tr>
              <tr><td><code>pad_axes</code></td><td><A href="/bindings/c/types#pad-axis-event"><code>MediusPadAxisEvent</code></A></td><td>The sticks and triggers, for <code>PAD_AXES</code>.</td></tr>
              <tr><td><code>pad_motion</code></td><td><A href="/bindings/c/types#pad-motion-event"><code>MediusPadMotionEvent</code></A></td><td>The gyro and accelerometer, for <code>PAD_MOTION</code>.</td></tr>
              <tr><td><code>pad_touch</code></td><td><A href="/bindings/c/types#pad-touch-event"><code>MediusPadTouchEvent</code></A></td><td>One finger, for <code>PAD_TOUCH</code>.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="stamped" title="MediusStamped" caption="One event placed on this machine's clock">
        <pre class="api-signature">{`struct MediusStamped {
    uint64_t host_ns;     /* on the caller's monotonic scale     */
    uint64_t box_us;      /* unwrapped past the 32-bit rollover  */
    uint64_t excess_ns;   /* jitter above the measured floor     */
};`}</pre>
        <p>
          Written by{' '}
          <A href="/bindings/c/streams#timeline"><code>medius_timeline_observe</code></A>.{' '}
          <code>host_ns</code> comes back on the same scale as the <code>now_ns</code> you passed in.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>C type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>host_ns</code></td><td><code>uint64_t</code></td><td>When the event happened, on the caller's monotonic clock.</td></tr>
              <tr><td><code>box_us</code></td><td><code>uint64_t</code></td><td>The event's stamp, unwrapped: a raw <code>ts_us</code> wraps every ~71.6 minutes.</td></tr>
              <tr><td><code>excess_ns</code></td><td><code>uint64_t</code></td><td>How much later than the measured floor this event reached the caller. Jitter, not latency.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="clip-trigger" title="MediusClipTrigger" caption="One control or bus event that drives the clip">
        <p>
          Added with <A href="/bindings/c/api#clip"><code>medius_clip_bind</code></A>: when <code>on</code> hits <code>edge</code>,
          the box runs <code>action</code> on the clip. See <A href="/library/clip#triggers">Clip</A>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>C type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>on</code></td><td><A href="/bindings/c/types#clip-source"><code>MediusClipSource</code></A></td><td>The control or bus event that fires it.</td></tr>
              <tr><td><code>level</code></td><td><code>int32_t</code></td><td>The level a value goes past, or the counts a mouse axis moves in one report; its sign picks the side. <code>0</code> for a usage or bus event.</td></tr>
              <tr><td><code>edge</code></td><td><code>uint8_t</code></td><td>Which edge of <code>on</code> fires it, a <A href="/bindings/c/types#edge"><code>MEDIUS_EDGE_*</code></A> value.</td></tr>
              <tr><td><code>action</code></td><td><code>uint8_t</code></td><td>What the trigger does to the clip, a <A href="/bindings/c/types#clip-action"><code>MEDIUS_CLIP_ACTION_*</code></A> value.</td></tr>
              <tr><td><code>consume</code></td><td><code>uint8_t</code></td><td>1 hides the control from <code>PRESS</code> until it comes back; 0 relays it.</td></tr>
              <tr><td><code>once_per_run</code></td><td><code>uint8_t</code></td><td>1 fires once for reports in a row that reach <code>level</code>; mouse axes only.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-c">{`/* right trigger pulled past 30000 starts the clip */
MediusClipTrigger t = {
    .on = medius_clip_source_pad_axis(MEDIUS_PAD_AXIS_RIGHT_TRIGGER),
    .level = 30000,
    .edge = MEDIUS_EDGE_PRESS,
    .action = MEDIUS_CLIP_ACTION_START,
};
medius_clip_bind(clip, t);`}</code></pre>
      </DocSection>

      <DocSection id="clip-source" title="MediusClipSource" caption="What a clip trigger fires on">
        <p>
          Build it with a <A href="/bindings/c/api#builders"><code>medius_clip_source_*</code></A>{' '}
          helper.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>C type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>kind</code></td><td><code>uint8_t</code></td><td>A <code>MEDIUS_CLIP_SOURCE_KIND_*</code> value, below.</td></tr>
              <tr><td><code>usage</code></td><td><A href="/bindings/c/types#input"><code>MediusUsage</code></A></td><td>The usage, when <code>kind == USAGE</code>. An <code>id</code> of <code>MEDIUS_CATCH_ID_ANY</code> is any of its class.</td></tr>
              <tr><td><code>id</code></td><td><code>uint16_t</code></td><td>The control or event, for every other kind.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th><code>MEDIUS_CLIP_SOURCE_KIND_*</code></th><th>Number</th><th>Names</th></tr></thead>
            <tbody>
              <tr><td><code>_USAGE</code></td><td><code>0</code></td><td>A momentary usage, in <code>usage</code>.</td></tr>
              <tr><td><code>_AXIS</code></td><td><code>1</code></td><td>A <A href="/bindings/c/types#axis"><code>MediusAxis</code></A>.</td></tr>
              <tr><td><code>_PAD_AXIS</code></td><td><code>2</code></td><td>A <A href="/bindings/c/types#pad-axis"><code>MediusPadAxis</code></A>.</td></tr>
              <tr><td><code>_PAD_MOTION</code></td><td><code>3</code></td><td>A <A href="/bindings/c/types#pad-motion"><code>MediusPadMotion</code></A>.</td></tr>
              <tr><td><code>_PAD_TOUCH_AXIS</code></td><td><code>4</code></td><td>A <A href="/bindings/c/types#pad-touch-axis"><code>MediusPadTouchAxis</code></A>.</td></tr>
              <tr><td><code>_PAD_OUTPUT</code></td><td><code>5</code></td><td>A <A href="/bindings/c/types#pad-output"><code>MediusPadOutput</code></A>.</td></tr>
              <tr><td><code>_BUS</code></td><td><code>6</code></td><td>A <A href="/bindings/c/types#traffic-event"><code>MediusBusEventKind</code></A>.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="clip-triggers" title="MediusClipTriggers" caption="Clip triggers the box holds">
        <p>
          From <A href="/bindings/c/api#queries"><code>medius_device_query_clip_triggers</code></A>.
          Packet triggers are in{' '}
          <A href="/bindings/c/types#clip-settings"><code>MediusClipSettings</code></A>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>C type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>n</code></td><td><code>uint16_t</code></td><td>Valid entries in <code>entries</code>.</td></tr>
              <tr><td><code>entries</code></td><td><A href="/bindings/c/types#clip-trigger"><code>MediusClipTrigger</code></A><code>[MEDIUS_CLIP_TRIG_MAX]</code></td><td>One entry per trigger.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="clip-packet-trigger" title="MediusClipPacketTrigger" caption="One packet binding that drives the clip">
        <p>
          A managed binding added with <A href="/bindings/c/api#clip"><code>medius_clip_bind_packet</code></A>, keyed by{' '}
          <code>(class_, id, direction, match_bytes, mask)</code>. When a packet's head matches under
          the mask, the box runs <code>action</code> on the frame clock's next tick.{' '}
          <A href="/bindings/c/api#clip"><code>medius_clip_query_config</code></A> reads back the same
          shape, so a trigger read back can be bound again as is. See{' '}
          <A href="/library/clip#packet-triggers">Clip</A>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>C type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>class_</code></td><td><code>uint8_t</code></td><td>The surface the packet crosses: <A href="/bindings/c/types#catch-class"><code>MEDIUS_CATCH_CLASS_HID_IN</code></A>, <code>_HID_OUT</code>, <code>_VENDOR_INTERRUPT</code>, <code>_VENDOR_BULK</code>, <code>_CONTROL</code> or <code>_EMIT</code>.</td></tr>
              <tr><td><code>id</code></td><td><code>uint16_t</code></td><td>The interface number for <code>HID_IN</code>, the endpoint number for the rest, or <code>MEDIUS_CATCH_ID_ANY</code>.</td></tr>
              <tr><td><code>direction</code></td><td><code>uint8_t</code></td><td>A <code>MEDIUS_DIRECTION_*</code> value: <code>POSITIVE</code> (IN), <code>NEGATIVE</code> (OUT) or <code>BOTH</code>.</td></tr>
              <tr><td><code>action</code></td><td><code>uint8_t</code></td><td>A <A href="/bindings/c/types#clip-action"><code>MEDIUS_CLIP_ACTION_*</code></A> value.</td></tr>
              <tr><td><code>consume</code></td><td><code>uint8_t</code></td><td>1 drops every packet this trigger matches as the top-ranked trigger, before the rewrite table sees it. The box holds a consuming trigger only with the imperfect-clone opt-in on (<code>medius_device_allow_imperfect_clones</code>), and on any class but <code>CONTROL</code>.</td></tr>
              <tr><td><code>once_per_run</code></td><td><code>uint8_t</code></td><td>1 runs <code>action</code> on the first packet of a run of matching packets; 0 runs it on each. A run needs one stream: a class other than <code>CONTROL</code>, a concrete <code>id</code>, and <code>POSITIVE</code> or <code>NEGATIVE</code>.</td></tr>
              <tr><td><code>selector_len</code></td><td><code>uint8_t</code></td><td>With <code>once_per_run</code>: how many leading match bytes pick the run's stream within the address (a report ID, for example). The remaining bytes are the condition, so <code>selector_len</code> &lt; <code>match_len</code>. 0 without <code>once_per_run</code>.</td></tr>
              <tr><td><code>match_len</code>, <code>mask_len</code></td><td><code>uint16_t</code></td><td>Valid bytes in <code>match_bytes</code> / <code>mask</code> (equal). 0 takes every packet on the address.</td></tr>
              <tr><td><code>match_bytes</code>, <code>mask</code></td><td><code>uint8_t[MEDIUS_MAX_PKT_MATCH]</code></td><td>The head compare: a packet matches when <code>head[i] &amp; mask[i] == match_bytes[i]</code> for each byte.</td></tr>
              <tr><td><code>hits</code></td><td><code>uint16_t</code></td><td>Packets matched as the top-ranked trigger since the trigger was bound or overwritten (saturating). Filled by <code>medius_clip_query_config</code> and read by <code>medius_mock_set_clip_settings</code>; <code>medius_clip_bind_packet</code> does not send it.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">EXAMPLE</div>
        <pre><code class="language-c">{`/* Report ID 7 on interface 2 carries a button in bit 5 of its second byte. Start once per hold. */
MediusClipPacketTrigger held = {
    .class_ = MEDIUS_CATCH_CLASS_HID_IN, .id = 2,
    .direction = MEDIUS_DIRECTION_POSITIVE,
    .action = MEDIUS_CLIP_ACTION_START,
    .once_per_run = 1, .selector_len = 1,
    .match_len = 2, .mask_len = 2,
    .match_bytes = { 0x07, 0x20 }, .mask = { 0xFF, 0x20 },
};
MediusStatus st = medius_clip_bind_packet(clip, &held);
if (st == MEDIUS_STATUS_ERR_CLIP_PACKET_TRIGGER) { /* medius_last_error_message() says why */ }

MediusClipSettings cfg;
medius_clip_query_config(clip, &cfg);
for (uint8_t i = 0; i < cfg.packet_n; i++)
    printf("action %u, %u hits\\n", cfg.packet_triggers[i].action, cfg.packet_triggers[i].hits);

medius_clip_unbind_packet(clip, &held);   /* by key */`}</code></pre>
      </DocSection>

      <DocSection id="clip-settings" title="MediusClipSettings" caption="Clip configuration read back from the box">
        <p>From <A href="/bindings/c/api#clip"><code>medius_clip_query_config</code></A>. See <A href="/library/clip">Clip</A>.</p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>C type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>autolock_bits</code></td><td><code>uint16_t</code></td><td>The auto-lock scope, a bit <code>1 &lt;&lt; MEDIUS_BLANKET_*</code> for each group (set with <A href="/bindings/c/api#clip"><code>medius_clip_set_autolock</code></A>).</td></tr>
              <tr><td><code>loop_</code></td><td><code>uint8_t</code></td><td>Playback loops at the clip end (retained mode only).</td></tr>
              <tr><td><code>retain</code></td><td><code>uint8_t</code></td><td>The loaded clip is retained so it can rewind and replay (0 = streaming).</td></tr>
              <tr><td><code>finalized</code></td><td><code>uint8_t</code></td><td>A retained clip's end is fixed, so it can replay and loop.</td></tr>
              <tr><td><code>ride</code></td><td><code>uint8_t</code></td><td>The clip's motion waits for a native move under <A href="/library/options#set-movement-riding">movement riding</A>.</td></tr>
              <tr><td><code>packet_triggers</code></td><td><A href="/bindings/c/types#clip-packet-trigger"><code>MediusClipPacketTrigger</code></A><code>[MEDIUS_CLIP_PKT_TRIG_MAX]</code></td><td>The bound packet triggers, <code>packet_triggers[0..packet_n]</code>, in the order the box holds them, each with its <code>hits</code>.</td></tr>
              <tr><td><code>packet_n</code></td><td><code>uint8_t</code></td><td>Live entries in <code>packet_triggers</code>.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="clip-status" title="MediusClipStatus & MediusClipState" caption="Buffered-clip ring and playback state">
        <p>From <A href="/bindings/c/api#clip"><code>medius_clip_query_status</code></A>; <code>state</code> is a <code>MediusClipState</code>. See <A href="/library/clip">Clip</A>.</p>
        <div class="api-response-label">MEDIUSCLIPSTATE</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Enumerator</th><th>Value</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>MEDIUS_CLIP_STATE_IDLE</code></td><td><code>0</code></td><td>No clip playing (empty, or a loaded clip parked at its start).</td></tr>
              <tr><td><code>MEDIUS_CLIP_STATE_PLAYING</code></td><td><code>1</code></td><td>Draining the ring, one entry per native frame.</td></tr>
              <tr><td><code>MEDIUS_CLIP_STATE_PAUSED</code></td><td><code>2</code></td><td>Halted mid-clip; the cursor and what the clip holds are retained.</td></tr>
              <tr><td><code>MEDIUS_CLIP_STATE_FAULTED</code></td><td><code>3</code></td><td>An append was dropped or the ring overflowed; recover with <A href="/bindings/c/api#clip"><code>medius_clip_clear</code></A>.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">MEDIUSCLIPSTATUS</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>C type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>state</code></td><td><code>uint8_t</code></td><td>The lifecycle state, a <code>MEDIUS_CLIP_STATE_*</code> value.</td></tr>
              <tr><td><code>free</code></td><td><code>uint32_t</code></td><td>Ring bytes free; pace top-ups off this.</td></tr>
              <tr><td><code>total</code></td><td><code>uint32_t</code></td><td>Retained: the clip size in bytes. Streaming: the bytes buffered but not yet played.</td></tr>
              <tr><td><code>played</code></td><td><code>uint32_t</code></td><td>Bytes played from the clip start (retained progress; ~0 while streaming).</td></tr>
              <tr><td><code>ticks</code></td><td><code>uint32_t</code></td><td>Content frames played since the box booted (gap runs are not counted).</td></tr>
              <tr><td><code>underruns</code></td><td><code>uint16_t</code></td><td>Empty-ring episodes.</td></tr>
              <tr><td><code>overruns</code></td><td><code>uint16_t</code></td><td>Appends dropped because the ring was full.</td></tr>
              <tr><td><code>seq_gaps</code></td><td><code>uint16_t</code></td><td>Dropped append frames detected.</td></tr>
              <tr><td><code>xfers</code></td><td><code>uint16_t</code></td><td>Clip transfers the real device completed.</td></tr>
              <tr><td><code>xfer_errs</code></td><td><code>uint16_t</code></td><td>Clip transfers that ended any other way: a refusal, no reply, no room in the box's queue, or dropped behind a transfer the real device did not reply to.</td></tr>
              <tr><td><code>gated</code></td><td><code>uint16_t</code></td><td>Raw reports and transfers the box discarded because the imperfect-clone opt-in was off.</td></tr>
              <tr><td><code>held_n</code></td><td><code>uint16_t</code></td><td>Held usages in <code>held</code>.</td></tr>
              <tr><td><code>held</code></td><td><code>MediusUsage[MEDIUS_MAX_USAGES]</code></td><td>The usages the clip is holding down; test one with <A href="/bindings/c/api#inspectors"><code>medius_clip_status_is_held</code></A>.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="setup" title="MediusSetup" caption="USB control-transfer setup packet">
        <p>Passed by value to <A href="/bindings/c/api#advanced"><code>medius_device_transfer</code></A> and <A href="/bindings/c/api#clip"><code>medius_clip_frame_transfer</code></A>. The eight bytes of a USB §9.3 setup packet, little-endian on the wire. See <A href="/library/advanced/transfer">Control transfers</A>.</p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>C type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>request_type</code></td><td><code>uint8_t</code></td><td><code>bmRequestType</code>: direction in bit 7 (set = device-to-host).</td></tr>
              <tr><td><code>request</code></td><td><code>uint8_t</code></td><td><code>bRequest</code>.</td></tr>
              <tr><td><code>value</code></td><td><code>uint16_t</code></td><td><code>wValue</code>.</td></tr>
              <tr><td><code>index</code></td><td><code>uint16_t</code></td><td><code>wIndex</code>.</td></tr>
              <tr><td><code>length</code></td><td><code>uint16_t</code></td><td><code>wLength</code>: the data-stage length.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="transfer-outcome" title="MediusTransferOutcome" caption="How a control transfer ended, and the native reply's length">
        <pre class="api-signature">{`struct MediusTransferOutcome {
    uint8_t   status;   /* MEDIUS_TRANSFER_STATUS_*, or a byte no constant names */
    uint8_t   stage;    /* MEDIUS_TRANSFER_STAGE_*, likewise                     */
    uintptr_t len;      /* the reply's whole length                              */
};`}</pre>
        <p>Filled by <A href="/bindings/c/api#advanced"><code>medius_device_transfer</code></A>, which writes the reply's first <code>reply_cap</code> bytes to the caller's <code>reply</code> buffer. <code>MEDIUS_STATUS_OK</code> means only that the box replied; <code>status</code> is the transfer's result.</p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>C type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>status</code></td><td><code>uint8_t</code></td><td>How the transfer ended: a <code>MEDIUS_TRANSFER_STATUS_*</code> value (below), or a byte no constant names.</td></tr>
              <tr><td><code>stage</code></td><td><code>uint8_t</code></td><td>Where it ended: a <code>MEDIUS_TRANSFER_STAGE_*</code> value (below), or a byte no constant names.</td></tr>
              <tr><td><code>len</code></td><td><code>uintptr_t</code></td><td>The reply's whole length. If it's over <code>reply_cap</code>, the buffer holds the first <code>reply_cap</code> bytes only.</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          The reply is the IN data stage as the box received it, whole at any length. It includes bytes
          before a STALL, and bytes past <code>wLength</code> the real device sent in the packets a host
          asks for. For an OUT transfer or one with <code>wLength</code> 0, it is what
          the real device sent where the status stage was due (≤1 packet, usually none).
        </p>
        <div class="api-response-label">MEDIUSTRANSFERSTATUS</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Enumerator</th><th>Value</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>MEDIUS_TRANSFER_STATUS_OK</code></td><td><code>0x00</code></td><td>Completed.</td></tr>
              <tr><td><code>MEDIUS_TRANSFER_STATUS_BUSY</code></td><td><code>0xF9</code></td><td>The game PC had the pipe: its transfer held it until the timeout and nothing was sent (stage <code>SETUP</code>), or its next request on that endpoint, or a bus event it caused, took the pipe in the stage named.</td></tr>
              <tr><td><code>MEDIUS_TRANSFER_STATUS_SUSPENDED</code></td><td><code>0xFA</code></td><td>The game PC has suspended the clone, and the real device with it. Nothing was sent.</td></tr>
              <tr><td><code>MEDIUS_TRANSFER_STATUS_ERROR</code></td><td><code>0xFB</code></td><td>The real device's packets were corrupt past three tries or ran past the buffer the host asked for, or the host chip had no channel free to send the transfer on.</td></tr>
              <tr><td><code>MEDIUS_TRANSFER_STATUS_REFUSED</code></td><td><code>0xFC</code></td><td>Never sent: the opt-in is off, <code>ep</code> names no control endpoint the real device declares, another transfer is outstanding, or the box had no room for it then (the link between its chips was full, or an earlier transfer's reply still held its place, for up to 1 s).</td></tr>
              <tr><td><code>MEDIUS_TRANSFER_STATUS_STALL</code></td><td><code>0xFD</code></td><td>The real device STALLed, in the stage named.</td></tr>
              <tr><td><code>MEDIUS_TRANSFER_STATUS_NO_ANSWER</code></td><td><code>0xFE</code></td><td>The real device NAKed until the timeout, in the stage named; or the host chip's reply was lost between the chips; or the reply's next chunk waited 1 s to be passed on to the control port, in the data stage.</td></tr>
              <tr><td><code>MEDIUS_TRANSFER_STATUS_NO_DEVICE</code></td><td><code>0xFF</code></td><td>No real device attached.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">MEDIUSTRANSFERSTAGE</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Enumerator</th><th>Value</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>MEDIUS_TRANSFER_STAGE_SETUP</code></td><td><code>0</code></td><td>The setup packet.</td></tr>
              <tr><td><code>MEDIUS_TRANSFER_STAGE_DATA</code></td><td><code>1</code></td><td>The data stage.</td></tr>
              <tr><td><code>MEDIUS_TRANSFER_STAGE_STATUS</code></td><td><code>2</code></td><td>The status stage, where a completed transfer ends.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="rewrite-rule" title="MediusRewriteRule" caption="One rewrite rule, as set and read back in full">
        <p>Passed to <A href="/bindings/c/api#advanced"><code>medius_device_set_rewrite</code></A> and filled by <code>medius_device_query_rewrite_entry</code>. A rule is keyed by <code>(class_, id, direction, match, mask)</code>. See <A href="/library/advanced/rewrite">Rewrite rules</A>.</p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>C type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>class_</code></td><td><code>uint8_t</code></td><td>A <code>MEDIUS_REWRITE_CLASS_*</code> value (see below).</td></tr>
              <tr><td><code>id</code></td><td><code>uint16_t</code></td><td>Interface number or endpoint number.</td></tr>
              <tr><td><code>direction</code></td><td><code>uint8_t</code></td><td>A <code>MEDIUS_DIRECTION_*</code> value (<code>BOTH</code>/<code>POSITIVE</code>/<code>NEGATIVE</code>).</td></tr>
              <tr><td><code>action</code></td><td><code>uint8_t</code></td><td>A <code>MEDIUS_REWRITE_ACTION_*</code> value (see below).</td></tr>
              <tr><td><code>offset</code></td><td><code>uint16_t</code></td><td>Where a patching action writes.</td></tr>
              <tr><td><code>match_len</code>, <code>mask_len</code></td><td><code>uint16_t</code></td><td>Valid bytes in <code>match_bytes</code> / <code>mask</code> (equal).</td></tr>
              <tr><td><code>payload_len</code></td><td><code>uint16_t</code></td><td>Valid bytes in <code>payload</code>.</td></tr>
              <tr><td><code>match_bytes</code>, <code>mask</code></td><td><code>uint8_t[MEDIUS_MAX_REWRITE_MATCH]</code></td><td>The head compare.</td></tr>
              <tr><td><code>payload</code></td><td><code>uint8_t[MEDIUS_MAX_DEV_PAYLOAD]</code></td><td>The action's payload.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>MediusRewriteClass</th><th>Value</th><th>MediusRewriteAction</th><th>Value</th></tr></thead>
            <tbody>
              <tr><td><code>_HID_IN</code></td><td><code>4</code></td><td><code>_PASS</code></td><td><code>0</code></td></tr>
              <tr><td><code>_HID_OUT</code></td><td><code>5</code></td><td><code>_DROP</code> (report only)</td><td><code>1</code></td></tr>
              <tr><td><code>_VENDOR_INTERRUPT</code></td><td><code>6</code></td><td><code>_PATCH</code></td><td><code>2</code></td></tr>
              <tr><td><code>_VENDOR_BULK</code></td><td><code>7</code></td><td><code>_REPLACE</code></td><td><code>3</code></td></tr>
              <tr><td><code>_CONTROL</code></td><td><code>8</code></td><td><code>_ANSWER</code> (control)</td><td><code>4</code></td></tr>
              <tr><td><code>_EMIT</code></td><td><code>9</code></td><td><code>_STALL</code> / <code>_NAK</code> (control)</td><td><code>5</code> / <code>6</code></td></tr>
              <tr><td><code>_ANY</code></td><td><code>0xFF</code></td><td><code>_REPLY_PATCH</code> / <code>_REPLY_REPLACE</code> (control)</td><td><code>7</code> / <code>8</code></td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="rewrite-table" title="MediusRewriteTable & MediusRewriteEntry" caption="Rewrite-table summary">
        <p>Filled by <A href="/bindings/c/api#advanced"><code>medius_device_query_rewrite</code></A>: a full flag, a generation counter, and one <code>MediusRewriteEntry</code> per rule, without its bytes.</p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>C type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>table_full</code></td><td><code>uint8_t</code></td><td>The box refused the last new rule or overwrite for lack of room: all 32 entries in use, or the 2048-byte payload pool full. The next change to the table, or a clear, resets it.</td></tr>
              <tr><td><code>generation</code></td><td><code>uint8_t</code></td><td>Goes up by one on each change to the table, including a clear or silence that empties it; an identical re-send leaves it unchanged. Reset, detach, link loss, re-clone and opt-in off return it to 0. The keepalive re-sends every held rule whatever <code>generation</code> reads.</td></tr>
              <tr><td><code>n</code></td><td><code>uint16_t</code></td><td>Valid entries in <code>entries</code>.</td></tr>
              <tr><td><code>entries</code></td><td><code>MediusRewriteEntry[MEDIUS_MAX_REWRITE_ENTRIES]</code></td><td>One row per rule.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">MEDIUSREWRITEENTRY</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>C type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>class_</code></td><td><code>uint8_t</code></td><td>As in <A href="/bindings/c/types#rewrite-rule"><code>MediusRewriteRule</code></A>.</td></tr>
              <tr><td><code>id</code></td><td><code>uint16_t</code></td><td>As in <code>MediusRewriteRule</code>.</td></tr>
              <tr><td><code>direction</code></td><td><code>uint8_t</code></td><td>As in <code>MediusRewriteRule</code>.</td></tr>
              <tr><td><code>action</code></td><td><code>uint8_t</code></td><td>As in <code>MediusRewriteRule</code>.</td></tr>
              <tr><td><code>match_len</code></td><td><code>uint8_t</code></td><td>Match and mask bytes the rule compares.</td></tr>
              <tr><td><code>offset</code></td><td><code>uint16_t</code></td><td>As in <code>MediusRewriteRule</code>.</td></tr>
              <tr><td><code>payload_len</code></td><td><code>uint16_t</code></td><td>Payload bytes the rule carries.</td></tr>
              <tr><td><code>hits</code></td><td><code>uint16_t</code></td><td>Packets the rule matched as the top-ranked rule since it was installed or last overwritten. A <code>PASS</code> rule counts too. Saturating.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="patch" title="MediusPatch" caption="One descriptor patch, as set and read back in full">
        <p>Passed to <A href="/bindings/c/api#advanced"><code>medius_device_set_patch</code></A> and filled by <code>medius_device_query_patch_entry</code>. Keyed by <code>(section, cfg, index, offset)</code>; a <code>len</code> of 0 removes the patch at that key. See <A href="/library/advanced/patch">Descriptor patches</A>.</p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>C type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>section</code></td><td><code>uint8_t</code></td><td>A <code>MEDIUS_PATCH_SECTION_*</code> value: <code>_DEVICE</code> 0, <code>_CONFIG</code> 1, <code>_REPORT</code> 2, <code>_STRING</code> 3, <code>_BOS</code> 4.</td></tr>
              <tr><td><code>cfg</code></td><td><code>uint8_t</code></td><td>Configuration index, for <code>Config</code>/<code>Report</code>. <code>0</code> is the first configuration, not <code>bConfigurationValue</code>.</td></tr>
              <tr><td><code>index</code></td><td><code>uint8_t</code></td><td>Interface or string index, for <code>Report</code>/<code>String</code>.</td></tr>
              <tr><td><code>offset</code></td><td><code>uint16_t</code></td><td>Byte offset within the descriptor.</td></tr>
              <tr><td><code>len</code></td><td><code>uint16_t</code></td><td>Valid bytes in <code>bytes</code>; 0 removes the patch.</td></tr>
              <tr><td><code>bytes</code></td><td><code>uint8_t[MEDIUS_MAX_DEV_PAYLOAD]</code></td><td>The overwrite bytes.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="patch-set" title="MediusPatchSet & MediusPatchEntry" caption="Stored patch set and its apply state">
        <p>Filled by <A href="/bindings/c/api#advanced"><code>medius_device_query_patches</code></A>: the four apply-state flags and one <code>MediusPatchEntry</code> per patch, without its bytes.</p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>C type</th><th>Set when</th></tr></thead>
            <tbody>
              <tr><td><code>applied</code></td><td><code>uint8_t</code></td><td>The clone serves a non-empty patched set. A later store leaves the flag as is until the next presentation.</td></tr>
              <tr><td><code>pending</code></td><td><code>uint8_t</code></td><td>The stored set differs from the one the clone serves: not applied yet, changed or emptied since, refused, or held back by the opt-in.</td></tr>
              <tr><td><code>refused</code></td><td><code>uint8_t</code></td><td>The stored set failed a clone or <A href="/native/commands/patch#ladder">consistency check</A> when last presented, and hasn't changed since. The clone is presented unpatched; the box log names the check.</td></tr>
              <tr><td><code>table_full</code></td><td><code>uint8_t</code></td><td>The box refused the last new patch or overwrite for lack of room: 16 patches, or the 1024-byte pool full. The next change to the set, or a clear, resets it.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>C type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>n</code></td><td><code>uint16_t</code></td><td>Valid entries in <code>entries</code>.</td></tr>
              <tr><td><code>entries</code></td><td><code>MediusPatchEntry[MEDIUS_MAX_PATCH_ENTRIES]</code></td><td>One row per stored patch.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="api-response-label">MEDIUSPATCHENTRY</div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>C type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>section</code>, <code>cfg</code>, <code>index</code></td><td><code>uint8_t</code></td><td>As in <A href="/bindings/c/types#patch"><code>MediusPatch</code></A>.</td></tr>
              <tr><td><code>offset</code></td><td><code>uint16_t</code></td><td>As in <code>MediusPatch</code>.</td></tr>
              <tr><td><code>len</code></td><td><code>uint16_t</code></td><td>Bytes the patch overwrites.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="transform" title="MediusTransform" caption="One control given to another">
        <p>
          Passed to <A href="/bindings/c/api#transforms"><code>medius_device_transform</code></A> and
          returned in the query table. Build it with a{' '}
          <A href="/bindings/c/api#builders"><code>medius_transform_*</code></A> helper; <A href="/library/transform#pairs">Transform</A> has
          the level or amount each pair takes.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>C type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>op</code></td><td><code>uint8_t</code></td><td>A <code>MEDIUS_TRANSFORM_OP_*</code> value: <code>_REMAP</code> 0, <code>_SWAP</code> 1, <code>_COPY</code> 2.</td></tr>
              <tr><td><code>source</code></td><td><A href="/bindings/c/types#lock-target"><code>MediusLockTarget</code></A></td><td>The control the transform reads.</td></tr>
              <tr><td><code>dest</code></td><td><A href="/bindings/c/types#lock-target"><code>MediusLockTarget</code></A></td><td>The control it writes.</td></tr>
              <tr><td><code>level</code></td><td><code>int32_t</code></td><td>How far a value goes before the switch is down, or a mouse axis's counts for each press; its sign picks the side.</td></tr>
              <tr><td><code>amount</code></td><td><code>int32_t</code></td><td>What a switch gives while it's down, which you set, or a factor in 65536ths, which the helper sets to 1×.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="transforms" title="MediusTransforms" caption="Transform-table summary">
        <p>Filled by <A href="/bindings/c/api#transforms"><code>medius_device_query_transforms</code></A>: a full flag and one <A href="/bindings/c/types#transform"><code>MediusTransform</code></A> per entry, up to <code>MEDIUS_MAX_TRANSFORM_ENTRIES</code> (32).</p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Field</th><th>C type</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>table_full</code></td><td><code>uint8_t</code></td><td>The box refused an entry because the table was full.</td></tr>
              <tr><td><code>n</code></td><td><code>uint16_t</code></td><td>Valid entries in <code>entries</code>.</td></tr>
              <tr><td><code>entries</code></td><td><code>MediusTransform[MEDIUS_MAX_TRANSFORM_ENTRIES]</code></td><td>One entry per transform.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="errors" title="Errors" caption="MediusStatus plus a thread-local message">
        <pre class="api-signature">{`enum MediusStatus : int32_t   /* MEDIUS_STATUS_OK == 0; everything else is a failure */`}</pre>
        <p>
          Every fallible call returns a <code>MediusStatus</code> and writes its result through an
          out-param. On failure the detail is thread-local; read it before the next call on that
          thread overwrites it. Canonical mapping on{' '}
          <A href="/library/types/errors">Errors</A>.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Enumerator</th><th>Value</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>MEDIUS_STATUS_OK</code></td><td><code>0</code></td><td>Success.</td></tr>
              <tr><td><code>MEDIUS_STATUS_ERR_IO</code></td><td><code>1</code></td><td>An underlying serial or OS error.</td></tr>
              <tr><td><code>MEDIUS_STATUS_ERR_NOT_FOUND</code></td><td><code>2</code></td><td>No port has the box's VID/PID, or no box matches the <A href="/bindings/c/api#discovery">discovery</A> id or kind.</td></tr>
              <tr><td><code>MEDIUS_STATUS_ERR_NO_REPLY</code></td><td><code>3</code></td><td>The box never replied to the version query during the <A href="/native/connection#handshake">handshake</A>.</td></tr>
              <tr><td><code>MEDIUS_STATUS_ERR_BAD_PROTO_VER</code></td><td><code>4</code></td><td>The box replied with an unexpected <code>proto_ver</code> (see <code>medius_last_error_proto_ver</code>), including a box the <A href="/bindings/c/api#discovery">discovery</A> openers matched.</td></tr>
              <tr><td><code>MEDIUS_STATUS_ERR_QUERY_TIMEOUT</code></td><td><code>5</code></td><td>A query waited past its timeout with no reply.</td></tr>
              <tr><td><code>MEDIUS_STATUS_ERR_DISCONNECTED</code></td><td><code>6</code></td><td>A stream closed.</td></tr>
              <tr><td><code>MEDIUS_STATUS_ERR_FRAME_TOO_LONG</code></td><td><code>7</code></td><td>An outbound frame exceeded the wire limit.</td></tr>
              <tr><td><code>MEDIUS_STATUS_ERR_UPDATE</code></td><td><code>8</code></td><td>The box refused a <A href="/library/update">firmware update</A> op.</td></tr>
              <tr><td><code>MEDIUS_STATUS_ERR_INVALID_ARG</code></td><td><code>9</code></td><td>A bad argument (e.g. a null required pointer, or an output value its target doesn't take).</td></tr>
              <tr><td><code>MEDIUS_STATUS_ERR_PANIC</code></td><td><code>10</code></td><td>A Rust panic was caught at the boundary.</td></tr>
              <tr><td><code>MEDIUS_STATUS_ERR_UNKNOWN</code></td><td><code>11</code></td><td>An unclassified failure.</td></tr>
              <tr><td><code>MEDIUS_STATUS_ERR_CATCH_TABLE_FULL</code></td><td><code>12</code></td><td>The subscription needs more entries than the box's table holds.</td></tr>
              <tr><td><code>MEDIUS_STATUS_ERR_EMPTY_SUBSCRIPTION</code></td><td><code>13</code></td><td>A catch subscription with no filters, which would never yield an event.</td></tr>
              <tr><td><code>MEDIUS_STATUS_ERR_CAPTURE_NOT_APPLICABLE</code></td><td><code>14</code></td><td>A non-zero <code>capture</code> on an input class, which carries no packet.</td></tr>
              <tr><td><code>MEDIUS_STATUS_ERR_NOT_AN_INPUT_FILTER</code></td><td><code>15</code></td><td>A traffic or output class passed to <code>medius_device_input_events</code>, which decodes input alone.</td></tr>
              <tr><td><code>MEDIUS_STATUS_ERR_WILDCARD_NOT_INPUT</code></td><td><code>16</code></td><td>The everything filter passed to <code>medius_device_input_events</code>; it covers traffic too.</td></tr>
              <tr><td><code>MEDIUS_STATUS_ERR_HALF_EDGE_INPUT_FILTER</code></td><td><code>17</code></td><td>An input filter narrowed to one direction; it must cover both.</td></tr>
              <tr><td><code>MEDIUS_STATUS_ERR_RESERVED_ID</code></td><td><code>18</code></td><td>An exact id equal to the blanket sentinel, which would address the whole class.</td></tr>
              <tr><td><code>MEDIUS_STATUS_ERR_RELATIVE_DIRECTION</code></td><td><code>19</code></td><td><code>MEDIUS_DIRECTION_WITH</code> or <code>_AGAINST</code> where only a fixed sign or edge can be addressed. They resolve against the <A href="/native/commands/lock#bearing">bearing</A> at emit time, after the call.</td></tr>
              <tr><td><code>MEDIUS_STATUS_ERR_LOCK_SCALE_RANGE</code></td><td><code>20</code></td><td>A lock scale outside <code>MEDIUS_LOCK_SCALE_MIN</code> to <code>MEDIUS_LOCK_SCALE_MAX</code>.</td></tr>
              <tr><td><code>MEDIUS_STATUS_ERR_LOCK_SCALE_USAGE</code></td><td><code>21</code></td><td>A negative (reversing) lock scale on a usage, which carries one bit and has nothing to reverse.</td></tr>
              <tr><td><code>MEDIUS_STATUS_ERR_IMPERFECT_REQUIRED</code></td><td><code>22</code></td><td><code>medius_device_set_rewrite</code> or <code>medius_device_apply_patch</code> with the imperfect-clone opt-in off.</td></tr>
              <tr><td><code>MEDIUS_STATUS_ERR_REWRITE_MASK_LENGTH</code></td><td><code>23</code></td><td>A rewrite rule whose <code>match</code> and <code>mask</code> are different lengths.</td></tr>
              <tr><td><code>MEDIUS_STATUS_ERR_REWRITE_ACTION_CLASS</code></td><td><code>24</code></td><td>A rewrite action that is not valid for its class.</td></tr>
              <tr><td><code>MEDIUS_STATUS_ERR_REWRITE_PAYLOAD_TOO_LARGE</code></td><td><code>25</code></td><td>A rewrite payload larger than the head the box holds for its class.</td></tr>
              <tr><td><code>MEDIUS_STATUS_ERR_REWRITE_TABLE_FULL</code></td><td><code>26</code></td><td>A rewrite rule added to a table that already holds <code>MEDIUS_MAX_REWRITE_ENTRIES</code>.</td></tr>
              <tr><td><code>MEDIUS_STATUS_ERR_TRANSFORM_OP_FIELDS</code></td><td><code>27</code></td><td>A transform with one control as both <code>source</code> and <code>dest</code>, or one that would set a haptic.</td></tr>
              <tr><td><code>MEDIUS_STATUS_ERR_TRANSFORM_TABLE_FULL</code></td><td><code>28</code></td><td>A transform added to a table that already holds <code>MEDIUS_MAX_TRANSFORM_ENTRIES</code>.</td></tr>
              <tr><td><code>MEDIUS_STATUS_ERR_RAW_DIRECTION</code></td><td><code>29</code></td><td>A raw injection direction other than <code>MEDIUS_DIRECTION_POSITIVE</code> (IN) or <code>MEDIUS_DIRECTION_NEGATIVE</code> (OUT).</td></tr>
              <tr><td><code>MEDIUS_STATUS_ERR_CLIP_FRAME_COUNT</code></td><td><code>30</code></td><td>A clip frame with more than <code>MEDIUS_CLIP_EDGES_MAX</code> edges, <code>MEDIUS_CLIP_RAW_MAX</code> raw reports, <code>MEDIUS_CLIP_MOVES_MAX</code> controller moves, or <code>MEDIUS_CLIP_OUTPUTS_MAX</code> outputs.</td></tr>
              <tr><td><code>MEDIUS_STATUS_ERR_CLIP_FRAME_TOO_LONG</code></td><td><code>31</code></td><td>A clip frame that encodes to more than <code>MEDIUS_CLIP_ENTRY_MAX</code> bytes.</td></tr>
              <tr><td><code>MEDIUS_STATUS_ERR_TRANSFER_DATA</code></td><td><code>32</code></td><td>A control transfer, or a clip's, whose data is not what its setup packet announces: <code>length</code> bytes for an OUT request, none for an IN one.</td></tr>
              <tr><td><code>MEDIUS_STATUS_ERR_CLIP_PACKET_TRIGGER</code></td><td><code>33</code></td><td>A <A href="/bindings/c/types#clip-packet-trigger"><code>MediusClipPacketTrigger</code></A> the box would refuse; <code>medius_last_error_message</code> says why.</td></tr>
              <tr><td><code>MEDIUS_STATUS_ERR_REWRITE_MATCH_TOO_LONG</code></td><td><code>34</code></td><td>A rewrite rule with more than <code>MEDIUS_MAX_REWRITE_MATCH</code> (16) match bytes.</td></tr>
              <tr><td><code>MEDIUS_STATUS_ERR_REWRITE_POOL_FULL</code></td><td><code>35</code></td><td>A rewrite payload larger than the room the held rules leave in <code>MEDIUS_REWRITE_PAYLOAD_POOL</code> (2048). An overwrite counts the bytes it replaces as free.</td></tr>
              <tr><td><code>MEDIUS_STATUS_ERR_TRANSFER_TIMEOUT_RANGE</code></td><td><code>36</code></td><td>A transfer timeout outside 1-65535 ms.</td></tr>
              <tr><td><code>MEDIUS_STATUS_ERR_TRANSFER_REPLY_INCOMPLETE</code></td><td><code>37</code></td><td>A transfer reply that lost a chunk between the box's chips or on the control link.</td></tr>
              <tr><td><code>MEDIUS_STATUS_ERR_PORT_BUSY</code></td><td><code>38</code></td><td>On Linux, another process has the control port open. <code>medius_last_error_message</code> names each holder as <code>"name (pid N)"</code>.</td></tr>
              <tr><td><code>MEDIUS_STATUS_ERR_TRANSFORM_VALUE</code></td><td><code>39</code></td><td>A transform missing the level or amount its pair needs, or with one it doesn't use.</td></tr>
              <tr><td><code>MEDIUS_STATUS_ERR_CLIP_TRIGGER</code></td><td><code>40</code></td><td>A <A href="/bindings/c/types#clip-trigger"><code>MediusClipTrigger</code></A> the box would refuse: a <code>level</code> missing or not used, <code>consume</code> on a bus event, or <code>once_per_run</code> on anything but a mouse axis.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="table-scroll">
          <table class="api-params">
            <thead><tr><th>Function</th><th>Returns</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><code>medius_last_error_message(char *buf, uintptr_t cap)</code></td><td><code>uintptr_t</code></td><td>Copies the last error's text (NUL-terminated, truncated to <code>cap</code>); returns the full length, for a retry with a larger buffer.</td></tr>
              <tr><td><code>medius_last_error_proto_ver(void)</code></td><td><code>uint8_t</code></td><td>The version byte from a <code>BAD_PROTO_VER</code> error, or 0.</td></tr>
            </tbody>
          </table>
        </div>
      </DocSection>

    </>
  );
};

export default Types;
