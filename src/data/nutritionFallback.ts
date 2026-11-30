export interface NutritionItem {
  id: string;
  name: string;
  category: string;
  servingSize: string; // e.g., "100g"
  calories: number; // kcal
  carbs: number; // g
  protein: number; // g
  fat: number; // g
  source: 'api' | 'standard_db';
}

/**
 * 식품의약품안전처 식품영양성분DB 기준 주요 식재료 및 한식 메뉴 표준 데이터 (100g 기준)
 */
export const STANDARD_NUTRITION_DB: NutritionItem[] = [
  { id: 'std-egg', name: '계란 (달걀, 생것)', category: '유제품·계란', servingSize: '100g (약 2알)', calories: 143, carbs: 0.7, protein: 12.6, fat: 9.5, source: 'standard_db' },
  { id: 'std-tofu', name: '두부', category: '가공·반찬', servingSize: '100g', calories: 84, carbs: 2.4, protein: 9.3, fat: 4.5, source: 'standard_db' },
  { id: 'std-pork-belly', name: '삼겹살 (돼지고기, 생것)', category: '육류·해산물', servingSize: '100g', calories: 331, carbs: 0, protein: 17.4, fat: 28.4, source: 'standard_db' },
  { id: 'std-chicken-breast', name: '닭가슴살 (생것)', category: '육류·해산물', servingSize: '100g', calories: 109, carbs: 0, protein: 23.1, fat: 1.2, source: 'standard_db' },
  { id: 'std-green-onion', name: '대파', category: '채소', servingSize: '100g', calories: 28, carbs: 6.2, protein: 1.4, fat: 0.2, source: 'standard_db' },
  { id: 'std-onion', name: '양파', category: '채소', servingSize: '100g', calories: 38, carbs: 8.6, protein: 1.1, fat: 0.1, source: 'standard_db' },
  { id: 'std-kimchi', name: '배추김치', category: '가공·반찬', servingSize: '100g', calories: 18, carbs: 3.1, protein: 1.7, fat: 0.3, source: 'standard_db' },
  { id: 'std-spam', name: '스팸 (통조림햄)', category: '가공·반찬', servingSize: '100g', calories: 315, carbs: 2.1, protein: 13.0, fat: 28.0, source: 'standard_db' },
  { id: 'std-tuna', name: '참치캔 (살코기)', category: '가공·반찬', servingSize: '100g', calories: 132, carbs: 0.5, protein: 24.5, fat: 3.2, source: 'standard_db' },
  { id: 'std-milk', name: '우유 (일반)', category: '유제품·계란', servingSize: '100ml', calories: 61, carbs: 4.8, protein: 3.2, fat: 3.3, source: 'standard_db' },
  { id: 'std-potato', name: '감자', category: '채소', servingSize: '100g', calories: 66, carbs: 14.8, protein: 2.0, fat: 0.1, source: 'standard_db' },
  { id: 'std-carrot', name: '당근', category: '채소', servingSize: '100g', calories: 37, carbs: 8.6, protein: 0.9, fat: 0.2, source: 'standard_db' },
  { id: 'std-garlic', name: '마늘', category: '채소', servingSize: '100g', calories: 126, carbs: 28.4, protein: 5.4, fat: 0.3, source: 'standard_db' },
  { id: 'std-chili', name: '청양고추', category: '채소', servingSize: '100g', calories: 29, carbs: 6.2, protein: 1.8, fat: 0.3, source: 'standard_db' },
  { id: 'std-zucchini', name: '애호박', category: '채소', servingSize: '100g', calories: 19, carbs: 3.9, protein: 1.2, fat: 0.2, source: 'standard_db' },
  { id: 'std-mushroom', name: '버섯 (새송이버섯)', category: '채소', servingSize: '100g', calories: 34, carbs: 6.8, protein: 2.5, fat: 0.3, source: 'standard_db' },
  { id: 'std-cheese', name: '체다치즈 (슬라이스)', category: '유제품·계란', servingSize: '100g', calories: 325, carbs: 3.1, protein: 18.5, fat: 26.2, source: 'standard_db' },
  { id: 'std-sausage', name: '소시지 (프랑크/비엔나)', category: '가공·반찬', servingSize: '100g', calories: 278, carbs: 4.5, protein: 12.8, fat: 23.1, source: 'standard_db' },
  { id: 'std-pasta', name: '스파게티면 (건면)', category: '곡물·면·빵', servingSize: '100g', calories: 365, carbs: 74.2, protein: 12.8, fat: 1.6, source: 'standard_db' },
  { id: 'std-rice', name: '쌀밥 / 즉석밥', category: '곡물·면·빵', servingSize: '100g (반 공기)', calories: 148, carbs: 32.5, protein: 2.6, fat: 0.3, source: 'standard_db' },
  { id: 'std-mandu', name: '냉동만두 (고기만두)', category: '가공·반찬', servingSize: '100g', calories: 215, carbs: 26.4, protein: 8.6, fat: 8.2, source: 'standard_db' },
  { id: 'std-bean-sprout', name: '콩나물', category: '채소', servingSize: '100g', calories: 29, carbs: 3.6, protein: 3.2, fat: 0.6, source: 'standard_db' },
  { id: 'std-spinach', name: '시금치', category: '채소', servingSize: '100g', calories: 23, carbs: 3.6, protein: 2.9, fat: 0.4, source: 'standard_db' },
  { id: 'std-kimchi-jjigae', name: '돼지고기 김치찌개', category: '한식 메뉴', servingSize: '100g (1인분 약 400g)', calories: 64, carbs: 3.8, protein: 4.9, fat: 3.3, source: 'standard_db' },
  { id: 'std-kimchi-rice', name: '김치볶음밥', category: '한식 메뉴', servingSize: '100g (1인분 약 350g)', calories: 162, carbs: 24.5, protein: 4.8, fat: 4.9, source: 'standard_db' },
  { id: 'std-dubu-jorim', name: '두부조림', category: '한식 메뉴', servingSize: '100g', calories: 118, carbs: 5.2, protein: 9.4, fat: 6.7, source: 'standard_db' },
  { id: 'std-aglio', name: '알리오 올리오 파스타', category: '양식 메뉴', servingSize: '100g (1인분 약 300g)', calories: 175, carbs: 24.8, protein: 4.6, fat: 6.3, source: 'standard_db' },
];
