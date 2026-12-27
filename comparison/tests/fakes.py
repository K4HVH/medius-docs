"""Fakes for the engine's unit tests: boxes, devices and a bench with no hardware."""
import importlib.util
import pathlib

from medius_compare.devices import Presented


def suite(name):
    """A suite test's module, loaded from its file as the engine loads it."""
    path = pathlib.Path(__file__).parents[1] / "suite" / name / "test.py"
    spec = importlib.util.spec_from_file_location(name.replace("-", "_"), path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


class FakeBox:
    def __init__(self, kind, readback=None):
        self.kind = kind
        self._settings = {}
        self._readback = readback or {}
        self.closed = False
        self.port_open = True

    def _port(self):
        if not self.port_open:
            raise RuntimeError("the control port is closed")

    def firmware(self):
        return {"version": "V4.185"} if self.kind == "stock" else {"device": "3.6.0+fake", "proto": 12}

    def apply(self, settings):
        self._port()
        self._settings.update(settings)

    def settings(self):
        self._port()
        return {**self._settings, **self._readback}

    def drop(self):
        self.port_open = False

    def reopen(self):
        self.port_open = True

    def lagging(self):
        return False

    def close(self):
        self.closed = True


class FakeDevices:
    def __init__(self):
        self.presented = []
        self.restored = []

    def present(self, leg, box, shapes=None):
        self.presented.append((leg.id, leg.device, box))
        self.shapes = shapes
        return Presented(vid=0x1D50, pid=0x6160, product="Fake mouse", nodes=[], descriptor_sha256="ab" * 32)

    def restore(self, box):
        self.restored.append(box)


class FakeBench:
    def __init__(self, layout="main"):
        self.layout = layout
        self.moves = []
        self.cycled = []

    def layout_now(self):
        return self.layout

    def cabling_for(self, layout, box):
        if layout == "native" and box == "native":
            return ("native:stock", "native:medius")
        return (f"native:{box}",) if layout == "native" else (layout,)

    def move_to(self, layout):
        self.moves.append(layout)
        self.layout = layout

    def wait_for(self, layout, timeout=None):
        return True

    def sims(self):
        return {"box": {"serial": "FAKE", "build": "fake"}, "native": None}

    def power_cycle(self, box):
        self.cycled.append(box)
