export function Brand() {
  return (
    <div className="wordmark flex items-center gap-2.5 text-title-1-bold">
      <span className="grid size-9 place-items-center rounded-xl bg-accent-600 text-text-white">
        <svg width="26" height="26" viewBox="0 0 26 26" fill="none" aria-hidden>
          <path
            d="M2 13h6l3.5-8 4.5 16 3-8h5"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      Sweety
    </div>
  );
}
export function Landscape() {
  return (
    <svg
      aria-hidden="true"
      className="absolute inset-0 w-full h-full"
      viewBox="0 0 620 700"
      preserveAspectRatio="xMidYMax slice"
    >
      <defs>
        <linearGradient id="sky" x2="0" y2="1">
          <stop stopColor="var(--color-accent-200)" />
          <stop offset=".35" stopColor="var(--color-accent-100)" />
          <stop
            offset=".63"
            stopColor="var(--color-chart-3)"
            stopOpacity=".3"
          />
          <stop
            offset=".78"
            stopColor="var(--color-chart-8)"
            stopOpacity=".45"
          />
        </linearGradient>
        <linearGradient id="water" x2="0" y2="1">
          <stop stopColor="var(--color-accent-50)" />
          <stop offset="1" stopColor="var(--color-accent-300)" />
        </linearGradient>
        <path
          id="pine"
          d="M0 0 -3 -1 -2 -20 -19 -16 -8 -35 -15 -32 -6 -51 -12 -47 0 -84 12 -47 6 -51 15 -32 8 -35 19 -16 2 -20 3 -1Z"
        />
      </defs>
      <path fill="url(#sky)" d="M0 0h620v700H0z" />
      {[138, 108, 80].map((r, i) => (
        <circle
          key={r}
          cx="383"
          cy="389"
          r={r}
          fill="var(--color-text-white)"
          opacity={i === 2 ? 0.96 : 0.17}
        />
      ))}
      <g
        fill="none"
        stroke="var(--color-accent-900)"
        strokeWidth="2.5"
        strokeLinecap="round"
      >
        <path d="M185 360q10 -1 16 7 2 -10 13 -13M242 338q8 0 12 5 3 -8 11 -10M236 380q6 -1 11 5 2 -7 8 -9" />
      </g>
      <path
        fill="var(--color-accent-300)"
        d="M0 395L114 452 196 404 227 412 252 402 336 452 418 423 462 432 620 344V700H0Z"
      />
      <path
        fill="var(--color-accent-400)"
        d="M0 338Q117 384 225 462L318 495 403 475 520 414 620 385V700H0Z"
      />
      <path
        fill="var(--color-accent-500)"
        d="M0 429Q116 448 240 500T620 432V700H0Z"
      />
      <path fill="url(#water)" d="M0 506H620V700H0Z" />
      <path
        fill="var(--color-accent-600)"
        d="M0 443Q98 455 167 490T356 533Q259 552 0 552ZM620 445Q518 490 379 516L620 541Z"
      />
      <path
        stroke="var(--color-accent-50)"
        strokeWidth="3"
        d="M367 526h44m-105 20h95m-144 14h73m38 15h53m-175 34h56"
      />
      <g fill="var(--color-accent-800)">
        <path d="M620 485Q570 510 484 533T305 589L620 659Z" />
        {Array.from({ length: 23 }, (_, i) => (
          <use
            key={i}
            href="#pine"
            transform={
              "translate(" +
              (400 + i * 10) +
              " " +
              (570 - i * 3) +
              ") scale(" +
              (0.42 + ((i * 7) % 11) / 15 + i / 20) +
              ")"
            }
          />
        ))}
      </g>
      <g fill="var(--color-accent-950)">
        <path d="M0 530Q152 596 278 611T620 577V700H0Z" />
        {Array.from({ length: 24 }, (_, i) => (
          <use
            key={i}
            href="#pine"
            transform={
              "translate(" +
              i * 10 +
              " " +
              (555 + i * 3) +
              ") scale(" +
              (1.54 + ((i * 9) % 13) / 13 - i / 17) +
              ")"
            }
          />
        ))}
        <use href="#pine" transform="translate(42 587) scale(3.3)" />
        <use href="#pine" transform="translate(124 606) scale(2.4)" />
        <use href="#pine" transform="translate(594 605) scale(2.35)" />
      </g>
    </svg>
  );
}
