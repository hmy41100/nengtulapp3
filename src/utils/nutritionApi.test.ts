import { describe, expect, it } from 'vitest';
import { fetchNutritionInfo, searchStandardNutrition } from './nutritionApi';

describe('nutritionApi', () => {
  it('finds standard nutrition data for Korean fridge ingredients', () => {
    const eggs = searchStandardNutrition('계란');
    expect(eggs.length).toBeGreaterThan(0);
    expect(eggs[0].calories).toBeGreaterThan(0);
    expect(eggs[0].protein).toBeGreaterThan(0);
  });

  it('falls back cleanly to standard DB when public data API key is omitted', async () => {
    const res = await fetchNutritionInfo('두부', '');
    expect(res.source).toBe('standard_db');
    expect(res.items.length).toBeGreaterThan(0);
    expect(res.items[0].name).toContain('두부');
    expect(res.items[0].carbs).toBeGreaterThanOrEqual(0);
    expect(res.items[0].protein).toBeGreaterThan(0);
    expect(res.items[0].fat).toBeGreaterThan(0);
  });
});
