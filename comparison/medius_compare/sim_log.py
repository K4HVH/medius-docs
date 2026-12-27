"""What the emulator recorded of the PC's writes, read over its control link."""
import struct
import time

from medius_shapes.personalities import sim_module

OUTLOG = 0x5A


def ask(ctx, ty, secs=0.6):
    """The emulator's reply to a query with no arguments, or None."""
    lk = sim_module("link")
    link = ctx.sim()
    try:
        link.s.reset_input_buffer()
        link.s.write(lk.frame(ty, 0))
        link.s.flush()
        buf, end = b"", time.monotonic() + secs
        while time.monotonic() < end:
            buf += link.s.read(256)
            got, buf = lk.decode_stream(buf)
            for t, _, p in got:
                if t == lk.RESP:
                    return p
    finally:
        link.close()
    return None


def out_log(ctx):
    """The interrupt and bulk OUT packets since the last read: how many, their bytes, the CRC over them and the first
    lengths. A read clears it."""
    p = ask(ctx, OUTLOG)
    if p is None or len(p) < 11:
        return None
    packets, nbytes, crc, n = struct.unpack("<IIHB", p[:11])
    return {"packets": packets, "bytes": nbytes, "crc": crc, "lens": list(struct.unpack(f"<{n}H", p[11:11 + 2 * n]))}
