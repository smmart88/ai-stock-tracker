# ⚡ AI Stock Tracker

NASDAQ AI 섹터 실시간 주가 트래커

## 배포 방법 (Vercel — 무료)

### 1단계: GitHub에 올리기
```bash
cd ai-stock-tracker
git init
git add .
git commit -m "Initial commit"
# GitHub에서 새 repository 만들고:
git remote add origin https://github.com/[YOUR_USERNAME]/ai-stock-tracker.git
git push -u origin main
```

### 2단계: Vercel 연결
1. [vercel.com](https://vercel.com) 접속 → GitHub 로그인
2. "New Project" → GitHub repository 선택
3. Framework: **Vite** 선택
4. "Deploy" 클릭

### 3단계: 환경변수 설정 (선택사항)
Vercel Dashboard → Settings → Environment Variables:
- `ANTHROPIC_API_KEY` = [Claude API 키] (AI 인사이트/뉴스용)

### 로컬 실행
```bash
npm install
npm run dev
```

## 주요 기능
- 📊 실시간 주가 (Yahoo Finance)
- 🔍 종목 검색 (Yahoo Finance Search)
- 📈 기간별 차트 (1일/1주/1개월/3개월/1년)
- 🤖 AI 애널리스트 인사이트
- 📰 AI 뉴스 생성
- 🏦 기관 보유 현황
- 📅 실적발표일
- 🌐 지수·환율·원자재 실시간
