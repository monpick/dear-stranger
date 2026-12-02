# Dear Stranger ✉️

> 낯선 사람에게 보내는 익명 엽서 교환 — 엽서 한 장, 답장은 딱 한 번. 그리고 매일 밤, 봉인된 한 문장.

**Dear Stranger**는 차마 꺼내지 못한 말을 적어 다시 만나지 않을 한 사람에게 보내고, 누군가의 엽서를 받아 단 한 번 답하는 작은 웹 프로젝트입니다. 채팅도, 사진도, 팔로우도 없습니다. 대신 하루의 끝에 돌아오는 사람을 위해 **오늘 밤의 봉인된 한 문장**과 **달빛 출석 기록**이 있습니다.

- 배포 주소: <https://monpick.github.io/dear-stranger/>
- 문의·신고: <monpick.contact@gmail.com>
- © 2026 Dear Stranger

![데스크톱 미리보기](preview-desktop.png)
![모바일 미리보기](preview-mobile.png)

---

## 1. 바로 쓰기

### 로컬에서
```bash
# 설치 없이 파일 열기 (macOS / Linux / Windows)
open index.html        # macOS
xdg-open index.html    # Linux
# Windows는 index.html 더블 클릭

# 로컬 서버 (권장: 이미지·다운로드 검증용)
python3 -m http.server 8000
# → http://localhost:8000/
```

### GitHub Pages 배포 (라이브)

이 저장소는 **`gh-pages` 브랜치의 `/ (root)`** 에서 서빙됩니다. `main`과 `gh-pages`는 같은 내용을 담고 있으니, 수정할 때는 양쪽에 함께 푸시하세요.

```bash
# 최초 배포(이미 완료된 상태)
git init -b main
git add .
git commit -m "Dear Stranger: anonymous postcard exchange"
git remote add origin https://github.com/monpick/dear-stranger.git
git push -u origin main
git checkout -b gh-pages && git push -u origin gh-pages && git checkout main

# 이후 수정
python3 tools/build.py            # src/ → index.html 재생성
git add -A && git commit -m "..."
git push origin main
git push origin main:gh-pages     # gh-pages도 같은 커밋으로 갱신
```

`gh-pages`를 푸시하면 1~2분 뒤 <https://monpick.github.io/dear-stranger/> 가 갱신됩니다. Pages 설정은 **Settings → Pages → Source: Deploy from a branch → `gh-pages` / `/ (root)`** 입니다.

---

## 2. 파일 구성

```
dear-stranger/
├─ index.html                 # 웹앱 전체 (CSS·JS·SVG 인라인, 외부 요청은 GA4 태그 하나뿐)
├─ about.html                 # 프로젝트 소개 (그림·우표 갤러리)
├─ privacy.html               # 개인정보처리방침 (영/한)
├─ terms.html                 # 이용약관 (영/한, 저작권·DMCA 조항)
├─ 404.html                   # GitHub Pages 404
├─ google1928ecafbcec13ef.html # Search Console 소유 확인
├─ og-cover.png               # OG/Twitter 카드 (1200×630)
├─ preview-desktop.png        # 1440px 전체 화면
├─ preview-mobile.png         # 390px 전체 화면
├─ preview-opening-closed.png # 여는 장면 · 1440×900 · 봉인된 봉투 (국문)
├─ preview-opening-opened.png # 여는 장면 · 1440×900 · 봉투가 열려 엽서가 나온 순간 (국문)
├─ preview-opening-mobile.png # 여는 장면 · 390×844 · 봉인된 봉투 (국문)
├─ preview-opening-*-en.png · preview-opening-mobile-open.png  # 영문·모바일 열린 상태 (참고)
├─ robots.txt · sitemap.xml
├─ assets/
│  ├─ page.css                # about/privacy/terms/404 공용 스타일 (같은 밤)
│  ├─ stars.svg               # 별밭 타일 (CSS 배경, 1,000px 반복)
│  ├─ cards/                  # 자체 제작 엽서 그림 4종 (WebP 1080×1440 + PNG 600×800)
│  ├─ stamps/                 # 자체 디자인 우표 14종 (SVG)
│  ├─ postmark.svg            # 소인 SVG
│  └─ fonts/                  # OFL 웹폰트 8종 + 라이선스 3종
├─ supabase/
│  ├─ schema.sql              # PostgreSQL 스키마 (RPC·RLS·1회 답장 제약)
│  └─ adapter.js              # REST/RPC 어댑터 (설정 전에는 비활성)
├─ src/                       # index.html의 소스 조각
│  ├─ shell.html · styles.css · markup.html
│  ├─ stamps.js · i18n.js · notes.js · seeds.js · app.js
├─ tools/
│  ├─ build.py                # src/ → index.html
│  └─ export-svg.py           # 앱의 우표·소인을 assets/*.svg로 추출
└─ tests/
   ├─ core-tests.js           # 코어 로직 단위 테스트 (페이지 안에서 실행)
   ├─ logic.test.py           # 단위 테스트 러너 (Chromium)
   ├─ e2e.test.py             # E2E·반응형·다운로드·시각 검증 + 미리보기 생성
   ├─ og-cover.html           # OG 커버 렌더 소스
   └─ artifacts/              # 테스트가 내려받은 PNG, report.json
```

`index.html`은 **폰트·이미지·스타일을 밖에서 불러오지 않습니다.** 폰트는 저장소 안의 WOFF2 서브셋이고, 별밭은 로컬 SVG입니다. CDN·광고 차단 환경, 오프라인에서도 동일하게 보입니다. (E2E가 외부 요청이 GA4 호스트뿐인지와 로컬 자산 누락 0건을 검사합니다.) 사이트가 외부에서 불러오는 유일한 것은 아래 9절의 Google Analytics 4 태그입니다.

### 다시 빌드하기
`index.html`은 `src/`를 이어 붙인 결과물입니다. 소스를 고쳤다면:
```bash
python3 tools/build.py       # index.html 재생성
python3 tools/export-svg.py  # 우표·소인 SVG 파일 재추출 (그림을 고쳤을 때만)
```

---

## 3. 기능

### 3-1. 여는 장면 — 봉인된 비밀 편지봉투 (Opening)
- 첫 화면에는 소개글도 버튼도 없습니다. 밤하늘 한가운데 **달빛 금박 밀랍 인장이 찍힌 편지봉투 한 통**이 떠 있고, 위에 한 줄만 놓입니다 — *"지금 이 시간, 어딘가에서 도착한 편지가 있어요."* 아래 작은 안내는 *"눌러서 봉인을 풀어 보세요."*
- 봉투를 누르면 왁스 인장이 빛났다가 깨지고, 플랩이 3D로 젖혀지며, 안에서 **낯선 도시의 엽서 한 장**이 스르르 올라옵니다. 엽서에는 그 도시의 우표·소인이 찍혀 있고(**Kyoto 01:42 / Lisbon 03:15 / Reykjavík 00:26 / Cape Town 02:07**), 카드를 눌러 뒤집으면 낯선 사람이 쓴 전문을 읽습니다.
- 엽서 아래에 **`나도 털어놓고 날려 보내기`(→ #/write)** 와 **`다른 엽서 더 열어보기`(→ #/read)** 두 갈래가 나타납니다.
- 오늘 도착하는 편지는 날짜 시드로 정해지므로, 같은 날에는 같은 도시의 편지가, 다음 날에는 다른 도시의 편지가 옵니다. 첫 화면으로 돌아오면 봉투는 다시 봉인됩니다.
- 키보드만으로도 열 수 있습니다(봉투가 실제 `button`, 열린 뒤 초점은 엽서로). `prefers-reduced-motion`에서는 애니메이션 없이 즉시 열린 상태로 보입니다.
- 밀랍 인장이 열리는 순간은 GA4에 `seal_open` 이벤트로 남습니다(개인 식별 정보 없음).

### 3-2. 오늘 밤, 당신에게 건네는 한 문장 (Tonight's Sealed Note)
- **매일 자정에 새로 봉해지는 달빛 봉투.** 누르기 전까지 문장은 DOM에도 없고, 봉투 위 왁스 씰만 보입니다.
- 열면 왁스 씰이 깨지며 **오늘의 한 문장 + 오늘 밤의 질문**이 드러납니다. 32개 문장이 날짜 시드로 순환하므로 같은 날에는 누구나 같은 문장을, 다음 날에는 다른 문장을 만납니다.
- `이 문장에 답하기`를 누르면 질문이 **엽서 쓰기 화면까지 따라와** 우체통(오늘 힘든 날)과 함께 놓입니다.
- 하루가 지나면 다시 봉인됩니다. 열어 둔 채 자정을 넘기면 탭으로 돌아오는 순간 새 봉인이 보입니다.

### 3-3. 밤의 기록 (Nightly Moon Log)
- 하루 끝에 엽서를 **읽거나 남기면** 그 밤이 기록되고, 달이 **14분의 1씩 차오릅니다.**
- 최근 14일의 밤이 작은 달 점으로 늘어섭니다. 오늘 밤은 테두리로 표시됩니다.
- 점수·잔소리 대신 “오늘 하루도 잘 건너왔네요” 같은 문장만 남깁니다. 연속으로 오지 않아도 달은 줄지 않습니다.
- 기록은 `localStorage`에만 남습니다.

### 3-4. 엽서 쓰기
- **감정별 우체통 4종**: 💌 못 다한 말(Unsaid Words) · 🌙 오늘 힘든 날(Heavy Night) · 🌱 미래의 나에게(Future Me) · ✈️ 낯선 도시 안부(Faraway Hello).
- **그림 4종** 중 선택, **우표 14종** 중 하나를 골라 붙임.
- 280자 제한, 이름·도시는 선택. 쓰는 동안 **뒷면 미리보기**가 실시간으로 갱신되고, 눌러서 앞뒷면을 뒤집어 볼 수 있습니다.
- 보내면 성공 화면에서 바로 **1080×1350 PNG** 또는 **1080×1920 스토리 PNG** 저장, 다른 엽서 읽기, 우표 수첩으로 이동.

### 3-5. 엽서 읽기 · 딱 한 번의 답장
- 우체통을 고르고 **한 장씩 무작위로** 뽑습니다. 피드도, 목록도 없습니다.
- 앞면(그림) ↔ 뒷면(글·우표·소인) **3D 플립**.
- 원문은 영어·한국어·일본어·스페인어. **“번역 보기”** 토글로 현재 UI 언어 번역을 원문과 함께 읽습니다. 기계번역이 아니라 직접 쓴 번역문입니다.
- 답장은 **정확히 1회**, 200자. 우표 한 장을 붙여 보내면 그 카드는 영구히 닫히고, 채팅창은 생기지 않습니다.
- 내가 쓴 답장은 PNG로 저장해 공유할 수 있습니다(내가 쓴 글만 내보냄).

### 3-6. 우표 수첩 (Stamp Passport)
- 엽서를 보내거나 답장할 때마다 **기념 우표가 수첩에 붙습니다.** 고른 우표가 이미 있으면 아직 없는 우표가 대신 들어옵니다.
- 14칸 그리드, 수집 날짜와 경로(보낸 엽서/답장), 진행률 바, 보낸 엽서·답장·읽은 엽서 수.

### 3-7. SNS 공유용 이미지
- Canvas로 **1080×1350(4:5 피드)** / **1080×1920(9:16 스토리)** PNG 생성.
- 새 야경 프레임: 심야 그라디언트, 별밭, 가는 금빛 판화 테두리, 달빛 속 그림, 금빛 세리프 글, 크림 잉크 소인.
- 글씨가 길면 잘라내지 않고 **여섯 줄에 들어올 때까지 활자를 줄입니다.**
- 파일명 예: `dear-stranger-night-2026-12-01.png`, 스토리는 `-story`가 붙습니다.

### 3-8. 다국어
- 브라우저 언어를 감지해 **영어 기본 / 한국어 자동**, 헤더의 `EN · KO`로 언제든 전환. `?lang=ko` 강제도 지원.
- UI 문자열 181개(새 봉인·달빛 문구 포함)를 손으로 번역했고, 단위 테스트가 두 언어의 키 집합이 완전히 같은지 검사합니다.

### 3-9. 저장
- 기본은 **localStorage**(`dearstranger:v1`) — 서버 없이 GitHub Pages에서 즉시 완전 동작.
- 저장값이 깨져 있으면 백업(`dearstranger:v1:backup`)을 남기고 기본 상태로 복구합니다.

---

## 4. 디자인·타이포그래피·저작권 (100% 자체 제작 + OFL 폰트)

**밤의 무드**: 깊은 남색 `#05060f`–`#1a1d3a` 하늘, 안개 진 보랏빛 `#7860c8`, 달빛 금빛 `#f3c68f`, 라벤더 `#c7b8f5`. 고정된 하늘 레이어(별밭 SVG 두 겹, 달무리, 안개 블러) 위에 물체가 떠 있습니다. **첫 화면은 봉인된 편지봉투 한 통**입니다 — 종이 결(미세한 결 겹과 feTurbulence 그레인), 금빛 실선 테두리, 접힌 자리의 그림자, 달빛 금박 왁스 인장, 그리고 봉투 아래로 번지는 달빛 웅덩이. 봉투는 4.5° 젖혀 3D로 떠 있고(12초 주기로 8px 호흡), 주변에 금빛 불티가 천천히 오릅니다. 인장이 깨질 때는 빛 번짐 → 인장 축소·소멸 → 플랩 젖힘(rotateX) → 엽서 상승(1.4초, z-index 단계 전환으로 봉투 앞으로) 순서로 이어집니다. `prefers-reduced-motion`에서는 별의 깜빡임·불티·봉투의 부유가 멈추고, 여는 동작은 즉시 완료됩니다.

| 자산 | 제작 방식 | 라이선스 |
|---|---|---|
| 엽서 그림 4종 | 이 프로젝트를 위해 생성한 오리지널 일러스트 (리소그래프 4색 팔레트) | © 2026 Dear Stranger |
| 우표 14종 | SVG로 직접 그린 벡터 (두루미·달·새싹·종이비행기·등대·고래·선인장·꽃가지·자전거·고양이·찻잔·열쇠·제비·나침반), 천공·소인 포함 | © 2026 Dear Stranger |
| 소인 | SVG 원형 소인 + 물결 소거선, 날짜·도시를 매번 그림 | © 2026 Dear Stranger |
| 별밭·종이 질감·안개 | 생성한 `assets/stars.svg` + CSS 그라디언트·인라인 SVG `feTurbulence` | 자체 제작 |
| 폰트 | **Cormorant Garamond**(표제·이탤릭), **Gowun Batang**(한글·본문), **Plus Jakarta Sans**(작은 라벨) — OFL 원본 TTF를 WOFF2로 서브셋해 `assets/fonts/`에 동봉 | SIL OFL 1.1 (`OFL-*.txt` 3종 동봉) |

- 스톡 사진, 외부 아이콘 세트, 스크레이핑한 이미지 **없음**. 폰트도 런타임에 불러오지 않고 저장소에서만 로드합니다.
- 한글 폰트는 상용 11,172자를 모두 담아 사용자가 어떤 글자를 써도 같은 얼굴로 보입니다(약 470KB, 브라우저 캐시).
- 사진 업로드 기능 자체가 없어 타인 저작물·초상권 침해 경로를 차단합니다.
- 사용자가 쓴 글의 저작권은 사용자에게 있고, 서비스는 표시·저장에 필요한 범위만 사용합니다(`terms.html` 3조).

---

## 5. Supabase 연결 (선택, 추후 실시간 글로벌 모드)

기본 모드에는 서버가 없습니다. 다른 나라 사용자와 실제로 주고받으려면:

1. Supabase 프로젝트 생성 → SQL Editor에서 `supabase/schema.sql` 실행.
2. `index.html` 하단에 어댑터를 추가:
```html
<script src="supabase/adapter.js"></script>
<script>
  window.DS_DB = DS.createRemoteAdapter({
    url: 'https://xxxx.supabase.co',
    anonKey: 'eyJ...'   // 공개 키. 테이블 직접 접근은 RLS로 차단됨
  });
</script>
```
3. 앱의 세 지점을 어댑터 호출로 교체: `drawCard()` → `DS_DB.draw(mailbox)`, `sendPostcard()` → `DS_DB.send({...})`, `sendReply()` → `DS_DB.reply({...})`.

스키마가 서버에서 강제하는 것:
- `ds_replies(postcard_id)` **고유 인덱스** → 두 번째 답장은 DB가 거부(23505).
- 테이블 직접 권한 없음, `SECURITY DEFINER` RPC만 `anon`에 허용.
- 기기 식별은 `sha256(device_secret + salt)` 해시뿐 — IP·쿠키·계정 없음.
- 하루 전송 20통 제한, 신고(`ds_reports`), 작성자 본인 삭제(`remove_my_postcard`), 1년 만료.

> 어댑터는 아직 `index.html`에 연결하지 않았습니다. 네트워크 경로가 없는 상태로 검증을 마치기 위해서입니다.

---

## 6. 검증

```bash
python3 tests/logic.test.py   # 코어 로직 단위 테스트 (93개)
python3 tests/e2e.test.py     # 브라우저 E2E + 미리보기·여는 장면 재생성 (273개)
```

**최종 결과: 단위 93/93, E2E 273/273 통과, 콘솔 에러 0 · 페이지 에러 0 · 실패 요청 0 · GA4 외 외부 요청 0 · 깨진 이미지 0 · 가로 오버플로우 0.**

E2E가 실제 클릭으로 확인하는 것:
- 1440 / 1280 / 390 / 360px에서 홈·쓰기·읽기·우표 수첩·소개 화면의 오버플로우와 이미지
- **여는 장면**: 봉인된 상태에서 두 갈래 버튼이 숨겨져 있고 엽서가 aria-hidden → 봉투 클릭 → 왁스 인장이 깨지고 엽서가 올라오며 도시·현지 시각·소인·우표가 채워짐 → 카드 뒤집기 → `나도 털어놓고 날려 보내기`가 쓰기 화면을 엶 → 첫 화면으로 돌아오면 다시 봉인 → 국문/영문·1440×900·390×844 스크린샷 5장을 매번 다시 만듦
- **폰트 3종 실제 로드 여부(`document.fonts.check`)와 표제/본문의 계산된 글꼴**
- **오늘 밤의 봉인**: 처음엔 봉인 상태이고 문장이 DOM에 없음 → 눌러서 열기 → 문장·질문 표시 → 오늘 날짜로 기억 → 새로고침해도 열린 채 → 다른 날짜면 다시 봉인 → 질문이 쓰기 화면까지 따라옴
- **달의 기록**: 14칸, 열기 전 0개 → 봉인을 열면 오늘 밤이 켜지고 달이 차오름, 문구가 점수처럼 보이지 않음
- 엽서 작성 → 미리보기 → 전송 → **4:5·9:16 PNG 다운로드**(1080×1350 / 1080×1920, PIL로 크기·비어있지 않음 확인)
- 엽서 뽑기 → 플립 → 번역 보기 → 빈 답장 거부 → 답장 1회 → 잠금 유지(화면 이동 후에도)
- 언어 전환(EN↔KO), 브라우저 언어 자동 감지(ko-KR)
- 우표 수집(중복 선택 시 새 우표), 수첩 카운트·진행률
- 새로고침 후 저장 유지, 저장값 손상 시 복구
- about/privacy/terms 정적 페이지, OG 커버 생성
- **소스 감사**: 이전 디자인의 폰트 참조 0건, 참조된 로컬 파일 누락 0건, 폰트 폴더가 정확히 배포 세트와 일치, OFL 라이선스 3종 동봉

`tests/artifacts/report.json`에 전체 체크 277개가 남습니다.

---

## 7. 운영 기준 (비사업자 · 해외 이용자)

- **광고**: 홈 하단에 “Advertisement” 라벨이 붙은 **빈 여백**만 있습니다. 가짜 예시 광고 카드는 넣지 않았습니다. 실제 애드센스를 붙일 때 이 영역만 교체하면 됩니다.
- **개인정보**: 기본 모드에서 엽서·답장·이름·도시는 서버로 나가지 않습니다. 달의 기록과 봉인 여부도 브라우저 안에만 있습니다. 밖으로 나가는 것은 9절의 익명 방문 통계(GA4) 하나입니다.
- **해외 이용자**: 영문 기본, GDPR/CCPA에 맞춘 열람·삭제 안내, 관할 법 조항 명시.
- **신고 창구**: `monpick.contact@gmail.com` (저작권·악성 콘텐츠, 7일 내 처리 원칙).
- **연령**: 만 14세 이상.

---

## 8. 알려진 한계

- 기본 모드는 **이 브라우저에만** 저장됩니다. 다른 기기로 엽서가 가지 않습니다(시드 엽서 16장으로 읽기 흐름은 완전히 동작).
- 실시간 배포 기능은 `supabase/`를 연결해야 켜집니다.
- 저장값을 지우면 우표 수첩과 달의 기록도 함께 사라집니다. 계정이 없는 구조의 대가입니다.
- 오늘 밤의 봉인은 기기 시계의 날짜를 따릅니다. 날짜를 바꾸면 봉인도 바뀝니다.
- 한글 폰트 2종(약 900KB)은 첫 방문에 내려받습니다. 이후에는 캐시되며, 로딩 동안에는 시스템 명조로 먼저 그립니다(`font-display: swap`).

---

## 9. 웹 분석 — Google Analytics 4

인스타그램 홍보로 들어오는 유입을 보기 위해 사이트 다섯 페이지 모두에 GA4 태그를 넣었습니다.

| 항목 | 값 |
|---|---|
| 계정 | `monpick.contact@gmail.com` 의 애널리틱스 계정 (기존 `G-3ND611MRX6`와 **별도 속성**) |
| 속성 이름 | Dear Stranger |
| 측정 ID | **`G-Q60RC1267P`** |
| 웹 스트림 | Dear Stranger — GitHub Pages · <https://monpick.github.io/dear-stranger/> · 스트림 ID `16456634237` |
| 표준 시간대 / 통화 | 대한민국 (GMT+09:00) / 대한민국 원 (KRW) |
| 데이터 보관 | 14개월 (사용자 데이터) |

- **어디서 보나**: <https://analytics.google.com> → 속성 선택 `Dear Stranger` → **보고서 → 실시간**에서 지금 접속한 사람, **보고서 → 획득 → 트래픽 획득**에서 인스타그램(`instagram.com` / `l.instagram.com`) 등 유입 경로, **참여도 → 페이지 및 화면**에서 어느 화면을 보는지.
- **해시 라우팅도 집계**: 이 앱은 화면을 `#/write`, `#/read`처럼 해시로 바꿉니다. 화면을 옮길 때마다 `page_view` 이벤트를 보내므로 우체통·쓰기·읽기·우표 수첩·소개 중 어디에 머무는지가 보고서에 남습니다(`src/app.js`의 `trackView`).
- **켜지 않은 것**: Google 신호, 광고 개인화. 측정 ID 외에 사용자 ID·이메일·엽서 내용은 보내지 않습니다.
- **거부**: 브라우저에서 이 사이트 쿠키를 막거나 Google 애널리틱스 거부 부가기능을 쓰면 됩니다. 브라우저가 Do Not Track 또는 Global Privacy Control을 보내면 태그 자체를 불러오지 않습니다. 이 내용은 `privacy.html` 03항(영/한)과 일치합니다.
- **테스트**: E2E가 다섯 페이지의 태그 1회 삽입, `config` 1회·광고 신호 차단, 화면 이동 시 `page_view` 전송, GPC일 때 태그 미삽입, 정책 문구 일치를 검사합니다. 외부 요청은 GA 호스트만 허용하고 다른 외부 요청은 0건이어야 통과합니다.
