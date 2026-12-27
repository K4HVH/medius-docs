"""What spoils a run: data its captures lost, and other programs loading the PC. The engine fails a test for either."""
import os
import threading
import time
from contextlib import contextmanager

BUSY_CORES = 1.0     # other programs' use of the PC past which a run's times are the PC's, not the box's
BUSY_WINDOW_S = 30
BUSY_LEAST_S = 2    # a shorter stretch at a test's end is left out

_sink = None


@contextmanager
def collecting(counts: dict):
    """Collect every loss reported inside the block into `counts`."""
    global _sink
    prev, _sink = _sink, counts
    try:
        yield counts
    finally:
        _sink = prev


def report(kind: str, n: int):
    if n and _sink is not None:
        _sink[kind] = _sink.get(kind, 0) + n


def _tree_s(pid):
    """CPU seconds a process and those it started have used."""
    try:
        with open(f"/proc/{pid}/stat") as f:
            used = sum(int(x) for x in f.read().rsplit(")", 1)[1].split()[11:15]) / os.sysconf("SC_CLK_TCK")
        kids = []
        for t in os.listdir(f"/proc/{pid}/task"):
            with open(f"/proc/{pid}/task/{t}/children") as f:
                kids += f.read().split()
    except OSError:
        return 0.0
    return used + sum(_tree_s(k) for k in kids)


def _others_s():
    """CPU seconds the PC has spent on programs other than this one and those it started."""
    with open("/proc/stat") as f:
        user, nice, system, _idle, _iowait, irq, softirq, steal = (int(x) for x in f.readline().split()[1:9])
    return (user + nice + system + irq + softirq + steal) / os.sysconf("SC_CLK_TCK") - _tree_s(os.getpid())


@contextmanager
def pc_load():
    """Yields a list that holds, after the block, the most cores other programs used over any BUSY_WINDOW_S of it."""
    worst, over = [0.0], threading.Event()

    def watch():
        t, c, ended = time.monotonic(), _others_s(), False
        while not ended:
            ended = over.wait(BUSY_WINDOW_S)
            t1, c1 = time.monotonic(), _others_s()
            if t1 - t >= BUSY_LEAST_S:
                worst[0] = max(worst[0], (c1 - c) / (t1 - t))
            t, c = t1, c1

    w = threading.Thread(target=watch, daemon=True)
    w.start()
    try:
        yield worst
    finally:
        over.set()
        w.join()
