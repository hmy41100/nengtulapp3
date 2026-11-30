import { useEffect, useMemo, useRef, useState } from 'react';
import {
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
import { RecipeChefView } from './components/RecipeChefView';
import { SavedAndHistoryView } from './components/SavedAndHistoryView';
import { createInitialSampleIngredients } from './data/presets';
import { useLocalStorage } from './hooks/useLocalStorage';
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

type ActiveTab = 'fridge' | 'recipes' | 'saved';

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
  repoName: 'nengtul-app',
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

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingIngredient, setEditingIngredient] = useState<Ingredient | null>(null);
  const [isGitHubModalOpen, setIsGitHubModalOpen] = useState(false);
  const [isAIModalOpen, setIsAIModalOpen] = useState(false);
  const [preselectedRecipeIngredientId, setPreselectedRecipeIngredientId] = useState<string | null>(
    null
  );
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (message: string) => {
    setToast(message);
  };

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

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

  // Debounced auto-sync when enabled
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
      setIngredients((prev) =>
        prev.map((item) =>
          item.id === existingId
            ? {
                ...item,
                ...data,
                updatedAt: now,
              }
            : item
        )
      );
      showToast(`'${data.name}' 정보가 수정되었습니다.`);
    } else {
      const newItem: Ingredient = {
        ...data,
        id: `ing-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        createdAt: now,
        updatedAt: now,
      };
      setIngredients((prev) => [newItem, ...prev]);
      showToast(`'${data.name}'을(를) 냉장고에 등록했습니다.`);
    }
  };

  const handleDeleteIngredient = (id: string) => {
    const target = ingredients.find((i) => i.id === id);
    setIngredients((prev) => prev.filter((item) => item.id !== id));
    if (target) {
      showToast(`'${target.name}'을(를) 목록에서 정리했습니다.`);
    }
  };

  const handleAdjustQuantity = (id: string, delta: number) => {
    const now = new Date().toISOString();
    setIngredients((prev) =>
      prev
        .map((item) => {
          if (item.id !== id) return item;
          const nextQty = Math.round((item.quantity + delta) * 10) / 10;
          return { ...item, quantity: nextQty, updatedAt: now };
        })
        .filter((item) => item.quantity > 0)
    );
  };

  const handleCookWithIngredient = (id: string) => {
    setPreselectedRecipeIngredientId(id);
    setActiveTab('recipes');
  };

  const handleToggleSaveRecipe = (recipe: Recipe) => {
    setSavedRecipes((prev) => {
      const exists = prev.some((r) => r.id === recipe.id);
      if (exists) {
        showToast(`'${recipe.title}' 저장을 해제했습니다.`);
        return prev.filter((r) => r.id !== recipe.id);
      }
      showToast(`'${recipe.title}'을(를) 저장했습니다.`);
      return [recipe, ...prev];
    });
  };

  const handleCompleteCooking = (recipe: Recipe, consumedIngredientIds: string[]) => {
    const usedNames: string[] = [];
    const now = new Date().toISOString();

    if (consumedIngredientIds.length > 0) {
      setIngredients((prev) =>
        prev
          .map((item) => {
            if (!consumedIngredientIds.includes(item.id)) return item;
            usedNames.push(item.name);
            const deductStep = item.unit === 'g' || item.unit === 'ml' ? 100 : 1;
            const nextQty = Math.round((item.quantity - deductStep) * 10) / 10;
            return { ...item, quantity: nextQty, updatedAt: now };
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
    showToast(`🍳 '${recipe.title}' 요리 완료! 냉장고 재고가 업데이트되었습니다.`);
  };

  const handleApplyImportedData = (payload: NengtulSyncPayload) => {
    if (Array.isArray(payload.ingredients)) setIngredients(payload.ingredients);
    if (Array.isArray(payload.savedRecipes)) setSavedRecipes(payload.savedRecipes);
    if (Array.isArray(payload.cookingLogs)) setCookingLogs(payload.cookingLogs);
    showToast('GitHub/백업 데이터를 성공적으로 반영했습니다!');
  };

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-slate-900">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          {/* Logo */}
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-xl text-white shadow-sm">
              🧊
            </div>
            <div>
              <h1 className="text-lg font-extrabold tracking-tight text-slate-900">냉털앱</h1>
              <p className="text-[11px] font-medium text-slate-500">
                스마트 냉장고 & AI 맞춤 레시피
              </p>
            </div>
          </div>

          {/* Primary Tabs */}
          <nav className="order-3 flex w-full items-center gap-1 rounded-2xl bg-slate-100 p-1 sm:order-2 sm:w-auto">
            <button
              type="button"
              onClick={() => setActiveTab('fridge')}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition sm:flex-initial ${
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
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition sm:flex-initial ${
                activeTab === 'recipes'
                  ? 'bg-white text-emerald-700 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ChefHat className="h-4 w-4" />
              AI 레시피 추천
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('saved')}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition sm:flex-initial ${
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
              title="AI 엔진 설정"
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
            onLoadSamples={() => {
              setIngredients(createInitialSampleIngredients());
              showToast('예시 식재료 8종을 채워넣었습니다.');
            }}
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

        {activeTab === 'saved' && (
          <SavedAndHistoryView
            savedRecipes={savedRecipes}
            cookingLogs={cookingLogs}
            onRemoveSaved={(id) => setSavedRecipes((prev) => prev.filter((r) => r.id !== id))}
            onClearLogs={() => setCookingLogs([])}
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
        onUpdate={setAISettings}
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
