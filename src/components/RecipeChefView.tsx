import React, { useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  CheckCircle2,
  ChefHat,
  Clock,
  Flame,
  Loader2,
  Settings2,
  Sparkles,
  Utensils,
  X,
} from 'lucide-react';
import { CATEGORY_META } from '../data/presets';
import { AISettings, CuisineStyle, Ingredient, Recipe, ScoredRecipe } from '../types';
import { formatDDayLabel, getDaysUntilExpiry } from '../utils/date';
import {
  generateLiveAIRecipes,
  getLocalRecommendations,
  RecommendationFocus,
} from '../utils/recipeEngine';

interface RecipeChefViewProps {
  ingredients: Ingredient[];
  aiSettings: AISettings;
  savedRecipes: Recipe[];
  preselectedIngredientId: string | null;
  onClearPreselected: () => void;
  onToggleSaveRecipe: (recipe: Recipe) => void;
  onCompleteCooking: (recipe: Recipe, consumedIngredientIds: string[]) => void;
  onOpenAISettings: () => void;
  onAddIngredientClick: () => void;
}

const CUISINE_OPTIONS: CuisineStyle[] = [
  '전체',
  '한식',
  '간편·자취',
  '양식',
  '중식',
  '일식',
  '다이어트',
];

export const RecipeChefView: React.FC<RecipeChefViewProps> = ({
  ingredients,
  aiSettings,
  savedRecipes,
  preselectedIngredientId,
  onClearPreselected,
  onToggleSaveRecipe,
  onCompleteCooking,
  onOpenAISettings,
  onAddIngredientClick,
}) => {
  const [focus, setFocus] = useState<RecommendationFocus>('expiring');
  const [cuisine, setCuisine] = useState<CuisineStyle>('전체');
  const [maxCookTime, setMaxCookTime] = useState<number | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [userNote, setUserNote] = useState<string>('');

  const [liveResults, setLiveResults] = useState<ScoredRecipe[] | null>(null);
  const [isLoadingAI, setIsLoadingAI] = useState<boolean>(false);
  const [aiError, setAiError] = useState<string>('');

  const [activeRecipe, setActiveRecipe] = useState<ScoredRecipe | null>(null);
  const [checkedToConsume, setCheckedToConsume] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (preselectedIngredientId) {
      setFocus('selected');
      setSelectedIds((prev) =>
        prev.includes(preselectedIngredientId) ? prev : [...prev, preselectedIngredientId]
      );
      onClearPreselected();
    }
  }, [preselectedIngredientId, onClearPreselected]);

  const localResults = useMemo(() => {
    return getLocalRecommendations(ingredients, {
      focus,
      cuisine,
      maxCookTime,
      selectedIngredientIds: selectedIds,
      userNote,
    });
  }, [ingredients, focus, cuisine, maxCookTime, selectedIds, userNote]);

  const displayedRecipes = liveResults ?? localResults;
  const isLiveMode = aiSettings.provider !== 'local' && Boolean(aiSettings.apiKey.trim());

  const toggleSelectIngredient = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleGenerateClick = async () => {
    setAiError('');
    if (!isLiveMode) {
      // Refresh local recommendations (clear any previous live results)
      setLiveResults(null);
      return;
    }

    setIsLoadingAI(true);
    try {
      const results = await generateLiveAIRecipes(
        ingredients,
        {
          focus,
          cuisine,
          maxCookTime,
          selectedIngredientIds: selectedIds,
          userNote,
        },
        aiSettings
      );
      setLiveResults(results);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'AI 레시피 생성 중 오류가 발생했습니다.');
    } finally {
      setIsLoadingAI(false);
    }
  };

  const openRecipeModal = (scored: ScoredRecipe) => {
    setActiveRecipe(scored);
    const initialChecked: Record<string, boolean> = {};
    for (const m of scored.matchedIngredients) {
      initialChecked[m.fridgeIngredient.id] = true;
    }
    setCheckedToConsume(initialChecked);
  };

  const isSaved = (recipeId: string) => savedRecipes.some((r) => r.id === recipeId);

  const handleFinishCook = () => {
    if (!activeRecipe) return;
    const idsToDeduct = Object.entries(checkedToConsume)
      .filter(([, checked]) => checked)
      .map(([id]) => id);
    onCompleteCooking(activeRecipe.recipe, idsToDeduct);
    setActiveRecipe(null);
  };

  return (
    <div className="space-y-6">
      {/* AI Chef Header & Controls */}
      <div className="rounded-3xl border border-emerald-200/80 bg-white p-5 shadow-xs">
        <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                <Sparkles className="h-3.5 w-3.5" />
                {isLiveMode
                  ? `${aiSettings.provider === 'gemini' ? 'Gemini' : 'OpenAI'} 실시간 AI 연결됨`
                  : '스마트 로컬 AI 엔진 활성'}
              </span>
            </div>
            <h2 className="mt-1.5 text-xl font-extrabold text-slate-900">
              내 냉장고 맞춤 AI 레시피 추천
            </h2>
            <p className="text-sm text-slate-500">
              보유 중인 {ingredients.length}개 식재료와 유통기한 D-Day를 분석해 최적의 요리를 제안합니다.
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenAISettings}
            className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-100"
          >
            <Settings2 className="h-4 w-4 text-slate-500" />
            AI 엔진 설정 {isLiveMode ? '(API 연결됨)' : '(무료 로컬 모드)'}
          </button>
        </div>

        {/* Recommendation Focus Tabs */}
        <div className="mt-4 space-y-4">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <button
              type="button"
              onClick={() => setFocus('expiring')}
              className={`flex items-center gap-2.5 rounded-2xl border p-3 text-left transition ${
                focus === 'expiring'
                  ? 'border-orange-400 bg-orange-50/70 ring-1 ring-orange-300'
                  : 'border-slate-200 bg-white hover:bg-slate-50'
              }`}
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-100 text-lg">
                🔥
              </span>
              <div>
                <div className="text-sm font-bold text-slate-900">임박 재료 우선 털기</div>
                <div className="text-xs text-slate-500">D-3 이하 식재료 우선 소진</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setFocus('best_match')}
              className={`flex items-center gap-2.5 rounded-2xl border p-3 text-left transition ${
                focus === 'best_match'
                  ? 'border-emerald-500 bg-emerald-50/70 ring-1 ring-emerald-400'
                  : 'border-slate-200 bg-white hover:bg-slate-50'
              }`}
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 text-lg">
                🎯
              </span>
              <div>
                <div className="text-sm font-bold text-slate-900">최고 일치율 추천</div>
                <div className="text-xs text-slate-500">추가 장보기 없이 바로 요리</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setFocus('selected')}
              className={`flex items-center gap-2.5 rounded-2xl border p-3 text-left transition ${
                focus === 'selected'
                  ? 'border-indigo-500 bg-indigo-50/70 ring-1 ring-indigo-400'
                  : 'border-slate-200 bg-white hover:bg-slate-50'
              }`}
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-100 text-lg">
                🎨
              </span>
              <div>
                <div className="text-sm font-bold text-slate-900">원하는 재료 직접 조합</div>
                <div className="text-xs text-slate-500">사용할 재료를 직접 고르기</div>
              </div>
            </button>
          </div>

          {/* Ingredient Picker when focus === 'selected' */}
          {focus === 'selected' && (
            <div className="rounded-2xl border border-indigo-100 bg-indigo-50/50 p-3.5">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-bold text-indigo-900">
                  요리에 꼭 넣고 싶은 재료를 선택하세요 ({selectedIds.length}개 선택됨)
                </span>
                {selectedIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedIds([])}
                    className="text-xs font-semibold text-indigo-600 hover:underline"
                  >
                    선택 초기화
                  </button>
                )}
              </div>
              {ingredients.length === 0 ? (
                <div className="text-xs text-slate-500">
                  등록된 식재료가 없습니다.{' '}
                  <button
                    type="button"
                    onClick={onAddIngredientClick}
                    className="font-bold text-emerald-700 underline"
                  >
                    먼저 재료를 등록해 주세요.
                  </button>
                </div>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {ingredients.map((item) => {
                    const selected = selectedIds.includes(item.id);
                    const days = getDaysUntilExpiry(item.expiryDate);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => toggleSelectIngredient(item.id)}
                        className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold transition ${
                          selected
                            ? 'border-indigo-600 bg-indigo-600 text-white'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300'
                        }`}
                      >
                        <span>{CATEGORY_META[item.category].emoji}</span>
                        <span>{item.name}</span>
                        {days !== null && days <= 3 && (
                          <span
                            className={`rounded-full px-1.5 text-[10px] ${
                              selected ? 'bg-white/20 text-white' : 'bg-orange-100 text-orange-700'
                            }`}
                          >
                            {formatDDayLabel(days)}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Cuisine + Cook time + Free prompt */}
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-1.5">
              {CUISINE_OPTIONS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCuisine(c)}
                  className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                    cuisine === c
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={maxCookTime ?? ''}
                onChange={(e) => setMaxCookTime(e.target.value ? Number(e.target.value) : null)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 outline-none focus:border-emerald-500"
              >
                <option value="">조리시간 무관</option>
                <option value="10">10분 이내 초간단</option>
                <option value="15">15분 이내</option>
                <option value="20">20분 이내</option>
              </select>

              <input
                type="text"
                value={userNote}
                onChange={(e) => setUserNote(e.target.value)}
                placeholder="요청사항 (예: 매콤하게, 아이 반찬, 국물)"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-emerald-500 focus:bg-white sm:w-56"
              />

              <button
                type="button"
                onClick={handleGenerateClick}
                disabled={isLoadingAI}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-60"
              >
                {isLoadingAI ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    AI 셰프가 고민 중...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    {isLiveMode ? '실시간 AI 레시피 생성' : '추천 새로고침'}
                  </>
                )}
              </button>
            </div>
          </div>

          {aiError && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
              <span>⚠️ {aiError}</span>
              <button
                type="button"
                onClick={() => {
                  setAiError('');
                  setLiveResults(null);
                }}
                className="font-bold underline"
              >
                스마트 로컬 AI 결과 보기
              </button>
            </div>
          )}

          {liveResults && (
            <div className="flex items-center justify-between rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-900">
              <span>✨ 실시간 AI가 현재 냉장고 재료에 맞춰 생성한 레시피입니다.</span>
              <button
                type="button"
                onClick={() => setLiveResults(null)}
                className="font-bold text-emerald-700 hover:underline"
              >
                기본 큐레이션 레시피도 보기
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Recipe Cards Grid */}
      {displayedRecipes.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
          <p className="text-base font-bold text-slate-800">조건에 맞는 레시피를 찾지 못했어요.</p>
          <p className="mt-1 text-sm text-slate-500">
            요리 스타일이나 조리 시간 필터를 '전체'로 변경해 보세요.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {displayedRecipes.map((scored) => {
            const { recipe, matchScore, matchedIngredients, missingIngredients, expiringRescuedCount } =
              scored;
            const saved = isSaved(recipe.id);

            return (
              <div
                key={recipe.id}
                className="flex flex-col justify-between rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xs transition hover:border-emerald-300 hover:shadow-md"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700">
                        {recipe.cuisine}
                      </span>
                      {recipe.isAiGenerated && (
                        <span className="inline-flex items-center gap-0.5 rounded-lg bg-indigo-50 px-2 py-0.5 text-[11px] font-bold text-indigo-700">
                          <Sparkles className="h-3 w-3" /> AI 맞춤조합
                        </span>
                      )}
                      {expiringRescuedCount > 0 && (
                        <span className="inline-flex items-center gap-0.5 rounded-lg bg-orange-50 px-2 py-0.5 text-[11px] font-bold text-orange-700">
                          <Flame className="h-3 w-3" /> 임박 {expiringRescuedCount}종 소진
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => onToggleSaveRecipe(recipe)}
                      className={`rounded-full p-1.5 transition ${
                        saved
                          ? 'bg-amber-50 text-amber-500'
                          : 'text-slate-400 hover:bg-slate-100 hover:text-slate-600'
                      }`}
                      title={saved ? '저장 취소' : '레시피 저장'}
                    >
                      <Bookmark className={`h-4 w-4 ${saved ? 'fill-current' : ''}`} />
                    </button>
                  </div>

                  <h3 className="mt-2.5 text-lg font-extrabold text-slate-900">{recipe.title}</h3>
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-500">
                    {recipe.description}
                  </p>

                  {/* Match Progress */}
                  <div className="mt-3.5">
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-600">냉장고 재료 일치율</span>
                      <span className="font-extrabold text-emerald-700">{matchScore}%</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full transition-all ${
                          matchScore >= 75
                            ? 'bg-emerald-500'
                            : matchScore >= 45
                              ? 'bg-amber-400'
                              : 'bg-slate-300'
                        }`}
                        style={{ width: `${matchScore}%` }}
                      />
                    </div>
                  </div>

                  {/* Ingredient Pills */}
                  <div className="mt-3.5 space-y-1.5">
                    <div className="flex flex-wrap gap-1">
                      {matchedIngredients.map((m) => (
                        <span
                          key={`${recipe.id}-${m.recipeItem.name}`}
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                            m.daysLeft !== null && m.daysLeft <= 3
                              ? 'bg-orange-100 text-orange-800'
                              : 'bg-emerald-50 text-emerald-800'
                          }`}
                        >
                          ✓ {m.fridgeIngredient.name}
                        </span>
                      ))}
                      {missingIngredients.map((m) => (
                        <span
                          key={`${recipe.id}-miss-${m.name}`}
                          className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] text-slate-500"
                        >
                          + {m.name}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                  <div className="flex items-center gap-3 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" /> {recipe.cookTimeMinutes}분
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Utensils className="h-3.5 w-3.5" /> {recipe.difficulty}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => openRecipeModal(scored)}
                    className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-emerald-600"
                  >
                    <ChefHat className="h-3.5 w-3.5" /> 레시피 보기
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Recipe Detail & Cook Complete Modal */}
      {activeRecipe && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="relative max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded-lg bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                    {activeRecipe.recipe.cuisine}
                  </span>
                  <span className="rounded-lg bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                    ⏱ {activeRecipe.recipe.cookTimeMinutes}분 · {activeRecipe.recipe.servings}인분 ·{' '}
                    {activeRecipe.recipe.difficulty}
                  </span>
                </div>
                <h2 className="mt-2 text-2xl font-extrabold text-slate-900">
                  {activeRecipe.recipe.title}
                </h2>
                <p className="mt-1 text-sm text-slate-600">{activeRecipe.recipe.description}</p>
              </div>

              <button
                type="button"
                onClick={() => setActiveRecipe(null)}
                className="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Ingredients Section */}
            <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
              <h3 className="text-sm font-bold text-slate-900">필요한 식재료</h3>
              <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {activeRecipe.recipe.ingredients.map((item) => {
                  const matched = activeRecipe.matchedIngredients.find(
                    (m) => m.recipeItem.name === item.name
                  );
                  return (
                    <div
                      key={item.name}
                      className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs ${
                        matched
                          ? 'border-emerald-200 bg-white text-slate-800'
                          : 'border-slate-200 bg-white/60 text-slate-500'
                      }`}
                    >
                      <div>
                        <span className="font-bold">{item.name}</span>{' '}
                        <span className="text-slate-400">({item.amount})</span>
                        {!matched && item.substitute && (
                          <div className="mt-0.5 text-[11px] text-amber-600">
                            대체 가능: {item.substitute}
                          </div>
                        )}
                      </div>
                      {matched ? (
                        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                          보유 중
                        </span>
                      ) : (
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500">
                          미보유
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Cooking Steps */}
            <div className="mt-5">
              <h3 className="text-sm font-bold text-slate-900">조리 순서</h3>
              <ol className="mt-2.5 space-y-2.5">
                {activeRecipe.recipe.steps.map((step, idx) => (
                  <li
                    key={idx}
                    className="flex gap-3 rounded-2xl border border-slate-100 bg-white p-3.5 shadow-2xs"
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white">
                      {idx + 1}
                    </span>
                    <p className="text-sm leading-relaxed text-slate-700">{step}</p>
                  </li>
                ))}
              </ol>
            </div>

            {/* Chef Tip */}
            {activeRecipe.recipe.chefTip && (
              <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs leading-relaxed text-amber-900">
                <strong>💡 AI 셰프 팁:</strong> {activeRecipe.recipe.chefTip}
              </div>
            )}

            {/* Complete Cooking & Deduct Fridge Ingredients */}
            <div className="mt-5 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4">
              <div className="flex items-center gap-1.5 text-sm font-bold text-emerald-900">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                요리 완료 후 냉장고 재고 자동 정리
              </div>
              {activeRecipe.matchedIngredients.length > 0 ? (
                <>
                  <p className="mt-1 text-xs text-emerald-800">
                    요리에 사용한 재료를 체크하면 수량을 1단위(또는 100g/ml) 차감하고, 0이 되면 목록에서 비워줍니다.
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {activeRecipe.matchedIngredients.map((m) => (
                      <label
                        key={m.fridgeIngredient.id}
                        className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-emerald-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700"
                      >
                        <input
                          type="checkbox"
                          checked={Boolean(checkedToConsume[m.fridgeIngredient.id])}
                          onChange={(e) =>
                            setCheckedToConsume((prev) => ({
                              ...prev,
                              [m.fridgeIngredient.id]: e.target.checked,
                            }))
                          }
                          className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                        />
                        {m.fridgeIngredient.name} ({m.fridgeIngredient.quantity}
                        {m.fridgeIngredient.unit})
                      </label>
                    ))}
                  </div>
                </>
              ) : (
                <p className="mt-1 text-xs text-slate-600">
                  요리 기록에 이 레시피를 남길 수 있습니다.
                </p>
              )}

              <div className="mt-4 flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  onClick={() => onToggleSaveRecipe(activeRecipe.recipe)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
                >
                  <Bookmark
                    className={`h-4 w-4 ${
                      isSaved(activeRecipe.recipe.id) ? 'fill-amber-400 text-amber-500' : ''
                    }`}
                  />
                  {isSaved(activeRecipe.recipe.id) ? '저장됨' : '나중에 또 보기 저장'}
                </button>
                <button
                  type="button"
                  onClick={handleFinishCook}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  요리 완료! (재료 차감 & 기록)
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
