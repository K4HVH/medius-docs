import { Show, type JSX } from 'solid-js';
import { Button } from '../../../components/inputs/Button';

const arrow = (turn: number) => () => (
  <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" style={{ transform: `rotate(${turn}deg)` }}>
    <path d="M8 13V3M4 7l4-4 4 4" fill="none" stroke="currentColor" stroke-width="1.6" />
  </svg>
);
const Up = arrow(0);
const Left = arrow(-90);
const Right = arrow(90);
const Down = arrow(180);

// Four arrows around a readout, or the two of one axis. `on` gives an arrow's handlers from its direction.
export function Dpad(props: {
  verb: string;
  lacks?: 'x' | 'y';
  on: (dx: number, dy: number) => JSX.ButtonHTMLAttributes<HTMLButtonElement>;
  children: JSX.Element;
}) {
  // The gap keeps the others in their places.
  const arrow = (axis: 'x' | 'y', icon: () => JSX.Element, way: string, dx: number, dy: number) => (
    <Show when={props.lacks !== axis} fallback={<i />}>
      <Button variant="secondary" icon={icon} aria-label={`${props.verb} ${way}`} {...props.on(dx, dy)} />
    </Show>
  );
  return (
    <div class="dpad">
      {arrow('y', Up, 'up', 0, -1)}
      {arrow('x', Left, 'left', -1, 0)}
      {arrow('x', Right, 'right', 1, 0)}
      {arrow('y', Down, 'down', 0, 1)}
      <span class="dpad-c caps" aria-live="polite">
        {props.children}
      </span>
    </div>
  );
}
