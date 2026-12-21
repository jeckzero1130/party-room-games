import React from 'react'
import { Composition } from 'remotion'
import { Promo, TOTAL } from './Promo'
import { loadFonts } from './fonts'
import { FPS, H, W } from './theme'

loadFonts()

export const RemotionRoot: React.FC = () => (
  <Composition id="PartyRoomPromo" component={Promo} durationInFrames={TOTAL} fps={FPS} width={W} height={H} />
)
