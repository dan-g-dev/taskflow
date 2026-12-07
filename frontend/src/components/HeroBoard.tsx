'use client';

import { useEffect, useRef, useState } from 'react';
import { Check } from 'lucide-react';

type Card = { id: number; title: string; who: string; col: number };

const COLUMNS = ['To do', 'In progress', 'Done'];
const CARD_H = 88;
const GAP = 8;
const HEAD_H = 44;
const PAD = 8;
const ROWS = 2;

const INITIAL: Card[] = [
  { id: 1, title: 'Onboarding emails', who: 'MK', col: 0 },
  { id: 2, title: 'Fix login redirect', who: 'DA', col: 0 },
  { id: 3, title: 'Review sprint', who: 'SB', col: 1 },
  { id: 4, title: 'Staging database', who: 'DA', col: 1 },
  { id: 5, title: 'Release notes', who: 'MK', col: 2 },
];

// New work that appears in "To do" as finished cards are cleared out.
const NEW_WORK = [
  { title: 'Pricing page', who: 'SB' },
  { title: 'CSV export', who: 'DA' },
  { title: 'Q1 roadmap', who: 'MK' },
  { title: 'Fix mobile menu', who: 'DA' },
  { title: 'Invite teammates', who: 'SB' },
];

export function HeroBoard() {
  const [cards, setCards] = useState<Card[]>(INITIAL);
  const live = useRef<Card[]>(INITIAL);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let tick = 0;
    let fresh = 0;

    const timer = setInterval(() => {
      const list = live.current;
      const first = (col: number) => list.find((c) => c.col === col);
      const phase = tick % 3;
      tick += 1;

      let next = list;
      if (phase === 0) {
        // In progress -> Done
        const c = first(1);
        if (c) next = [...list.filter((x) => x.id !== c.id), { ...c, col: 2 }];
      } else if (phase === 1) {
        // To do -> In progress
        const c = first(0);
        if (c) next = [...list.filter((x) => x.id !== c.id), { ...c, col: 1 }];
      } else {
        // Oldest finished card is cleared; new work arrives in To do
        const c = first(2);
        if (c) {
          const w = NEW_WORK[fresh % NEW_WORK.length];
          fresh += 1;
          next = [...list.filter((x) => x.id !== c.id), { id: c.id, title: w.title, who: w.who, col: 0 }];
        }
      }
      live.current = next;
      setCards(next);
    }, 2200);

    return () => clearInterval(timer);
  }, []);

  const seen: Record<number, number> = {};
  const placed = cards.map((c) => {
    const row = seen[c.col] ?? 0;
    seen[c.col] = row + 1;
    return { ...c, row };
  });
  const count = (col: number) => cards.filter((c) => c.col === col).length;

  return (
    <div
      className="overflow-hidden rounded-[14px] border"
      style={{ borderColor: 'var(--line)', background: 'var(--surface)' }}
      role="img"
      aria-label="A task board where cards move from To do to In progress to Done"
    >
      <div className="relative" style={{ height: PAD + HEAD_H + ROWS * (CARD_H + GAP) + PAD }}>
        {COLUMNS.map((name, i) => (
          <div
            key={name}
            className="absolute flex items-center gap-2 px-1.5 text-sm font-medium"
            style={{
              top: PAD,
              height: HEAD_H,
              left: `calc(${PAD}px + (100% - ${PAD * 2}px) / 3 * ${i})`,
            }}
          >
            {name}
            <span style={{ color: 'var(--muted)' }}>{count(i)}</span>
          </div>
        ))}

        {placed.map((c) => (
          <div
            key={c.id}
            className="board-card absolute top-0 left-0 p-1.5"
            style={{
              width: `calc((100% - ${PAD * 2}px) / 3)`,
              marginLeft: PAD,
              marginTop: PAD + HEAD_H,
              transform: `translate(${c.col * 100}%, ${c.row * (CARD_H + GAP)}px)`,
            }}
          >
            <div
              className="rounded-lg border px-2.5 py-2.5 sm:px-3.5 sm:py-3"
              style={{
                height: CARD_H - 4,
                borderColor: 'var(--line)',
                background: c.col === 2 ? 'var(--paper)' : 'var(--surface)',
              }}
            >
              <div
                className="text-[12.5px] leading-snug font-medium sm:text-[13.5px]"
                style={{ color: c.col === 2 ? 'var(--muted)' : 'var(--ink)' }}
              >
                {c.title}
              </div>
              <div className="mt-2 flex items-center justify-between">
                <span
                  className="grid h-5 w-5 place-items-center rounded-full text-[10px] font-semibold"
                  style={{ background: 'var(--paper)', color: 'var(--muted)' }}
                >
                  {c.who}
                </span>
                {c.col === 2 && <Check size={15} style={{ color: 'var(--accent)' }} aria-hidden />}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
