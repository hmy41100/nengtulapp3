import { getSupabaseClient } from '../lib/supabase';
import { CookingLogEntry, Ingredient, Recipe } from '../types';

interface IngredientRow {
  user_id: string;
  id: string;
  name: string;
  category: Ingredient['category'];
  storage: Ingredient['storage'];
  quantity: number;
  unit: string;
  expiry_date: string | null;
  memo: string | null;
  created_at: string;
  updated_at: string;
}

interface SavedRecipeRow {
  user_id: string;
  recipe_id: string;
  recipe_data: Recipe;
  created_at: string;
}

interface CookingLogRow {
  user_id: string;
  id: string;
  recipe_id: string;
  recipe_title: string;
  cooked_at: string;
  used_ingredients: string[];
}

function toIngredientRow(userId: string, item: Ingredient): IngredientRow {
  return {
    user_id: userId,
    id: item.id,
    name: item.name,
    category: item.category,
    storage: item.storage,
    quantity: Number(item.quantity),
    unit: item.unit,
    expiry_date: item.expiryDate,
    memo: item.memo ?? null,
    created_at: item.createdAt,
    updated_at: item.updatedAt,
  };
}

function fromIngredientRow(row: IngredientRow): Ingredient {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    storage: row.storage,
    quantity: Number(row.quantity),
    unit: row.unit,
    expiryDate: row.expiry_date,
    memo: row.memo ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function loadUserDataFromSupabase(userId: string): Promise<{
  ingredients: Ingredient[];
  savedRecipes: Recipe[];
  cookingLogs: CookingLogEntry[];
}> {
  const client = getSupabaseClient();
  if (!client) {
    throw new Error('Supabase client is not initialized.');
  }

  const [ingRes, recipeRes, logRes] = await Promise.all([
    client
      .from('ingredients')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false }),
    client
      .from('saved_recipes')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false }),
    client
      .from('cooking_logs')
      .select('*')
      .eq('user_id', userId)
      .order('cooked_at', { ascending: false }),
  ]);

  if (ingRes.error) throw ingRes.error;
  if (recipeRes.error) throw recipeRes.error;
  if (logRes.error) throw logRes.error;

  const ingredients = ((ingRes.data ?? []) as IngredientRow[]).map(fromIngredientRow);
  const savedRecipes = ((recipeRes.data ?? []) as SavedRecipeRow[]).map((r) => r.recipe_data);
  const cookingLogs = ((logRes.data ?? []) as CookingLogRow[]).map((l) => ({
    id: l.id,
    recipeId: l.recipe_id,
    recipeTitle: l.recipe_title,
    cookedAt: l.cooked_at,
    usedIngredients: Array.isArray(l.used_ingredients) ? l.used_ingredients : [],
  }));

  return { ingredients, savedRecipes, cookingLogs };
}

export async function upsertIngredientInSupabase(userId: string, item: Ingredient): Promise<void> {
  const client = getSupabaseClient();
  if (!client) return;
  const { error } = await client
    .from('ingredients')
    .upsert(toIngredientRow(userId, item), { onConflict: 'user_id,id' });
  if (error) throw error;
}

export async function upsertIngredientsBulkInSupabase(
  userId: string,
  items: Ingredient[]
): Promise<void> {
  const client = getSupabaseClient();
  if (!client || items.length === 0) return;
  const rows = items.map((item) => toIngredientRow(userId, item));
  const { error } = await client
    .from('ingredients')
    .upsert(rows, { onConflict: 'user_id,id' });
  if (error) throw error;
}

export async function deleteIngredientInSupabase(userId: string, id: string): Promise<void> {
  const client = getSupabaseClient();
  if (!client) return;
  const { error } = await client
    .from('ingredients')
    .delete()
    .eq('user_id', userId)
    .eq('id', id);
  if (error) throw error;
}

export async function replaceAllUserDataInSupabase(
  userId: string,
  ingredients: Ingredient[],
  savedRecipes: Recipe[],
  cookingLogs: CookingLogEntry[]
): Promise<void> {
  const client = getSupabaseClient();
  if (!client) return;

  await Promise.all([
    client.from('ingredients').delete().eq('user_id', userId),
    client.from('saved_recipes').delete().eq('user_id', userId),
    client.from('cooking_logs').delete().eq('user_id', userId),
  ]);

  if (ingredients.length > 0) {
    const { error } = await client
      .from('ingredients')
      .upsert(ingredients.map((i) => toIngredientRow(userId, i)), { onConflict: 'user_id,id' });
    if (error) throw error;
  }

  if (savedRecipes.length > 0) {
    const { error } = await client.from('saved_recipes').upsert(
      savedRecipes.map((r) => ({
        user_id: userId,
        recipe_id: r.id,
        recipe_data: r,
      })),
      { onConflict: 'user_id,recipe_id' }
    );
    if (error) throw error;
  }

  if (cookingLogs.length > 0) {
    const { error } = await client.from('cooking_logs').upsert(
      cookingLogs.map((l) => ({
        user_id: userId,
        id: l.id,
        recipe_id: l.recipeId,
        recipe_title: l.recipeTitle,
        cooked_at: l.cookedAt,
        used_ingredients: l.usedIngredients,
      })),
      { onConflict: 'user_id,id' }
    );
    if (error) throw error;
  }
}

export async function upsertSavedRecipeInSupabase(userId: string, recipe: Recipe): Promise<void> {
  const client = getSupabaseClient();
  if (!client) return;
  const { error } = await client.from('saved_recipes').upsert(
    {
      user_id: userId,
      recipe_id: recipe.id,
      recipe_data: recipe,
    },
    { onConflict: 'user_id,recipe_id' }
  );
  if (error) throw error;
}

export async function deleteSavedRecipeInSupabase(
  userId: string,
  recipeId: string
): Promise<void> {
  const client = getSupabaseClient();
  if (!client) return;
  const { error } = await client
    .from('saved_recipes')
    .delete()
    .eq('user_id', userId)
    .eq('recipe_id', recipeId);
  if (error) throw error;
}

export async function insertCookingLogInSupabase(
  userId: string,
  entry: CookingLogEntry
): Promise<void> {
  const client = getSupabaseClient();
  if (!client) return;
  const { error } = await client.from('cooking_logs').upsert(
    {
      user_id: userId,
      id: entry.id,
      recipe_id: entry.recipeId,
      recipe_title: entry.recipeTitle,
      cooked_at: entry.cookedAt,
      used_ingredients: entry.usedIngredients,
    },
    { onConflict: 'user_id,id' }
  );
  if (error) throw error;
}

export async function clearCookingLogsInSupabase(userId: string): Promise<void> {
  const client = getSupabaseClient();
  if (!client) return;
  const { error } = await client.from('cooking_logs').delete().eq('user_id', userId);
  if (error) throw error;
}
