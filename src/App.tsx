import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Bookmark,
  ChefHat,
  Github,
  Plus,
  Refrigerator,
  Settings2,
} from 'lucide-react';
import { AISettingsModal } from './components/AISettingsModal';
import { FridgeView } from './components/FridgeView';
import { GitHubSyncModal } from './components/GitHubSyncModal';
import { IngredientFormModal } from './components/IngredientFormModal';
import { NutritionView } from './components/NutritionView';
import { RecipeChefView } from './components/RecipeChefView';
import { SavedAndHistoryView } from './components/SavedAndHistoryView';
import { createInitialSampleIngredients } from './data/presets';
import { useLocalStorage } from './hooks/useLocalStorage';
import { ensureAnonymousSession, getSupabaseClient } from './lib/supabase';
import {
  clearCookingLogsInSupabase,
  deleteIngredientInSupabase,
  deleteSavedRecipeInSupabase,
  insertCookingLogInSupabase,
  loadUserDataFromSupabase,
  replaceAllUserDataInSupabase,
  upsertIngredientInSupabase,
  upsertIngredientsBulkInSupabase,
  upsertSavedRecipeInSupabase,
} from './services/supabaseStorage';
import {
  AISettings,
  CookingLogEntry,
  GitHubConfig,
  Ingredient,
  NengtulSyncPayload,
  Recipe,
} from './types';
import { pushToGitHubGist, pushToGitHubRepo } from './utils/githubSync';
import { getLocalRecommendations } from './utils/recipeEngine';

type ActiveTab = 'fridge' | 'recipes' | 'nutrition' | 'saved';

const DEFAULT_AI_SETTINGS: AISettings = {
  provider: 'local',
  apiKey: '',
  model: 'local-smart-v1',
};

const DEFAULT_GITHUB_CONFIG: GitHubConfig = {
  token: '',
  mode: 'gist',
  gistId: '',
  repoOwner: '',
  repoName: 'nengtulapp3',
  repoBranch: 'main',
  repoPath: 'data/nengtul-data.json',
  autoSync: false,
  lastSyncedAt: null,
  connectedUser: null,
};

export function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('fridge');

  const [ingredients, setIngredients] = useLocalStorage<Ingredient[]>(
    'nengtul.ingredients.v1',
    createInitialSampleIngredients
  );
  const [savedRecipes, setSavedRecipes] = useLocalStorage<Recipe[]>('nengtul.savedRecipes.v1', []);
  const [cookingLogs, setCookingLogs] = useLocalStorage<CookingLogEntry[]>(
    'nengtul.cookingLogs.v1',
    []
  );
  const [aiSettings, setAISettings] = useLocalStorage<AISettings>(
    'nengtul.aiSettings.v1',
    DEFAULT_AI_SETTINGS
  );
  const [githubConfig, setGithubConfig] = useLocalStorage<GitHubConfig>(
    'nengtul.githubConfig.v1',
    DEFAULT_GITHUB_CONFIG
  );

  // Silent background Supabase Anonymous Auth state (no login/signup/logout UI)
  const [supabaseUserId, setSupabaseUserId] = useState<string | null>(null);
  const [supabaseStatus, setSupabaseStatus] = useState<'connected' | 'unconfigured' | 'error'>(
    'unconfigured'
  );
  const [supabaseError, setSupabaseError] = useState<string | null>(null);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingIngredient, setEditingIngredient] = useState<Ingredient | null>(null);
  const [isGitHubModalOpen, setIsGitHubModalOpen] = useState(false);
  const [isAIModalOpen, setIsAIModalOpen] = useState(false);
  const [preselectedRecipeIngredientId, setPreselectedRecipeIngredientId] = useState<string | null>(
    null
  );
  const [nutritionQuery, setNutritionQuery] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const ingredientsRef = useRef(ingredients);
  ingredientsRef.current = ingredients;
  const savedRecipesRef = useRef(savedRecipes);
  savedRecipesRef.current = savedRecipes;
  const cookingLogsRef = useRef(cookingLogs);
  cookingLogsRef.current = cookingLogs;

  const showToast = (message: string) => {
    setToast(message);
  };

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Background Supabase Anonymous Auth & Data Hydration
  const initSupabase = useCallback(async () => {
    const client = getSupabaseClient();
    if (!client) {
      setSupabaseStatus('unconfigured');
      setSupabaseUserId(null);
      setSupabaseError(null);
      return;
    }

    try {
      const auth = await ensureAnonymousSession();
      setSupabaseUserId(auth.userId);
      setSupabaseStatus('connected');
      setSupabaseError(null);

      const remote = await loadUserDataFromSupabase(auth.userId);
      const hasRemoteData =
        remote.ingredients.length > 0 ||
        remote.savedRecipes.length > 0 ||
        remote.cookingLogs.length > 0;

      const seededKey = `nengtul.supabase.seeded.${auth.userId}`;
      const alreadySeeded = window.localStorage.getItem(seededKey) === '1';

      if (hasRemoteData || alreadySeeded) {
        setIngredients(remote.ingredients);
        setSavedRecipes(remote.savedRecipes);
        setCookingLogs(remote.cookingLogs);
        window.localStorage.setItem(seededKey, '1');
      } else {
        // First-time anonymous user: persist current/initial items to their isolated RLS rows
        const seedIngredients = ingredientsRef.current;
        if (seedIngredients.length > 0) {
          await upsertIngredientsBulkInSupabase(auth.userId, seedIngredients);
        }
        window.localStorage.setItem(seededKey, '1');
      }
    } catch (err) {
      setSupabaseStatus('error');
      setSupabaseError(err instanceof Error ? err.message : 'Supabase 익명 인증 연결 실패');
    }
  }, [setCookingLogs, setIngredients, setSavedRecipes]);

  useEffect(() => {
    void initSupabase();

    const client = getSupabaseClient();
    if (!client) return;
    const { data: subscription } = client.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        setSupabaseUserId(session.user.id);
        setSupabaseStatus('connected');
      }
    });

    return () => {
      subscription.subscription.unsubscribe();
    };
  }, [initSupabase]);

  const syncPayload: NengtulSyncPayload = useMemo(
    () => ({
      version: 1,
      exportedAt: new Date().toISOString(),
      ingredients,
      savedRecipes,
      cookingLogs,
    }),
    [ingredients, savedRecipes, cookingLogs]
  );

  // Debounced GitHub auto-sync when enabled
  const firstRenderRef = useRef(true);
  useEffect(() => {
    if (firstRenderRef.current) {
      firstRenderRef.current = false;
      return;
    }
    if (!githubConfig.autoSync || !githubConfig.token || !githubConfig.connectedUser) {
      return;
    }

    const timer = window.setTimeout(async () => {
      try {
        const now = new Date().toISOString();
        if (githubConfig.mode === 'gist') {
          const newId = await pushToGitHubGist(githubConfig.token, githubConfig.gistId, syncPayload);
          setGithubConfig((prev) => ({ ...prev, gistId: newId, lastSyncedAt: now }));
        } else {
          await pushToGitHubRepo(githubConfig, syncPayload);
          setGithubConfig((prev) => ({ ...prev, lastSyncedAt: now }));
        }
      } catch {
        // Silent fail on background auto-sync; manual push reports explicit error
      }
    }, 3500);

    return () => window.clearTimeout(timer);
  }, [ingredients, savedRecipes, cookingLogs]);

  const recommendedCount = useMemo(() => {
    const recs = getLocalRecommendations(ingredients, {
      focus: 'expiring',
      cuisine: '전체',
      maxCookTime: null,
    });
    return recs.filter((r) => r.matchScore >= 30 || r.matchedIngredients.length >= 2).length;
  }, [ingredients]);

  const handleSaveIngredient = (
    data: Omit<Ingredient, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => {
    const now = new Date().toISOString();
    if (existingId) {
      let updatedItem: Ingredient | null = null;
      setIngredients((prev) =>
        prev.map((item) => {
          if (item.id !== existingId) return item;
          updatedItem = { ...item, ...data, updatedAt: now };
          return updatedItem;
        })
      );
      if (supabaseUserId && updatedItem) {
        void upsertIngredientInSupabase(supabaseUserId, updatedItem).catch(() => {});
      }
      showToast(`'${data.name}' 정보가 수정되었습니다.`);
    } else {
      const uniqueId =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? `ing-${crypto.randomUUID()}`
          : `ing-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const newItem: Ingredient = {
        ...data,
        id: uniqueId,
        createdAt: now,
        updatedAt: now,
      };
      setIngredients((prev) => [newItem, ...prev]);
      if (supabaseUserId) {
        void upsertIngredientInSupabase(supabaseUserId, newItem).catch(() => {});
      }
      showToast(`'${data.name}'을(를) 냉장고에 등록했습니다.`);
    }
  };

  const handleDeleteIngredient = (id: string) => {
    const target = ingredients.find((i) => i.id === id);
    setIngredients((prev) => prev.filter((item) => item.id !== id));
    if (supabaseUserId) {
      void deleteIngredientInSupabase(supabaseUserId, id).catch(() => {});
    }
    if (target) {
      showToast(`'${target.name}'을(를) 목록에서 정리했습니다.`);
    }
  };

  const handleAdjustQuantity = (id: string, delta: number) => {
    const now = new Date().toISOString();
    let changedItem: Ingredient | null = null;
    let deleted = false;

    setIngredients((prev) =>
      prev
        .map((item) => {
          if (item.id !== id) return item;
          const nextQty = Math.round((item.quantity + delta) * 10) / 10;
          if (nextQty <= 0) {
            deleted = true;
          }
          changedItem = { ...item, quantity: nextQty, updatedAt: now };
          return changedItem;
        })
        .filter((item) => item.quantity > 0)
    );

    if (supabaseUserId && changedItem) {
      if (deleted) {
        void deleteIngredientInSupabase(supabaseUserId, id).catch(() => {});
      } else {
        void upsertIngredientInSupabase(supabaseUserId, changedItem).catch(() => {});
      }
    }
  };

  const handleCookWithIngredient = (id: string) => {
    setPreselectedRecipeIngredientId(id);
    setActiveTab('recipes');
  };

  const handleCheckNutrition = (name: string) => {
    setNutritionQuery(name);
    setActiveTab('nutrition');
  };

  const handleToggleSaveRecipe = (recipe: Recipe) => {
    const exists = savedRecipes.some((r) => r.id === recipe.id);
    if (exists) {
      setSavedRecipes((prev) => prev.filter((r) => r.id !== recipe.id));
      if (supabaseUserId) {
        void deleteSavedRecipeInSupabase(supabaseUserId, recipe.id).catch(() => {});
      }
      showToast(`'${recipe.title}' 저장을 해제했습니다.`);
    } else {
      setSavedRecipes((prev) => [recipe, ...prev]);
      if (supabaseUserId) {
        void upsertSavedRecipeInSupabase(supabaseUserId, recipe).catch(() => {});
      }
      showToast(`'${recipe.title}'을(를) 저장했습니다.`);
    }
  };

  const handleCompleteCooking = (recipe: Recipe, consumedIngredientIds: string[]) => {
    const usedNames: string[] = [];
    const now = new Date().toISOString();
    const toUpsert: Ingredient[] = [];
    const toDeleteIds: string[] = [];

    if (consumedIngredientIds.length > 0) {
      setIngredients((prev) =>
        prev
          .map((item) => {
            if (!consumedIngredientIds.includes(item.id)) return item;
            usedNames.push(item.name);
            const deductStep = item.unit === 'g' || item.unit === 'ml' ? 100 : 1;
            const nextQty = Math.round((item.quantity - deductStep) * 10) / 10;
            const updated = { ...item, quantity: nextQty, updatedAt: now };
            if (nextQty <= 0) {
              toDeleteIds.push(item.id);
            } else {
              toUpsert.push(updated);
            }
            return updated;
          })
          .filter((item) => item.quantity > 0)
      );
    }

    const logEntry: CookingLogEntry = {
      id: `log-${Date.now()}`,
      recipeId: recipe.id,
      recipeTitle: recipe.title,
      cookedAt: now,
      usedIngredients: usedNames,
    };
    setCookingLogs((prev) => [logEntry, ...prev]);

    if (supabaseUserId) {
      if (toUpsert.length > 0) {
        void upsertIngredientsBulkInSupabase(supabaseUserId, toUpsert).catch(() => {});
      }
      for (const delId of toDeleteIds) {
        void deleteIngredientInSupabase(supabaseUserId, delId).catch(() => {});
      }
      void insertCookingLogInSupabase(supabaseUserId, logEntry).catch(() => {});
    }

    showToast(`🍳 '${recipe.title}' 요리 완료! 냉장고 재고가 업데이트되었습니다.`);
  };

  const handleApplyImportedData = (payload: NengtulSyncPayload) => {
    const nextIngredients = Array.isArray(payload.ingredients)
      ? payload.ingredients
      : ingredientsRef.current;
    const nextRecipes = Array.isArray(payload.savedRecipes)
      ? payload.savedRecipes
      : savedRecipesRef.current;
    const nextLogs = Array.isArray(payload.cookingLogs)
      ? payload.cookingLogs
      : cookingLogsRef.current;

    setIngredients(nextIngredients);
    setSavedRecipes(nextRecipes);
    setCookingLogs(nextLogs);

    if (supabaseUserId) {
      void replaceAllUserDataInSupabase(
        supabaseUserId,
        nextIngredients,
        nextRecipes,
        nextLogs
      ).catch(() => {});
    }
    showToast('데이터를 성공적으로 반영했습니다!');
  };

  const handleLoadSamples = () => {
    const samples = createInitialSampleIngredients();
    setIngredients(samples);
    if (supabaseUserId) {
      void upsertIngredientsBulkInSupabase(supabaseUserId, samples).catch(() => {});
    }
    showToast('예시 식재료 8종을 채워넣었습니다.');
  };

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-slate-900">
      {/* Top Navigation — enters straight into main app without login/signup screen */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          {/* Logo */}
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-xl text-white shadow-sm">
              🧊
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h1 className="text-lg font-extrabold tracking-tight text-slate-900">냉털앱</h1>
                {supabaseStatus === 'connected' && (
                  <span
                    className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700"
                    title={`익명 세션 자동 동기화 중 (${supabaseUserId ?? ''})`}
                  >
                    자동저장
                  </span>
                )}
              </div>
              <p className="text-[11px] font-medium text-slate-500">
                스마트 냉장고 & AI 맞춤 레시피
              </p>
            </div>
          </div>

          {/* Primary Tabs */}
          <nav className="order-3 flex w-full items-center gap-1 overflow-x-auto rounded-2xl bg-slate-100 p-1 sm:order-2 sm:w-auto">
            <button
              type="button"
              onClick={() => setActiveTab('fridge')}
              className={`flex flex-1 shrink-0 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition sm:flex-initial ${
                activeTab === 'fridge'
                  ? 'bg-white text-emerald-700 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Refrigerator className="h-4 w-4" />
              내 냉장고 ({ingredients.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('recipes')}
              className={`flex flex-1 shrink-0 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition sm:flex-initial ${
                activeTab === 'recipes'
                  ? 'bg-white text-emerald-700 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ChefHat className="h-4 w-4" />
              AI 레시피
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('nutrition')}
              className={`flex flex-1 shrink-0 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition sm:flex-initial ${
                activeTab === 'nutrition'
                  ? 'bg-white text-emerald-700 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Activity className="h-4 w-4" />
              영양성분
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('saved')}
              className={`flex flex-1 shrink-0 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition sm:flex-initial ${
                activeTab === 'saved'
                  ? 'bg-white text-emerald-700 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Bookmark className="h-4 w-4" />
              저장·기록 ({savedRecipes.length})
            </button>
          </nav>

          {/* Utility Buttons */}
          <div className="order-2 flex items-center gap-2 sm:order-3">
            <button
              type="button"
              onClick={() => setIsGitHubModalOpen(true)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                githubConfig.connectedUser
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
              title="GitHub 연동 및 백업"
            >
              <Github className="h-4 w-4" />
              <span className="hidden md:inline">
                {githubConfig.connectedUser ? `@${githubConfig.connectedUser.login}` : 'GitHub 연동'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setIsAIModalOpen(true)}
              className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
              title="AI 및 클라우드 저장소 설정"
            >
              <Settings2 className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                setEditingIngredient(null);
                setIsFormOpen(true);
              }}
              className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700"
            >
              <Plus className="h-4 w-4" />
              재료 등록
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-4 py-6">
        {activeTab === 'fridge' && (
          <FridgeView
            ingredients={ingredients}
            recommendedCount={recommendedCount}
            onAddClick={() => {
              setEditingIngredient(null);
              setIsFormOpen(true);
            }}
            onEditClick={(item) => {
              setEditingIngredient(item);
              setIsFormOpen(true);
            }}
            onDelete={handleDeleteIngredient}
            onAdjustQuantity={handleAdjustQuantity}
            onCookWithIngredient={handleCookWithIngredient}
            onCheckNutrition={handleCheckNutrition}
            onLoadSamples={handleLoadSamples}
            onGoToRecipes={() => setActiveTab('recipes')}
          />
        )}

        {activeTab === 'recipes' && (
          <RecipeChefView
            ingredients={ingredients}
            aiSettings={aiSettings}
            savedRecipes={savedRecipes}
            preselectedIngredientId={preselectedRecipeIngredientId}
            onClearPreselected={() => setPreselectedRecipeIngredientId(null)}
            onToggleSaveRecipe={handleToggleSaveRecipe}
            onCompleteCooking={handleCompleteCooking}
            onOpenAISettings={() => setIsAIModalOpen(true)}
            onAddIngredientClick={() => {
              setEditingIngredient(null);
              setIsFormOpen(true);
            }}
          />
        )}

        {activeTab === 'nutrition' && (
          <NutritionView
            ingredients={ingredients}
            initialQuery={nutritionQuery}
            onClearInitialQuery={() => setNutritionQuery(null)}
          />
        )}

        {activeTab === 'saved' && (
          <SavedAndHistoryView
            savedRecipes={savedRecipes}
            cookingLogs={cookingLogs}
            onRemoveSaved={(id) => {
              setSavedRecipes((prev) => prev.filter((r) => r.id !== id));
              if (supabaseUserId) {
                void deleteSavedRecipeInSupabase(supabaseUserId, id).catch(() => {});
              }
            }}
            onClearLogs={() => {
              setCookingLogs([]);
              if (supabaseUserId) {
                void clearCookingLogsInSupabase(supabaseUserId).catch(() => {});
              }
            }}
            onGoToRecipes={() => setActiveTab('recipes')}
          />
        )}
      </main>

      {/* Modals */}
      <IngredientFormModal
        isOpen={isFormOpen}
        editingIngredient={editingIngredient}
        onClose={() => {
          setIsFormOpen(false);
          setEditingIngredient(null);
        }}
        onSave={handleSaveIngredient}
      />

      <GitHubSyncModal
        isOpen={isGitHubModalOpen}
        config={githubConfig}
        currentPayload={syncPayload}
        onUpdateConfig={setGithubConfig}
        onApplyImportedData={handleApplyImportedData}
        onClose={() => setIsGitHubModalOpen(false)}
      />

      <AISettingsModal
        isOpen={isAIModalOpen}
        settings={aiSettings}
        supabaseUserId={supabaseUserId}
        supabaseStatus={supabaseStatus}
        supabaseError={supabaseError}
        onUpdate={setAISettings}
        onReconnectSupabase={() => void initSupabase()}
        onClose={() => setIsAIModalOpen(false)}
      />

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-2xl bg-slate-900 px-5 py-3 text-xs font-semibold text-white shadow-xl">
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
