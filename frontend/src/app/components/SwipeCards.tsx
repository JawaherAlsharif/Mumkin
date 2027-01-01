import { Children, useCallback, useEffect, useRef, useState } from "react";

const AUTO_INTERVAL_MS = 4000;
const PAUSE_AFTER_TOUCH_MS = 8000;

interface SwipeCardsProps {
  /** Layout used when there is room for all the cards */
  className: string;
  /** Screens that show one row to swipe instead of the normal layout */
  swipeOn: "phone" | "tablet";
  /** Move to the next card by itself */
  auto?: boolean;
  children: React.ReactNode;
}

const centerOf = (el: Element) => {
  const box = el.getBoundingClientRect();
  return box.left + box.width / 2;
};

export function SwipeCards({ className, swipeOn, auto = false, children }: SwipeCardsProps) {
  const rowRef = useRef<HTMLDivElement>(null);
  const pausedUntil = useRef(0);
  const currentRef = useRef(0);
  const [current, setCurrent] = useState(0);
  const count = Children.count(children);

  const mark = useCallback((index: number) => {
    currentRef.current = index;
    setCurrent(index);
  }, []);

  const goTo = useCallback(
    (index: number) => {
      const row = rowRef.current;
      const card = row?.children[index];
      if (!row || !card) return;
      row.scrollTo({ left: row.scrollLeft + centerOf(card) - centerOf(row), behavior: "smooth" });
      mark(index);
    },
    [mark],
  );

  const pause = () => {
    pausedUntil.current = Date.now() + PAUSE_AFTER_TOUCH_MS;
  };

  // Keep the dots in step with the card the visitor swiped to
  useEffect(() => {
    const row = rowRef.current;
    if (!row) return;
    let timer: number | undefined;
    const onScroll = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        const cards = [...row.children];
        const offset = Math.abs(row.scrollLeft);
        const end = row.scrollWidth - row.clientWidth;
        if (offset < 4) return mark(0);
        if (offset > end - 4) return mark(cards.length - 1);
        const middle = centerOf(row);
        const distances = cards.map((card) => Math.abs(centerOf(card) - middle));
        mark(distances.indexOf(Math.min(...distances)));
      }, 120);
    };
    row.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.clearTimeout(timer);
      row.removeEventListener("scroll", onScroll);
    };
  }, [mark]);

  useEffect(() => {
    if (!auto || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      const row = rowRef.current;
      if (!row || row.scrollWidth <= row.clientWidth + 4 || Date.now() < pausedUntil.current) return;
      const box = row.getBoundingClientRect();
      if (box.top < window.innerHeight && box.bottom > 0) goTo((currentRef.current + 1) % count);
    }, AUTO_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [auto, count, goTo]);

  return (
    <>
      <div
        ref={rowRef}
        className={`${className} lp-swipe-${swipeOn}`}
        onPointerDown={pause}
        onTouchStart={pause}
        onWheel={pause}
        onFocus={pause}
      >
        {children}
      </div>
      <div className={`lp-dots-${swipeOn}`}>
        {Array.from({ length: count }, (_, i) => (
          <button
            key={i}
            aria-label={`البطاقة ${i + 1}`}
            aria-current={i === current}
            onClick={() => {
              pause();
              goTo(i);
            }}
          />
        ))}
      </div>
    </>
  );
}
