"""Tests for the stream-start suite: what it reads from each box's stream, and what it calls the state at the start."""
import medius
import pytest
from fakes import suite

S = suite("stream-start")


def stock(control, *states):
    frame = {"button": lambda on: b"km." + bytes([on]) + b"\r\n",
             "key": lambda on: b"\xde\xad\x03\x00\x53\x02\x04" + bytes([on]),
             "pad-button": lambda on: b"\xde\xad\x04\x00\x75\x02\x00" + bytes([on, 0]),
             "pad-stick": lambda on: b"\xde\xad\x04\x00\x75\x01\x0c" + (16384 * on).to_bytes(2, "little")}[control]
    return b"km.buttons(1)\r\n>>> " + b"".join(frame(on) for on in states)


@pytest.mark.parametrize("control", sorted(S.CONTROLS))
def test_stock_streams_say_what_is_held(control):
    assert S._stock_held(control, stock(control, 1, 0)) == [True, False]
    assert S._stock_held(control, stock(control)) == []


def test_other_stock_events_are_left_out():
    assert S._stock_held("key", b"\xde\xad\x03\x00\x53\x02\x05\x01") == []
    assert S._stock_held("pad-stick", b"\xde\xad\x04\x00\x75\x01\x0d\x00\x40") == []


@pytest.mark.parametrize("control, usage", [("button", medius.Usage.button(medius.Button.LEFT)),
                                            ("key", medius.Usage.key(4)),
                                            ("pad-button", medius.Usage.pad_button(medius.PadButton.N1))])
def test_medius_usage_streams_say_what_is_held(control, usage):
    kind, way = medius.CatchEventKind, medius.Direction
    events = [medius.CatchEvent(kind.USAGES, medius.UsageSnapshot([usage], usage.kind, way.BOTH)),
              medius.CatchEvent(kind.USAGES, medius.UsageSnapshot([], usage.kind, way.NEGATIVE))]
    assert S._medius_held(control, events) == [True, False]


def test_a_medius_axis_stream_says_where_the_stick_is():
    axes = [medius.CatchEvent(medius.CatchEventKind.PAD_AXES, medius.PadAxisEvent(left_x=x)) for x in (16384, 0)]
    assert S._medius_held("pad-stick", axes) == [True, False]


def test_the_state_at_the_start_is_an_event_with_the_control_held():
    assert S._started([True, False])
    assert not S._started([False])
    assert not S._started([False, True, False])
    with pytest.raises(RuntimeError, match="release"):
        S._started([True])
    with pytest.raises(RuntimeError, match="release"):
        S._started([])
