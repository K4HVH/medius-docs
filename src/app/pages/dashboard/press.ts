// Controls that act only while something is pressed. Each can stop in more ways than a pointerup, and one
// that misses its stop leaves an input down on the game PC.

import { type Accessor, createSignal, onCleanup } from 'solid-js';

// For a button held by the pointer, or by Space or Enter. `stop` runs once for each `start`, also when the
// button goes away while it is down. Call it once for each button, never inside a spread that a poll re-runs.
export function whilePressed(start: () => void, stop: () => void) {
  let down = false;
  const begin = () => {
    down = true;
    start();
  };
  const end = () => {
    if (!down) return;
    down = false;
    stop();
  };
  onCleanup(end);
  const isPress = (e: KeyboardEvent) => e.key === ' ' || e.key === 'Enter';
  return {
    onPointerDown: begin,
    onPointerUp: end,
    onPointerLeave: end,
    onPointerCancel: end,
    onKeyDown: (e: KeyboardEvent) => {
      if (isPress(e) && !e.repeat && !down) begin();
    },
    onKeyUp: (e: KeyboardEvent) => {
      if (isPress(e)) end();
    },
    onBlur: end,
  };
}

interface DragSteps {
  begin?: (e: PointerEvent) => void;
  // The travel since the pointer went down.
  move: (dx: number, dy: number, e: PointerEvent) => void;
  end: () => void;
}

export interface Drag {
  dragging: Accessor<boolean>;
  handlers: {
    onPointerDown: (e: PointerEvent & { currentTarget: HTMLElement }) => void;
    onPointerMove: (e: PointerEvent) => void;
    onPointerUp: (e: PointerEvent) => void;
    onPointerCancel: (e: PointerEvent) => void;
    onLostPointerCapture: (e: PointerEvent) => void;
  };
}

// Follows one pointer from where it went down.
export function createDrag(steps: DragSteps): Drag {
  const [dragging, setDragging] = createSignal(false);
  let from: { id: number; x: number; y: number } | null = null;

  const stop = () => {
    if (!from) return;
    from = null;
    removeEventListener('blur', stop);
    setDragging(false);
    steps.end();
  };
  onCleanup(stop);
  const lift = (e: PointerEvent) => {
    if (e.pointerId === from?.id) stop();
  };

  return {
    dragging,
    handlers: {
      onPointerDown: (e) => {
        if (from) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        from = { id: e.pointerId, x: e.clientX, y: e.clientY };
        addEventListener('blur', stop);
        setDragging(true);
        steps.begin?.(e);
      },
      onPointerMove: (e) => {
        if (!from || e.pointerId !== from.id) return;
        // No button down: the pointerup went missing, so stop before a passing cursor acts.
        if (e.buttons === 0) stop();
        else steps.move(e.clientX - from.x, e.clientY - from.y, e);
      },
      onPointerUp: lift,
      onPointerCancel: lift,
      onLostPointerCapture: lift,
    },
  };
}
