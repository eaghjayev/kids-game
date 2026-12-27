/** Палитра дачи: одна тёмная краска (свёкла) вместо чёрного и чистые цвета урожая. */
export const C = {
  ink: '#4A1736',
  soil: '#5E2140',
  soilDark: '#451530',
  sun: '#FFCB2E',
  sunDeep: '#F7A81B',
  tomato: '#F0412E',
  tomatoDeep: '#C22A2A',
  leaf: '#2F9E52',
  leafDeep: '#17663C',
  lime: '#B4DB4C',
  sky: '#55B9EA',
  skyDeep: '#2A8CC4',
  pink: '#FF8FAE',
  beet: '#B3225F',
  plum: '#6B3FA0',
  lilac: '#B3A2F0',
  teal: '#2DB8A3',
  wood: '#D98E4A',
  woodDeep: '#A5602F',
  milk: '#FFF7EC',
  white: '#FFFFFF',
} as const;

export const F = {
  bold: 'BalsamiqSans_700Bold',
} as const;

/** Шрифты для задания «найди букву»: с засечками, круглый, рукописный, узкий */
export const LETTER_FONTS = ['BalsamiqSans_700Bold', 'PTSerif_700Bold', 'Comfortaa_700Bold', 'Neucha_400Regular', 'Oswald_600SemiBold'] as const;
