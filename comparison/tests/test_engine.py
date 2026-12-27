"""Tests for medius_compare.engine, on fake boxes, devices and bench."""
import itertools
import json
import struct
from pathlib import Path

from fakes import FakeBench, FakeBox, FakeDevices
from medius_compare.declare import load_suite
from medius_compare.engine import Engine, Selection

FIXTURES = Path(__file__).parent / "fixtures" / "suite"


def engine(tmp_path, entry="sim", boxes=None, devices=None, bench=None):
    return Engine(entry=entry, bench=bench or FakeBench(), devices=devices or FakeDevices(),
                  boxes=boxes or {"stock": FakeBox("stock"), "medius": FakeBox("medius")},
                  suite=load_suite(FIXTURES), out_dir=tmp_path)


def load(paths, box):
    [path] = [p for p in paths if p.parent.name == box]
    return json.loads(path.read_text())


def test_runs_three_times_and_writes_each_run(tmp_path):
    paths = engine(tmp_path).run(Selection(tests=["fake-test"]), runs=3)
    for box in ("stock", "medius"):
        runs = load(paths, box)["tests"]["fake-test"]["runs"]
        assert [r["rest"]["run"] for r in runs] == [0, 1, 2]
        assert all(r["rest"]["box"] == box for r in runs)


def test_state_mismatch_refuses_the_test(tmp_path):
    boxes = {"stock": FakeBox("stock"), "medius": FakeBox("medius", readback={"optin": True})}
    paths = engine(tmp_path, boxes=boxes).run(Selection(tests=["fake-test"]), runs=3)
    entry = load(paths, "medius")["tests"]["fake-test"]
    assert entry["runs"] == []
    assert "optin" in entry["failed"]


def test_resume_carries_on_from_the_test_it_stopped_at(tmp_path):
    e = engine(tmp_path)
    [first] = e.run(Selection(tests=["fake-test"], boxes=["medius"]), runs=1)
    stamp = first.stem
    paths = engine(tmp_path).run(Selection(tests=["fake-test", "fake-sim"], boxes=["medius"]), runs=3, resume=stamp)
    tests = load(paths, "medius")["tests"]
    assert [r["rest"]["run"] for r in tests["fake-test"]["runs"]] == [0, 1, 2]
    assert len(tests["fake-sim"]["runs"]) == 3


def test_no_sim_runs_only_still_legs(tmp_path):
    devices = FakeDevices()
    paths = engine(tmp_path, entry="no-sim", devices=devices).run(Selection(tests=["fake-sim"]), runs=1)
    entry = load(paths, "medius")["tests"]["fake-sim"]
    assert entry["legs"] == ["rest"]
    assert "sine" in entry["skipped_legs"] and "sim" in entry["skipped_legs"]["sine"]
    assert all(dev != "sim:sine-mouse" for _, dev, _ in devices.presented)


def test_records_what_it_ran_on(tmp_path):
    paths = engine(tmp_path).run(Selection(tests=["fake-test"], boxes=["medius"]), runs=1)
    f = load(paths, "medius")
    assert f["host"]["kernel"] and f["tool"]["version"] and f["tool"]["entry"] == "sim"
    assert f["firmware"] == {"device": "3.6.0+fake", "proto": 12}
    entry = f["tests"]["fake-test"]
    assert entry["layout"] == "main" and entry["version"] == 2
    assert entry["devices"][0]["descriptor_sha256"] == "ab" * 32


def test_leaves_the_bench_as_the_next_test_needs_it(tmp_path):
    devices = FakeDevices()
    engine(tmp_path, devices=devices).run(Selection(tests=["fake-test"]), runs=1)
    assert set(devices.restored) == {"stock", "medius"}


def test_a_test_in_another_layout_asks_for_the_move(tmp_path):
    bench = FakeBench(layout="native")
    engine(tmp_path, bench=bench).run(Selection(tests=["fake-test"]), runs=1)
    assert bench.moves == ["main"]


def test_a_layout_choice_runs_only_that_layouts_tests(tmp_path):
    e = engine(tmp_path, bench=FakeBench(layout="native"))
    assert [t.id for t in e.select(Selection(layouts=["main"]))] == ["fake-sim", "fake-test"]
    assert e.select(Selection(layouts=["native"])) == []


def test_an_empty_selection_is_refused(tmp_path):
    bench = FakeBench(layout="native")
    try:
        engine(tmp_path, bench=bench).run(Selection(layouts=["native"]), runs=1)
    except ValueError as e:
        assert "no test matches" in str(e)
    else:
        raise AssertionError("ran an empty selection")
    assert bench.moves == [] and not any(tmp_path.iterdir())


def test_a_pc_kept_busy_by_other_programs_fails_the_test_and_a_resume_takes_it_again(tmp_path, monkeypatch):
    from medius_compare import integrity
    spent = itertools.count(100.0, 60.0)
    monkeypatch.setattr(integrity, "BUSY_LEAST_S", 0)
    monkeypatch.setattr(integrity, "_others_s", lambda: next(spent))
    [first] = engine(tmp_path).run(Selection(tests=["fake-test"], boxes=["medius"]), runs=1)
    entry = load([first], "medius")["tests"]["fake-test"]
    assert entry["runs"] == [] and "of the PC's cores busy" in entry["failed"]
    monkeypatch.setattr(integrity, "_others_s", lambda: 100.0)
    [again] = engine(tmp_path).run(Selection(tests=["fake-test"], boxes=["medius"]), runs=1, resume=first.stem)
    entry = load([again], "medius")["tests"]["fake-test"]
    assert len(entry["runs"]) == 1 and not entry.get("failed")


def test_a_capture_that_lost_data_fails_the_test(tmp_path, monkeypatch):
    from medius_compare import integrity

    class Lossy:
        @staticmethod
        def run(ctx):
            integrity.report("usbmon_lost", 2)
            return {"value": 1}

    monkeypatch.setattr(Engine, "_module", lambda self, t: Lossy)
    paths = engine(tmp_path).run(Selection(tests=["fake-test"]), runs=3)
    entry = load(paths, "medius")["tests"]["fake-test"]
    assert "usbmon_lost 2" in entry["failed"] and entry["runs"] == []


def test_the_cpus_are_kept_out_of_deep_idle_while_a_test_runs(tmp_path, monkeypatch, cpu_latency):
    asked = []

    class Reads:
        @staticmethod
        def run(ctx):
            asked.append(cpu_latency.read_bytes())
            return {"value": 1}

    monkeypatch.setattr(Engine, "_module", lambda self, t: Reads)
    engine(tmp_path).run(Selection(tests=["fake-test"], boxes=["medius"]), runs=1)
    assert asked == [struct.pack("<i", 1)]


def test_each_box_runs_in_its_own_native_cabling_with_no_extra_moves(tmp_path):
    import dataclasses
    suite = load_suite(FIXTURES)
    suite["fake-test"] = dataclasses.replace(suite["fake-test"], layout="native", boxes=["stock", "medius", "native"])
    bench = FakeBench(layout="native:medius")
    eng = Engine(entry="sim", bench=bench, devices=FakeDevices(),
                 boxes={"stock": FakeBox("stock"), "medius": FakeBox("medius")}, suite=suite, out_dir=tmp_path)
    paths = eng.run(Selection(tests=["fake-test"]), runs=1)
    assert bench.moves == ["native:stock"]
    assert all(len(load(paths, b)["tests"]["fake-test"]["runs"]) == 1 for b in ("stock", "medius", "native"))


def test_a_tests_own_shapes_reach_the_devices(tmp_path, monkeypatch):
    class WithShapes:
        SHAPES = {"sine-mouse": lambda: "a sine mouse"}

        @staticmethod
        def run(ctx):
            ctx.device("rest")
            return {"value": 1}

    monkeypatch.setattr(Engine, "_module", lambda self, t: WithShapes)
    devices = FakeDevices()
    engine(tmp_path, devices=devices).run(Selection(tests=["fake-test"]), runs=1)
    assert list(devices.shapes) == ["sine-mouse"]


def test_a_test_reaches_the_sim_behind_its_box(tmp_path, monkeypatch):
    got = []

    class UsesSim:
        @staticmethod
        def run(ctx):
            got.append(ctx.sim())
            return {"value": 1}

    monkeypatch.setattr(Engine, "_module", lambda self, t: UsesSim)
    devices = FakeDevices()
    devices.sim_link = lambda box: f"link to {box}'s sim"
    engine(tmp_path, devices=devices).run(Selection(tests=["fake-test"], boxes=["medius"]), runs=1)
    assert got == ["link to medius's sim"]


def test_a_box_run_can_present_on_the_native_sim_too(tmp_path, monkeypatch):
    class Both:
        @staticmethod
        def run(ctx):
            ctx.device("rest")
            ctx.native("rest")
            return {"value": 1}

    monkeypatch.setattr(Engine, "_module", lambda self, t: Both)
    devices = FakeDevices()
    engine(tmp_path, devices=devices).run(Selection(tests=["fake-test"], boxes=["medius"]), runs=1)
    assert [(leg, box) for leg, _, box in devices.presented] == [("rest", "medius"), ("rest", "native")]


def test_a_leg_another_replaced_on_its_sim_is_presented_again(tmp_path, monkeypatch):
    import dataclasses
    from medius_compare.declare import LegDecl
    suite = load_suite(FIXTURES)
    suite["fake-test"] = dataclasses.replace(suite["fake-test"], legs=[LegDecl("a", "still-mouse"), LegDecl("b", "still-keyboard")])

    class Alternates:
        @staticmethod
        def run(ctx):
            ctx.device("a")
            ctx.device("b")
            ctx.device("a")
            return {"value": 1}

    monkeypatch.setattr(Engine, "_module", lambda self, t: Alternates)
    devices = FakeDevices()
    Engine(entry="sim", bench=FakeBench(), devices=devices, boxes={"medius": FakeBox("medius")}, suite=suite,
           out_dir=tmp_path).run(Selection(tests=["fake-test"], boxes=["medius"]), runs=2)
    assert [leg for leg, _, _ in devices.presented] == ["a", "b", "a", "b", "a"]


def test_a_test_reaches_the_native_sim(tmp_path, monkeypatch):
    got = []

    class UsesNative:
        @staticmethod
        def run(ctx):
            got.append(ctx.sim("native"))
            return {"value": 1}

    monkeypatch.setattr(Engine, "_module", lambda self, t: UsesNative)
    devices = FakeDevices()
    devices.sim_link = lambda box: f"link to {box}'s sim"
    engine(tmp_path, devices=devices).run(Selection(tests=["fake-test"], boxes=["medius"]), runs=1)
    assert got == ["link to native's sim"]


def test_a_jammed_stock_box_is_cleared_after_every_run(tmp_path, monkeypatch):
    import dataclasses
    suite = load_suite(FIXTURES)
    suite["fake-test"] = dataclasses.replace(suite["fake-test"], jams_stock=True, boxes=["stock"])
    box = FakeBox("stock")
    box.jammed = False
    box.lagging = lambda: box.jammed
    started_jammed = []

    class Jams:
        @staticmethod
        def run(ctx):
            ctx.device("rest")
            started_jammed.append(ctx.box.jammed)
            ctx.box.jammed = True
            return {"value": 1}

    bench = FakeBench()
    bench.power_cycle = lambda name: (bench.cycled.append(name), setattr(box, "jammed", False))
    devices = FakeDevices()
    monkeypatch.setattr(Engine, "_module", lambda self, t: Jams)
    Engine(entry="sim", bench=bench, devices=devices, boxes={"stock": box}, suite=suite,
           out_dir=tmp_path).run(Selection(tests=["fake-test"]), runs=3)
    assert started_jammed == [False, False, False] and bench.cycled == ["stock"] * 3
    assert [leg for leg, _, _ in devices.presented] == ["rest"] * 3


def test_a_test_clears_a_jammed_stock_box_mid_run(tmp_path, monkeypatch):
    import dataclasses
    suite = load_suite(FIXTURES)
    suite["fake-test"] = dataclasses.replace(suite["fake-test"], jams_stock=True, boxes=["stock"])
    box = FakeBox("stock")
    box.jammed = False
    box.lagging = lambda: box.jammed
    seen = []

    class TwoJams:
        @staticmethod
        def run(ctx):
            ctx.device("rest")
            ctx.box.jammed = True
            ctx.unjam()
            seen.append(ctx.box.jammed)
            ctx.device("rest")
            return {"value": 1}

    bench = FakeBench()
    bench.power_cycle = lambda name: (bench.cycled.append(name), setattr(box, "jammed", False))
    devices = FakeDevices()
    monkeypatch.setattr(Engine, "_module", lambda self, t: TwoJams)
    Engine(entry="sim", bench=bench, devices=devices, boxes={"stock": box}, suite=suite,
           out_dir=tmp_path).run(Selection(tests=["fake-test"]), runs=1)
    assert seen == [False] and bench.cycled == ["stock"]
    assert [leg for leg, _, _ in devices.presented] == ["rest", "rest"]


def test_a_test_with_no_legs_runs(tmp_path, monkeypatch):
    import dataclasses

    class NoDevice:
        @staticmethod
        def run(ctx):
            return {"value": 1}

    monkeypatch.setattr(Engine, "_module", lambda self, t: NoDevice)
    suite = load_suite(FIXTURES)
    suite["fake-test"] = dataclasses.replace(suite["fake-test"], legs=[])
    paths = Engine(entry="no-sim", bench=FakeBench(), devices=FakeDevices(), boxes={"medius": FakeBox("medius")},
                   suite=suite, out_dir=tmp_path).run(Selection(tests=["fake-test"], boxes=["medius"]), runs=1)
    assert len(load(paths, "medius")["tests"]["fake-test"]["runs"]) == 1


def test_the_native_sim_is_restored_after_a_test_used_it(tmp_path, monkeypatch):
    class Both:
        @staticmethod
        def run(ctx):
            ctx.native("rest")
            return {"value": 1}

    monkeypatch.setattr(Engine, "_module", lambda self, t: Both)
    devices = FakeDevices()
    engine(tmp_path, devices=devices).run(Selection(tests=["fake-test"], boxes=["medius"]), runs=1)
    assert devices.restored == ["medius", "native"]


def test_the_other_box_is_parked_before_a_box_runs(tmp_path):
    devices = FakeDevices()
    devices.parked = []
    devices.park_others = devices.parked.append
    engine(tmp_path, devices=devices).run(Selection(tests=["fake-test"]), runs=1)
    assert devices.parked == ["stock", "medius"]


def test_a_test_that_never_asks_for_the_box_runs_with_its_control_port_closed(tmp_path, monkeypatch):
    box = FakeBox("medius")
    seen = []

    class Quiet:
        @staticmethod
        def run(ctx):
            ctx.device("rest")
            seen.append(box.port_open)
            return {"value": 1}

    monkeypatch.setattr(Engine, "_module", lambda self, t: Quiet)
    engine(tmp_path, boxes={"medius": box}).run(Selection(tests=["fake-test"], boxes=["medius"]), runs=2)
    assert seen == [False, False] and box.port_open


def test_asking_for_the_box_opens_its_control_port(tmp_path, monkeypatch):
    box = FakeBox("medius")
    seen = []

    class Drives:
        @staticmethod
        def run(ctx):
            seen.append(ctx.box.settings() is not None and box.port_open)
            return {"value": 1}

    monkeypatch.setattr(Engine, "_module", lambda self, t: Drives)
    engine(tmp_path, boxes={"medius": box}).run(Selection(tests=["fake-test"], boxes=["medius"]), runs=1)
    assert seen == [True]


def test_the_devices_are_told_the_cabling_in_force(tmp_path):
    devices = FakeDevices()
    devices.cablings = []
    devices.cabled = devices.cablings.append
    bench = FakeBench("native:stock")
    engine(tmp_path, devices=devices, bench=bench).run(Selection(tests=["fake-test"]), runs=1)
    assert bench.moves == ["main"] and devices.cablings == ["main"]


def test_a_box_returns_to_its_defaults_before_each_test(tmp_path):
    import dataclasses
    suite = load_suite(FIXTURES)
    suite["fake-sim"] = dataclasses.replace(suite["fake-sim"], state={"medius": {"optin": True}})
    suite["fake-test"] = dataclasses.replace(suite["fake-test"], state={})
    box = FakeBox("medius")
    box.DEFAULTS = {"optin": False, "spread": 100}
    Engine(entry="sim", bench=FakeBench(), devices=FakeDevices(), boxes={"medius": box}, suite=suite,
           out_dir=tmp_path).run(Selection(tests=["fake-sim", "fake-test"], boxes=["medius"]), runs=1)
    assert box.settings()["optin"] is False


def test_a_power_cycle_mid_run_puts_the_tests_settings_back(tmp_path, monkeypatch):
    import dataclasses
    suite = load_suite(FIXTURES)
    suite["fake-test"] = dataclasses.replace(suite["fake-test"], jams_stock=True, boxes=["stock"],
                                             state={"stock": {"interp": 40}})
    box = FakeBox("stock")
    box.DEFAULTS = {"interp": 255}
    box.jammed = False
    box.lagging = lambda: box.jammed
    seen = []

    class Jams:
        @staticmethod
        def run(ctx):
            ctx.box.jammed = True
            ctx.unjam()
            seen.append(ctx.box.settings()["interp"])
            return {"value": 1}

    bench = FakeBench()

    def cycle(name):
        bench.cycled.append(name)
        box.jammed = False
        box._settings = {"interp": 255}

    bench.power_cycle = cycle
    monkeypatch.setattr(Engine, "_module", lambda self, t: Jams)
    Engine(entry="sim", bench=bench, devices=FakeDevices(), boxes={"stock": box}, suite=suite,
           out_dir=tmp_path).run(Selection(tests=["fake-test"]), runs=1)
    assert seen == [40]


def test_a_box_that_fails_to_take_settings_fails_that_test_only(tmp_path):
    class Broken(FakeBox):
        def apply(self, settings):
            raise TimeoutError("query timed out")

    paths = Engine(entry="sim", bench=FakeBench(), devices=FakeDevices(), boxes={"medius": Broken("medius")},
                   suite=load_suite(FIXTURES), out_dir=tmp_path).run(Selection(boxes=["medius"]), runs=1)
    tests = load(paths, "medius")["tests"]
    assert "query timed out" in tests["fake-test"]["failed"]
    assert len(tests["fake-sim"]["runs"]) == 1


def test_a_failed_test_says_so_and_how_to_run_it_again(tmp_path, capsys):
    class Broken(FakeBox):
        def apply(self, settings):
            raise TimeoutError("query timed out")

    [path] = Engine(entry="sim", bench=FakeBench(), devices=FakeDevices(), boxes={"medius": Broken("medius")},
                    suite=load_suite(FIXTURES), out_dir=tmp_path).run(Selection(tests=["fake-test"], boxes=["medius"]),
                                                                       runs=1)
    err = capsys.readouterr().err
    assert "[medius] fake-test failed: TimeoutError: query timed out" in err
    assert f"--resume {path.stem}" in err


def test_a_test_can_ask_for_a_power_cycle_of_a_stock_box_that_is_not_behind(tmp_path, monkeypatch):
    import dataclasses
    from medius_compare.power import PowerCycleFailed
    suite = load_suite(FIXTURES)
    suite["fake-test"] = dataclasses.replace(suite["fake-test"], boxes=["stock"])

    class Stuck:
        @staticmethod
        def run(ctx):
            ctx.unjam(force=True)
            return {"value": 1}

    monkeypatch.setattr(Engine, "_module", lambda self, t: Stuck)
    bench = FakeBench()
    Engine(entry="sim", bench=bench, devices=FakeDevices(), boxes={"stock": FakeBox("stock")}, suite=suite,
           out_dir=tmp_path).run(Selection(tests=["fake-test"]), runs=1)
    assert bench.cycled == ["stock"]

    hands = []

    def no_hub(name):
        raise PowerCycleFailed("no hub")

    bench = FakeBench()
    bench.power_cycle = no_hub
    bench.replug_by_hand = hands.append
    Engine(entry="sim", bench=bench, devices=FakeDevices(), boxes={"stock": FakeBox("stock")}, suite=suite,
           out_dir=tmp_path / "b").run(Selection(tests=["fake-test"]), runs=1)
    assert hands == ["stock"]


def test_a_run_file_is_named_and_stamped_in_utc_and_names_no_distribution(tmp_path, monkeypatch):
    import os
    from datetime import datetime, timezone
    from medius_compare import engine as engine_mod
    monkeypatch.setenv("TZ", "Australia/Brisbane")
    import time
    time.tzset()
    try:
        monkeypatch.setattr(engine_mod.os, "uname", lambda: os.uname_result(("Linux", "pc", "7.2.13-200.fc44.x86_64", "#1", "x86_64")))
        before = datetime.now(timezone.utc).replace(microsecond=0)
        [path] = engine(tmp_path).run(Selection(tests=["fake-test"], boxes=["medius"]), runs=1)
        named = datetime.strptime(path.stem, "%Y%m%d-%H%M%S").replace(tzinfo=timezone.utc)
        assert abs((named - before).total_seconds()) < 60
        doc = json.loads(path.read_text())
        assert doc["host"]["kernel"] == "7.2.13"
    finally:
        monkeypatch.delenv("TZ")
        time.tzset()
