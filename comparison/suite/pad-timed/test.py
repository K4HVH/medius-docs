"""How long a timed press or stick move lasts on the PC.

A generic HID pad at rest, reporting every 4 ms. Ten holds of 48 ms (12 reports) of each kind, 100 ms apart, read off
the PC's USB bus: from the first report with the control where the command puts it to the first with it elsewhere. Each
hold is looked for between its command and the next. One that never reaches the PC lasts 0 ms.
  button      timed by the box: stock km.controller with a hold time, Medius a clip (one entry a report)
  stick       the same with the left stick's X at half
  pc_button   timed by the PC: a press, 48 ms, a release (stock km.controller, Medius INJECT)"""
import time

from medius_compare import pads, stats, wire

HOLD_MS, COUNT, GAP_S = 48, 10, 0.1
REPORTS = HOLD_MS * 1000 // pads.REPORT_US
SHAPES = {"pad-hid-still": lambda: pads.PADS["hid"].shape(still=True)}


def _stock(ctx, cmd):
    send = ctx.box.send
    return {"button": lambda: send(f"km.controller({cmd.first},1,{HOLD_MS})"),
            "stick": lambda: send(f"km.controller(12,{pads.STICK // 2},{HOLD_MS})")}


def _medius(ctx, cmd):
    m, clip = ctx.box.medius, ctx.box.device.clip()
    left = m.PadStick.LEFT

    def play(build):
        def go():
            clip.clear()
            clip.append(build(m.ClipBuilder()))
            clip.start()
        return go

    return {"button": play(lambda b: b.press(cmd.first).gap(REPORTS - 1).release(cmd.first)),
            "stick": play(lambda b: b.move_stick(left, pads.STICK // 2, 0).gap(REPORTS - 1).move_stick(left, 0, 0))}


def _from_pc(ctx, cmd):
    if ctx.box_name == "stock":
        press, release = (f"km.controller({cmd.first},{v})" for v in (1, 0))
        acts = (lambda: ctx.box.send(press)), (lambda: ctx.box.send(release))
    else:
        d = ctx.box.device
        acts = (lambda: d.press(cmd.first)), (lambda: d.soft_release(cmd.first))

    def go():
        t0 = time.monotonic()
        acts[0]()
        time.sleep(max(0.0, t0 + HOLD_MS / 1000 - time.monotonic()))
        acts[1]()
    return go


def _holds(sent, reports, on):
    """Seconds each command in `sent` (us) held the control for, over (ts, control) reports: 0 if none before the next
    command shows it, and up to the last one that does if none shows it back."""
    out = []
    for start, end in zip(sent, sent[1:] + [float("inf")]):
        seen = [(ts, on(r)) for ts, r in reports if start <= ts < end]
        while seen and not seen[0][1]:
            seen.pop(0)
        back = next((ts for ts, held in seen if not held), seen[-1][0] if seen else 0)
        out.append((back - seen[0][0]) / 1e6 if seen else 0.0)
    return out


def _held(name, state):
    if name == "stick":
        return abs(state.lx - 0.5) <= pads.NEAR
    return state.first or state.others > 0


def run(ctx):
    pad = pads.PADS["hid"]
    usb = pads.present(ctx, "pad")
    cmd = pads.commands(ctx.box, pad)
    acts = {**(_stock if ctx.box_name == "stock" else _medius)(ctx, cmd), "pc_button": _from_pc(ctx, cmd)}
    out = {}
    with pads.polled(usb):
        time.sleep(0.5)
        for name, act in acts.items():
            sent = []
            try:
                with wire.Wire([usb]) as w:
                    for _ in range(COUNT):
                        sent.append(time.time() * 1e6)
                        act()
                        time.sleep(HOLD_MS / 1000 + GAP_S)
            finally:
                cmd.clear()
            time.sleep(0.3)
            states = [(ts, r.state) for ts, d in wire.reports(w.events, w.devs[0], pad.ep) for r in [pad.read(d)] if r]
            holds = _holds(sent, states, lambda state: _held(name, state))
            out[name] = {**stats.summary(holds), "reached": sum(h > 0 for h in holds)}
            ctx.log(f"{name}: {out[name]}")
    return out
