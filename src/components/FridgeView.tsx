import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ChefHat,
  Clock,
  Edit3,
  Minus,
  PackageOpen,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { CATEGORY_META, STORAGE_META } from '../data/presets';
import { Ingredient, IngredientCategory, StorageZone } from '../types';
import { formatDDayLabel, getDaysUntilExpiry, getExpiryStatus } from '../utils/date';

interface FridgeViewProps {
  ingredients: Ingredient[];
  recommendedCount: number;
  onAddClick: () => void;
  onEditClick: (ingredient: Ingredient) => void;
  onDelete: (id: string) => void;
  onAdjustQuantity: (id: string, delta: number) => void;
  onCookWithIngredient: (id: string) => void;
  onCheckNutrition: (name: string) => void;
  onLoadSamples: () => void;
  onGoToRecipes: () => void;
}

type SortKey = 'urgency' | 'newest' | 'name';

export const FridgeView: React.FC<FridgeViewProps> = ({
  ingredients,
  recommendedCount,
  onAddClick,
  onEditClick,
  onDelete,
  onAdjustQuantity,
  onCookWithIngredient,
  onCheckNutrition,
  onLoadSamples,
  onGoToRecipes,
}) => {
  const [storageFilter, setStorageFilter] = useState<'all' | StorageZone>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | IngredientCategory>('all');
  const [urgencyOnly, setUrgencyOnly] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<SortKey>('urgency');

  const stats = useMemo(() => {
    let urgent = 0;
    let expired = 0;
    for (const item of ingredients) {
      const days = getDaysUntilExpiry(item.expiryDate);
      const st = getExpiryStatus(days);
      if (st === 'urgent') urgent += 1;
      if (st === 'expired') expired += 1;
    }
    return {
      total: ingredients.length,
      urgent,
      expired,
      byStorage: {
        fridge: ingredients.filter((i) => i.storage === 'fridge').length,
        freezer: ingredients.filter((i) => i.storage === 'freezer').length,
        pantry: ingredients.filter((i) => i.storage === 'pantry').length,
      },
    };
  }, [ingredients]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = ingredients.filter((item) => {
      if (storageFilter !== 'all' && item.storage !== storageFilter) return false;
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (urgencyOnly) {
        const st = getExpiryStatus(getDaysUntilExpiry(item.expiryDate));
        if (st !== 'urgent' && st !== 'expired') return false;
      }
      if (q) {
        const text = `${item.name} ${item.memo ?? ''} ${CATEGORY_META[item.category].label}`.toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });

    return list.sort((a, b) => {
      if (sortBy === 'urgency') {
        const da = getDaysUntilExpiry(a.expiryDate) ?? 9999;
        const db = getDaysUntilExpiry(b.expiryDate) ?? 9999;
        if (da !== db) return da - db;
        return a.name.localeCompare(b.name, 'ko');
      }
      if (sortBy === 'newest') {
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
      return a.name.localeCompare(b.name, 'ko');
    });
  }, [ingredients, storageFilter, categoryFilter, urgencyOnly, searchQuery, sortBy]);

  const getBadgeStyle = (daysLeft: number | null) => {
    const status = getExpiryStatus(daysLeft);
    switch (status) {
      case 'expired':
        return 'border-rose-200 bg-rose-50 text-rose-700';
      case 'urgent':
        return 'border-orange-200 bg-orange-50 text-orange-700';
      case 'soon':
        return 'border-amber-200 bg-amber-50 text-amber-700';
      case 'fresh':
        return 'border-emerald-200 bg-emerald-50 text-emerald-700';
      default:
        return 'border-slate-200 bg-slate-50 text-slate-600';
    }
  };

  return (
    <div className="space-y-6">
      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <button
          type="button"
          onClick={() => setUrgencyOnly(false)}
          className={`rounded-2xl border p-4 text-left transition ${
            !urgencyOnly
              ? 'border-emerald-200 bg-white shadow-xs ring-1 ring-emerald-100'
              : 'border-slate-200 bg-white hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>보유 식재료</span>
            <PackageOpen className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-slate-900">{stats.total}종</div>
          <div className="mt-1 text-xs text-slate-500">
            냉장 {stats.byStorage.fridge} · 냉동 {stats.byStorage.freezer} · 실온 {stats.byStorage.pantry}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setUrgencyOnly((prev) => !prev)}
          className={`rounded-2xl border p-4 text-left transition ${
            urgencyOnly
              ? 'border-orange-400 bg-orange-50/70 shadow-xs ring-1 ring-orange-300'
              : 'border-slate-200 bg-white hover:border-orange-200'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-semibold text-orange-600">
            <span>유통기한 임박 (D-3↓)</span>
            <Clock className="h-4 w-4 text-orange-500" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-orange-600">{stats.urgent}종</div>
          <div className="mt-1 text-xs text-slate-500">
            {urgencyOnly ? '임박 재료만 보는 중 (클릭해 해제)' : '클릭해서 임박 재료만 보기'}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setUrgencyOnly(true)}
          className="rounded-2xl border border-slate-200 bg-white p-4 text-left transition hover:border-rose-200"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-rose-600">
            <span>기한 만료 / 확인</span>
            <AlertTriangle className="h-4 w-4 text-rose-500" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-rose-600">{stats.expired}종</div>
          <div className="mt-1 text-xs text-slate-500">상태 확인 후 정리하세요</div>
        </button>

        <button
          type="button"
          onClick={onGoToRecipes}
          className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-600 to-teal-600 p-4 text-left text-white shadow-sm transition hover:brightness-105"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-emerald-100">
            <span>AI 맞춤 레시피</span>
            <ChefHat className="h-4 w-4 text-white" />
          </div>
          <div className="mt-2 text-2xl font-extrabold">{recommendedCount}개+</div>
          <div className="mt-1 flex items-center gap-1 text-xs text-emerald-100">
            <Sparkles className="h-3 w-3" /> 지금 바로 추천받기 →
          </div>
        </button>
      </div>

      {/* Controls Bar */}
      <div className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-xs">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          {/* Storage Tabs */}
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setStorageFilter('all')}
              className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                storageFilter === 'all'
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              전체 ({ingredients.length})
            </button>
            {(Object.keys(STORAGE_META) as StorageZone[]).map((zone) => {
              const meta = STORAGE_META[zone];
              return (
                <button
                  key={zone}
                  type="button"
                  onClick={() => setStorageFilter(zone)}
                  className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                    storageFilter === zone
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {meta.emoji} {meta.label} ({stats.byStorage[zone]})
                </button>
              );
            })}
          </div>

          {/* Search & Sort & Add */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 sm:w-52 sm:flex-initial">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="재료 검색..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs outline-none transition focus:border-emerald-500 focus:bg-white"
              />
            </div>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 outline-none focus:border-emerald-500"
            >
              <option value="urgency">유통기한 임박순</option>
              <option value="newest">최신 등록순</option>
              <option value="name">이름 가나다순</option>
            </select>

            <button
              type="button"
              onClick={onAddClick}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700"
            >
              <Plus className="h-4 w-4" />
              재료 직접 등록
            </button>
          </div>
        </div>

        {/* Category Filter Chips */}
        <div className="mt-3 flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setCategoryFilter('all')}
            className={`shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition ${
              categoryFilter === 'all'
                ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            모든 카테고리
          </button>
          {(Object.keys(CATEGORY_META) as IngredientCategory[]).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition ${
                categoryFilter === cat
                  ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {CATEGORY_META[cat].emoji} {CATEGORY_META[cat].label}
            </button>
          ))}
        </div>
      </div>

      {/* Ingredient List */}
      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-3xl">
            🧊
          </div>
          <h3 className="text-lg font-bold text-slate-900">
            {ingredients.length === 0
              ? '냉장고가 비어 있습니다'
              : '조건에 맞는 식재료가 없습니다'}
          </h3>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
            {ingredients.length === 0
              ? '집에 남아있는 식재료를 직접 등록하면 유통기한을 관리하고 AI가 딱 맞는 레시피를 추천해 드려요.'
              : '검색어나 필터 조건을 변경해 보세요.'}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2.5">
            <button
              type="button"
              onClick={onAddClick}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700"
            >
              <Plus className="h-4 w-4" /> 직접 재료 등록하기
            </button>
            {ingredients.length === 0 && (
              <button
                type="button"
                onClick={onLoadSamples}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                <Sparkles className="h-4 w-4 text-emerald-600" /> 예시 재료 채워보기
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => {
            const catMeta = CATEGORY_META[item.category];
            const storeMeta = STORAGE_META[item.storage];
            const daysLeft = getDaysUntilExpiry(item.expiryDate);
            const badgeStyle = getBadgeStyle(daysLeft);
            const step = item.unit === 'g' || item.unit === 'ml' ? 50 : 1;

            return (
              <div
                key={item.id}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs transition hover:border-emerald-300 hover:shadow-md"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-slate-100 text-2xl">
                        {catMeta.emoji}
                      </div>
                      <div>
                        <h3 className="font-bold text-slate-900">{item.name}</h3>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                          <span
                            className={`inline-flex items-center gap-0.5 rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${storeMeta.badgeClass}`}
                          >
                            {storeMeta.emoji} {storeMeta.label}
                          </span>
                          <span className="text-[11px] text-slate-400">{catMeta.label}</span>
                        </div>
                      </div>
                    </div>

                    <span
                      className={`shrink-0 rounded-full border px-2.5 py-1 text-xs font-bold ${badgeStyle}`}
                    >
                      {formatDDayLabel(daysLeft)}
                    </span>
                  </div>

                  {item.memo && (
                    <p className="mt-2.5 rounded-xl bg-slate-50 px-3 py-1.5 text-xs text-slate-600">
                      📝 {item.memo}
                    </p>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                  {/* Quantity stepper */}
                  <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-0.5">
                    <button
                      type="button"
                      onClick={() => onAdjustQuantity(item.id, -step)}
                      className="rounded-lg p-1.5 text-slate-600 transition hover:bg-white hover:text-slate-900"
                      title={`-${step}${item.unit}`}
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="min-w-[3.5rem] px-1 text-center text-xs font-bold text-slate-800">
                      {item.quantity} {item.unit}
                    </span>
                    <button
                      type="button"
                      onClick={() => onAdjustQuantity(item.id, step)}
                      className="rounded-lg p-1.5 text-slate-600 transition hover:bg-white hover:text-slate-900"
                      title={`+${step}${item.unit}`}
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {/* Quick actions */}
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onCookWithIngredient(item.id)}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100"
                      title="이 재료로 AI 레시피 추천받기"
                    >
                      <ChefHat className="h-3.5 w-3.5" />
                      요리
                    </button>
                    <button
                      type="button"
                      onClick={() => onCheckNutrition(item.name)}
                      className="rounded-lg p-1.5 text-slate-400 transition hover:bg-sky-50 hover:text-sky-600"
                      title="칼로리 · 탄단지 영양성분 조회"
                    >
                      <Activity className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onEditClick(item)}
                      className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                      title="수정"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(item.id)}
                      className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                      title="소비 완료 / 삭제"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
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
