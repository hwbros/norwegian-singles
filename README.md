# 🇳🇴 Norwegian Singles Method - 클라우드 배포 가이드

태블릿, 스마트폰 등 모바일 기기에서 사용할 수 있도록 클라우드에 배포하는 방법입니다.

## 📱 배포 후 사용 방법

배포가 완료되면 **어떤 기기에서든** 웹브라우저로 접속 가능합니다:
- 📱 스마트폰 (iOS/Android)
- 📱 태블릿 (iPad/Android Tablet)
- 💻 PC/Mac
- ⌚ 스마트워치 (브라우저 지원 시)

---

## 🚀 배포 옵션

### 옵션 1: Railway (추천 ⭐)

**장점**: 가장 쉬움, 무료 티어 제공, GitHub 연동

#### 단계별 가이드

1. **GitHub에 코드 업로드**
   ```bash
   # 새 레포지토리 생성 후
   git init
   git add .
   git commit -m "Initial commit"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/norwegian-singles.git
   git push -u origin main
   ```

2. **Railway 가입 및 배포**
   - [railway.app](https://railway.app) 접속
   - GitHub로 로그인
   - "New Project" → "Deploy from GitHub repo" 클릭
   - 방금 만든 레포지토리 선택
   - 자동으로 배포됨!

3. **환경 변수 설정**
   - Railway 대시보드에서 프로젝트 선택
   - "Variables" 탭 클릭
   - 추가:
     ```
     SESSION_SECRET = (아무 랜덤 문자열)
     NODE_ENV = production
     ```

4. **도메인 설정**
   - "Settings" → "Domains" → "Generate Domain"
   - 예: `norwegian-singles-xxx.up.railway.app`

5. **모바일에서 접속!**
   - 생성된 URL을 모바일 브라우저에서 열기
   - 홈 화면에 추가하면 앱처럼 사용 가능

---

### 옵션 2: Render

**장점**: 무료 티어, 자동 배포, 쉬운 설정

#### 단계별 가이드

1. **GitHub에 코드 업로드** (위와 동일)

2. **Render 배포**
   - [render.com](https://render.com) 접속
   - GitHub로 로그인
   - "New" → "Web Service"
   - GitHub 레포지토리 연결
   - 설정:
     ```
     Name: norwegian-singles
     Environment: Node
     Build Command: npm install
     Start Command: npm start
     ```

3. **환경 변수 설정**
   - "Environment" 탭에서:
     ```
     SESSION_SECRET = (랜덤 문자열)
     NODE_ENV = production
     ```

4. **배포 완료**
   - URL: `norwegian-singles.onrender.com`

> ⚠️ Render 무료 티어는 15분 미사용시 슬립 모드 → 첫 접속 시 30초 대기

---

### 옵션 3: Fly.io

**장점**: 빠른 속도, 서울 리전 지원

#### 단계별 가이드

1. **Fly CLI 설치**
   ```bash
   # macOS
   brew install flyctl
   
   # Windows
   powershell -Command "iwr https://fly.io/install.ps1 -useb | iex"
   ```

2. **로그인 및 배포**
   ```bash
   fly auth login
   fly launch
   # 앱 이름 입력, 서울(nrt) 리전 선택
   
   fly secrets set SESSION_SECRET=your-random-secret
   fly deploy
   ```

3. **완료**
   - URL: `norwegian-singles.fly.dev`

---

## 📱 모바일 홈 화면에 추가하기

### iPhone/iPad
1. Safari에서 배포된 URL 열기
2. 공유 버튼 (□↑) 탭
3. "홈 화면에 추가" 선택
4. 이름 입력 후 "추가"

### Android
1. Chrome에서 배포된 URL 열기
2. 메뉴 (⋮) 탭
3. "홈 화면에 추가" 또는 "앱 설치"
4. 확인

---

## 🔐 보안 안내

- ✅ Garmin 로그인 정보는 서버 메모리에만 임시 저장
- ✅ HTTPS로 암호화 통신
- ✅ 1시간 미사용 시 자동 로그아웃
- ✅ 세션 쿠키는 httpOnly 설정
- ❌ 데이터베이스에 비밀번호 저장 안함

---

## ❓ 문제 해결

### "로그인 실패" 오류
- Garmin 이메일/비밀번호 확인
- 2단계 인증 비활성화 필요 (Garmin 설정에서)
- VPN 사용 시 해제 후 시도

### "세션 만료" 오류
- 다시 로그인하세요
- 브라우저 쿠키 삭제 후 재시도

### 배포 실패
- Node.js 버전 18 이상 필요
- `npm install` 성공 확인
- 환경 변수 SESSION_SECRET 설정 확인

---

## 📊 비용

| 플랫폼 | 무료 티어 | 유료 |
|--------|-----------|------|
| Railway | 월 $5 크레딧 | $5~/월 |
| Render | 750시간/월 | $7~/월 |
| Fly.io | 3개 VM 무료 | $1.94~/월 |

> 💡 개인 사용 시 대부분 무료 티어로 충분합니다!

---

## 🔗 관련 링크

- [Norwegian Singles Method 공식](https://norwegiansingles.run/)
- [r/NorwegianSinglesRun](https://reddit.com/r/NorwegianSinglesRun)
- [LacTrace 페이스 계산기](https://lactrace.com/norwegian-singles)
