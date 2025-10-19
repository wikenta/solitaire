export type CardTheme = {
  width: number
  height: number
  cornerFontPx: number
  centerFontPx: number
  stackOverlapRatio: number // 0..1, visible part of overlapped card height
}

export const cardTheme: CardTheme = {
  width: 80,
  height: 120,
  cornerFontPx: 16,
  centerFontPx: 44,
  stackOverlapRatio: 0.3,
}



