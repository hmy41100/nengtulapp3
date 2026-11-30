export type StorageZone = 'fridge' | 'freezer' | 'pantry';

export type IngredientCategory =
  | 'vegetable'
  | 'meat_seafood'
  | 'dairy_egg'
  | 'fruit'
  | 'seasoning'
  | 'grain_noodle'
  | 'processed'
  | 'other';

export interface Ingredient {
  id: string;
  name: string;
  category: IngredientCategory;
  storage: StorageZone;
  quantity: number;
  unit: string;
  expiryDate: string | null; // YYYY-MM-DD or null if no expiry
  memo?: string;
  createdAt: string; // ISO string
  updatedAt: string; // ISO string
}

export type CuisineStyle =
  | '전체'
  | '한식'
  | '양식'
  | '중식'
  | '일식'
  | '간편·자취'
  | '다이어트';

export type RecipeDifficulty = '초급' | '중급' | '고급';

export interface RecipeIngredientItem {
  name: string;
  amount: string;
  essential?: boolean;
  substitute?: string;
}

export interface Recipe {
  id: string;
  title: string;
  description: string;
  cuisine: Exclude<CuisineStyle, '전체'>;
  cookTimeMinutes: number;
  servings: number;
  difficulty: RecipeDifficulty;
  ingredients: RecipeIngredientItem[];
  steps: string[];
  chefTip: string;
  tags: string[];
  isAiGenerated?: boolean;
}

export interface ScoredRecipe {
  recipe: Recipe;
  matchScore: number; // 0-100
  matchedIngredients: {
    recipeItem: RecipeIngredientItem;
    fridgeIngredient: Ingredient;
    daysLeft: number | null;
  }[];
  missingIngredients: RecipeIngredientItem[];
  expiringRescuedCount: number;
}

export interface CookingLogEntry {
  id: string;
  recipeId: string;
  recipeTitle: string;
  cookedAt: string; // ISO
  usedIngredients: string[];
}

export type AIProvider = 'local' | 'gemini' | 'openai';

export interface AISettings {
  provider: AIProvider;
  apiKey: string;
  model: string;
}

export type GitHubSyncMode = 'gist' | 'repo';

export interface GitHubConfig {
  token: string;
  mode: GitHubSyncMode;
  gistId: string;
  repoOwner: string;
  repoName: string;
  repoBranch: string;
  repoPath: string;
  autoSync: boolean;
  lastSyncedAt: string | null;
  connectedUser: {
    login: string;
    avatarUrl: string;
    name?: string;
  } | null;
}

export interface NengtulSyncPayload {
  version: number;
  exportedAt: string;
  ingredients: Ingredient[];
  savedRecipes: Recipe[];
  cookingLogs: CookingLogEntry[];
}
