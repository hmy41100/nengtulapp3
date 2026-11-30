import { Ingredient, IngredientCategory, StorageZone } from '../types';
import { addDaysISO } from '../utils/date';

export const STORAGE_META: Record<
  StorageZone,
  { label: string; emoji: string; description: string; badgeClass: string }
> = {
  fridge: {
    label: '냉장',
    emoji: '❄️',
    description: '신선식품·반찬·유제품',
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
  },
  freezer: {
    label: '냉동',
    emoji: '🧊',
    description: '육류·만두·장기보관',
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  },
  pantry: {
    label: '실온',
    emoji: '🧺',
    description: '양념·면류·통조림·곡물',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
  },
};

export const CATEGORY_META: Record<
  IngredientCategory,
  { label: string; emoji: string; defaultStorage: StorageZone; defaultUnit: string; defaultShelfDays: number | null }
> = {
  vegetable: { label: '채소', emoji: '🥬', defaultStorage: 'fridge', defaultUnit: '개', defaultShelfDays: 7 },
  meat_seafood: { label: '육류·해산물', emoji: '🥩', defaultStorage: 'fridge', defaultUnit: 'g', defaultShelfDays: 4 },
  dairy_egg: { label: '유제품·계란', emoji: '🥚', defaultStorage: 'fridge', defaultUnit: '개', defaultShelfDays: 10 },
  fruit: { label: '과일', emoji: '🍎', defaultStorage: 'fridge', defaultUnit: '개', defaultShelfDays: 7 },
  seasoning: { label: '양념·소스', emoji: '🧂', defaultStorage: 'pantry', defaultUnit: '스푼', defaultShelfDays: 180 },
  grain_noodle: { label: '곡물·면·빵', emoji: '🍚', defaultStorage: 'pantry', defaultUnit: '인분', defaultShelfDays: 30 },
  processed: { label: '가공·반찬', emoji: '🥫', defaultStorage: 'fridge', defaultUnit: '팩', defaultShelfDays: 14 },
  other: { label: '기타', emoji: '🍽️', defaultStorage: 'fridge', defaultUnit: '개', defaultShelfDays: 7 },
};

export const UNIT_OPTIONS = ['개', 'g', 'kg', 'ml', 'L', '팩', '봉', '모', '줄', '캔', '인분', '스푼', '알'];

export interface QuickIngredientPreset {
  name: string;
  category: IngredientCategory;
  storage: StorageZone;
  quantity: number;
  unit: string;
  shelfDays: number | null;
}

export const QUICK_INGREDIENT_PRESETS: QuickIngredientPreset[] = [
  { name: '계란', category: 'dairy_egg', storage: 'fridge', quantity: 10, unit: '알', shelfDays: 14 },
  { name: '대파', category: 'vegetable', storage: 'fridge', quantity: 2, unit: '줄', shelfDays: 7 },
  { name: '양파', category: 'vegetable', storage: 'pantry', quantity: 3, unit: '개', shelfDays: 21 },
  { name: '두부', category: 'processed', storage: 'fridge', quantity: 1, unit: '모', shelfDays: 5 },
  { name: '배추김치', category: 'processed', storage: 'fridge', quantity: 500, unit: 'g', shelfDays: 30 },
  { name: '삼겹살', category: 'meat_seafood', storage: 'fridge', quantity: 300, unit: 'g', shelfDays: 3 },
  { name: '닭가슴살', category: 'meat_seafood', storage: 'freezer', quantity: 3, unit: '팩', shelfDays: 60 },
  { name: '우유', category: 'dairy_egg', storage: 'fridge', quantity: 500, unit: 'ml', shelfDays: 5 },
  { name: '마늘', category: 'vegetable', storage: 'fridge', quantity: 10, unit: '알', shelfDays: 14 },
  { name: '청양고추', category: 'vegetable', storage: 'fridge', quantity: 5, unit: '개', shelfDays: 7 },
  { name: '감자', category: 'vegetable', storage: 'pantry', quantity: 3, unit: '개', shelfDays: 20 },
  { name: '당근', category: 'vegetable', storage: 'fridge', quantity: 1, unit: '개', shelfDays: 14 },
  { name: '애호박', category: 'vegetable', storage: 'fridge', quantity: 1, unit: '개', shelfDays: 6 },
  { name: '버섯', category: 'vegetable', storage: 'fridge', quantity: 1, unit: '팩', shelfDays: 5 },
  { name: '스팸', category: 'processed', storage: 'pantry', quantity: 1, unit: '캔', shelfDays: 365 },
  { name: '참치캔', category: 'processed', storage: 'pantry', quantity: 2, unit: '캔', shelfDays: 365 },
  { name: '체다치즈', category: 'dairy_egg', storage: 'fridge', quantity: 4, unit: '개', shelfDays: 20 },
  { name: '소시지', category: 'processed', storage: 'fridge', quantity: 1, unit: '팩', shelfDays: 10 },
  { name: '스파게티면', category: 'grain_noodle', storage: 'pantry', quantity: 2, unit: '인분', shelfDays: 180 },
  { name: '즉석밥', category: 'grain_noodle', storage: 'pantry', quantity: 3, unit: '개', shelfDays: 90 },
  { name: '냉동만두', category: 'processed', storage: 'freezer', quantity: 1, unit: '봉', shelfDays: 90 },
  { name: '대패삼겹살', category: 'meat_seafood', storage: 'freezer', quantity: 400, unit: 'g', shelfDays: 60 },
  { name: '콩나물', category: 'vegetable', storage: 'fridge', quantity: 1, unit: '봉', shelfDays: 3 },
  { name: '시금치', category: 'vegetable', storage: 'fridge', quantity: 1, unit: '봉', shelfDays: 3 },
];

export function createInitialSampleIngredients(): Ingredient[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'sample-1',
      name: '두부',
      category: 'processed',
      storage: 'fridge',
      quantity: 1,
      unit: '모',
      expiryDate: addDaysISO(1),
      memo: '찌개나 부침용',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'sample-2',
      name: '대파',
      category: 'vegetable',
      storage: 'fridge',
      quantity: 2,
      unit: '줄',
      expiryDate: addDaysISO(2),
      memo: '썰어두고 남은 대파',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'sample-3',
      name: '삼겹살',
      category: 'meat_seafood',
      storage: 'fridge',
      quantity: 300,
      unit: 'g',
      expiryDate: addDaysISO(2),
      memo: '구워먹고 남은 것',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'sample-4',
      name: '계란',
      category: 'dairy_egg',
      storage: 'fridge',
      quantity: 8,
      unit: '알',
      expiryDate: addDaysISO(9),
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'sample-5',
      name: '배추김치',
      category: 'processed',
      storage: 'fridge',
      quantity: 450,
      unit: 'g',
      expiryDate: addDaysISO(21),
      memo: '잘 익은 김치',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'sample-6',
      name: '양파',
      category: 'vegetable',
      storage: 'pantry',
      quantity: 2,
      unit: '개',
      expiryDate: addDaysISO(14),
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'sample-7',
      name: '스팸',
      category: 'processed',
      storage: 'pantry',
      quantity: 1,
      unit: '캔',
      expiryDate: addDaysISO(180),
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'sample-8',
      name: '냉동만두',
      category: 'processed',
      storage: 'freezer',
      quantity: 1,
      unit: '봉',
      expiryDate: addDaysISO(60),
      createdAt: now,
      updatedAt: now,
    },
  ];
}
