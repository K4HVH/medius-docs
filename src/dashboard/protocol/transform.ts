// Field transforms (§3.15): what one entry of the table does, which of its two numbers it uses, and whether the
// box takes it.

import { TF_UNIT, TransformOp } from './opcode';
import { type ControlKind, controlKind } from './control';
import { isPadHaptic } from './pad';

// The shape RESP(TRANSFORMS) returns and TRANSFORM takes. `level` and `amount` are 0 where no way uses them.
export interface Transform {
  op: TransformOp;
  sclass: number;
  sid: number;
  dclass: number;
  did: number;
  // How far a number goes to count as down; its sign picks the side.
  level: number;
  // A factor in 65536ths, or what a switch gives while it's down.
  amount: number;
}

// RESP(TRANSFORMS) (§4.18); the table is re-asserted wholesale on reconnect.
export interface TransformTable {
  tableFull: boolean;
  entries: Transform[];
}

export interface TransformUse {
  // Counts of motion for one press, or the value past which the switch is down.
  level: 'counts' | 'value' | null;
  // A factor, a value while the switch is down, or counts a second while it is.
  amount: 'factor' | 'value' | 'rate' | null;
}

const way = (from: ControlKind, to: ControlKind): TransformUse =>
  to === 'switch'
    ? { level: from === 'switch' ? null : from === 'motion' ? 'counts' : 'value', amount: null }
    : { level: null, amount: from !== 'switch' ? 'factor' : to === 'value' ? 'value' : 'rate' };

// The numbers an entry uses, a swap's from both of its ways; null where an end names no control.
export function transformUse(t: Pick<Transform, 'op' | 'sclass' | 'sid' | 'dclass' | 'did'>): TransformUse | null {
  const from = controlKind(t.sclass, t.sid);
  const to = controlKind(t.dclass, t.did);
  if (from === null || to === null) return null;
  const there = way(from, to);
  if (t.op !== TransformOp.Swap) return there;
  const back = way(to, from);
  return { level: there.level ?? back.level, amount: there.amount ?? back.amount };
}

export type TransformFault =
  | 'control' // an end that names no control
  | 'same' // one control as both ends
  | 'haptic' // something given to a haptic, which plays the game's audio
  | 'level' // missing, or set on a pair that doesn't use it
  | 'amount';

export function transformFault(t: Transform): TransformFault | null {
  const use = transformUse(t);
  if (!use) return 'control';
  if (t.sclass === t.dclass && t.sid === t.did) return 'same';
  if (isPadHaptic(t.dclass, t.did) || (t.op === TransformOp.Swap && isPadHaptic(t.sclass, t.sid))) return 'haptic';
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
