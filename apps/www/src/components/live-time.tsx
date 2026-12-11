import { useSyncExternalStore } from "react";

const formatter = Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  timeStyle: "medium",
  hourCycle: "h23",
});

const tick = (onChange: () => void) => {
  const interval = setInterval(onChange, 1000);
  return () => clearInterval(interval);
};
const currentSecond = () => Math.floor(Date.now() / 1000);

export function LiveTime() {
  const second = useSyncExternalStore(tick, currentSecond, () => null);
  return second === null ? null : <span title="My local time in India">{formatter.format(second * 1000)} IST</span>;
}
