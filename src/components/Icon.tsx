const paths = {
  check: ["m5 12.5 4.5 4.5L19 7.5"],
  arrow: ["M5 12h13", "m13 6 6 6-6 6"],
  down: ["M12 5v13", "m6 12 6 6 6-6"],
  pin: ["M12 21s6.5-5.6 6.5-11a6.5 6.5 0 0 0-13 0C5.5 15.4 12 21 12 21z", "M12 12.2a2.4 2.4 0 1 0 0-4.8 2.4 2.4 0 0 0 0 4.8z"],
  people: ["M9 11a3.2 3.2 0 1 0 0-6.4A3.2 3.2 0 0 0 9 11z", "M3 19.5c.4-3.3 2.8-5.2 6-5.2s5.6 1.9 6 5.2", "M16 4.9a3.2 3.2 0 0 1 0 6", "M18 14.7c1.7.7 2.7 2.3 3 4.8"],
  calendar: ["M4.5 6.5h15v13h-15z", "M4.5 10.5h15", "M8.5 4v4M15.5 4v4"],
  sun: ["M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z", "M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4"],
  sunset: ["M4 18.5h16", "M7 18.5a5 5 0 0 1 10 0", "M12 7v3M5.5 11.5l1.6 1.6M18.5 11.5l-1.6 1.6", "M9 21h6"],
  rain: ["M7 15.5a4 4 0 0 1 .6-7.96A5.5 5.5 0 0 1 18 9.5a3 3 0 0 1-.5 5.96", "M9 18.5l-1 2.5M13 18.5l-1 2.5M17 18.5l-1 2.5"],
  clock: ["M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17z", "M12 7.5V12l3 2"],
  roof: ["M3 11.5 12 4.5l9 7", "M6 10v9.5h12V10"],
  copy: ["M8.5 8.5h11v11h-11z", "M5 15.5H4.5v-11h11V5"],
  link: ["M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1", "M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"],
  close: ["M6 6l12 12M18 6 6 18"],
  plus: ["M12 5v14M5 12h14"],
  minus: ["M5 12h14"],
  ring: ["M12 21a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13z", "M9.5 8.5 8 5l2-2h4l2 2-1.5 3.5"],
  chat: ["M4 5h16v11H10l-5 4v-4H4z"],
  search: ["M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13z", "m15.5 15.5 4.5 4.5"],
  wallet: ["M4 7.5h14.5A1.5 1.5 0 0 1 20 9v9a1.5 1.5 0 0 1-1.5 1.5H5.5A1.5 1.5 0 0 1 4 18z", "M4 7.5V6A1.5 1.5 0 0 1 5.5 4.5H16", "M16 13.5h.01"],
} satisfies Record<string, string[]>;

export type IconName = keyof typeof paths;

export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths[name].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}
