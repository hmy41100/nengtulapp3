import React, { useEffect, useState } from 'react';
import { Activity, Database, KeyRound, Loader2, Search, Sparkles } from 'lucide-react';
import { NutritionItem } from '../data/nutritionFallback';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { Ingredient } from '../types';
import { fetchNutritionInfo, NutritionSearchResult } from '../utils/nutritionApi';

interface NutritionViewProps {
  ingredients: Ingredient[];
  initialQuery?: string | null;
  onClearInitialQuery?: () => void;
}

export const NutritionView: React.FC<NutritionViewProps> = ({
  ingredients,
  initialQuery,
  onClearInitialQuery,
}) => {
  const [query, setQuery] = useState('');
  const [publicApiKey, setPublicApiKey] = useLocalStorage<string>(
    'nengtul.publicDataApiKey.v1',
    ''
  );
  const [showKeyConfig, setShowKeyConfig] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<NutritionSearchResult | null>(null);

  const runSearch = async (keyword: string) => {
    setIsLoading(true);
    try {
      const res = await fetchNutritionInfo(keyword, publicApiKey);
      setResult(res);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (initialQuery) {
      setQuery(initialQuery);
      void runSearch(initialQuery);
      onClearInitialQuery?.();
    } else if (!result) {
      void runSearch('');
    }
  }, [initialQuery]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runSearch(query);
  };

  const handleQuickSelect = (name: string) => {
    setQuery(name);
    void runSearch(name);
  };

  const hasApiKey = Boolean(
    publicApiKey.trim() || (import.meta.env.VITE_PUBLIC_DATA_API_KEY || '').trim()
  );

  return (
    <div className="space-y-6">
      {/* Header & Search Panel */}
      <div className="rounded-3xl border border-emerald-200/80 bg-white p-5 shadow-xs">
        <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                <Activity className="h-3.5 w-3.5" />
                {hasApiKey ? '공공데이터포털 API 연동 가능' : '식약처 식품영양성분 표준 DB'}
              </span>
            </div>
            <h2 className="mt-1.5 text-xl font-extrabold text-slate-900">
              칼로리 · 탄수화물 · 단백질 · 지방 조회
            </h2>
            <p className="text-sm text-slate-500">
              공공데이터 API(식약처 식품영양성분DB) 기반으로 식재료 및 요리의 영양성분을 확인하세요.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowKeyConfig((prev) => !prev)}
            className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-100"
          >
            <KeyRound className="h-4 w-4 text-slate-500" />
            공공데이터 API 키 {hasApiKey ? '(설정됨)' : '(선택 설정)'}
          </button>
        </div>

        {showKeyConfig && (
          <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
            <label className="mb-1 block text-xs font-bold text-slate-700">
              공공데이터포털(data.go.kr) 식품영양성분DB 인증키 (Decoding)
            </label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="password"
                value={publicApiKey}
                onChange={(e) => setPublicApiKey(e.target.value)}
                placeholder="일반 인증키(Decoding)를 입력하면 실시간 API 조회를 사용합니다"
                className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-emerald-500"
              />
              <button
                type="button"
                onClick={() => void runSearch(query)}
                className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white transition hover:bg-slate-800"
              >
                저장 후 다시 조회
              </button>
            </div>
            <p className="mt-1.5 text-[11px] text-slate-500">
              * 인증키 없이도 내장된 식약처 표준 영양성분 DB로 주요 식재료·한식 메뉴 조회가 즉시 동작합니다.
            </p>
          </div>
        )}

        {/* Search Input */}
        <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="식재료 또는 음식명 입력 (예: 계란, 두부, 삼겹살, 김치찌개, 닭가슴살)..."
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-100"
            />
          </div>
          <button
            type="submit"
            disabled={isLoading}
            className="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-emerald-700 disabled:opacity-60"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                조회 중...
              </>
            ) : (
              <>
                <Search className="h-4 w-4" />
                영양성분 조회
              </>
            )}
          </button>
        </form>

        {/* Quick Fridge Ingredients */}
        {ingredients.length > 0 && (
          <div className="mt-4">
            <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-500">
              <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
              내 냉장고 식재료 바로 조회
            </div>
            <div className="flex flex-wrap gap-1.5">
              {ingredients.slice(0, 12).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleQuickSelect(item.name)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                    query === item.name
                      ? 'border-emerald-500 bg-emerald-600 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-emerald-300 hover:bg-emerald-50'
                  }`}
                >
                  {item.name}
                </button>
              ))}
            </div>
          </div>
        )}

        {result?.notice && (
          <div className="mt-4 flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs text-slate-600">
            <Database className="h-4 w-4 shrink-0 text-slate-400" />
            <span>{result.notice}</span>
          </div>
        )}
      </div>

      {/* Results Grid */}
      {result && result.items.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
          <p className="text-base font-bold text-slate-800">
            &lsquo;{query}&rsquo;에 대한 영양성분 결과를 찾지 못했습니다.
          </p>
          <p className="mt-1 text-sm text-slate-500">
            단순한 식재료 키워드(예: 계란, 닭가슴살, 두부, 양파)로 검색하거나 공공데이터 API 키를 연결해 보세요.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {(result?.items ?? []).map((item: NutritionItem) => {
            const carbKcal = item.carbs * 4;
            const proteinKcal = item.protein * 4;
            const fatKcal = item.fat * 9;
            const totalMacroKcal = Math.max(carbKcal + proteinKcal + fatKcal, 0.1);
            const carbPct = Math.round((carbKcal / totalMacroKcal) * 100);
            const proteinPct = Math.round((proteinKcal / totalMacroKcal) * 100);
            const fatPct = Math.max(0, 100 - carbPct - proteinPct);

            return (
              <div
                key={item.id}
                className="flex flex-col justify-between rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xs transition hover:border-emerald-300 hover:shadow-md"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600">
                      {item.category}
                    </span>
                    <span
                      className={`rounded-lg px-2 py-0.5 text-[10px] font-bold ${
                        item.source === 'api'
                          ? 'bg-sky-50 text-sky-700'
                          : 'bg-emerald-50 text-emerald-700'
                      }`}
                    >
                      {item.source === 'api' ? '공공데이터 API' : '식약처 표준 DB'}
                    </span>
                  </div>

                  <h3 className="mt-2.5 text-lg font-extrabold text-slate-900">{item.name}</h3>
                  <p className="text-xs text-slate-500">기준량: {item.servingSize}</p>

                  {/* Calories Hero */}
                  <div className="mt-4 flex items-baseline justify-between rounded-2xl bg-slate-50 px-4 py-3">
                    <span className="text-xs font-bold text-slate-600">열량 (칼로리)</span>
                    <div>
                      <span className="text-2xl font-extrabold text-slate-900">
                        {item.calories}
                      </span>
                      <span className="ml-1 text-xs font-semibold text-slate-500">kcal</span>
                    </div>
                  </div>

                  {/* Carbs / Protein / Fat Cards */}
                  <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-2xl border border-amber-100 bg-amber-50/70 p-2.5">
                      <div className="text-[11px] font-semibold text-amber-800">탄수화물</div>
                      <div className="mt-1 text-base font-extrabold text-amber-900">
                        {item.carbs}
                        <span className="ml-0.5 text-[11px] font-semibold">g</span>
                      </div>
                    </div>
                    <div className="rounded-2xl border border-emerald-100 bg-emerald-50/70 p-2.5">
                      <div className="text-[11px] font-semibold text-emerald-800">단백질</div>
                      <div className="mt-1 text-base font-extrabold text-emerald-900">
                        {item.protein}
                        <span className="ml-0.5 text-[11px] font-semibold">g</span>
                      </div>
                    </div>
                    <div className="rounded-2xl border border-sky-100 bg-sky-50/70 p-2.5">
                      <div className="text-[11px] font-semibold text-sky-800">지방</div>
                      <div className="mt-1 text-base font-extrabold text-sky-900">
                        {item.fat}
                        <span className="ml-0.5 text-[11px] font-semibold">g</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Macro Energy Ratio Bar */}
                <div className="mt-4 border-t border-slate-100 pt-3">
                  <div className="mb-1.5 flex items-center justify-between text-[11px] text-slate-500">
                    <span>영양 비율 (열량 기준)</span>
                    <span>
                      탄 {carbPct}% · 단 {proteinPct}% · 지 {fatPct}%
                    </span>
                  </div>
                  <div className="flex h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div className="bg-amber-400" style={{ width: `${carbPct}%` }} />
                    <div className="bg-emerald-500" style={{ width: `${proteinPct}%` }} />
                    <div className="bg-sky-400" style={{ width: `${fatPct}%` }} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
