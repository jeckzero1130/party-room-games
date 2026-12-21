import { continueRender, delayRender, staticFile } from 'remotion'

const faces: Array<[family: string, file: string, weight: string]> = [
  ['Pretendard', 'fonts/Pretendard-SemiBold.woff2', '600'],
  ['Pretendard', 'fonts/Pretendard-Bold.woff2', '700'],
  ['Pretendard', 'fonts/Pretendard-ExtraBold.woff2', '800'],
  ['Pretendard', 'fonts/Pretendard-Black.woff2', '900'],
  // 웹사이트 메인 타이틀과 같은 폰트 (단일 굵기 → 굵기 범위로 등록해 가짜 볼드 방지)
  ['Hakgyoansim Dunggeunmiso', 'fonts/HakgyoansimDunggeunmisoB.otf', '100 900'],
]

let started = false
export function loadFonts() {
  if (started || typeof document === 'undefined') return
  started = true
  const handle = delayRender('폰트 로딩')
  Promise.all(
    faces.map(async ([family, file, weight]) => {
      const face = new FontFace(family, `url(${staticFile(file)})`, { weight })
      document.fonts.add(await face.load())
    }),
  )
    .then(() => continueRender(handle))
    .catch((e) => {
      console.error(e)
      continueRender(handle)
    })
}
