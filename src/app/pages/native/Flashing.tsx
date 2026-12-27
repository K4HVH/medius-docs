import type { Component } from 'solid-js';
import { A } from '@solidjs/router';
import { PageHeader } from '../../shell/PageHeader';
import { DocSection } from '../../shell/DocSection';

const Flashing: Component = () => {
  return (
    <>
      <PageHeader>
        <p>
          A box already running Medius updates over the control port with{' '}
          <A href="/native/commands/update"><code>UPDATE</code></A>. This page is for a first install,
          and for a chip that can't update that way: one without the two-slot layout, or one whose app
          won't boot.
        </p>
        <p>
          While firmware runs, no button is needed.{' '}
          <A href="/native/commands/admin#reboot"><code>REBOOT</code></A> restarts a chip into ROM
          download mode (a built-in serial loader), and a flashing tool writes the image.
        </p>
        <div class="callout callout--info">
          <p>
            Write the bootloader, partition table, app and a blank <code>otadata</code> together, or
            the factory image (all four in one).
          </p>
          <p>
            An app image alone keeps the chip's existing layout. A one-slot chip replies{' '}
            <code>NOSLOT</code> to <A href="/native/commands/update"><code>UPDATE</code></A>. The
            partition table sets the two slots, so a one-slot chip needs one full flash from this page.
          </p>
        </div>
      </PageHeader>

      <DocSection id="two-chips" title="Two chips" caption="Flash each separately">
        <p>
          The <A href="/native/commands/admin#reboot"><code>REBOOT</code></A> <code>target</code>{' '}
          byte picks the chip.
        </p>
        <div class="table-scroll">
          <table class="api-params">
            <thead>
              <tr><th>Chip</th><th>Reboot</th><th>Flashed over</th></tr>
            </thead>
            <tbody>
              <tr>
                <td><A href="/native/architecture">Device chip</A></td>
                <td><code>target = 0</code></td>
                <td>The same <A href="/native/transport">CH343</A> serial link, with <a href="https://github.com/espressif/esptool" target="_blank" rel="noreferrer"><code>esptool</code></a>.</td>
              </tr>
              <tr>
                <td><A href="/native/architecture">Host chip</A></td>
                <td><code>target = 1</code></td>
                <td><code>USB3</code>, with <A href="/native/hardware"><code>USB1</code> unplugged from that computer</A>. The device chip relays the reboot over the inter-chip link.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="version" title="Version scheme" caption="major.minor.patch">
        <p>
          Each release stamps one version, the same as its tag, into both chips' app descriptors.
        </p>
        <p>
          The <A href="/native/connection#handshake">protocol version</A> is a separate byte that a
          host checks for compatibility. The firmware version identifies the build.{' '}
          <A href="/native/commands/requests#version"><code>QUERY(VERSION)</code></A> returns both.
        </p>
      </DocSection>

      <DocSection id="notes" title="Notes">
        <p>
          A run reboot (<code>target = 2</code> or <code>3</code>) is the only software cold-reboot.{' '}
          <code>DTR</code>/<code>RTS</code> aren't wired to reset on this board.
        </p>
        <p>
          After a download reboot the chip stays in the ROM bootloader until flashing finishes or the
          box is power-cycled. The bootloader prints plain ASCII, which the{' '}
          <A href="/native/frame">frame decoder</A> ignores. The box's stored settings survive an app
          flash.
        </p>
        <div class="callout callout--warning">
          <p>
            <A href="/native/commands/admin#reboot"><code>REBOOT</code></A> needs working firmware
            to receive the frame. For a chip with no firmware or a bad image, unplug every cable, then
            hold the button next to the chip's port while plugging that port in.
          </p>
        </div>
        <div class="callout callout--info">
          <p>
            From Rust, the crate's <A href="/library/update">firmware update</A> calls write both
            chips over the open connection.
          </p>
        </div>
      </DocSection>
    </>
  );
};

export default Flashing;
