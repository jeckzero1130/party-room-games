import React from 'react'
import { Composition } from 'remotion'
import { Promo, TOTAL } from './Promo'
import { loadFonts } from './fonts'
import { FPS, H, W } from './theme'

loadFonts()

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="PartyRoomPromo" component={Promo} durationInFrames={TOTAL} fps={FPS} width={W} height={H} defaultProps={{ vertical: false }} />
    {/* 세로 쇼츠 1080×1920 — 같은 장면·오디오, 레이아웃만 세로용 */}
    <Composition id="PartyRoomPromoShorts" component={Promo} durationInFrames={TOTAL} fps={FPS} width={H} height={W} defaultProps={{ vertical: true }} />
  </>
)
