# 🧊 냉털앱 (Nengtul App)

냉장고·냉동실·실온에 남은 식재료를 직접 등록하고 유통기한(D-Day)을 관리하며, 보유 식재료를 기반으로 AI가 맞춤형 레시피를 추천해 주는 웹 애플리케이션입니다.

## ✨ 주요 기능

1. **식재료 직접 등록 & 스마트 관리 (`내 냉장고`)**
   - 원하는 어떤 식재료든 **직접 입력 등록** 가능 (또는 자주 쓰는 한국 식재료 1클릭 자동입력 지원)
   - 보관 위치별(**냉장 / 냉동 / 실온**) 및 카테고리별 필터링·검색·정렬
   - **유통기한 D-Day 자동 계산** (`D-Day`, `D-3 이하 임박`, `기한 만료` 알림)
   - `-` / `+` 버튼으로 빠른 수량 조절 및 메모 관리

2. **AI 맞춤형 레시피 추천 (`AI 레시피 추천`)**
   - **임박 재료 우선 털기**: 유통기한이 임박한 재료를 최우선으로 소진하는 레시피 추천
   - **최고 일치율 추천**: 추가 장보기 없이 지금 바로 만들 수 있는 메뉴 추천
   - **원하는 재료 직접 조합**: 사용자가 고른 재료로 스마트 조합 레시피 생성
   - **이원화 AI 엔진**:
     - ⚡ **스마트 로컬 AI (기본·무료)**: API 키 없이 즉시 동작 (동의어 매칭 + 동적 맞춤 레시피 조합)
     - ✨ **실시간 생성형 AI (선택)**: 설정에서 Google Gemini API 키 또는 OpenAI API 키를 입력하면 실시간 LLM 레시피 생성
   - **요리 완료 재료 차감**: 요리 후 사용한 재료를 체크하면 냉장고 수량이 자동으로 차감되고 요리 기록에 남습니다.

3. **GitHub 연동 (배포 + 클라우드 데이터 동기화)**
   - **GitHub Gist / Repository 데이터 동기화**: 앱 내 상단 **`GitHub 연동`** 버튼에서 Personal Access Token(PAT)을 연결하면 PC와 모바일 간 냉장고 데이터를 비공개 Gist 또는 GitHub 저장소 JSON 파일로 백업/불러오기할 수 있습니다.
   - **GitHub Pages 자동 배포 지원**: `.github/workflows/deploy.yml`이 포함되어 있어 GitHub 저장소에 Push하면 무료 정적 웹 호스팅(GitHub Pages)으로 자동 배포됩니다.

---

## 🚀 로컬 실행 방법

```bash
npm install
npm run dev
```

테스트 및 프로덕션 빌드:

```bash
npm test
npm run build
```

---

## 🔗 GitHub 저장소 연결 및 GitHub Pages 배포 가이드

1. GitHub에서 새 저장소(예: `nengtul-app`)를 생성합니다.
2. 이 프로젝트 폴더에서 아래 명령어로 GitHub에 업로드합니다:
   ```bash
   git init
   git add .
   git commit -m "feat: 냉털앱 초기 구축"
   git branch -M main
   git remote add origin https://github.com/<내-아이디>/<저장소-이름>.git
   git push -u origin main
   ```
3. GitHub 저장소의 **Settings → Pages → Build and deployment → Source**를 **`GitHub Actions`**로 선택하면, `.github/workflows/deploy.yml`이 자동으로 빌드·배포를 완료합니다.
4. 앱 내 데이터 동기화를 원할 경우, 웹앱 상단 **`GitHub 연동`**에서 `gist` 또는 `repo` 권한이 있는 GitHub PAT를 연결하세요. (토큰은 브라우저 `localStorage`에만 저장되며 코드나 저장소에 포함되지 않습니다.)
