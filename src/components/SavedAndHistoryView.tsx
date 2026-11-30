import React from 'react';
import { Bookmark, Clock, History, Trash2, Utensils } from 'lucide-react';
import { CookingLogEntry, Recipe } from '../types';
import { formatDateTimeKorean } from '../utils/date';

interface SavedAndHistoryViewProps {
  savedRecipes: Recipe[];
  cookingLogs: CookingLogEntry[];
  onRemoveSaved: (recipeId: string) => void;
  onClearLogs: () => void;
  onGoToRecipes: () => void;
}

export const SavedAndHistoryView: React.FC<SavedAndHistoryViewProps> = ({
  savedRecipes,
  cookingLogs,
  onRemoveSaved,
  onClearLogs,
  onGoToRecipes,
}) => {
  return (
    <div className="space-y-6">
      {/* Saved Recipes */}
      <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bookmark className="h-5 w-5 text-amber-500" />
            <h2 className="text-lg font-extrabold text-slate-900">
              저장한 레시피 ({savedRecipes.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={onGoToRecipes}
            className="text-xs font-bold text-emerald-700 hover:underline"
          >
            더 많은 레시피 찾기 →
          </button>
        </div>

        {savedRecipes.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 py-10 text-center text-sm text-slate-500">
            마음에 드는 AI 추천 레시피에서 북마크 아이콘을 눌러 저장해 보세요.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {savedRecipes.map((recipe) => (
              <div
                key={recipe.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 p-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700">
                      {recipe.cuisine}
                    </span>
                    <button
                      type="button"
                      onClick={() => onRemoveSaved(recipe.id)}
                      className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      title="저장 삭제"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <h3 className="mt-2 font-bold text-slate-900">{recipe.title}</h3>
                  <p className="mt-1 text-xs text-slate-500">{recipe.description}</p>
                  <div className="mt-2.5 flex flex-wrap gap-1">
                    {recipe.ingredients.map((i) => (
                      <span
                        key={i.name}
                        className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-800"
                      >
                        {i.name} ({i.amount})
                      </span>
                    ))}
                  </div>
                </div>
                <div className="mt-3 flex items-center gap-3 border-t border-slate-100 pt-2.5 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" /> {recipe.cookTimeMinutes}분
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Utensils className="h-3.5 w-3.5" /> {recipe.difficulty}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Cooking Rescue Log */}
      <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <History className="h-5 w-5 text-emerald-600" />
            <h2 className="text-lg font-extrabold text-slate-900">
              냉장고 털기 요리 기록 ({cookingLogs.length})
            </h2>
          </div>
          {cookingLogs.length > 0 && (
            <button
              type="button"
              onClick={onClearLogs}
              className="text-xs font-semibold text-slate-400 hover:text-rose-600"
            >
              기록 비우기
            </button>
          )}
        </div>

        {cookingLogs.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 py-10 text-center text-sm text-slate-500">
            아직 완료한 요리가 없습니다. 레시피 상세 화면에서 &ldquo;요리 완료!&rdquo;를 누르면 이곳에 기록됩니다.
          </div>
        ) : (
          <div className="space-y-2.5">
            {cookingLogs.map((log) => (
              <div
                key={log.id}
                className="flex flex-col justify-between gap-2 rounded-2xl border border-slate-100 bg-slate-50/60 p-3.5 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="font-bold text-slate-900">{log.recipeTitle}</div>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {log.usedIngredients.length > 0 ? (
                      log.usedIngredients.map((name, idx) => (
                        <span
                          key={`${log.id}-${idx}`}
                          className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800"
                        >
                          소진: {name}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-slate-400">차감한 식재료 없음</span>
                    )}
                  </div>
                </div>
                <span className="shrink-0 text-xs font-medium text-slate-400">
                  {formatDateTimeKorean(log.cookedAt)}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
