"""Runs registered tests on boxes: selection, layouts, settings, the runs, and leaving the bench for the next test."""
import contextlib
import importlib.util
import os
import platform
import struct
import sys
from dataclasses import dataclass, field
from datetime import datetime, timezone
from pathlib import Path

from . import TOOL_VERSION
from . import integrity
from .devices import LegUnavailable
from .power import PowerCycleFailed
from .runfile import RunFile

BOX_ORDER = ("stock", "medius", "native")
CPU_LATENCY = "/dev/cpu_dma_latency"
WAKE_US = 1      # deep idle takes up to 350 us to wake from, and the USB stamps are taken on waking


@contextlib.contextmanager
def awake():
    """Keep the CPUs out of any idle state that takes longer than WAKE_US to leave."""
    fd = os.open(CPU_LATENCY, os.O_WRONLY)
    try:
        os.write(fd, struct.pack("<i", WAKE_US))
        yield
    finally:
        os.close(fd)


class StateMismatch(Exception):
    pass


class StockStillJammed(SystemExit):
    pass


@dataclass
class Selection:
    tests: list = field(default_factory=list)
    categories: list = field(default_factory=list)
    boxes: list = field(default_factory=list)
    layouts: list = field(default_factory=list)


class _Port:
    def __init__(self, box):
        self.box, self.closed = box, False

    def close(self):
        if self.box is not None and hasattr(self.box, "drop") and not self.closed:
            self.box.drop()
            self.closed = True

    def get(self):
        if self.closed:
            self.box.reopen()
            self.closed = False
        return self.box


@dataclass
class Context:
    """What a test's run(ctx) gets: the box under test, the legs it may take, and their devices."""
    box_name: str
    _port: _Port
    legs: list
    run_index: int
    _present: object
    integrity: dict = field(default_factory=dict)
    _sim: object = None
    _unjam: object = None

    @property
    def box(self):
        """The box under test; its control port stays closed until a test first asks for the box."""
        return self._port.get()

    def device(self, leg: str):
        """The device for `leg`, presented (or found) on first use; LegUnavailable if it can't be had."""
        return self._present(leg)

    def native(self, leg: str):
        """The device for `leg` presented on the native sim, the one lent to the PC hub."""
        return self._present(leg, "native")

    def unjam(self, force=False):
        """Power-cycle a stock box left one reply behind (always with `force`), and present each leg again."""
        if self._unjam is not None:
            self._unjam(force)

    def sim(self, on=None):
        """An open link to the sim playing this box's legs, or the native sim with `on="native"`; close it when done."""
        if self._sim is None:
            raise LegUnavailable("this needs the sim")
        return self._sim(on or self.box_name)

    def log(self, msg: str) -> None:
        print(f"[{self.box_name}] {msg}", file=sys.stderr, flush=True)


def _host() -> dict:
    try:
        import medius
        package = medius.version_string()
    except Exception:
        package = None
    return {"kernel": os.uname().release.split("-")[0], "python": platform.python_version(), "medius_package": package}


class Engine:
    def __init__(self, entry, bench, devices, boxes, suite, out_dir):
        if entry not in ("sim", "no-sim"):
            raise ValueError(f"entry {entry!r}")
        self.entry = entry
        self.bench = bench
        self.devices = devices
        self.boxes = boxes
        self.suite = suite
        self.out_dir = Path(out_dir)

    def select(self, selection: Selection) -> list:
        unknown = [t for t in selection.tests if t not in self.suite]
        if unknown:
            raise ValueError(f"no test {', '.join(unknown)}; the tests are {', '.join(sorted(self.suite))}")
        tests = [t for t in self.suite.values()
                 if (not selection.tests or t.id in selection.tests)
                 and (not selection.categories or t.category in selection.categories)
                 and (not selection.layouts or t.layout in selection.layouts)]
        return sorted(tests, key=lambda t: t.id)

    def run(self, selection: Selection, runs: int = 1, resume: str | None = None) -> list:
        stamp = resume or datetime.now(timezone.utc).strftime("%Y%m%d-%H%M%S")
        tests = self.select(selection)
        if not tests:
            raise ValueError("no test matches that choice of tests, categories and layout")
        boxes = [b for b in BOX_ORDER
                 if (not selection.boxes or b in selection.boxes) and any(b in t.boxes for t in tests)
                 and (b == "native" or b in self.boxes)]
        files = {b: self._file(b, stamp, resume) for b in boxes}
        groups = {}
        for b in boxes:
            for t in tests:
                if b in t.boxes:
                    groups.setdefault(tuple(self.bench.cabling_for(t.layout, b)), []).append((b, t))
        while groups:
            now = self.bench.layout_now()
            accept = next((a for a in groups if now in a), None)
            if accept is None:
                accept = next(iter(groups))
                self.bench.move_to(accept[0])
                self.bench.wait_for(accept[0])
                now = accept[0]
            if hasattr(self.devices, "cabled"):
                self.devices.cabled(now)
            parked = None
            for b, t in sorted(groups.pop(accept), key=lambda bt: BOX_ORDER.index(bt[0])):
                if b != parked and hasattr(self.devices, "park_others"):
                    self.devices.park_others(b)
                    parked = b
                self._run_test(t, b, files[b], runs, stamp)
        for rf in files.values():
            rf.close()
        return [rf.path for rf in files.values()]

    def _file(self, box, stamp, resume):
        path = self.out_dir / box / f"{stamp}.json"
        if resume and path.exists():
            return RunFile.open(path)
        firmware = self.boxes[box].firmware() if box in self.boxes else {}
        return RunFile.create(path, box=box, entry=self.entry, tool_version=TOOL_VERSION, host=_host(),
                              firmware=firmware, sims=self.bench.sims())

    def _legs(self, t):
        legs, skipped = [], {}
        for leg in t.legs:
            if leg.needs_sim and self.entry == "no-sim":
                skipped[leg.id] = f"needs the sim ({leg.device})"
            else:
                legs.append(leg)
        return legs, skipped

    def _apply_state(self, box, wanted: dict) -> dict:
        target = {**getattr(box, "DEFAULTS", {}), **wanted}
        if box is None or not target:
            return {}
        box.apply(target)
        got = box.settings()
        wrong = [f"{k} was {got.get(k)!r}, wanted {v!r}" for k, v in target.items() if got.get(k) != v]
        if wrong:
            raise StateMismatch("state readback: " + ", ".join(wrong))
        return {k: got.get(k) for k in wanted}

    def _module(self, t):
        spec = importlib.util.spec_from_file_location(f"suite_{t.id.replace('-', '_')}", t.path / "test.py")
        module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(module)
        return module

    def _run_test(self, t, box_name, rf, runs, stamp):
        entry = rf.data["tests"].get(t.id)
        done = rf.runs_done(t.id) if entry and entry.get("version") == t.version else 0
        if done >= runs:
            return
        legs, skipped = self._legs(t)
        if t.legs and not legs:
            rf.skip(t.id, t.version, "; ".join(skipped.values()))
            return
        box = self.boxes.get(box_name)
        port = _Port(box)
        presented, playing = {}, {}
        try:
            rf.begin_test(t.id, t.version, t.layout, [leg.id for leg in legs], [], {}, skipped)
            try:
                state = self._apply_state(box, t.state.get(box_name, {}))
            except StateMismatch as e:
                self._fail(rf, t, box_name, str(e), stamp)
                return
            rf.begin_test(t.id, t.version, t.layout, [leg.id for leg in legs], [], state, skipped)
            module = self._module(t)
            by_id = {leg.id: leg for leg in legs}

            def unjam(force=False):
                port.get()
                if box_name == "stock" and (force or box.lagging()):
                    self._unjam(box, stamp, force)
                    self._apply_state(box, t.state.get(box_name, {}))
                    playing.clear()

            def present(leg_id, on=box_name):
                if leg_id not in by_id:
                    raise LegUnavailable(f"leg {leg_id} is not one this run takes")
                if on != box_name and self.entry == "no-sim":
                    raise LegUnavailable("the native reference needs the sim")
                if (leg_id, on) not in playing:
                    for key in [k for k in playing if k[1] == on]:
                        del playing[key]
                    playing[(leg_id, on)] = self.devices.present(by_id[leg_id], on,
                                                                 shapes=getattr(module, "SHAPES", None))
                    presented[(leg_id, on)] = playing[(leg_id, on)]
                return playing[(leg_id, on)]

            for k in range(done, runs):
                ctx = Context(box_name=box_name, _port=port, legs=[leg.id for leg in legs], run_index=k,
                              _present=present, _sim=getattr(self.devices, "sim_link", None), _unjam=unjam)
                port.close()
                with integrity.collecting(ctx.integrity), awake(), integrity.pc_load() as busy:
                    raw = module.run(ctx)
                port.get()
                rf.data["tests"][t.id]["devices"] = [p.record(leg if on == box_name else f"{leg}@{on}")
                                                     for (leg, on), p in presented.items()]
                if any(ctx.integrity.values()):
                    self._fail(rf, t, box_name, "capture lost data: " + ", ".join(
                        f"{k} {v}" for k, v in ctx.integrity.items() if v), stamp)
                    return
                if busy[0] > integrity.BUSY_CORES:
                    self._fail(rf, t, box_name, f"other programs kept {busy[0]:.1f} of the PC's cores busy", stamp)
                    return
                rf.add_run(t.id, raw)
                if t.jams_stock and box_name == "stock" and k + 1 < runs:
                    if hasattr(box, "leave"):
                        box.leave()
                    if box.lagging():
                        self._unjam(box, stamp)
                        self._apply_state(box, t.state.get(box_name, {}))
                        playing.clear()
        except LegUnavailable as e:
            self._fail(rf, t, box_name, str(e), stamp)
        except Exception as e:
            self._fail(rf, t, box_name, f"{type(e).__name__}: {e}", stamp)
        finally:
            port.get()
            if box is not None and hasattr(box, "leave"):
                box.leave()
            self.devices.restore(box_name)
            if box_name != "native" and any(on == "native" for _, on in presented):
                self.devices.restore("native")
            if t.jams_stock and box_name == "stock":
                self._unjam(box, stamp)

    @staticmethod
    def _fail(rf, t, box_name, reason, stamp):
        rf.fail(t.id, reason)
        print(f"[{box_name}] {t.id} failed: {reason} (run it again with --resume {stamp})", file=sys.stderr,
              flush=True)

    def _unjam(self, box, stamp, force=False):
        if not force and not box.lagging():
            return
        cycled = False
        try:
            self.bench.power_cycle("stock")
            box.reopen()
            cycled = True
        except (PowerCycleFailed, FileNotFoundError) as e:
            print(f"[stock] power cycle failed: {e}", file=sys.stderr, flush=True)
        if (force and not cycled) or box.lagging():
            self.bench.replug_by_hand("stock")
            box.reopen()
        if box.lagging():
            raise StockStillJammed(f"the stock box is still one reply behind after a power cycle; carry on with "
                                   f"--resume {stamp} once it answers in step")
