import { createEffect, onCleanup, onMount } from 'solid-js';

// A log read from the top. The newest line is last, lit the way the landing feed lights its newest row, and
// each new line lands with a short rise. Scrolled to its end, the log follows new lines. Scrolled back, it
// holds still, even as old lines leave the top. `added` counts every line ever added, so a log at its cap
// still knows which lines are new. `added` must change in the same update as `rows` (one signal holding
// both), or the log would draw a half-made change. A change to `version` redraws every line in place,
// keeping the reader's place, for lines whose text changed with no line added.
export function LogBox(props: {
  rows: () => string[][];
  added: () => number;
  version?: () => number;
  empty: string;
  label: string;
  cols?: string;
  full?: boolean;
  cellClass?: (cell: string, index: number) => string | undefined;
}) {
  let box: HTMLDivElement | undefined;
  let follow = true;
  let seen = 0;
  let first = true;
  let drawn = 0;

  const row = (cells: string[]) => {
    const r = document.createElement('div');
    cells.forEach((c, i) => {
      const s = document.createElement('span');
      // A bracketed group (a packet's bytes) wraps as one piece when it fits a line.
      for (const part of c.split(/(\[[^\]]*\])/)) {
        if (!part) continue;
        if (part.startsWith('[')) {
          const g = document.createElement('span');
          g.className = 'grp';
          g.textContent = part;
          s.append(g);
        } else s.append(part);
      }
      const cls = props.cellClass?.(c, i);
      if (cls) s.className = cls;
      r.append(s);
    });
    return r;
  };

  onMount(() => {
    box!.addEventListener('scroll', () => {
      follow = box!.scrollHeight - box!.scrollTop - box!.clientHeight <= 24;
    }, { passive: true });
    // A log in a closed tab can't scroll; when its tab opens, a log that was following goes to its end.
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => {
      if (follow && box!.clientHeight) box!.scrollTop = box!.scrollHeight;
    });
    ro.observe(box!);
    onCleanup(() => ro.disconnect());
  });

  createEffect(() => {
    const rows = props.rows();
    const total = props.added();
    const version = props.version?.() ?? 0;
    const redraw = version !== drawn;
    drawn = version;
    if (!box) return;
    if (!rows.length) {
      first = false;
      box.replaceChildren();
      seen = total;
      follow = true;
      return;
    }
    const fresh = first ? 0 : Math.min(rows.length, Math.max(0, total - seen));
    first = false;
    seen = total;
    const have = box.children.length;
    if (redraw || have + fresh < rows.length) {
      // Lines already there when the log opened, or more changed than was added: drawn without the rise.
      const at = box.scrollTop;
      box.replaceChildren(...rows.map(row));
      box.lastElementChild?.classList.add('now');
      if (!follow) box.scrollTop = at;
    } else if (fresh > 0) {
      box.querySelector(':scope > .now')?.classList.remove('now');
      const added = rows.slice(-fresh).map(row);
      added.forEach((r) => r.classList.add('in'));
      added[added.length - 1].classList.add('now');
      box.append(...added);
      // Lines past the cap leave the top; scrolled back, the view stays on the same lines.
      const past = [...box.children].slice(0, box.children.length - rows.length) as HTMLElement[];
      const gone = follow ? 0 : past.reduce((sum, r) => sum + r.offsetHeight, 0);
      past.forEach((r) => r.remove());
      if (gone) box.scrollTop -= gone;
    }
    if (follow) box.scrollTop = box.scrollHeight;
  });

  return (
    <div
      ref={box}
      class="lg"
      classList={{ full: props.full }}
      style={props.cols ? { '--cols': props.cols } : undefined}
      data-empty={props.empty}
      tabIndex={0}
      role="log"
      aria-label={props.label}
    />
  );
}

// The log's text, one row per line, for Copy and Save.
export const logText = (rows: string[][]): string => rows.map((r) => r.join('  ')).join('\n');
