"""When the emulator queued each report of a script, on the PC's clock, from its control link's replies on usbmon.

The emulator's control link replies at its 1 ms edges with its pump tick. The USB monitor times queries and replies on
the clock the clone's reports are timed on, which places each edge on the PC's clock and each report's queue time on
the emulator's. `Queued` reads a capture taken with a `Sampler` running and the link's device in it."""
import collections
import random
import struct
import threading
import time

import numpy as np

from medius_shapes.personalities import sim_module

BAUD = 6_000_000
BYTE_US = 10 * 1e6 / BAUD
WIN_MS = 2000
# A reply whose edge and report fell in one loop pass of the sim may or may not count that report.
SLACK_US = 2.0


class Sampler:
    def __init__(self, link):
        self.lk = sim_module("link")
        self.link = link
        self.stop = threading.Event()
        self.sent = self.lost = 0
        self.t = threading.Thread(target=self._run, daemon=True)

    def _run(self):
        lk, s, seq = self.lk, self.link.s, 0
        s.reset_input_buffer()
        while not self.stop.is_set():
            seq = (seq + 1) & 0xFF
            s.write(lk.frame(lk.DIAG, seq))
            self.sent += 1
            buf, t0 = b"", time.perf_counter()
            while time.perf_counter() - t0 < 0.02:
                buf += s.read(s.in_waiting or 1)
                got, buf = lk.decode_stream(buf)
                if any(ty == lk.RESP and sq == seq for ty, sq, _ in got):
                    break
            else:
                self.lost += 1
            until = time.perf_counter() + random.uniform(0, 0.0013)
            while time.perf_counter() < until:
                pass

    def __enter__(self):
        self.t.start()
        return self

    def __exit__(self, *a):
        self.stop.set()
        self.t.join(timeout=2)


def _link_samples(events, dev, t0):
    lk = sim_module("link")
    out, pending, buf, when = [], {}, b"", []
    for e in events:
        if e.dev != dev or e.xfer != 3:
            continue
        if not e.ep & 0x80:
            if e.kind == "S":
                for ty, seq, _ in lk.decode_stream(e.data)[0]:
                    if ty == lk.DIAG:
                        pending[seq] = e.ts - t0
            continue
        if e.kind != "C" or not e.data:
            continue
        if len(e.data) < e.len:
            raise RuntimeError(f"usbmon kept {len(e.data)} of a {e.len}-byte transfer from the sim's link")
        when.extend([e.ts - t0] * len(e.data))
        buf += e.data
        i = 0
        while i + 5 <= len(buf):
            if buf[i] != 0xA5:
                i += 1
                continue
            end = i + 7 + (buf[i + 3] | buf[i + 4] << 8)
            if end > len(buf):
                break
            got = lk.decode_stream(buf[i:end])[0]
            if not got:
                i += 1
                continue
            ty, seq, pl = got[0]
            if ty == lk.RESP and len(pl) >= 22 and seq in pending:
                latest = min(when[i + n] - (n + 1) * BYTE_US for n in range(end - i))
                out.append((pending.pop(seq), when[i], latest, struct.unpack_from("<I", pl, 0)[0], pl[8]))
            i = end
        buf, when = buf[i:], when[i:]
    return out


class _EdgeClock:
    def __init__(self, a0, beta, centres, mids):
        self.a0, self.beta, self.centres, self.mids = a0, beta, centres, mids

    def pc(self, edges):
        edges = np.asarray(edges, dtype=np.float64)
        return self.a0 + self.beta * edges + np.interp(edges, self.centres, self.mids)

    def edges(self, pc_us):
        pc_us = np.asarray(pc_us, dtype=np.float64)
        e = (pc_us - self.a0) / self.beta
        for _ in range(3):
            e = (pc_us - self.a0 - np.interp(e, self.centres, self.mids)) / self.beta
        return e


def _edge_clock(samples):
    ts = np.array([s[0] for s in samples])
    tr = np.array([s[1] for s in samples])
    latest = np.array([s[2] for s in samples])
    # Median of recent replies, not the last one: a late reply then misplaces only itself, not every later edge.
    m = np.zeros(len(tr), dtype=np.int64)
    recent = collections.deque([tr[0]], maxlen=64)
    for j in range(1, len(tr)):
        m[j] = int(round((tr[j] - float(np.median(recent))) / 1000.0))
        recent.append(tr[j] - 1000.0 * m[j])
    use = np.ones(len(m), dtype=bool)
    for _ in range(2):
        beta, a0 = np.polyfit(m[use], tr[use], 1)
        res = tr - (a0 + beta * m)
        use = np.abs(res - np.median(res)) < 300
    q_off = ts + 7 * BYTE_US - (a0 + beta * m)
    a_off = latest - (a0 + beta * m)
    early, late = np.percentile(q_off, 99.5), np.percentile(a_off, 0.5)
    for _ in range(2):
        first = np.ceil((ts + 7 * BYTE_US - late - a0) / beta)
        last = np.floor((latest - early - a0) / beta)
        keep = (first == m) & (last == m)
        contra = (m < first) | (m > last)
        early, late = np.max(q_off[keep]), np.min(a_off[keep])
    centres, mids, bands = [], [], []
    for c in range(int(m.min()) + WIN_MS // 2, int(m.max()) - WIN_MS // 2 + 1, WIN_MS // 4):
        sel = keep & (np.abs(m - c) <= WIN_MS // 2)
        if sel.sum() < 200:
            continue
        e, l_ = np.max(q_off[sel]), np.min(a_off[sel])
        if l_ < e:
            raise RuntimeError(f"edge envelopes cross by {e - l_:.1f} us in the window at edge {c}")
        centres.append(c)
        mids.append((e + l_) / 2)
        bands.append((l_ - e) / 2)
    if not centres:
        raise RuntimeError("no window of answers to place the edges")
    return m, _EdgeClock(a0, beta, np.array(centres, dtype=np.float64), np.array(mids)), keep, {
        "ppm": round((beta / 1000.0 - 1) * 1e6, 2),
        "band_us": round(float(max(bands)), 1),
        "band_median_us": round(float(np.median(bands)), 1),
        "drift_us": round(float(np.ptp(mids)), 1),
        "answer_delay_p1_p99_us": round(float(np.ptp(np.percentile(res[use], [1, 99]))), 1),
        "answers_ambiguous": int(np.sum(~keep & ~contra)),
        "answers_contradicting": int(np.sum(contra))}


def _tick_fit(m, P, iv):
    fits, widths = [], []
    lo_m, hi_m = int(m.min()), int(m.max())
    bs = iv + np.arange(-0.5, 3.0, 0.001)
    for c in range(lo_m + WIN_MS // 2, hi_m - WIN_MS // 2 + 1, WIN_MS // 4):
        sel = np.abs(m - c) <= WIN_MS // 2
        mm, pp = 1000.0 * m[sel], P[sel].astype(np.float64)
        if len(mm) < 200:
            continue
        kc = float(np.median(pp))
        hi = np.min(mm[None, :] + SLACK_US - bs[:, None] * (pp[None, :] - 1 - kc), axis=1)
        lo = np.max(mm[None, :] - SLACK_US - bs[:, None] * (pp[None, :] - kc), axis=1)
        ok = np.nonzero(hi > lo)[0]
        if not len(ok):
            continue
        i = ok[len(ok) // 2]
        fits.append((c, kc, float(bs[i]), float((hi[i] + lo[i]) / 2)))
        widths.append(float(hi[i] - lo[i]))
    return fits, widths


def _held_back(m, P, iv):
    fits, _ = _tick_fit(m, P, iv)
    if not fits:
        return np.zeros(len(m), dtype=np.int64), []
    c, kc, b, ec = fits[0]
    short = np.floor(kc + (1000.0 * m - ec) / b).astype(np.int64) + 1 - P
    smooth = np.array([np.median(short[max(0, j - 25):j + 26]) for j in range(len(short))])
    held = np.maximum.accumulate(np.round(smooth).astype(np.int64))
    held -= held[0]
    steps = [(int(P[j]), int(held[j])) for j in range(1, len(held)) if held[j] > held[j - 1]]
    return held, steps


def _queue_time(fits, u):
    c, kc, b, ec = min(fits, key=lambda f: abs(f[1] - u))
    return ec + b * (u - kc)


def _behind_spans(m, ring, held_at, iv):
    raw, j = [(q - iv, q + iv) for q in held_at], 0
    while j < len(m):
        if ring[j] < 2:
            j += 1
            continue
        start = 1000.0 * m[j] - iv
        while j < len(m) and ring[j] != 0:
            j += 1
        raw.append((start, 1000.0 * m[j] if j < len(m) else np.inf))
    spans = []
    for lo, hi in sorted((lo - 3 * iv, hi + 3 * iv) for lo, hi in raw):
        if spans and lo <= spans[-1][1]:
            spans[-1] = (spans[-1][0], max(spans[-1][1], hi))
        else:
            spans.append((lo, hi))
    return spans


class Queued:
    """The queue times of a capture's reports, one every `iv` us, from a script that repeats every `seq` reports."""

    def __init__(self, events, sim_dev, iv, seq):
        self.t0, self.iv, self.seq = events[0].ts, iv, seq
        samples = _link_samples(events, sim_dev, self.t0)
        m, self.map, keep, self.clock = _edge_clock(samples)
        P = np.array([s[3] for s in samples], dtype=np.int64)
        ring = np.array([s[4] for s in samples], dtype=np.int64)
        self.ring_max = int(ring.max())
        m, P, ring = m[keep], P[keep], ring[keep]
        held, self.steps = _held_back(m, P, iv)
        self.fits, widths = _tick_fit(m, P + held, iv)
        if not self.fits:
            raise RuntimeError("no window of answers fits a tick grid")
        tried = len(range(int(m.min()) + WIN_MS // 2, int(m.max()) - WIN_MS // 2 + 1, WIN_MS // 4))
        self.clock.update(answers=len(samples), windows=len(self.fits), windows_tried=tried,
                          fit_us=round(max(widths) / 2, 2), intervals_held_back=int(held[-1]))
        reach = WIN_MS / 2 * 1000.0 / iv
        self.lo, self.hi = min(f[1] for f in self.fits) - reach, max(f[1] for f in self.fits) + reach
        self.spans = _behind_spans(m, ring, [_queue_time(self.fits, first + h) for first, h in self.steps], iv)

    def _slot(self, k):
        return k + max([h for first, h in self.steps if first <= k], default=0)

    def report(self, ts, number):
        """Which report the script's record `number` (0 to seq - 1) seen at `ts` is, counted from the emulator's first,
        or None outside the capture's fit."""
        s_us = float(self.map.edges([ts - self.t0])[0]) * 1000.0
        c, kc, b, ec = min(self.fits, key=lambda f: abs(f[0] * 1000.0 - s_us))
        if abs(c * 1000.0 - s_us) > WIN_MS * 500.0:
            return None
        u = int(np.floor(kc + (s_us - ec) / b))
        k = u - max([h for first, h in self.steps if first + h <= u], default=0)
        k -= (k - number) % self.seq
        while _queue_time(self.fits, self._slot(k)) > s_us:
            k -= self.seq
        return k if self.lo <= self._slot(k) <= self.hi else None

    def behind(self, k):
        """Whether report `k` was queued behind one the box had not read yet."""
        q = _queue_time(self.fits, self._slot(k))
        return any(lo < q < hi for lo, hi in self.spans)

    def at(self, k):
        """When report `k` was queued, in us on the capture's clock."""
        return self.t0 + float(self.map.pc([_queue_time(self.fits, self._slot(k)) / 1000.0])[0])
