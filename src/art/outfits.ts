import { C } from '../theme';

const c = (x: number, y: number, r: number, f: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
const l = (d: string, s: string, w: number) => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const p = (d: string, f: string) => `<path d="${d}" fill="${f}"/>`;
/** Всё, что на голове, рисуется вокруг точки (0,0) и садится ёжику на лоб */
const head = (body: string) => `<g transform="translate(90 40) rotate(17)">${body}</g>`;
const flower = (x: number, y: number, f: string) => [0, 72, 144, 216, 288].map((a) => c(+(x + 4.5 * Math.cos((a * Math.PI) / 180)).toFixed(1), +(y + 4.5 * Math.sin((a * Math.PI) / 180)).toFixed(1), 3.8, f)).join('') + c(x, y, 3, C.sunDeep);

export type Slot = 'head' | 'eyes' | 'neck';
export type Gift = { id: string; name: string; slot: Slot; art: string };

/** По одному подарку на гряду; рисуются поверх ёжика (поле 140×112) */
export const GIFTS: Gift[] = [
  { id: 'straw', name: 'Соломенная шляпа', slot: 'head', art: head(p('M-21 -2C-20 -28 20 -28 21 -2Z', '#FFE58A') + p('M-22 -9H22V-1H-22Z', C.tomato) + `<ellipse cx="0" cy="1" rx="37" ry="6.5" fill="${C.sunDeep}"/>`) },
  { id: 'scarf', name: 'Тёплый шарф', slot: 'neck', art: l('M56 88C74 99 98 98 113 86', C.sky, 11) + l('M66 92L58 108', C.sky, 11) + l('M74 90V100M88 92V101M101 88L103 97', C.white, 3.5) },
  { id: 'glasses', name: 'Круглые очки', slot: 'eyes', art: l('M92 57L70 50', C.tomato, 3.5) + `<circle cx="102" cy="59" r="11" fill="#FFFFFF" fill-opacity="0.35" stroke="${C.tomato}" stroke-width="3.5"/>` + l('M113 58L119 61', C.tomato, 3.5) },
  { id: 'bow', name: 'Бантик', slot: 'head', art: head(p('M0 -6C-12 -24 -28 -20 -26 -6C-28 8 -12 10 0 -6Z', C.tomato) + p('M0 -6C12 -24 28 -20 26 -6C28 8 12 10 0 -6Z', C.tomato) + c(0, -6, 7, C.tomatoDeep) + c(-17, -7, 3, C.milk) + c(17, -7, 3, C.milk)) },
  { id: 'tie', name: 'Галстук-бабочка', slot: 'neck', art: p('M84 92L62 82V104Z', C.plum) + p('M84 92L106 82V104Z', C.plum) + c(84, 92, 6, C.sun) + c(70, 92, 2.5, C.sun) + c(98, 92, 2.5, C.sun) },
  { id: 'party', name: 'Праздничный колпак', slot: 'head', art: head(p('M-18 0L0 -42L18 0C8 5 -8 5 -18 0Z', C.teal) + l('M-13 -11L13 -5M-8 -23L9 -18', C.sun, 4.5) + c(0, -42, 6.5, C.pink)) },
  { id: 'shades', name: 'Тёмные очки', slot: 'eyes', art: l('M94 54L70 48', C.ink, 4) + p('M89 51H117C119 66 109 71 102 70C94 70 88 64 89 51Z', C.ink) + l('M95 56L100 62', C.white, 3) },
  { id: 'wreath', name: 'Венок из цветов', slot: 'head', art: head(l('M-26 4C-14 -8 14 -8 26 4', C.leafDeep, 6) + flower(-24, 2, C.pink) + flower(-11, -5, C.white) + flower(2, -7, C.tomato) + flower(14, -4, C.white) + flower(25, 3, C.pink)) },
  { id: 'medal', name: 'Медаль', slot: 'neck', art: l('M66 84L84 98L104 86', C.tomato, 6) + c(84, 101, 10.5, C.sunDeep) + c(84, 101, 7.5, C.sun) + p('M84 95L86 99.5L90.5 100L87 103L88 107.5L84 105L80 107.5L81 103L77.5 100L82 99.5Z', C.milk) },
  { id: 'chef', name: 'Поварской колпак', slot: 'head', art: head(p('M-17 -8C-34 -14 -24 -36 -10 -30C-6 -44 12 -44 14 -30C30 -34 34 -12 17 -8Z', C.white) + p('M-18 -12H18V2C8 6 -8 6 -18 2Z', '#E9DFF2')) },
  { id: 'crown', name: 'Корона урожая', slot: 'head', art: head(p('M-23 2L-27 -26L-12 -13L0 -34L12 -13L27 -26L23 2C10 7 -10 7 -23 2Z', C.sun) + p('M-24 -4L-23 2C-10 7 10 7 23 2L24 -4C10 1 -10 1 -24 -4Z', C.sunDeep) + c(0, -34, 4, C.tomato) + c(-27, -26, 3.5, C.sky) + c(27, -26, 3.5, C.sky)) },
];
export const giftArt = (id?: string) => GIFTS.find((g) => g.id === id)?.art ?? '';

/** Корзинка с подарком. Поле 120×110. */
export const BASKET = (open: boolean) =>
  l('M22 56C22 4 98 4 98 56', C.woodDeep, 7) +
  (open ? p('M18 52L34 30L52 48L70 26L86 48L102 34L104 56H16Z', C.pink) : p('M14 56C20 32 44 38 60 30C78 38 100 32 106 56Z', C.tomato) + [[36, 46], [60, 42], [84, 46]].map(([x, y]) => c(x!, y!, 4, C.milk)).join('')) +
  p('M12 54H108L98 100C97 105 92 107 88 107H32C28 107 23 105 22 100Z', C.wood) + l('M20 70H100M24 86H96', C.woodDeep, 4) + l('M42 58L46 104M60 58V104M78 58L74 104', C.woodDeep, 4) + `<rect x="8" y="50" width="104" height="11" rx="5.5" fill="${C.woodDeep}"/>`;

export const SUN = Array.from({ length: 8 }, (_, i) => `<rect transform="rotate(${i * 45} 50 50)" x="45" y="4" width="10" height="18" rx="5" fill="${C.sunDeep}"/>`).join('') + c(50, 50, 25, C.sun) + c(42, 47, 3, C.ink) + c(58, 47, 3, C.ink) + l('M42 56C46 61 54 61 58 56', C.ink, 3);
export const WATER = p('M50 6C70 38 84 52 84 70C84 90 68 98 50 98C32 98 16 90 16 70C16 52 30 38 50 6Z', C.sky) + p('M28 70C28 82 36 88 46 90C34 92 22 84 22 70C22 62 28 54 34 48C30 58 28 64 28 70Z', C.white);

export const TABS = {
  path: l('M30 90C30 70 74 72 74 54C74 38 28 40 28 22', C.ink, 13) + c(28, 16, 12, C.ink),
  games: p('M10 44C10 22 90 22 90 44L94 74C94 86 80 88 74 78L68 68H32L26 78C20 88 6 86 6 74Z', C.ink) + l('M30 38V56M21 47H39', C.milk, 6) + c(66, 42, 5, C.milk) + c(76, 53, 5, C.milk),
  garden: p('M50 60C24 62 12 46 12 22C38 20 50 36 50 60Z', C.ink) + p('M50 60C52 36 64 24 90 24C90 48 76 62 50 60Z', C.ink) + l('M50 56V78', C.ink, 9) + p('M12 92C16 72 84 72 88 92Z', C.ink),
  hero: p('M8 78L14 66L6 56L17 48L14 34L28 34L32 20L44 28L54 16L62 29L76 24L76 40C90 46 92 60 96 66C96 76 84 78 70 80Z', C.ink) + c(70, 56, 5, C.milk),
} as const;
