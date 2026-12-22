# 🎉 파티룸 게임

파티룸에서 친구들과 **한 기기(iPad 권장)로 함께** 즐기는 팀 대결 게임 모음입니다.
정적 사이트(GitHub Pages)로 동작하며 서버·로그인·AI API 호출이 없습니다.
화면과 제시어는 **한국어 · English · 日本語** 중에서 고를 수 있습니다 (첫 화면 설정).

👉 **플레이: https://partyroomgames.github.io/party-room-games/**

## 게임 흐름

```
멤버 입력 → 팀 만들기(2·3·4인 1조 랜덤) → 게임 선택 → 주제 선택 → 플레이 → (반복) → 최종 결과
```

| 게임 | 방식 |
| --- | --- |
| 🙆 몸으로 말해요 | 팀당 60초, 몸짓으로 설명 · `정답(+1)` / `패스` |
| 🌑 어둠 속 그림 맞추기 | 팀당 5번, 10초 동안 **보이지 않는 선**으로 그리기 → 불이 켜지면 맞히기 · 그리기 전 패스 1회 |
| 🧘 텔레파시 포즈 | 팀당 5번, 카운트다운 시작과 함께 제시어 공개 → 5초 뒤 STOP! 다른 팀이 `동일함(+1)` / `다름` 판정 |
| 🎵 노래 맞추기 | 모든 팀 동시 참여, 10곡. iTunes 30초 미리듣기 재생, 먼저 맞힌 팀 +1 |

주제: 게임(에이펙스 · 오버워치 · 롤 · 발로란트 · 일반 게임), 영화, 아이돌, 동물, 음식, 스포츠, 직업, 랜덤

노래 맞추기 주제: 게임 OST, 아이돌, 발라드, 힙합, 트로트, 팝송, J-POP, 동요(장르별 50곡), 랜덤

- 화면 위 **점수 바**는 항상 보이고, 누르면 **점수 패널**(팀별 ±1, 게임별 점수, 되돌리기 1단계)이 열립니다.
- 점수는 이벤트 로그(`{teamId, game, delta, reason, ts}`)의 합으로 계산합니다.
- 진행 중인 게임은 자동 저장되어 새로고침/앱 재실행 후 **이어하기**가 됩니다.
- 완료된 게임 기록은 이 기기에 최대 50건 저장됩니다.

## 개발

```bash
npm install
npm run dev          # http://localhost:5173/
npm test             # 팀 배정·점수 계산 단위 테스트 (Vitest)
npm run build        # 타입 검사 + 프로덕션 빌드 (dist/)
npm run validate:words   # 제시어 데이터 스키마·중복·개수 검사
npm run verify:songs     # 모든 곡이 iTunes 미리듣기를 반환하는지 확인 (네트워크 필요, 수 분 소요)
```

기술 스택: Vite · React · TypeScript · Zustand(persist) · Tailwind CSS v4 · HashRouter · vite-plugin-pwa · Vitest

## GitHub Pages 배포

1. GitHub에 저장소를 만들고 이 코드를 `main` 브랜치에 푸시합니다.
2. 저장소 **Settings → Pages → Build and deployment → Source**를 **GitHub Actions**로 바꿉니다.
3. `main`에 푸시할 때마다 `.github/workflows/deploy.yml`이 테스트 → 데이터 검사 → 빌드 → 배포합니다.
4. 사이트 기본 경로는 배포할 때 Pages 설정에서 자동으로 정해집니다(`<이름>.github.io` 저장소면 `/`, 그 밖에는 `/<저장소 이름>/`). 저장소 이름이나 소유자를 바꿔도 코드를 고칠 필요가 없습니다.

## iPad에서 쓰기

- Safari로 접속 → 공유 → **홈 화면에 추가**하면 전체 화면 앱처럼 실행되고 오프라인에서도 열립니다
  (노래 맞추기만 인터넷이 필요합니다).
- 게임 중에는 화면 꺼짐 방지(Wake Lock)를 요청합니다. 지원하지 않는 기기에서는 무시됩니다.
- iOS는 첫 터치 전에는 소리를 낼 수 없어서, "시작" 버튼을 누를 때 오디오를 활성화합니다.
- 상단 🔊 버튼으로 효과음·진동을 끌 수 있습니다.

## 데이터 편집

### 제시어 `src/data/words/{topic}.json`

```json
{ "id": "movie-001", "topic": "movie", "sub": null,
  "word": "타이타닉", "en": "Titanic", "ja": "タイタニック",
  "emoji": "🚢", "games": ["charades", "pose", "drawing"], "difficulty": 1 }
```

- `topic`: `game | movie | idol | animal | food | sports | job` (파일 이름과 같아야 함)
- `sub`: 게임 주제만 `apex | overwatch | lol | valorant | general`, 나머지는 `null`
- `games`: 이 단어를 낼 수 있는 게임 (`charades` 몸으로 말해요, `pose` 포즈, `drawing` 그림)
- 제시어 데이터는 모든 게임이 공유하지만 사용 기록은 게임별로 따로 관리합니다. 같은 게임 안에서만 중복 출제를 막고, 다른 게임에서는 같은 제시어가 다시 나올 수 있습니다.
- `word`(한국어) · `en` · `ja`: 각 언어에서 실제로 쓰는 용어로 적습니다 (예: Frag Grenade → 세열 수류탄). 맵 이름은 넣지 않습니다.
- 기준: 주제당 100개 이상, 게임 세부 분류도 각 100개 이상 (`npm run validate:words`가 검사)
- 이미지는 쓰지 않고 이모지만 사용합니다 (저작권·링크 깨짐 방지).

### 노래 `src/data/songs/{topic}.json`

`topic`: `gameost` · `idol` · `ballad` · `hiphop` · `trot` · `pop` · `jpop` · `kids`

```json
{ "title": "Let It Go", "artist": "Idina Menzel", "hint": "겨울왕국", "itunesQuery": "Let It Go Idina Menzel",
  "en": { "hint": "Frozen" }, "ja": { "hint": "アナと雪の女王" } }
```

- `en` · `ja`(선택): 그 언어로 보여 줄 제목·가수·힌트. 없으면 원래 값을 씁니다.

- 주제당 50곡 이상, 한 판에 10곡을 무작위로 냅니다. 주제 곡이 모자라면 다른 주제 곡으로 채웁니다.
- 재생 시 `https://itunes.apple.com/search?term=...&media=music&country=US`로 미리듣기 URL을 찾습니다.
  찾지 못하면 그 곡은 자동으로 건너뜁니다.
- `trackId`: iTunes 곡 id. 앱은 다음에 나올 곡들을 `https://itunes.apple.com/lookup?id=...`로 **한 번에** 조회해 요청 수를 줄입니다
  (iTunes는 짧은 시간에 요청이 많으면 403·429를 돌려줌). `trackId`가 없거나 조회에 실패하면 곡별 검색으로 대신합니다.
- 연결 오류(403·429·타임아웃)는 간격을 늘려 가며 fetch와 JSONP로 번갈아 다시 시도하고, 그래도 안 되면 재시도 화면을 보여 줍니다.
- 곡을 추가·수정한 뒤에는 `npm run verify:songs -- --write`로 확인 겸 `trackId`를 기록하고, ❌·⚠️ 곡은 검색어(`itunesQuery`)를 고치거나 교체하세요.

## 알려진 제한

- 노래 맞추기는 iTunes 미리듣기에 의존합니다. 한국 스토어(KR)는 음악 검색 결과가 없어 미국 스토어(US)를 씁니다. 곡이 내려가면 자동으로 건너뜁니다.
- `verify:songs`를 프록시 환경에서 돌릴 때는 `NODE_USE_ENV_PROXY=1`을 붙이세요(Node 내장 fetch는 프록시 변수를 읽지 않음).
- 한 팀의 차례 도중 새로고침하면 그 팀의 차례가 처음부터 다시 시작됩니다(이미 얻은 점수는 유지).
- 기록은 같은 기기·같은 브라우저의 localStorage에만 저장됩니다.
