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


class Stream:
    """A stream whose events so far grow at the next press."""

    def __init__(self, events, after_next=()):
        self.got, self.after_next = list(events), after_next

    def events(self):
        return self.got

    def next_press(self):
        self.got += self.after_next


@pytest.mark.parametrize("events, outcome", [([True, False], S.AT_OPEN), ([False], S.AT_CHANGE),
                                             ([False, True, False], S.AT_CHANGE)])
def test_the_state_at_the_start_is_an_event_with_the_control_held(events, outcome):
    assert S._outcome(Stream(events), pytest.fail) == outcome


def test_a_hold_the_stream_never_reports_is_missed_once_the_next_press_comes():
    stream = Stream([], [True])
    assert S._outcome(stream, stream.next_press) == S.MISSED


@pytest.mark.parametrize("before, after, error", [([True], [], "release"), ([], [], "next press"),
                                                  ([], [False, True], "next press")])
def test_a_stream_that_loses_an_event_fails(before, after, error):
    stream = Stream(before, after)
    with pytest.raises(RuntimeError, match=error):
        S._outcome(stream, stream.next_press)
