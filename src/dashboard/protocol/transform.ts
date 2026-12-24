// Field transforms (§3.15): what one entry of the table does, which of its two numbers it uses, and whether the
// box takes it.

import { TF_UNIT, TransformOp } from './opcode';
import { controlKind } from './control';

// The shape RESP(TRANSFORMS) returns and TRANSFORM takes. `level` and `amount` are 0 where the pair doesn't use them.
export interface Transform {
  op: TransformOp;
  sclass: number;
  sid: number;
  dclass: number;
  did: number;
  // How far the source goes to count as down; its sign picks the side.
  level: number;
  // A factor in 65536ths, or for a switch the value held while it's down.
  amount: number;
}

// RESP(TRANSFORMS) (§4.18); the table is re-asserted wholesale on reconnect.
export interface TransformTable {
  tableFull: boolean;
  entries: Transform[];
}

export interface TransformUse {
  // Counts of motion for one press, or the value past which the destination is down.
  level: 'counts' | 'value' | null;
  // A factor, a value while the source is down, or counts a second while it is.
  amount: 'factor' | 'value' | 'rate' | null;
}

// The numbers a pair uses; null where one end is a control TRANSFORM doesn't take.
export function transformUse(sclass: number, sid: number, dclass: number, did: number): TransformUse | null {
  const from = controlKind(sclass, sid);
  const to = controlKind(dclass, did);
  if (from === null || to === null) return null;
  if (to === 'switch') return { level: from === 'switch' ? null : from === 'motion' ? 'counts' : 'value', amount: null };
  return { level: null, amount: from !== 'switch' ? 'factor' : to === 'value' ? 'value' : 'rate' };
}

export type TransformFault =
  | 'control' // an end TRANSFORM doesn't take
  | 'same' // one control as both ends
  | 'swap' // a swap between two kinds
  | 'level' // missing, or set on a pair that doesn't use it
  | 'amount';

export function transformFault(t: Transform): TransformFault | null {
  const use = transformUse(t.sclass, t.sid, t.dclass, t.did);
  if (!use) return 'control';
  if (t.sclass === t.dclass && t.sid === t.did) return 'same';
  if (t.op === TransformOp.Swap && controlKind(t.sclass, t.sid) !== controlKind(t.dclass, t.did)) return 'swap';
  if ((t.level !== 0) !== (use.level !== null)) return 'level';
  return (t.amount !== 0) !== (use.amount !== null) ? 'amount' : null;
}

// Whether the 8-byte frame says it all: x1 between two controls of a kind.
export const isPlainTransform = (t: Transform): boolean =>
  t.level === 0 &&
  controlKind(t.sclass, t.sid) === controlKind(t.dclass, t.did) &&
  t.amount === (controlKind(t.sclass, t.sid) === 'switch' ? 0 : TF_UNIT);

// The box's key: the pair and the side of its level. Setting one overwrites the other.
export const sameTransform = (a: Transform, b: Transform): boolean =>
  a.sclass === b.sclass && a.sid === b.sid && a.dclass === b.dclass && a.did === b.did && Math.sign(a.level) === Math.sign(b.level);
