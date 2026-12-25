// Wire frame codec.

import { crc16Ccitt } from './crc';
import { FrameType, MAX_PAYLOAD, SOF, frameTypeFromU8 } from './opcode';

export interface DecodedFrame {
  ty: FrameType;
  seq: number;
  payload: Uint8Array;
}

export class PayloadTooLongError extends Error {
  constructor(readonly len: number) {
    super(`payload too long: ${len} bytes (max ${MAX_PAYLOAD})`);
    this.name = 'PayloadTooLongError';
  }
}

// Encode a frame: [SOF][TYPE][SEQ][LEN_LO][LEN_HI][PAYLOAD..][CRC_LO][CRC_HI].
export function encode(ty: FrameType, seq: number, payload: Uint8Array): Uint8Array {
  if (payload.length > MAX_PAYLOAD) {
    throw new PayloadTooLongError(payload.length);
  }
  const len = payload.length;
  const lenLo = len & 0xff;
  const lenHi = (len >> 8) & 0xff;

  const crcInput = new Uint8Array(4 + len);
  crcInput[0] = ty;
  crcInput[1] = seq;
  crcInput[2] = lenLo;
  crcInput[3] = lenHi;
  crcInput.set(payload, 4);
  const crc = crc16Ccitt(crcInput);

  const frame = new Uint8Array(7 + len);
  frame[0] = SOF;
  frame[1] = ty;
  frame[2] = seq;
  frame[3] = lenLo;
  frame[4] = lenHi;
  frame.set(payload, 5);
  frame[5 + len] = crc & 0xff;
  frame[6 + len] = (crc >> 8) & 0xff;
  return frame;
}

const HEADER = 5; // SOF, type, SEQ, length
const CRC = 2;

// Calls back once per valid, CRC-checked, known-opcode frame. The port can open partway through a frame,
// and bytes can be lost, so a damaged frame's length may cover the frames behind it: those are read again
// from the byte after the damaged frame's SOF.
export class FrameDecoder {
  // Bytes not yet read into a frame, from an SOF on.
  private buf = new Uint8Array(0);
  // How far into `buf` the last damaged frame's length reaches: a false SOF in there isn't counted.
  private damaged = 0;
  private crcErrors = 0;

  get crcErrorCount(): number {
    return this.crcErrors;
  }

  feed(data: Uint8Array, onFrame: (frame: DecodedFrame) => void): void {
    const buf = new Uint8Array(this.buf.length + data.length);
    buf.set(this.buf);
    buf.set(data, this.buf.length);
    this.buf = buf;
    this.scan(0, onFrame);
  }

  // Call once the bytes have stopped: drops a frame whose end was lost, and reads what followed it.
  idle(onFrame: (frame: DecodedFrame) => void): void {
    while (this.buf.length) {
      this.dropDamaged(0, this.buf.length);
      this.scan(1, onFrame);
    }
  }

  private scan(from: number, onFrame: (frame: DecodedFrame) => void): void {
    const buf = this.buf;
    let at = from;
    for (;;) {
      at = buf.indexOf(SOF, at);
      if (at < 0) {
        at = buf.length;
        break;
      }
      if (buf.length - at < HEADER) break;
      const len = buf[at + 3] | (buf[at + 4] << 8);
      if (len > MAX_PAYLOAD) {
        at += 1;
        continue;
      }
      const crcAt = at + HEADER + len;
      if (buf.length < crcAt + CRC) break;
      if (crc16Ccitt(buf.subarray(at + 1, crcAt)) !== (buf[crcAt] | (buf[crcAt + 1] << 8))) {
        this.dropDamaged(at, crcAt + CRC);
        at += 1;
        continue;
      }
      const ty = frameTypeFromU8(buf[at + 1]);
      if (ty !== null) onFrame({ ty, seq: buf[at + 2], payload: buf.slice(at + HEADER, crcAt) });
      at = crcAt + CRC;
    }
    this.buf = buf.slice(at);
    this.damaged = Math.max(0, this.damaged - at);
  }

  private dropDamaged(start: number, end: number): void {
    if (start >= this.damaged) this.crcErrors += 1;
    this.damaged = Math.max(this.damaged, end);
  }
}
