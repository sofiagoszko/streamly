import { describe, expect, it } from 'vitest';
import { createDailyBudget } from './dailyBudget.js';

describe('createDailyBudget', () => {
  it('permite consumir hasta el límite dentro del mismo día UTC', () => {
    const budget = createDailyBudget({
      limit: 2,
      now: () => new Date('2026-05-10T10:00:00Z'),
    });

    expect(budget.tryConsume()).toBe(true);
    expect(budget.tryConsume()).toBe(true);
    expect(budget.tryConsume()).toBe(false);
    expect(budget.remaining).toBe(0);
  });

  it('renueva el cupo cuando cambia el día UTC', () => {
    let fecha = new Date('2026-05-10T23:59:00Z');
    const budget = createDailyBudget({ limit: 1, now: () => fecha });

    expect(budget.tryConsume()).toBe(true);
    expect(budget.tryConsume()).toBe(false);

    fecha = new Date('2026-05-11T00:00:00Z');
    expect(budget.remaining).toBe(1);
    expect(budget.tryConsume()).toBe(true);
  });
});
