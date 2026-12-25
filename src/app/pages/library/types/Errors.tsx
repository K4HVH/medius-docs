import type { Component } from 'solid-js';
import { A } from '@solidjs/router';
import { PageHeader } from '../../../shell/PageHeader';
import { DocSection } from '../../../shell/DocSection';

const Errors: Component = () => {
  return (
    <>
      <PageHeader id="errors">
        <p>
          Every fallible call returns <code>Result&lt;T&gt;</code>, the crate's alias for{' '}
          <code>core::result::Result&lt;T, Error&gt;</code>.
        </p>
      </PageHeader>
      <DocSection id="error" title="Error" caption="What a call returns on failure">
        <p>
          <code>Error</code> is{' '}
          <a
            href="https://doc.rust-lang.org/reference/attributes/type_system.html"
            target="_blank"
            rel="noreferrer"
          >
            <code>#[non_exhaustive]</code>
          </a>
          , so any <code>match</code> needs a wildcard arm.
        </p>

        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr>
                <th>Variant</th>
                <th>Meaning</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><code>Io(std::io::Error)</code></td>
                <td>An underlying serial or OS error.</td>
              </tr>
              <tr>
                <td><code>NotFound</code></td>
                <td>
                  No port has the box's VID/PID, or no box matches the{' '}
                  <A href="/library/discovery">discovery</A> id or predicate.
                </td>
              </tr>
              <tr>
                <td><code>NoReply</code></td>
                <td>
                  No reply to the version query during the{' '}
                  <A href="/library/connection">handshake</A>: wrong port or baud, or not a Medius
                  box.
                </td>
              </tr>
              <tr>
                <td><code>PortBusy {'{'} holders {'}'}</code></td>
                <td>
                  On Linux, another process, such as the dashboard in a browser, has the control port
                  open, and the <A href="/library/connection#open">openers</A> refuse it.{' '}
                  <code>holders</code> names each one as <code>"name (pid N)"</code>.
                </td>
              </tr>
              <tr>
                <td><code>BadProtoVer {'{'} got {'}'}</code></td>
                <td>
                  The box replied to the <A href="/library/connection">handshake</A> with a{' '}
                  <code>proto_ver</code> other than <code>12</code>, carried in <code>got</code>. The{' '}
                  <A href="/library/discovery">discovery</A> openers return it for a matched box on
                  another protocol. On an update-only device from{' '}
                  <A href="/library/update#open-for-update"><code>open_for_update</code></A>, every
                  call outside the update path returns it too.
                </td>
              </tr>
              <tr>
                <td><code>QueryTimeout</code></td>
                <td>
                  A <A href="/library/requests"><code>query</code></A> hit its deadline with no{' '}
                  <A href="/native/commands/requests#resp"><code>RESP</code></A> back, or a{' '}
                  <A href="/library/advanced/transfer#reply"><code>transfer</code></A> had no last
                  chunk within its timeout + 2 s.
                </td>
              </tr>
              <tr>
                <td><code>Disconnected</code></td>
                <td>
                  A <A href="/library/admin#reset"><code>reset</code></A>, <code>factory_reset</code> or{' '}
                  <code>close</code> ended the stream you're reading. A dropped link leaves it open.
                </td>
              </tr>
              <tr>
                <td><code>FrameTooLong</code></td>
                <td>
                  A payload was over the <A href="/native/frame#layout">512-byte</A> frame limit.
                </td>
              </tr>
              <tr>
                <td><code>CatchTableFull {'{'} needed, limit {'}'}</code></td>
                <td>
                  A <A href="/library/catch"><code>catch_events</code></A> call needs{' '}
                  <code>needed</code> entries and the box holds <code>limit</code>. Refused before
                  anything is sent, because the box reports a refusal only in a flag.
                </td>
              </tr>
              <tr>
                <td><code>EmptySubscription</code></td>
                <td>A catch subscription named no filters, so the stream would never yield.</td>
              </tr>
              <tr>
                <td><code>CaptureNotApplicable {'{'} class {'}'}</code></td>
                <td>
                  A <A href="/library/types/enums#capture"><code>Capture</code></A> on a class other than
                  traffic, which arrives decoded and carries no packet.
                </td>
              </tr>
              <tr>
                <td><code>NotAnInputFilter {'{'} class {'}'}</code></td>
                <td>
                  <A href="/library/catch#input-events"><code>input_events</code></A> was given a
                  traffic class, <code>PadOutput</code> or <code>KeyLight</code>, which can't decode to
                  input. Take those from{' '}
                  <A href="/library/catch#catch-events"><code>catch_events</code></A>.
                </td>
              </tr>
              <tr>
                <td><code>WildcardNotInput</code></td>
                <td>
                  <code>CatchFilter::everything()</code> covers traffic too; use{' '}
                  <code>CatchFilter::all_input()</code>.
                </td>
              </tr>
              <tr>
                <td><code>RelativeDirection {'{'} direction, what, takes {'}'}</code></td>
                <td>
                  <code>Direction::With</code> or <code>Against</code> on something with no{' '}
                  <A href="/native/commands/lock#bearing">bearing</A>, such as a usage, a motor, a catch
                  filter or a rewrite rule. <code>what</code> names it, and <code>takes</code> lists the
                  directions it takes.
                </td>
              </tr>
              <tr>
                <td><code>LockDirection {'{'} direction, what {'}'}</code></td>
                <td>
                  <code>Direction::Negative</code> on a trigger, motor or haptic actuator, which has no
                  negative side. Use <code>Both</code> or <code>Positive</code>.
                </td>
              </tr>
              <tr>
                <td><code>LockScaleRange {'{'} scale, min, max {'}'}</code></td>
                <td>
                  A <A href="/library/lock#scale">lock scale</A> outside <code>min</code> to{' '}
                  <code>max</code>. The percent is signed, from full reversal to full amplification.
                </td>
              </tr>
              <tr>
                <td><code>LockScaleUsage {'{'} scale, class {'}'}</code></td>
                <td>
                  A negative (reversing) <A href="/library/lock#scale">lock scale</A> on a usage, a
                  trigger, a motor or a haptic actuator, which has nothing to reverse. Use{' '}
                  <code>0</code> to block it or <code>100</code> to pass it.
                </td>
              </tr>
              <tr>
                <td><code>UnsupportedControl {'{'} what, verb, instead {'}'}</code></td>
                <td>
                  A control the call doesn't take: a keyboard's light in an{' '}
                  <A href="/library/inject">injection</A>, or a light or a finger's position in a{' '}
                  <A href="/library/lock#scale"><code>scale</code></A> or <code>lock</code>.{' '}
                  <code>instead</code> says what to use.
                </td>
              </tr>
              <tr>
                <td><code>OutputValue {'{'} what, takes {'}'}</code></td>
                <td>
                  An <A href="/library/output#values"><code>output</code></A> value of the wrong type or
                  outside the target's range. <code>takes</code> says what <code>what</code> takes. Nothing
                  is sent.
                </td>
              </tr>
              <tr>
                <td><code>AutolockBlanket {'{'} what {'}'}</code></td>
                <td>
                  <code>Blanket::PadMotors</code> in a clip's{' '}
                  <A href="/library/clip#handle"><code>set_autolock</code></A>. Lock motors with{' '}
                  <A href="/library/lock#lock-all"><code>lock_all</code></A> instead.
                </td>
              </tr>
              <tr>
                <td><code>ImperfectRequired</code></td>
                <td>
                  <A href="/library/advanced/rewrite#set-rewrite"><code>set_rewrite</code></A> or{' '}
                  <A href="/library/advanced/patch#apply-patch"><code>apply_patch</code></A> while the
                  imperfect-clone opt-in is off. Turn it on with{' '}
                  <A href="/library/options#allow-imperfect-clones"><code>allow_imperfect_clones(true)</code></A>.
                </td>
              </tr>
              <tr>
                <td><code>RawDirection {'{'} direction {'}'}</code></td>
                <td>
                  A <A href="/library/advanced/raw"><code>raw</code></A> call's direction, or a{' '}
                  <A href="/library/clip#frame"><code>ClipFrame</code></A> raw report's, was{' '}
                  <code>Both</code>. Use <code>IN</code> or <code>OUT</code>.
                </td>
              </tr>
              <tr>
                <td><code>TransferData {'{'} want, got {'}'}</code></td>
                <td>
                  A <A href="/library/advanced/transfer#transfer"><code>transfer</code></A>, or a{' '}
                  <A href="/library/clip#frame"><code>ClipFrame</code></A> transfer, has{' '}
                  <code>got</code> data bytes where its setup packet announces <code>want</code>:{' '}
                  <code>wLength</code> for an OUT request, none for an IN one. Nothing is sent.
                </td>
              </tr>
              <tr>
                <td><code>TransferTimeoutRange {'{'} timeout {'}'}</code></td>
                <td>
                  A <A href="/library/advanced/transfer#transfer"><code>transfer_timeout</code></A>{' '}
                  call's <code>timeout</code> is outside 1-65535 ms, in whole milliseconds. Nothing is
                  sent.
                </td>
              </tr>
              <tr>
                <td><code>TransferReplyIncomplete {'{'} got, len {'}'}</code></td>
                <td>
                  A <A href="/library/advanced/transfer#reply">transfer reply</A> arrived with{' '}
                  <code>got</code> of its <code>len</code> bytes: a chunk was lost between the box's chips (STATS{' '}
                  <code>relay_drops</code> counts it) or on the control link.
                </td>
              </tr>
              <tr>
                <td><code>ClipFrameCount {'{'} what, count, limit {'}'}</code></td>
                <td>
                  A <A href="/library/clip#frame"><code>ClipFrame</code></A> has <code>count</code> of{' '}
                  <code>what</code> (edges, raw reports, moves or outputs) and carries at most <code>limit</code>.
                </td>
              </tr>
              <tr>
                <td><code>ClipFrameTooLong {'{'} len {'}'}</code></td>
                <td>
                  A <code>ClipFrame</code> encodes to <code>len</code> bytes, and one append carries
                  ≤512 (<code>CLIP_ENTRY_MAX</code>). Split it across frames.
                </td>
              </tr>
              <tr>
                <td><code>ClipTrigger {'{'} reason {'}'}</code></td>
                <td>
                  A <A href="/library/clip#input-triggers">control trigger</A> the box refuses, caught
                  before anything is sent. <code>reason</code> says which: a level missing or on a source
                  that takes none, an edge its source doesn't have, <code>consume</code> on a bus event,
                  or <code>once_per_run</code> on anything but a mouse axis.
                </td>
              </tr>
              <tr>
                <td><code>ClipPacketTrigger {'{'} reason {'}'}</code></td>
                <td>
                  A clip packet trigger in a shape the box refuses, caught before anything is sent.{' '}
                  <code>reason</code> names which of the{' '}
                  <A href="/library/clip#packet-triggers">refusals</A> it is.
                </td>
              </tr>
              <tr>
                <td><code>RewriteMaskLength {'{'} match_len, mask_len {'}'}</code></td>
                <td>
                  A <A href="/library/advanced/rewrite">rewrite rule</A>'s <code>match</code> and{' '}
                  <code>mask</code> were not the same length.
                </td>
              </tr>
              <tr>
                <td><code>RewriteMatchTooLong {'{'} len, limit {'}'}</code></td>
                <td>
                  A rewrite rule has <code>len</code> match bytes and the box compares at most{' '}
                  <code>limit</code> (<code>REWRITE_MATCH_MAX</code>, 16).
                </td>
              </tr>
              <tr>
                <td><code>RewriteActionClass {'{'} action, class {'}'}</code></td>
                <td>
                  A rewrite rule's{' '}
                  <A href="/library/types/enums#rewrite-action"><code>action</code></A> does not fit its{' '}
                  <A href="/library/types/enums#rewrite-class"><code>class</code></A>.
                </td>
              </tr>
              <tr>
                <td><code>RewritePayloadTooLarge {'{'} action, class, len, offset, cap {'}'}</code></td>
                <td>
                  A rewrite rule's payload does not fit the box's <code>cap</code>-byte head for the
                  class.
                </td>
              </tr>
              <tr>
                <td><code>RewriteTableFull {'{'} limit {'}'}</code></td>
                <td>
                  A new <A href="/library/advanced/rewrite">rewrite rule</A> while all{' '}
                  <code>limit</code> slots are in use. Remove one first.
                </td>
              </tr>
              <tr>
                <td><code>RewritePoolFull {'{'} len, free, limit {'}'}</code></td>
                <td>
                  A rewrite rule's <code>len</code>-byte payload, when only <code>free</code> bytes
                  are left in the box's <code>limit</code>-byte payload pool
                  (<code>REWRITE_PAYLOAD_POOL</code>, 2048) after the other held rules. An overwrite
                  frees the bytes of the rule it replaces. Remove a rule or shorten a payload first.
                </td>
              </tr>
              <tr>
                <td><code>TransformOpFields {'{'} op, src, dst {'}'}</code></td>
                <td>
                  A <A href="/library/types/structs#transform">transform</A>'s{' '}
                  <A href="/library/types/enums#transform-op"><code>op</code></A> does not fit its
                  source and destination: one control as both, a swap of two kinds, or a control no
                  transform takes. To weigh a control in place, use{' '}
                  <A href="/library/lock#scale"><code>scale</code></A>.
                </td>
              </tr>
              <tr>
                <td><code>TransformValue {'{'} reason {'}'}</code></td>
                <td>
                  A <A href="/library/transform#pairs">transform</A>'s level or amount doesn't fit its pair.{' '}
                  <code>reason</code> says how.
                </td>
              </tr>
              <tr>
                <td><code>TransformTableFull {'{'} limit {'}'}</code></td>
                <td>
                  A new <A href="/library/transform">transform</A> while all <code>limit</code>{' '}
                  slots are in use. Remove one first.
                </td>
              </tr>
              <tr>
                <td><code>HalfEdgeInputFilter</code></td>
                <td>
                  An input filter narrowed to one edge of a usage or one sign of an axis. Drop its
                  direction, then match on <code>Input::Press</code> or the value's sign.
                </td>
              </tr>
              <tr>
                <td><code>ReservedId {'{'} class, id {'}'}</code></td>
                <td>
                  An exact id of <code>0xFFFF</code>. That is the wire's every-id sentinel, so it would
                  address the whole class. Only a media usage or a traffic id is wide enough to reach it.
                </td>
              </tr>
              <tr>
                <td><code>UnknownId {'{'} class, id {'}'}</code></td>
                <td>
                  A pad button, finger or keyboard light{' '}
                  <A href="/library/types/structs#usage"><code>Usage</code></A> with an id its class
                  doesn't have. A transform or clip trigger also refuses a mouse button past 15, a key
                  outside 0x04 to 0xFF, and media usage 0.
                </td>
              </tr>
              <tr>
                <td><code>Update {'{'} op, status, arg {'}'}</code></td>
                <td>
                  The box refused a{' '}
                  <A href="/library/update">firmware update</A> op. Carries the op, the{' '}
                  <A href="/native/commands/update#resp"><code>UpdateStatus</code></A> and its arg.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </DocSection>
    </>
  );
};

export default Errors;
