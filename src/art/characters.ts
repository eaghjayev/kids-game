import { C } from '../theme';

const zig = (cx: number, cy: number, r1: number, r2: number, from: number, to: number, n: number) => {
  let d = '';
  for (let i = 0; i <= n * 2; i++) {
    const a = ((from + ((to - from) * i) / (n * 2)) * Math.PI) / 180;
    const r = i % 2 ? r1 : r2;
    d += `${i ? 'L' : 'M'}${(cx + r * Math.cos(a)).toFixed(1)} ${(cy + r * 0.92 * Math.sin(a)).toFixed(1)}`;
  }
  return `${d}Z`;
};
const c = (x: number, y: number, r: number, f: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
const l = (d: string, s: string, w: number) => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const p = (d: string, f: string) => `<path d="${d}" fill="${f}"/>`;

const boot = (x: number) =>
  p(`M${x} 88H${x + 14}V100C${x + 22} 100 ${x + 26} 104 ${x + 26} 110H${x}Z`, C.tomato) + p(`M${x - 1} 86H${x + 15}V92H${x - 1}Z`, C.tomatoDeep);

/** Ёжик в красных резиновых сапогах. Поле 140×112. */
export const HEDGEHOG = (mood: 'happy' | 'think' | 'joy') =>
  boot(36) + boot(72) +
  p(zig(58, 58, 57, 45, 118, 372, 15), C.ink) +
  p(zig(58, 60, 45, 35, 130, 366, 11), '#7B3358') +
  p('M66 40C86 32 104 42 112 56C120 60 132 64 134 71C135 77 128 80 120 81C112 92 88 96 60 94C44 92 44 50 66 40Z', '#FFD9AE') +
  p('M70 42C64 30 78 24 84 34C86 38 82 43 78 44Z', '#F3B985') +
  c(133, 69, 6.5, C.ink) + c(131, 67, 2, C.white) +
  c(92, 74, 7, C.pink) +
  (mood === 'joy'
    ? l('M97 60C99 55 106 55 108 60', C.ink, 3.6) + p('M104 76C112 78 118 76 122 73C122 84 108 88 104 76Z', C.tomatoDeep)
    : c(102, 59, 5, C.ink) + c(103.8, 57, 1.8, C.white) +
      (mood === 'think' ? l('M94 48C98 45 103 45 106 47', C.ink, 3) + l('M110 79C113 78 116 78 119 79', C.ink, 3) : l('M106 78C111 82 118 81 122 77', C.ink, 3)));
export const HEDGEHOG_BOX = '0 0 140 112';

/** Ворона. Поле 120×100. */
export const CROW =
  l('M54 78V94M66 78V94M48 95H60M62 95H74', C.sunDeep, 4) +
  p('M8 76C24 72 30 46 50 38C52 20 86 14 92 38C98 64 78 84 52 84C38 84 22 84 8 76Z', C.ink) +
  p('M22 68C36 66 44 48 66 52C70 70 52 80 22 68Z', '#7B3358') +
  p('M90 30L116 40L91 47Z', C.sun) + p('M91 40L116 40L91 47Z', C.sunDeep) +
  c(80, 33, 7.5, C.white) + c(82, 33.5, 3.6, C.ink) + l('M62 22L58 12M68 19L67 9M74 18L76 9', C.ink, 4);
export const CROW_BOX = '0 0 120 100';

/** Голова гусеницы смотрит вправо. Поле 100×110. */
export const CATERPILLAR_HEAD =
  l('M38 26C36 14 28 8 20 8M60 24C62 12 70 6 80 8', C.ink, 4) + c(19, 9, 6, C.tomato) + c(81, 9, 6, C.tomato) +
  c(50, 62, 42, C.leaf) + c(38, 54, 11, C.white) + c(66, 54, 11, C.white) + c(41, 56, 6, C.ink) + c(69, 56, 6, C.ink) + c(43, 53, 2, C.white) + c(71, 53, 2, C.white) +
  c(27, 74, 6, C.pink) + c(78, 74, 6, C.pink) + p('M42 74C48 80 58 80 64 74C64 90 42 90 42 74Z', C.tomatoDeep);

export const WING =
  p('M100 60C70 -10 4 -4 6 40C8 66 50 78 100 66Z', C.beet) + p('M100 62C50 64 20 84 34 108C48 130 88 116 100 72Z', C.tomato) +
  c(42, 32, 13, C.sun) + c(68, 46, 7, C.pink) + c(60, 96, 10, C.sun);
export const BUTTERFLY_BODY =
  l('M14 22C12 12 8 6 2 4M26 22C28 12 32 6 38 4', C.ink, 3) + `<rect x="10" y="18" width="20" height="100" rx="10" fill="${C.leaf}"/>` + c(20, 26, 13, C.leaf) +
  c(15, 24, 3, C.ink) + c(25, 24, 3, C.ink) + l('M15 31C18 34 22 34 25 31', C.ink, 2) + l('M11 52H29M11 68H29M11 84H29', C.leafDeep, 3);

export const SUNFLOWER =
  l('M50 160V60', C.leafDeep, 7) + p('M50 130C30 134 16 122 12 108C30 104 46 114 50 130Z', C.leaf) + p('M50 112C70 116 84 104 88 90C70 86 54 96 50 112Z', C.leaf) +
  Array.from({ length: 14 }, (_, i) => `<ellipse transform="rotate(${(i * 360) / 14} 50 46)" cx="50" cy="14" rx="8.5" ry="15" fill="${i % 2 ? C.sunDeep : '#FFE066'}"/>`).join('') +
  c(50, 46, 22, C.ink) + c(43, 43, 3, C.white) + c(57, 43, 3, C.white) + l('M41 51C46 57 54 57 59 51', C.white, 3);

export const SPROUT = l('M50 96C50 70 48 60 50 46', C.leafDeep, 7) + p('M50 52C30 54 16 40 14 22C34 20 50 32 50 52Z', C.leaf) + p('M50 46C52 26 68 14 88 16C88 36 72 48 50 46Z', '#4DBB68');

export const CLOUD = p('M40 96C6 96 4 54 38 52C40 14 96 8 108 40C146 28 176 90 132 96Z', C.white) + p('M40 96C22 96 12 84 13 72C40 88 110 92 152 70C152 84 146 94 132 96Z', '#D5EEFA');
export const DROP = p('M50 4C74 40 90 56 90 78C90 102 72 116 50 116C28 116 10 102 10 78C10 56 26 40 50 4Z', C.white) + p('M22 78C22 94 32 104 46 107C34 110 14 100 14 80C14 68 20 58 26 50C24 60 22 68 22 78Z', '#CDEBFA');

/** Банка: задняя стенка и блик рисуются отдельно, ягоды лежат между ними. Поле 200×230. */
export const JAR_BACK = p('M44 30H156C156 44 184 48 184 76V196C184 216 172 226 152 226H48C28 226 16 216 16 196V76C16 48 44 44 44 30Z', '#FFFFFF') + `<rect x="38" y="16" width="124" height="18" rx="7" fill="#FFE3EA"/>`;
export const JAR_FRONT = l('M30 84V180', '#FFFFFF', 9) + l('M30 198V200', '#FFFFFF', 9);
export const JAR_LID = `<rect x="30" y="8" width="140" height="30" rx="9" fill="${C.leaf}"/>` + `<rect x="30" y="26" width="140" height="12" rx="6" fill="${C.leafDeep}"/>` + l('M52 14V20M76 14V20M100 14V20M124 14V20M148 14V20', '#7ED08F', 5);

export const berry = (color: string, shade: string) =>
  c(50, 54, 40, color) + p('M78 26C98 46 92 90 54 94C82 78 90 52 78 26Z', shade) + `<ellipse cx="34" cy="42" rx="7" ry="10" fill="#FFFFFF" opacity="0.55"/>` + p('M50 20C40 24 32 18 28 10C40 6 48 10 50 20C52 8 62 4 74 8C70 18 60 24 50 20Z', C.leaf);

export const HOME_SCALES =
  p('M94 40H106V130H94Z', C.woodDeep) + p('M56 128H144V140H56Z', C.woodDeep) + `<g transform="rotate(-9 100 44)"><rect x="16" y="38" width="168" height="12" rx="6" fill="${C.wood}"/></g>` + c(100, 44, 11, C.sun) +
  l('M26 58L6 92M26 58L46 92M174 32L154 66M174 32L194 66', C.ink, 2.5) + p('M0 90H52C50 106 2 106 0 90Z', C.tomato) + p('M148 64H200C198 80 150 80 148 64Z', C.sky);

export const ICONS = {
  home: p('M50 14L90 50H78V84H58V60H42V84H22V50H10Z', C.milk),
  again: l('M76 34A32 32 0 1 0 82 56', C.milk, 11) + p('M84 14V44H54Z', C.milk),
  gear: Array.from({ length: 8 }, (_, i) => `<rect transform="rotate(${i * 45} 50 50)" x="42" y="10" width="16" height="80" rx="5" fill="${C.ink}"/>`).join('') + c(50, 50, 29, C.ink) + c(50, 50, 13, C.sun),
  next: p('M34 16L74 50L34 84Z', C.milk),
  close: l('M26 26L74 74M74 26L26 74', C.milk, 13),
  sound: p('M12 38H30L54 16V84L30 62H12Z', C.leafDeep) + l('M66 36C74 44 74 56 66 64M78 24C94 40 94 60 78 76', C.leafDeep, 8),
} as const;

/** Указательный палец; кончик в точке (30, 8). Поле 100×110. */
export const HAND =
  `<path d="M22 14C22 2 40 2 40 14V44C44 38 56 40 57 48C62 43 72 46 73 54C78 50 88 54 88 63V78C88 96 76 106 58 106H50C38 106 32 100 26 90L10 66C4 56 14 48 22 56Z" fill="${C.white}" stroke="${C.ink}" stroke-width="5" stroke-linejoin="round"/>` + l('M57 50V64M73 56V66', C.ink, 4);
