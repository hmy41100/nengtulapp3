import { describe, expect, it } from 'vitest';
import { Ingredient } from '../types';
import { addDaysISO } from './date';
import { getLocalRecommendations, isIngredientMatch } from './recipeEngine';

const makeIngredient = (
  id: string,
  name: string,
  daysUntilExpiry: number | null,
  category: Ingredient['category'] = 'vegetable'
): Ingredient => ({
  id,
  name,
  category,
  storage: 'fridge',
  quantity: 1,
  unit: '개',
  expiryDate: daysUntilExpiry === null ? null : addDaysISO(daysUntilExpiry),
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
});

describe('recipeEngine', () => {
  it('matches Korean synonyms and partial ingredient names', () => {
    expect(isIngredientMatch('달걀', '계란')).toBe(true);
    expect(isIngredientMatch('묵은지', '배추김치')).toBe(true);
    expect(isIngredientMatch('대파', '파')).toBe(true);
    expect(isIngredientMatch('아보카도', '삼겹살')).toBe(false);
  });

  it('prioritizes expiring-soon ingredients when focus is expiring', () => {
    const fridge: Ingredient[] = [
      makeIngredient('1', '두부', 1, 'processed'),
      makeIngredient('2', '계란', 1, 'dairy_egg'),
      makeIngredient('3', '대파', 2, 'vegetable'),
    ];

    const recs = getLocalRecommendations(fridge, {
      focus: 'expiring',
      cuisine: '전체',
      maxCookTime: null,
    });

    expect(recs.length).toBeGreaterThan(0);
    expect(recs[0].expiringRescuedCount).toBeGreaterThanOrEqual(2);
  });

  it('synthesizes custom recipes for unique user-registered ingredients', () => {
    const fridge: Ingredient[] = [
      makeIngredient('a', '훈제오리', 1, 'meat_seafood'),
      makeIngredient('b', '부추', 2, 'vegetable'),
      makeIngredient('c', '즉석밥', 30, 'grain_noodle'),
    ];

    const recs = getLocalRecommendations(fridge, {
      focus: 'selected',
      cuisine: '전체',
      maxCookTime: null,
      selectedIngredientIds: ['a', 'b'],
    });

    const synth = recs.find((r) => r.recipe.isAiGenerated);
    expect(synth).toBeDefined();
    expect(synth?.recipe.title).toContain('훈제오리');
  });
});
