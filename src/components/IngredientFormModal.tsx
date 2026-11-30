import React, { useEffect, useState } from 'react';
import { Calendar, Check, Plus, Sparkles, X } from 'lucide-react';
import {
  CATEGORY_META,
  QUICK_INGREDIENT_PRESETS,
  QuickIngredientPreset,
  STORAGE_META,
  UNIT_OPTIONS,
} from '../data/presets';
import { Ingredient, IngredientCategory, StorageZone } from '../types';
import { addDaysISO } from '../utils/date';

interface IngredientFormModalProps {
  isOpen: boolean;
  editingIngredient: Ingredient | null;
  onClose: () => void;
  onSave: (
    data: Omit<Ingredient, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => void;
}

export const IngredientFormModal: React.FC<IngredientFormModalProps> = ({
  isOpen,
  editingIngredient,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<IngredientCategory>('vegetable');
  const [storage, setStorage] = useState<StorageZone>('fridge');
  const [quantity, setQuantity] = useState<number>(1);
  const [unit, setUnit] = useState<string>('개');
  const [expiryDate, setExpiryDate] = useState<string>(addDaysISO(7));
  const [noExpiry, setNoExpiry] = useState<boolean>(false);
  const [memo, setMemo] = useState<string>('');
  const [keepOpen, setKeepOpen] = useState<boolean>(false);
  const [justAddedName, setJustAddedName] = useState<string | null>(null);
  const [error, setError] = useState<string>('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setJustAddedName(null);
    if (editingIngredient) {
      setName(editingIngredient.name);
      setCategory(editingIngredient.category);
      setStorage(editingIngredient.storage);
      setQuantity(editingIngredient.quantity);
      setUnit(editingIngredient.unit);
      setExpiryDate(editingIngredient.expiryDate ?? addDaysISO(7));
      setNoExpiry(editingIngredient.expiryDate === null);
      setMemo(editingIngredient.memo ?? '');
      setKeepOpen(false);
    } else {
      resetForm();
    }
  }, [isOpen, editingIngredient]);

  const resetForm = () => {
    setName('');
    setCategory('vegetable');
    setStorage('fridge');
    setQuantity(1);
    setUnit('개');
    setExpiryDate(addDaysISO(7));
    setNoExpiry(false);
    setMemo('');
    setError('');
  };

  if (!isOpen) return null;

  const handlePresetSelect = (preset: QuickIngredientPreset) => {
    setName(preset.name);
    setCategory(preset.category);
    setStorage(preset.storage);
    setQuantity(preset.quantity);
    setUnit(preset.unit);
    if (preset.shelfDays === null) {
      setNoExpiry(true);
    } else {
      setNoExpiry(false);
      setExpiryDate(addDaysISO(preset.shelfDays));
    }
    setError('');
  };

  const handleCategoryChange = (nextCat: IngredientCategory) => {
    setCategory(nextCat);
    if (!editingIngredient) {
      const meta = CATEGORY_META[nextCat];
      setStorage(meta.defaultStorage);
      setUnit(meta.defaultUnit);
      if (meta.defaultShelfDays !== null && !noExpiry) {
        setExpiryDate(addDaysISO(meta.defaultShelfDays));
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('식재료 이름을 입력해 주세요.');
      return;
    }
    if (quantity <= 0 || Number.isNaN(quantity)) {
      setError('수량은 0보다 커야 합니다.');
      return;
    }

    onSave(
      {
        name: trimmed,
        category,
        storage,
        quantity,
        unit: unit.trim() || '개',
        expiryDate: noExpiry ? null : expiryDate || null,
        memo: memo.trim() || undefined,
      },
      editingIngredient?.id
    );

    if (keepOpen && !editingIngredient) {
      setJustAddedName(trimmed);
      resetForm();
    } else {
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="relative max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              {editingIngredient ? '식재료 정보 수정' : '식재료 직접 등록'}
            </h2>
            <p className="mt-0.5 text-sm text-slate-500">
              자주 쓰는 재료를 누르거나 원하는 식재료를 자유롭게 입력하세요.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
            aria-label="닫기"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {justAddedName && (
          <div className="mb-4 flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-800">
            <Check className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>
              <strong>{justAddedName}</strong>이(가) 냉장고에 등록되었습니다! 다음 재료를 계속 입력해 보세요.
            </span>
          </div>
        )}

        {!editingIngredient && (
          <div className="mb-5 rounded-2xl border border-slate-100 bg-slate-50/80 p-3.5">
            <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-600">
              <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
              빠른 자동입력 (클릭 시 보관법·유통기한 자동 추천)
            </div>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_INGREDIENT_PRESETS.slice(0, 14).map((preset) => (
                <button
                  key={preset.name}
                  type="button"
                  onClick={() => handlePresetSelect(preset)}
                  className={`rounded-full border px-2.5 py-1 text-xs font-medium transition ${
                    name === preset.name
                      ? 'border-emerald-500 bg-emerald-600 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-emerald-300 hover:bg-emerald-50'
                  }`}
                >
                  {CATEGORY_META[preset.category].emoji} {preset.name}
                </button>
              ))}
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
              {error}
            </div>
          )}

          {/* Name */}
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">
              식재료 이름 <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="예: 깻잎, 오리고기, 두부, 부추, 아보카도..."
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
              autoFocus
            />
          </div>

          {/* Storage Zone */}
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">보관 위치</label>
            <div className="grid grid-cols-3 gap-2">
              {(Object.keys(STORAGE_META) as StorageZone[]).map((zone) => {
                const meta = STORAGE_META[zone];
                const active = storage === zone;
                return (
                  <button
                    key={zone}
                    type="button"
                    onClick={() => setStorage(zone)}
                    className={`flex flex-col items-center rounded-xl border p-2.5 text-center transition ${
                      active
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-900 ring-1 ring-emerald-500'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <span className="text-lg">{meta.emoji}</span>
                    <span className="mt-0.5 text-xs font-bold">{meta.label}</span>
                    <span className="text-[10px] text-slate-400">{meta.description}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Category */}
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">카테고리</label>
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(CATEGORY_META) as IngredientCategory[]).map((cat) => {
                const meta = CATEGORY_META[cat];
                const active = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => handleCategoryChange(cat)}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                      active
                        ? 'border-emerald-500 bg-emerald-600 text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {meta.emoji} {meta.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quantity + Unit */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">수량</label>
              <input
                type="number"
                step="any"
                min="0.1"
                value={quantity}
                onChange={(e) => setQuantity(parseFloat(e.target.value) || 0)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">단위</label>
              <div className="flex gap-1.5">
                <select
                  value={UNIT_OPTIONS.includes(unit) ? unit : 'custom'}
                  onChange={(e) => {
                    if (e.target.value !== 'custom') setUnit(e.target.value);
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                >
                  {UNIT_OPTIONS.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                  {!UNIT_OPTIONS.includes(unit) && <option value="custom">{unit}</option>}
                </select>
              </div>
            </div>
          </div>

          {/* Expiry Date */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="flex items-center gap-1.5 text-sm font-semibold text-slate-700">
                <Calendar className="h-4 w-4 text-slate-500" />
                유통기한 / 소비기한
              </label>
              <label className="flex cursor-pointer items-center gap-1.5 text-xs text-slate-600">
                <input
                  type="checkbox"
                  checked={noExpiry}
                  onChange={(e) => setNoExpiry(e.target.checked)}
                  className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                />
                기한 없음 (양념 등)
              </label>
            </div>

            {!noExpiry && (
              <div className="space-y-2">
                <input
                  type="date"
                  value={expiryDate}
                  onChange={(e) => setExpiryDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                />
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { label: '오늘까지', days: 0 },
                    { label: '+3일', days: 3 },
                    { label: '+1주', days: 7 },
                    { label: '+2주', days: 14 },
                    { label: '+1개월', days: 30 },
                    { label: '+6개월', days: 180 },
                  ].map((opt) => (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => setExpiryDate(addDaysISO(opt.days))}
                      className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700"
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Memo */}
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">
              메모 <span className="text-xs font-normal text-slate-400">(선택)</span>
            </label>
            <input
              type="text"
              value={memo}
              onChange={(e) => setMemo(e.target.value)}
              placeholder="예: 반만 쓰고 남음, 찌개용으로 손질됨"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
            />
          </div>

          <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
            {!editingIngredient ? (
              <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-600">
                <input
                  type="checkbox"
                  checked={keepOpen}
                  onChange={(e) => setKeepOpen(e.target.checked)}
                  className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                />
                등록 후 계속해서 다른 재료 추가하기
              </label>
            ) : (
              <div />
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
              >
                취소
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
              >
                <Plus className="h-4 w-4" />
                {editingIngredient ? '수정 저장' : '냉장고에 등록'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
