export interface HelpLink {
  label: string;
  href: string;
}

export interface HelpItem {
  id: string;
  q: string;
  a: string;
  links?: HelpLink[];
}

export interface HelpGroup {
  id: string;
  title: string;
  items: HelpItem[];
}

const SET_UP = { label: 'Set up', href: '/dashboard/setup' };
const OPTIONS = { label: 'Options', href: '/dashboard#imperfect-clone' };
const FLASH = { label: 'Flash', href: '/dashboard/flash' };

// The Help page: the dashboard's messages, the Discord server's FAQ and the device fixes, by topic. The
// answers stay plain text: the page's structured data carries them as written. The old FAQ page's ids
// (software, why, controller, free, report, bsod, browsers, drivers, systems) stay, so its links still land.
export const HELP: readonly HelpGroup[] = [
  {
    id: 'q-install',
    title: 'Install',
    items: [
      {
        id: 'how-install',
        q: 'How do I flash or install Medius?',
        a: 'Unplug every cable. In Set up (Chrome or Edge), hold the button next to USB1 while plugging USB1 into the computer, press Install, then unplug USB1. Then do the same with USB3.',
        links: [SET_UP],
      },
      {
        id: 'nothing-to-install',
        q: 'Nothing to install to',
        a: "Unplug every cable. Hold the button next to USB1 (USB3 for the mouse-side chip) while plugging that port into this computer, then press Install. Still not listed? Press Show all ports.",
        links: [SET_UP],
      },
      {
        id: 'flash-stopped',
        q: 'A flash stopped partway',
        a: "A stopped flash can't lock out a chip: download mode lives in ROM. Hold the button again, plug the port back in and press Install.",
      },
      {
        id: 'which-computer',
        q: 'Which computer do I install from?',
        a: 'Any computer with Chrome or Edge. Install the main chip over USB1, unplug it, then the mouse-side chip over USB3.',
      },
      {
        id: 'browsers',
        q: "This browser can't talk to your box",
        a: 'Open the page in Chrome or Edge on a computer. The dashboard reaches the box through Web Serial (browser access to serial ports).',
      },
      {
        id: 'insecure',
        q: "This page isn't secure",
        a: 'Open the dashboard from https://medius.k4tech.net/dashboard.',
      },
    ],
  },
  {
    id: 'q-connection',
    title: 'Connection',
    items: [
      {
        id: 'not-found',
        q: "This computer can't see your box",
        a: 'Plug USB2 into this computer. If USB2 is plugged in, press Show all ports. A box never set up needs the installer first.',
        links: [SET_UP],
      },
      { id: 'not-answering', q: "The box isn't answering", a: 'Check USB1 is plugged in too.' },
      { id: 'one-more-click', q: 'The browser needs one more click before it asks', a: 'Press Retry.' },
      { id: 'in-use', q: 'Another tab, the dashboard or a program has this box open', a: "Close it or press Disconnect. Only one program at a time can have the box open, so a cheat loader can't connect while the dashboard does." },
      { id: 'unreadable', q: "This computer can't read from the box", a: 'Unplug USB2 and plug it back in.' },
    ],
  },
  {
    id: 'q-input',
    title: 'Mouse and keyboard',
    items: [
      {
        id: 'mouse-still',
        q: "My mouse doesn't move",
        a: 'Connect the box on the dashboard: Overview offers Allow imperfect when the device needs it.',
        links: [OPTIONS],
      },
      {
        id: 'report',
        q: "A device doesn't clone, or misbehaves",
        a: 'Check Devices for a setting it needs. If none helps, send its USB Device Tree Viewer text in a support ticket on Discord.',
        links: [
          { label: 'Device fixes', href: '/guide/compatibility#fixes' },
          { label: 'Reporting a device', href: '/guide/compatibility#reporting' },
        ],
      },
      {
        id: 'logitech',
        q: 'My Logitech mouse feels delayed, or runs at 125 Hz',
        a: 'Connect the box on the dashboard. At 125 Hz, press Force 1000 Hz on Overview and wait up to a minute for a restart. At other rates, open Options, press Allow imperfect, set Emit rate to Fixed and Wire rate to Forced at 1000 Hz, then press Apply.',
        links: [{ label: 'Options', href: '/dashboard#wire-rate' }],
      },
      {
        id: 'late-clicks',
        q: 'My mouse clicks arrive late',
        a: 'Turn Exact polling off: open Options, set Exact polling to Off and press Apply. For some mice, Overview offers it with one button.',
        links: [{ label: 'Options', href: '/dashboard#exact-polling' }],
      },
      {
        id: 'no-options',
        q: 'My box has no Options',
        a: 'Options shows on v3.2.0 and later, with the options your firmware has. Update to get the rest. A box older than v3.2.0 needs setting up once with the installer.',
        links: [{ label: 'Update', href: '/dashboard/update' }, SET_UP],
      },
      {
        id: 'razer-8k',
        q: 'My Razer 8K mouse runs at 125 Hz',
        a: 'Plug it into the PC directly, set it to 8000 Hz in Razer Synapse, then plug it back into the box. Through the box it runs at 1000 Hz.',
      },
      {
        id: 'mouse-and-keyboard',
        q: 'Can one box take a mouse and a keyboard?',
        a: "One device per box. A mouse and keyboard need two boxes unless one receiver carries both; a USB hub doesn't let one box take two separate devices.",
      },
      {
        id: 'keyboard-attached',
        q: "Why isn't Keyboard attached green?",
        a: "Only a keyboard, or a mouse with keyboard keys, plugged into USB3 lights it. A keyboard plugged into the PC isn't seen by the box.",
      },
    ],
  },
  {
    id: 'q-software',
    title: 'Software',
    items: [
      {
        id: 'software',
        q: "Why doesn't my software work with Medius?",
        a: "Medius uses a different control protocol from stock MAKCU firmware, so stock-software developers need to add Medius support. Libraries for Rust, Python, C and C++ are in the docs, and the AI access page serves the docs to coding agents.",
        links: [
          { label: 'Rust library', href: '/library' },
          { label: 'Bindings', href: '/bindings' },
          { label: 'AI access', href: '/ai' },
        ],
      },
      {
        id: 'software-support',
        q: 'Does a cheat or other software support Medius?',
        a: "Medius doesn't keep a supported-software list. Software written for stock MAKCU firmware needs its developer to add Medius support; send them the libraries and the AI access page.",
        links: [
          { label: 'Bindings', href: '/bindings' },
          { label: 'AI access', href: '/ai' },
        ],
      },
      {
        id: 'protocol-changes',
        q: 'Does my software need updating when Medius updates?',
        a: 'Only when a release changes the protocol. The release notes say so.',
        links: [{ label: 'Changelog', href: '/dashboard/changelog' }],
      },
      { id: 'baud', q: 'Which baud rate do I set?', a: '6,000,000, fixed. The libraries set it.' },
    ],
  },
  {
    id: 'q-update',
    title: 'Update',
    items: [
      {
        id: 'too-old',
        q: 'Too old to update from here',
        a: 'One-click update needs v3.2.0 or later. Set the box up once with the installer. After that it updates in one click.',
        links: [SET_UP],
      },
      {
        id: 'how-update',
        q: 'How does an update work?',
        a: "With all cables connected and USB2 in this computer, Update flashes both chips or either one. Each chip writes the new firmware beside the old one and boots it, falling back to the old one if it won't run. The mouse-side chip copies through the main chip.",
      },
      {
        id: 'not-on-version',
        q: 'The box came back, but not on the version sent',
        a: 'The chip kept its old firmware. Update again.',
        links: [{ label: 'Update', href: '/dashboard/update' }],
      },
      {
        id: 'newer-protocol',
        q: 'Newer firmware',
        a: 'This box speaks a newer protocol than this page. Reload the page. The Flash page can still flash it.',
        links: [FLASH],
      },
      {
        id: 'older-version',
        q: 'How do I go back to an older version?',
        a: "On Flash, pick Older release and the version. USB2 flashes both chips; with a chip's button held, flash the main chip, then the mouse-side chip. Versions before v3.2.0 aren't listed since this page can't connect to them. Image set to Factory also clears settings.",
        links: [FLASH],
      },
      {
        id: 'stock-firmware',
        q: 'How do I go back to the stock firmware?',
        a: 'On the Flash page, pick MAKCU stock and flash each chip. With a Medius box selected, set Via to ROM download first.',
        links: [FLASH, SET_UP],
      },
    ],
  },
  {
    id: 'q-windows',
    title: 'Windows',
    items: [
      {
        id: 'bsod',
        q: 'My PC blue-screens',
        a: "Fixed in library v3.4.2: update the software you use with the box. On an older library, uninstall the WCH CH343 driver Windows Update installs and use Windows' usbser.sys driver.",
      },
    ],
  },
  {
    id: 'q-medius',
    title: 'Medius',
    items: [
      {
        id: 'why',
        q: 'Why use Medius?',
        a: 'It clones your mouse, keyboard or game pad byte for byte, media keys included. Developers get an open protocol with tools stock firmware lacks, such as motion mirroring.',
        links: [{ label: 'Native API', href: '/native' }],
      },
      { id: 'free', q: 'Is Medius free?', a: 'Yes, and it stays free, updates included.' },
      {
        id: 'ban-risk',
        q: 'Will I get banned for using Medius?',
        a: "No firmware can promise your account won't be actioned. Medius uses a different protocol from stock firmware and clones devices differently; Comparison lists the measured differences.",
        links: [{ label: 'Comparison', href: '/comparison' }],
      },
      {
        id: 'serial-number',
        q: 'Can I change the serial number or USB descriptors?',
        a: "Not through REWRITE: the clone answers standard descriptor requests itself. Use PATCH for device, configuration, report, string or BOS descriptors, and allow imperfect so the patched set reaches the PC.",
        links: [
          { label: 'PATCH', href: '/native/commands/patch' },
          { label: 'Allow imperfect', href: '/native/commands/option#imperfect' },
        ],
      },
      { id: 'drivers', q: 'Do I need to install drivers?', a: 'No. Windows, macOS and Linux already have the serial driver the box uses.' },
      {
        id: 'systems',
        q: 'Which operating systems work?',
        a: 'The dashboard runs wherever Chrome or Edge runs on a computer. The libraries support Windows, Linux and macOS.',
      },
      {
        id: 'controller',
        q: 'Does Medius support controllers?',
        a: "Yes, from v3.6.0: DualSense, DualShock 4, Xbox, Switch Pro and Steam controllers, and other USB game pads. Plug the pad into USB3 with a cable; a pad on Bluetooth doesn't go through the box. If the pad does nothing, connect the box on the dashboard: Overview offers Allow imperfect when the pad needs it. A pad that needs it because of its audio then works, with its headset jack silent. A Steam Controller on its dongle or puck needs Allow imperfect too.",
        links: [{ label: 'Game pads', href: '/native/gamepads' }, OPTIONS],
      },
      { id: 'open-source', q: 'Is Medius open source?', a: "The libraries, this site and the dashboard are. The firmware isn't." },
    ],
  },
];

export const HELP_ITEMS: readonly HelpItem[] = HELP.flatMap((g) => g.items);
