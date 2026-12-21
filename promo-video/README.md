# 파티룸 게임 홍보 영상 (Remotion)

웹사이트와 **별개**의 영상 프로젝트입니다. 사이트 코드(`../src`)는 건드리지 않습니다.

- 출력 (둘 다 60fps · 30초(1800프레임) · H.264 + AAC 스테레오, 같은 장면·오디오)
  - 가로: `out/party-room-games-promo.mp4` — 1920×1080 (컴포지션 `PartyRoomPromo`)
  - 세로 쇼츠: `out/party-room-games-promo-shorts.mp4` — 1080×1920 (컴포지션 `PartyRoomPromoShorts`)
    - 캡션은 상단, 실제 화면은 가운데(사이트 콘텐츠 열이 폭에 맞게), 하단에 4가지 게임 진행 표시 + 주소
- 화면은 모두 **실제 배포 사이트**를 Playwright로 플레이하며 찍은 2배 해상도 스크린샷입니다.
  - 시계를 가짜로 제어해 타이머·카운트다운·그림 공개 애니메이션을 원하는 순간에 촬영
  - 노래 미리듣기는 무음 파일로 대체, 앨범 아트(mzstatic) 요청은 차단
  - '어둠 속 그림'은 영상용으로 캡처 브라우저의 로컬 사용 기록만 조정해 '고양이' 제시어가 나오게 하고 마우스로 그림

## 사용법

```bash
npm install
npm run audio     # public/audio/*.wav 합성 (배경음 + 효과음, numpy 필요)
npm run capture   # 배포 사이트에서 public/shots/*.jpg 다시 촬영 (약 3분)
npm run studio    # 미리보기
npm run render         # 가로 out/party-room-games-promo.mp4
npm run render:shorts  # 세로 out/party-room-games-promo-shorts.mp4
```

Chrome 다운로드가 막힌 환경에서는 `--browser-executable=<chrome-headless-shell 경로>`를 render 명령에 붙이세요.

## 구성

| 장면 | 내용 |
| --- | --- |
| 인트로 | 타이틀(학교안심 둥근미소) + 게임 아이콘 |
| READY | 홈 → 멤버 입력 → 랜덤 팀 → 게임 선택 |
| GAME 1 몸으로 말해요 | 제시어 전환, 정답/패스 플래시, 점수 상승, 5초 경고, +4점 |
| GAME 2 어둠 속 그림 | 불 끄고 그리기 → 불 켜짐 → 그림 공개 |
| GAME 3 텔레파시 포즈 | 5·4·3·2·1 → STOP! |
| GAME 4 노래 맞추기 | 장르 선택 → 진행자용 정답 → 팀 +1 |
| FINAL | 3등부터 순위 공개, 우승 |
| 아웃트로 | 사이트 주소 |

## 오디오

외부 음원 없이 `scripts/make-audio.py`로 직접 합성합니다.

- 배경음: 120 BPM 오리지널 일렉트로 팝 30초 (C–G–Am–F, 킥·클랩·하이햇·베이스·아르페지오·리드)
- 효과음: 웹사이트 `src/lib/audio.ts`의 효과음 레시피(정답·패스·틱·시작·종료·공개·드럼롤·팡파르)를 그대로 옮겨 합성
  + 영상 전용(전환 휙, 팝, 클릭, 불 끄기/켜기, 반짝, 타이핑)

## 폰트·라이선스

- Pretendard (SIL OFL 1.1), 학교안심 둥근미소 B (SIL OFL 1.1) — `public/fonts/`
- Remotion은 개인·3인 이하 회사는 무료, 그 이상은 회사 라이선스가 필요합니다 (https://remotion.dev/license).
