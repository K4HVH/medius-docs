"""Tests for the judges that decide a pad row, and the decoders that read pad events."""
import struct

import pytest
from fakes import suite

from medius_compare import frames, pads
from medius_compare.wire import Event

KINDS = sorted(pads.PADS)
SPAN = (0.0, 1_200_000.0)     # 300 reports


def played(pad, n, every=4000.0):
    return [(i * every, pad.report(i % pads.NUMBERS, pads.native(i % pads.NUMBERS))) for i in range(n)]


def counts(t):
    return t.native, t.whole, t.uneven


@pytest.mark.parametrize("kind", KINDS)
def test_a_report_reads_back_as_what_the_pad_played(kind):
    pad = pads.PADS[kind]
    for k in range(pads.NUMBERS):
        r = pad.read(pad.report(k, pads.native(k)))
        assert r.number == k
        assert pad.matches(r, pads.native(k))
        assert not pad.matches(r, pads.native(k)._replace(lx=-pads.native(k).lx))


@pytest.mark.parametrize("kind", KINDS)
def test_a_command_that_disturbs_another_control_is_wrong(kind):
    pad, k = pads.PADS[kind], 12
    want = pads.native(k)._replace(lx=0.2)
    assert pad.matches(pad.read(pad.report(k, want)), want)
    assert not pad.matches(pad.read(pad.report(k, want._replace(rt=0.75))), want)
    assert not pad.matches(pad.read(pad.report(k, want._replace(others=1))), want)


def test_a_dualsense_report_with_another_reports_gyro_is_wrong():
    pad = pads.PADS["dualsense"]
    d = bytearray(pad.report(7, pads.native(7)))
    d[16:28] = pad.report(8, pads.native(8))[16:28]
    assert not pad.matches(pad.read(bytes(d)), pads.native(7))


def test_a_dualsense_trigger_without_its_button_bit_is_wrong():
    pad = pads.PADS["dualsense"]
    d = bytearray(pad.report(3, pads.native(3)))
    d[9] = 0
    assert not pad.matches(pad.read(bytes(d)), pads.native(3))


@pytest.mark.parametrize("kind", KINDS)
def test_tally_counts_a_lost_a_late_and_a_changed_report(kind):
    pad = pads.PADS[kind]
    got = played(pad, 300)
    assert vars(pads.tally(pad, got, SPAN)) == {"native": 300, "whole": 300, "uneven": 0, "wrong": None}
    got[50] = (got[50][0] + 1000, got[50][1])                                   # 1 ms late: two gaps off
    got[100] = (got[100][0], pad.report(100 % 30, pads.native(100 % 30)._replace(others=1)))
    del got[200]                                                                # lost: two gaps gone
    t = pads.tally(pad, got, SPAN)
    assert counts(t) == (300, 298, 4)
    assert t.wrong["number"] == 100 % 30


def test_tally_counts_a_gap_longer_than_half_the_script():
    pad = pads.PADS["xinput"]
    got = played(pad, 300)
    assert counts(pads.tally(pad, got[:100] + got[120:], SPAN)) == (300, 280, 21)
    assert counts(pads.tally(pad, got[:100] + got[170:], SPAN)) == (300, 230, 71)


def test_tally_counts_what_a_box_that_stops_loses():
    pad = pads.PADS["xinput"]
    assert counts(pads.tally(pad, played(pad, 150), SPAN)) == (298, 150, 148)
    assert counts(pads.tally(pad, [], SPAN)) == (298, 0, 297)


def test_tally_counts_what_a_box_that_reads_the_pad_slowly_holds_back():
    pad = pads.PADS["xinput"]
    assert counts(pads.tally(pad, played(pad, 240, every=5000.0), SPAN)) == (300, 240, 299)


def test_tally_fails_a_report_whose_second_copy_is_wrong():
    pad = pads.PADS["xinput"]
    got = played(pad, 300)
    got.insert(41, (got[40][0] + 1000, pad.report(40 % 30, pads.native(40 % 30)._replace(rt=0.4))))
    assert counts(pads.tally(pad, got, SPAN)) == (300, 299, 1)
    got[41] = (got[41][0], got[40][1])
    assert pads.tally(pad, got, SPAN).whole == 300


def test_tally_leaves_out_what_came_outside_its_span():
    pad = pads.PADS["xinput"]
    assert counts(pads.tally(pad, played(pad, 600), (400_000.0, 1_599_999.0))) == (300, 300, 0)


@pytest.mark.parametrize("kind", KINDS)
def test_a_load_report_has_to_say_a_stick_value_that_was_sent(kind):
    pad, load = pads.PADS[kind], suite("pad-input")

    def saying(lx):
        got = [(i * 4000.0, pad.report(i % 30, pads.native(i % 30)._replace(lx=lx))) for i in range(300)]
        return pads.tally(pad, got, SPAN, load._steered).whole
    assert saying(1000 / 32767) == saying(5000 / 32767) == saying(10990 / 32767) == 300
    assert saying(0.0) == saying(0.5) == saying(-0.5) == 0


def test_a_hold_is_timed_from_its_command_to_the_next():
    timed = suite("pad-timed")
    reports = [(ts, 8000 <= ts < 56000 or 164000 <= ts < 172000 or 312000 <= ts) for ts in range(0, 460000, 4000)]
    assert timed._holds([5000.0, 150000.0, 180000.0, 310000.0], reports, bool) == [0.048, 0.008, 0.0, 0.144]
    assert timed._holds([5000.0, 150000.0], [], bool) == [0.0, 0.0]


def test_a_timed_stick_has_to_be_where_it_was_put():
    timed = suite("pad-timed")
    assert timed._held("stick", pads.AT_REST._replace(lx=0.5))
    assert not timed._held("stick", pads.AT_REST._replace(lx=0.25))
    assert not timed._held("stick", pads.AT_REST)


def test_stock_events_are_read_across_transfers_and_beside_text():
    axis = b"\xde\xad\x04\x00\x75\x01\x0c" + struct.pack("<h", -16384)
    button = b"\xde\xad\x04\x00\x75\x02\x01\x01\x00"
    chunks = [(10, b">>> " + axis[:6]), (20, axis[6:] + b"km.controller(1)\r\n" + button), (30, b"\xde\xad")]
    assert pads.stock_events(chunks) == [(20, "axis", 12, -16384), (20, "button", 1, 1)]


def test_medius_events_are_read_past_other_frames_and_a_bad_crc():
    header = struct.pack("<IB", 1234, 0)
    down = frames.encode(pads.USAGE_EVENT, 1, header + bytes([pads.PAD_BUTTONS, 0, 1, pads.PAD_BUTTONS, 32, 0]))
    up = frames.encode(pads.USAGE_EVENT, 2, header + bytes([pads.PAD_BUTTONS, 0, 0]))
    axes = frames.encode(pads.PAD_EVENT, 3, header + bytes([pads.PAD_AXES, 0]) + struct.pack("<4h2H", -5, 0, 0, 9, 0, 0))
    broken = bytearray(axes)
    broken[12] ^= 1
    other = frames.encode(0x82, 4, bytes(20))
    chunks = [(1, other + down[:4]), (2, down[4:] + bytes(broken)), (3, axes + up)]
    assert pads.medius_events(chunks) == [(2, "button", 0, 1), (3, "axis", 12, -5), (3, "button", 0, 0)]


def test_the_control_ports_replies_are_its_bulk_in_completions():
    events = [Event(1, "C", 3, 0x82, 5, 3, b"abc"), Event(2, "S", 3, 0x82, 5, 64, b""), Event(3, "C", 3, 0x02, 5, 1, b"x"),
              Event(4, "C", 3, 0x82, 6, 1, b"y")]
    assert pads.from_port(events, 5) == [(1, b"abc")]
