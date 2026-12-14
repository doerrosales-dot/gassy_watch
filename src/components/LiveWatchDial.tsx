"use client";

import { useEffect, useState } from "react";

type Hands = {
  hour: number;
  minute: number;
  second: number;
};

function getLocalHands(date = new Date()): Hands {
  const seconds = date.getSeconds() + date.getMilliseconds() / 1000;
  const minutes = date.getMinutes() + seconds / 60;
  const hours = (date.getHours() % 12) + minutes / 60;

  return {
    hour: hours * 30,
    minute: minutes * 6,
    second: seconds * 6,
  };
}

export default function LiveWatchDial() {
  const [hands, setHands] = useState<Hands | null>(null);

  useEffect(() => {
    let frame = 0;

    const tick = () => {
      setHands(getLocalHands());
      frame = window.setTimeout(tick, 250);
    };

    tick();
    return () => window.clearTimeout(frame);
  }, []);

  const hour = hands?.hour ?? 0;
  const minute = hands?.minute ?? 0;
  const second = hands?.second ?? 0;

  return (
    <div
      className="pointer-events-none absolute inset-y-0 right-0 hidden w-[58%] md:block"
      aria-hidden="true"
    >
      <svg
        className="animate-dial-in absolute right-0 top-1/2 h-[34rem] w-[34rem] max-h-[78%] max-w-none -translate-y-1/2 translate-x-[12%] text-ink/20 lg:h-[38rem] lg:w-[38rem]"
        viewBox="0 0 200 200"
        fill="none"
      >
        <circle cx="100" cy="100" r="92" stroke="currentColor" strokeWidth="0.6" />
        <circle cx="100" cy="100" r="78" stroke="currentColor" strokeWidth="0.45" />

        {Array.from({ length: 12 }).map((_, i) => {
          const angle = ((i * 30 - 90) * Math.PI) / 180;
          const inner = i % 3 === 0 ? 70 : 74;
          const x1 = 100 + Math.cos(angle) * inner;
          const y1 = 100 + Math.sin(angle) * inner;
          const x2 = 100 + Math.cos(angle) * 82;
          const y2 = 100 + Math.sin(angle) * 82;
          return (
            <line
              key={i}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke="currentColor"
              strokeWidth={i % 3 === 0 ? 1.4 : 0.8}
            />
          );
        })}

        <g transform={`rotate(${hour} 100 100)`}>
          <line
            x1="100"
            y1="100"
            x2="100"
            y2="48"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </g>

        <g transform={`rotate(${minute} 100 100)`}>
          <line
            x1="100"
            y1="100"
            x2="100"
            y2="36"
            stroke="currentColor"
            strokeWidth="1.35"
            strokeLinecap="round"
          />
        </g>

        <g transform={`rotate(${second} 100 100)`}>
          <line
            x1="100"
            y1="112"
            x2="100"
            y2="30"
            stroke="currentColor"
            strokeWidth="0.7"
            strokeLinecap="round"
            opacity="0.7"
          />
        </g>

        <circle cx="100" cy="100" r="3.5" fill="currentColor" />
      </svg>
    </div>
  );
}
