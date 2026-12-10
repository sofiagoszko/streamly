import { getUtcDayWindow } from './date.js';

export function createDailyBudget({ limit, now = () => new Date() }) {
  let windowStart = null;
  let used = 0;

  function syncWindow() {
    const { start } = getUtcDayWindow(now());
    if (start !== windowStart) {
      windowStart = start;
      used = 0;
    }
  }

  return {
    tryConsume() {
      syncWindow();
      if (used >= limit) {
        return false;
      }
      used += 1;
      return true;
    },
    get remaining() {
      syncWindow();
      return Math.max(0, limit - used);
    },
  };
}
