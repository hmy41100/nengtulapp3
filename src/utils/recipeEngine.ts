import { CURATED_RECIPES } from '../data/recipes';
import {
  AISettings,
  CuisineStyle,
  Ingredient,
  Recipe,
  RecipeIngredientItem,
  ScoredRecipe,
} from '../types';
import { formatDDayLabel, getDaysUntilExpiry } from './date';

export type RecommendationFocus = 'expiring' | 'best_match' | 'selected';

export interface RecommendOptions {
  focus: RecommendationFocus;
  cuisine: CuisineStyle;
  maxCookTime: number | null; // null = any
  selectedIngredientIds?: string[];
  userNote?: string;
}

const SYNONYM_GROUPS: string[][] = [
  ['계란', '달걀', '유정란'],
  ['배추김치', '김치', '묵은지', '신김치'],
  ['대파', '파', '쪽파'],
  ['삼겹살', '대패삼겹살', '돼지고기', '목살', '앞다리살'],
  ['스팸', '런천미트', '통조림햄', '리챔'],
  ['소시지', '비엔나', '프랑크소시지', '햄'],
  ['참치캔', '참치', '고추참치'],
  ['즉석밥', '햇반', '밥', '쌀밥', '찬밥'],
  ['스파게티면', '파스타면', '스파게티'],
  ['체다치즈', '치즈', '모짜렐라치즈', '슬라이스치즈'],
  ['버섯', '새송이버섯', '팽이버섯', '표고버섯', '느타리버섯'],
  ['닭가슴살', '닭고기', '닭안심'],
  ['우유', '저지방우유', '멸균우유'],
];

function normalizeName(raw: string): string {
  return raw.replace(/\s+/g, '').toLowerCase();
}

export function isIngredientMatch(fridgeName: string, recipeName: string): boolean {
  const a = normalizeName(fridgeName);
  const b = normalizeName(recipeName);
  if (!a || !b) return false;
  if (a === b || a.includes(b) || b.includes(a)) return true;

  for (const group of SYNONYM_GROUPS) {
    const aIn = group.some((term) => a.includes(normalizeName(term)) || normalizeName(term).includes(a));
    const bIn = group.some((term) => b.includes(normalizeName(term)) || normalizeName(term).includes(b));
    if (aIn && bIn) return true;
  }
  return false;
}

export function scoreRecipeAgainstFridge(
  recipe: Recipe,
  fridge: Ingredient[],
  preferredIds?: Set<string>
): ScoredRecipe {
  const matchedIngredients: ScoredRecipe['matchedIngredients'] = [];
  const missingIngredients: RecipeIngredientItem[] = [];
  let expiringRescuedCount = 0;
  let preferredHits = 0;

  for (const item of recipe.ingredients) {
    const found = fridge.find((f) => f.quantity > 0 && isIngredientMatch(f.name, item.name));
    if (found) {
      const daysLeft = getDaysUntilExpiry(found.expiryDate);
      if (daysLeft !== null && daysLeft <= 3) {
        expiringRescuedCount += 1;
      }
      if (preferredIds && preferredIds.has(found.id)) {
        preferredHits += 1;
      }
      matchedIngredients.push({
        recipeItem: item,
        fridgeIngredient: found,
        daysLeft,
      });
    } else {
      missingIngredients.push(item);
    }
  }

  const total = Math.max(recipe.ingredients.length, 1);
  const baseRatio = (matchedIngredients.length / total) * 100;
  const essentialMissing = missingIngredients.filter((m) => m.essential).length;
  const urgencyBonus = Math.min(expiringRescuedCount * 8, 20);
  const selectedBonus = preferredIds && preferredIds.size > 0 ? preferredHits * 10 : 0;

  const rawScore = Math.round(baseRatio - essentialMissing * 10 + urgencyBonus + selectedBonus);
  const matchScore = Math.max(0, Math.min(100, Math.round(baseRatio)));

  return {
    recipe,
    matchScore,
    matchedIngredients,
    missingIngredients,
    expiringRescuedCount,
    // Keep internal ranking flexible via returned object ordering
    ...(rawScore >= 0 ? {} : {}),
  };
}

/**
 * Generates dynamic creative recipes directly from user-registered ingredients
 * so even custom ingredients (like 아보카도, 어묵, 부추, 오리고기) get immediate smart recipes!
 */
export function synthesizeCustomRecipes(
  fridge: Ingredient[],
  options: RecommendOptions
): Recipe[] {
  const activePool =
    options.focus === 'selected' && options.selectedIngredientIds?.length
      ? fridge.filter((f) => options.selectedIngredientIds!.includes(f.id) && f.quantity > 0)
      : [...fridge]
          .filter((f) => f.quantity > 0)
          .sort((a, b) => {
            const da = getDaysUntilExpiry(a.expiryDate) ?? 999;
            const db = getDaysUntilExpiry(b.expiryDate) ?? 999;
            return da - db;
          });

  if (activePool.length === 0) return [];

  const mainProteins = activePool.filter((i) => i.category === 'meat_seafood' || i.category === 'dairy_egg' || i.category === 'processed');
  const veggies = activePool.filter((i) => i.category === 'vegetable' || i.category === 'fruit');
  const grains = activePool.filter((i) => i.category === 'grain_noodle');

  const topItems = activePool.slice(0, 4);
  const mainItem = mainProteins[0] ?? topItems[0];
  const subVeggie = veggies[0] ?? topItems[1];
  const secondVeggie = veggies[1] ?? topItems[2];
  const baseCarb = grains[0];

  const dynamicRecipes: Recipe[] = [];

  // 1) Custom Stir-fry / Rice Bowl
  if (topItems.length >= 2) {
    const featuredNames = [mainItem, subVeggie, secondVeggie]
      .filter((x): x is Ingredient => Boolean(x))
      .filter((item, idx, arr) => arr.findIndex((t) => t.id === item.id) === idx);

    const titleCore = featuredNames.slice(0, 2).map((i) => i.name).join(' · ');
    const targetCuisine: Recipe['cuisine'] =
      options.cuisine !== '전체' ? options.cuisine : '간편·자취';

    dynamicRecipes.push({
      id: `ai-synth-bowl-${featuredNames.map((i) => i.name).join('-')}`,
      title: `${titleCore} 냉털 특제 ${baseCarb ? '덮밥' : '볶음'}`,
      description: `냉장고 속 ${featuredNames.map((i) => i.name).join(', ')} 재료를 우선 소진하기 위해 AI가 조합한 원팬 맞춤 레시피입니다.${options.userNote ? ` ("${options.userNote}" 반영)` : ''}`,
      cuisine: targetCuisine,
      cookTimeMinutes: 15,
      servings: 1,
      difficulty: '초급',
      ingredients: featuredNames.map((item, idx) => ({
        name: item.name,
        amount: `${Math.max(1, Math.min(item.quantity, item.unit === 'g' ? 150 : 1))}${item.unit}`,
        essential: idx === 0,
      })),
      steps: [
        `${featuredNames.map((i) => i.name).join(', ')} 재료를 한입 크기로 먹기 좋게 손질합니다.`,
        `팬에 식용유 1.5스푼을 두르고 단단한 재료부터 중강불에서 2~3분 볶아 향을 냅니다.`,
        `${mainItem.name}과 나머지 재료를 넣고 간장 1.5스푼, 올리고당(또는 설탕) 반 스푼, 다진 마늘·후추로 간을 맞춰 볶습니다.`,
        `${baseCarb ? `${baseCarb.name}을(를) 따뜻하게 준비해 그릇에 담고 볶은 재료를 올려 완성합니다.` : '접시에 담아 통깨나 참기름을 살짝 둘러 마무리합니다.'}`,
      ],
      chefTip: '기호에 따라 고추장이나 굴소스 1스푼을 더하면 완전히 다른 풍미의 덮밥으로 즐길 수 있습니다.',
      tags: ['AI맞춤조합', '원팬요리', '임박재료소진'],
      isAiGenerated: true,
    });
  }

  // 2) Custom Warm Soup / Hotpot if >= 2 items
  if (topItems.length >= 2) {
    const soupItems = topItems.slice(0, 3);
    dynamicRecipes.push({
      id: `ai-synth-soup-${soupItems.map((i) => i.name).join('-')}`,
      title: `${soupItems.map((i) => i.name).slice(0, 2).join(' ')} 맑은 전골·국`,
      description: `남은 ${soupItems.map((i) => i.name).join(', ')}을(를) 한 냄비에 깔끔하게 끓여내어 재료 낭비를 줄이는 따뜻한 국물 요리입니다.`,
      cuisine: options.cuisine !== '전체' ? options.cuisine : '한식',
      cookTimeMinutes: 18,
      servings: 2,
      difficulty: '초급',
      ingredients: soupItems.map((item, idx) => ({
        name: item.name,
        amount: `${Math.max(1, Math.min(item.quantity, item.unit === 'g' ? 150 : 1))}${item.unit}`,
        essential: idx === 0,
      })),
      steps: [
        `냄비에 물 600ml와 국간장 1.5스푼(또는 멸치액젓·참치액 1스푼)을 넣고 끓입니다.`,
        `손질한 ${soupItems[0].name}을(를) 먼저 넣고 중불에서 5분간 우려냅니다.`,
        `${soupItems.slice(1).map((i) => i.name).join(', ')}을(를) 넣고 재료가 익을 때까지 5~6분 더 끓입니다.`,
        `소금·후추로 최종 간을 맞추고 따뜻할 때 바로 식탁에 올립니다.`,
      ],
      chefTip: '얼큰한 맛을 원하시면 고춧가루 1스푼과 청양고추를 추가해 보세요.',
      tags: ['AI맞춤조합', '국물요리', '재료소진'],
      isAiGenerated: true,
    });
  }

  return dynamicRecipes;
}

export function getLocalRecommendations(
  fridge: Ingredient[],
  options: RecommendOptions
): ScoredRecipe[] {
  const preferredIds =
    options.focus === 'selected' && options.selectedIngredientIds
      ? new Set(options.selectedIngredientIds)
      : undefined;

  const synthesized = synthesizeCustomRecipes(fridge, options);
  const allRecipes = [...CURATED_RECIPES, ...synthesized];

  const filtered = allRecipes.filter((r) => {
    if (options.cuisine !== '전체' && r.cuisine !== options.cuisine) return false;
    if (options.maxCookTime !== null && r.cookTimeMinutes > options.maxCookTime) return false;
    if (options.userNote && options.userNote.trim().length > 0) {
      const q = options.userNote.trim().toLowerCase();
      const text = `${r.title} ${r.description} ${r.tags.join(' ')} ${r.ingredients.map((i) => i.name).join(' ')}`.toLowerCase();
      // Boost/keep if matches note OR synthesized custom recipe
      if (!r.isAiGenerated && text.includes(q)) return true;
      // Don't strictly filter out curated recipes if few match, we'll rank them below
    }
    return true;
  });

  const scored = filtered.map((r) => scoreRecipeAgainstFridge(r, fridge, preferredIds));

  // Rank based on focus mode + user note relevance
  const noteLower = options.userNote?.trim().toLowerCase() ?? '';
  scored.sort((a, b) => {
    const aNoteHit =
      noteLower &&
      `${a.recipe.title} ${a.recipe.description} ${a.recipe.tags.join(' ')}`.toLowerCase().includes(noteLower)
        ? 25
        : 0;
    const bNoteHit =
      noteLower &&
      `${b.recipe.title} ${b.recipe.description} ${b.recipe.tags.join(' ')}`.toLowerCase().includes(noteLower)
        ? 25
        : 0;

    if (options.focus === 'expiring') {
      const scoreA = a.expiringRescuedCount * 35 + a.matchScore + aNoteHit + (a.recipe.isAiGenerated ? 12 : 0);
      const scoreB = b.expiringRescuedCount * 35 + b.matchScore + bNoteHit + (b.recipe.isAiGenerated ? 12 : 0);
      return scoreB - scoreA;
    }

    if (options.focus === 'selected' && preferredIds && preferredIds.size > 0) {
      const hitsA = a.matchedIngredients.filter((m) => preferredIds.has(m.fridgeIngredient.id)).length;
      const hitsB = b.matchedIngredients.filter((m) => preferredIds.has(m.fridgeIngredient.id)).length;
      const scoreA = hitsA * 40 + a.matchScore + aNoteHit + (a.recipe.isAiGenerated ? 15 : 0);
      const scoreB = hitsB * 40 + b.matchScore + bNoteHit + (b.recipe.isAiGenerated ? 15 : 0);
      return scoreB - scoreA;
    }

    // best_match
    const scoreA = a.matchScore + a.expiringRescuedCount * 10 + aNoteHit;
    const scoreB = b.matchScore + b.expiringRescuedCount * 10 + bNoteHit;
    return scoreB - scoreA;
  });

  return scored;
}

function buildAIPrompt(fridge: Ingredient[], options: RecommendOptions): string {
  const active =
    options.focus === 'selected' && options.selectedIngredientIds?.length
      ? fridge.filter((i) => options.selectedIngredientIds!.includes(i.id) && i.quantity > 0)
      : fridge.filter((i) => i.quantity > 0);

  const inventoryLines = active
    .map((i) => {
      const days = getDaysUntilExpiry(i.expiryDate);
      return `- ${i.name} (${i.quantity}${i.unit}, 보관: ${i.storage}, 유통기한: ${formatDDayLabel(days)})`;
    })
    .join('\n');

  const focusDesc =
    options.focus === 'expiring'
      ? '유통기한이 임박한(D-3 이하) 식재료를 최우선으로 소진하는 레시피를 추천해 주세요.'
      : options.focus === 'selected'
        ? '사용자가 선택한 식재료들을 중심으로 조합한 레시피를 추천해 주세요.'
        : '보유한 식재료를 최대한 많이 활용하고 추가 장보기가 적은 레시피를 추천해 주세요.';

  return `당신은 한국 가정식 및 자취 요리 전문 AI 셰프입니다.
아래 냉장고 보유 식재료를 바탕으로 실용적이고 맛있는 맞춤형 레시피 3가지를 추천해 주세요.

[보유 식재료]
${inventoryLines || '(등록된 식재료 없음 - 기본 재료로 가능한 간단한 레시피 추천)'}

[조건]
- 추천 초점: ${focusDesc}
- 요리 스타일: ${options.cuisine}
- 조리 시간 제한: ${options.maxCookTime ? `${options.maxCookTime}분 이내` : '제한 없음'}
- 추가 요청: ${options.userNote?.trim() || '없음'}

반드시 아래 JSON 배열 형식으로만 응답하세요 (마크다운 코드블록 없이 순수 JSON):
[
  {
    "title": "레시피 이름",
    "description": "한두 문장의 매력적인 설명",
    "cuisine": "한식 | 양식 | 중식 | 일식 | 간편·자취 | 다이어트 중 하나",
    "cookTimeMinutes": 15,
    "servings": 1,
    "difficulty": "초급 | 중급 | 고급 중 하나",
    "ingredients": [
      { "name": "식재료명(보유 식재료 이름과 최대한 일치)", "amount": "분량", "essential": true, "substitute": "대체 재료(선택)" }
    ],
    "steps": ["1단계 설명", "2단계 설명", "3단계 설명"],
    "chefTip": "요리 꿀팁 한 문장",
    "tags": ["태그1", "태그2"]
  }
]`;
}

function parseAIRecipeJSON(rawText: string): Recipe[] {
  const cleaned = rawText
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();

  const start = cleaned.indexOf('[');
  const end = cleaned.lastIndexOf(']');
  const jsonSlice = start !== -1 && end !== -1 ? cleaned.slice(start, end + 1) : cleaned;
  const parsed = JSON.parse(jsonSlice) as Array<Partial<Recipe>>;

  if (!Array.isArray(parsed)) {
    throw new Error('AI 응답이 레시피 목록 형식이 아닙니다.');
  }

  return parsed.map((item, idx) => ({
    id: `ai-live-${Date.now()}-${idx}`,
    title: item.title || `AI 맞춤 레시피 #${idx + 1}`,
    description: item.description || '냉장고 보유 식재료를 활용해 AI가 생성한 레시피입니다.',
    cuisine: (['한식', '양식', '중식', '일식', '간편·자취', '다이어트'].includes(item.cuisine || '')
      ? item.cuisine
      : '한식') as Recipe['cuisine'],
    cookTimeMinutes: Number(item.cookTimeMinutes) || 15,
    servings: Number(item.servings) || 1,
    difficulty: (['초급', '중급', '고급'].includes(item.difficulty || '')
      ? item.difficulty
      : '초급') as Recipe['difficulty'],
    ingredients: Array.isArray(item.ingredients) ? item.ingredients : [],
    steps: Array.isArray(item.steps) ? item.steps : [],
    chefTip: item.chefTip || '간은 취향에 맞게 가감해 주세요.',
    tags: Array.isArray(item.tags) ? [...item.tags, 'AI추천'] : ['AI추천'],
    isAiGenerated: true,
  }));
}

export async function generateLiveAIRecipes(
  fridge: Ingredient[],
  options: RecommendOptions,
  settings: AISettings
): Promise<ScoredRecipe[]> {
  if (!settings.apiKey.trim()) {
    throw new Error('API 키가 입력되지 않았습니다.');
  }

  const prompt = buildAIPrompt(fridge, options);
  let rawText = '';

  if (settings.provider === 'gemini') {
    const model = settings.model.trim() || 'gemini-2.0-flash';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(settings.apiKey.trim())}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.7,
          responseMimeType: 'application/json',
        },
      }),
    });

    if (!res.ok) {
      const errBody = await res.text();
      throw new Error(`Gemini API 오류 (${res.status}): ${errBody.slice(0, 180)}`);
    }

    const data = await res.json();
    rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
  } else if (settings.provider === 'openai') {
    const model = settings.model.trim() || 'gpt-4o-mini';
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${settings.apiKey.trim()}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.7,
        messages: [
          { role: 'system', content: 'You output strictly valid JSON arrays in Korean.' },
          { role: 'user', content: prompt },
        ],
      }),
    });

    if (!res.ok) {
      const errBody = await res.text();
      throw new Error(`OpenAI API 오류 (${res.status}): ${errBody.slice(0, 180)}`);
    }

    const data = await res.json();
    rawText = data?.choices?.[0]?.message?.content ?? '';
  }

  if (!rawText) {
    throw new Error('AI로부터 빈 응답을 받았습니다.');
  }

  const recipes = parseAIRecipeJSON(rawText);
  const preferredIds =
    options.focus === 'selected' && options.selectedIngredientIds
      ? new Set(options.selectedIngredientIds)
      : undefined;

  return recipes.map((r) => scoreRecipeAgainstFridge(r, fridge, preferredIds));
}
