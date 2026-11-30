import { NutritionItem, STANDARD_NUTRITION_DB } from '../data/nutritionFallback';

export interface NutritionSearchResult {
  items: NutritionItem[];
  source: 'api' | 'standard_db';
  notice?: string;
}

const FOOD_NTR_ENDPOINT =
  'https://apis.data.go.kr/1471000/FoodNtrCpntDbInfo02/getFoodNtrCpntDbInq02';

function toNumber(val: unknown): number {
  if (typeof val === 'number') return Number.isFinite(val) ? Math.round(val * 10) / 10 : 0;
  if (typeof val === 'string') {
    const cleaned = val.replace(/,/g, '').trim();
    const num = parseFloat(cleaned);
    return Number.isFinite(num) ? Math.round(num * 10) / 10 : 0;
  }
  return 0;
}

export function searchStandardNutrition(query: string): NutritionItem[] {
  const q = query.trim().toLowerCase().replace(/\s+/g, '');
  if (!q) return STANDARD_NUTRITION_DB.slice(0, 12);

  return STANDARD_NUTRITION_DB.filter((item) => {
    const normalized = item.name.toLowerCase().replace(/\s+/g, '');
    const cat = item.category.toLowerCase().replace(/\s+/g, '');
    return normalized.includes(q) || q.includes(normalized.split('(')[0]) || cat.includes(q);
  });
}

/**
 * 공공데이터포털 식약처 식품영양성분DB API 조회
 * 인증키가 없거나 네트워크/CORS 오류 시 내장 식약처 표준 DB로 매끄럽게 폴백합니다.
 */
export async function fetchNutritionInfo(
  query: string,
  apiKey?: string
): Promise<NutritionSearchResult> {
  const trimmedQuery = query.trim();
  const effectiveKey = (apiKey || import.meta.env.VITE_PUBLIC_DATA_API_KEY || '').trim();

  if (!trimmedQuery) {
    return {
      items: STANDARD_NUTRITION_DB.slice(0, 12),
      source: 'standard_db',
    };
  }

  if (!effectiveKey) {
    return {
      items: searchStandardNutrition(trimmedQuery),
      source: 'standard_db',
      notice:
        '공공데이터포털 인증키가 설정되지 않아 식약처 식품영양성분 표준 DB 기준으로 조회했습니다.',
    };
  }

  try {
    // Handle both encoded & decoded keys gracefully
    const decodedKey = effectiveKey.includes('%')
      ? decodeURIComponent(effectiveKey)
      : effectiveKey;

    const params = new URLSearchParams({
      serviceKey: decodedKey,
      pageNo: '1',
      numOfRows: '15',
      type: 'json',
      FOOD_NM_KR: trimmedQuery,
    });

    const res = await fetch(`${FOOD_NTR_ENDPOINT}?${params.toString()}`);
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }

    const data = await res.json();
    const rawItems = data?.body?.items;

    if (!Array.isArray(rawItems) || rawItems.length === 0) {
      const fallback = searchStandardNutrition(trimmedQuery);
      return {
        items: fallback,
        source: 'standard_db',
        notice:
          fallback.length > 0
            ? '공공데이터 API에 일치하는 항목이 없어 표준 영양 DB 결과를 함께 표시했습니다.'
            : undefined,
      };
    }

    const mapped: NutritionItem[] = rawItems.map((row: Record<string, unknown>, idx: number) => ({
      id: `api-${String(row.FOOD_CD ?? idx)}`,
      name: String(row.FOOD_NM_KR || row.DESC_KOR || trimmedQuery),
      category: String(row.FOOD_CAT1_NM || row.GROUP_NAME || '식품영양성분DB'),
      servingSize: String(row.SERVING_SIZE || row.Z10500 || '100g'),
      calories: toNumber(row.AMT_NUM1 ?? row.ENERC ?? row.NUTR_CONT1),
      protein: toNumber(row.AMT_NUM3 ?? row.PROCNT ?? row.NUTR_CONT3),
      fat: toNumber(row.AMT_NUM4 ?? row.FATCE ?? row.NUTR_CONT4),
      carbs: toNumber(row.AMT_NUM7 ?? row.CHOCDF ?? row.NUTR_CONT2),
      source: 'api',
    }));

    return {
      items: mapped,
      source: 'api',
    };
  } catch (err) {
    const fallback = searchStandardNutrition(trimmedQuery);
    return {
      items: fallback,
      source: 'standard_db',
      notice: `공공데이터 API 실시간 연결에 실패하여(${err instanceof Error ? err.message : '네트워크 오류'}) 식약처 표준 DB 결과로 대체했습니다.`,
    };
  }
}
