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
        a: "Unplug every cable. Hold the button next to USB1 (USB3 for the USB3 chip) while plugging that port into this computer, then press Install. If the port isn't listed, press Show all ports.",
        links: [SET_UP],
      },
      {
        id: 'flash-stopped',
        q: 'A flash stopped partway',
        a: "A stopped flash can't lock out a chip: its download mode is in ROM, which a flash can't change. Hold the button while plugging the port back in, then press Install.",
      },
      {
        id: 'which-computer',
        q: 'Which computer do I install from?',
        a: 'Any computer with Chrome or Edge, for both chips. Plug in one cable at a time.',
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
        q: "The browser can't see your box",
        a: "Close every program using the box, then unplug USB2 and plug it back in. Close them first: if a program has the box open during a replug, Chrome and Edge can lose the box. If the box has never run Medius, go through Set up first.",
        links: [SET_UP],
      },
      { id: 'not-answering', q: "The box isn't answering", a: 'Check USB1 is plugged in too.' },
      { id: 'one-more-click', q: 'The browser needs one more click before it asks', a: 'Press Retry.' },
      {
        id: 'in-use',
        q: "The port won't open, or another tab has the box open",
        a: "Only one program or tab at a time can have the box open. Close the others, or press Disconnect on the dashboard before you start a cheat loader. If nothing is using the box, unplug USB2 and plug it back in.",
      },
      {
        id: 'wrong-port',
        q: "That port isn't your box",
        a: "MAKCU's software can add a second port with the same name as the box's. Unplug USB2, press Show all ports, then plug USB2 back in and pick the port that appears.",
      },
      { id: 'unreadable', q: "This computer can't read from the box", a: 'Unplug USB2 and plug it back in.' },
    ],
  },
  {
    id: 'q-device',
    title: 'Any device',
    items: [
      {
        id: 'device-still',
        q: 'My mouse, keyboard or controller does nothing',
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
        id: 'no-options',
        q: 'My box has no Options',
        a: 'Options shows on v3.2.0 and later, with the options your firmware has. Update to get the rest. A box older than v3.2.0 goes through Set up once first.',
        links: [{ label: 'Update', href: '/dashboard/update' }, SET_UP],
      },
    ],
  },
  {
    id: 'q-input',
    title: 'Mouse and keyboard',
    items: [
      {
        id: 'logitech',
        q: 'My Logitech mouse feels delayed, or runs at 125 Hz',
        a: 'Connect the box on the dashboard. At 125 Hz, press Force 1000 Hz on Overview and wait up to a minute for a restart. At other rates, open Options, press Allow imperfect, set Emit rate to Fixed and Wire rate to Forced at 1000 Hz, then press Apply.',
        links: [{ label: 'Options', href: '/dashboard#wire-rate' }],
      },
      {
        id: 'late-clicks',
        q: 'My mouse clicks arrive late',
        a: 'Open Options, set Exact polling to Off and press Apply. For some mice, Overview offers Turn off Exact polling.',
        links: [{ label: 'Options', href: '/dashboard#exact-polling' }],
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
        a: "Only a keyboard, or a mouse with keyboard keys, plugged into USB3 lights it. The box doesn't read a keyboard plugged into the PC.",
      },
    ],
  },
  {
    id: 'q-controller',
    title: 'Controller',
    items: [
      {
        id: 'controller',
        q: 'Does Medius support controllers?',
        a: 'Yes, from v3.6.0: DualSense, DualShock 4, Xbox, Switch Pro, Steam and other USB controllers.',
        links: [{ label: 'Controllers', href: '/guide/compatibility#controllers' }],
      },
      {
        id: 'controller-bluetooth',
        q: 'Can I use my controller over Bluetooth?',
        a: 'No. Plug the controller, or its USB dongle, into USB3. A controller paired to the PC bypasses the box.',
      },
      {
        id: 'controller-audio',
        q: "My controller's headset jack is silent",
        a: "A DualSense's jack works through the box. A controller whose audio doesn't fit the box needs Allow imperfect, and its jack stays silent.",
        links: [{ label: 'Limits', href: '/guide/compatibility#limits' }],
      },
      {
        id: 'steam-puck',
        q: 'My Steam Controller puck keeps disconnecting',
        a: "Connect the box on the dashboard. On Overview, press Allow imperfect if it's offered, then Patch the puck. The box remembers the patch. To undo it, remove it under Descriptor patches and press Apply.",
        links: [
          { label: 'Overview', href: '/dashboard' },
          { label: 'Descriptor patches', href: '/dashboard/control#descriptor-patches' },
        ],
      },
      { id: 'controller-console', q: 'Does the box work on a console?', a: 'No. It works with a PC only.' },
    ],
  },
  {
    id: 'q-software',
    title: 'Software',
    items: [
      {
        id: 'software',
        q: "Why doesn't my software work with Medius?",
        a: "Medius uses a different control protocol from stock MAKCU firmware, so the software's developer needs to add Medius support. Libraries for Rust, Python, C and C++ are in the docs, and the AI access page serves the docs to coding agents.",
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
        a: 'One-click update needs v3.2.0 or later. Go through Set up once to get it.',
        links: [SET_UP],
      },
      {
        id: 'how-update',
        q: 'How does an update work?',
        a: "With all cables connected and USB2 in this computer, Update flashes both chips or either one. Each chip writes the new firmware beside the old one, then boots it. If the new one won't run, the chip goes back to the old one. The main chip passes the USB3 chip its firmware.",
      },
      {
        id: 'not-on-version',
        q: 'The box came back, but not on the version sent',
        a: 'At least one chip is still on its old firmware. Update again.',
        links: [{ label: 'Update', href: '/dashboard/update' }],
      },
      {
        id: 'newer-protocol',
        q: 'Newer firmware',
        a: "The box's firmware is newer than the dashboard page you have open. Reload the page to check for a newer one. You can still flash the box by hand, on the Flash page.",
        links: [FLASH],
      },
      {
        id: 'older-version',
        q: 'How do I go back to an older version?',
        a: "On Flash, pick Older release and the version. With Via at Control port, one flash covers both chips. With Via at ROM download, flash the main chip, then the USB3 chip, each with its button held. The Factory image also clears the box's settings. Versions before v3.2.0 aren't listed, because the dashboard can't connect to them.",
        links: [FLASH],
      },
      {
        id: 'stock-firmware',
        q: 'How do I go back to the stock firmware?',
        a: "On the Flash page, pick MAKCU stock and flash each chip. If MAKCU stock isn't listed, set Via to ROM download first.",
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
        a: "Update the software you use with the box: library v3.4.2 fixed this. If the software still has an older library, uninstall the WCH CH343 driver that Windows Update installs and use Windows' usbser.sys driver.",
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
        a: 'It clones your mouse, keyboard or controller byte for byte, media keys included. Developers get an open protocol with tools stock firmware lacks, such as clips: input stored on the box and timed by it.',
        links: [{ label: 'Native API', href: '/native' }],
      },
      { id: 'free', q: 'Is Medius free?', a: 'Yes, and it stays free, updates included.' },
      {
        id: 'ban-risk',
        q: 'Will I get banned for using Medius?',
        a: "No firmware can promise your account won't be banned. Medius uses a different protocol from stock firmware and clones devices differently; Comparison lists the measured differences.",
        links: [{ label: 'Comparison', href: '/comparison' }],
      },
      {
        id: 'serial-number',
        q: 'Can I change the serial number or USB descriptors?',
        a: "Yes, with PATCH. It overwrites the device, configuration, report, string and BOS descriptors the PC reads, once Imperfect clone is on. REWRITE can't change them, because the clone answers standard descriptor requests itself.",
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
      { id: 'open-source', q: 'Is Medius open source?', a: "The libraries, this site and the dashboard are. The firmware isn't." },
    ],
  },
];

export const HELP_ITEMS: readonly HelpItem[] = HELP.flatMap((g) => g.items);
