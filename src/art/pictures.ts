import { C } from '../theme';
import { HEDGEHOG } from './characters';
import { SUN } from './outfits';

/**
 * Все картинки нарисованы вручную в SVG (поле 100×100) и лежат строками:
 * так они одинаковы на iOS и Android, не весят почти ничего и легко правятся.
 */
const leaf = (x: number, y: number, r: number, s = 1, c: string = C.leaf) =>
  `<path transform="translate(${x} ${y}) rotate(${r}) scale(${s})" d="M0 0C-9 -6 -10 -20 0 -30C10 -20 9 -6 0 0Z" fill="${c}"/>`;
const dot = (x: number, y: number, r: number, c: string = C.ink) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const line = (d: string, c: string, w: number) =>
  `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const p = (d: string, c: string) => `<path d="${d}" fill="${c}"/>`;

export const PICTURES = {
  арбуз:
    p('M2 30C2 104 98 104 98 30Z', C.leafDeep) +
    p('M10 30C12 92 88 92 90 30Z', C.lime) +
    p('M17 30C20 82 80 82 83 30Z', C.tomato) +
    [[33, 40], [50, 38], [67, 40], [40, 52], [60, 52], [50, 61]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="2.3" ry="3.6" fill="${C.ink}"/>`).join(''),
  баклажан:
    p('M62 26C84 40 82 90 46 92C12 94 10 58 32 48C44 42 46 34 50 26Z', C.plum) +
    p('M26 62C24 74 30 82 38 84C32 76 32 68 36 58Z', '#9A6BD0') +
    p('M44 32C50 18 66 16 72 28C70 38 66 36 62 32C60 40 54 40 53 33C50 37 45 38 44 32Z', C.leaf) +
    line('M60 20C60 14 64 10 70 9', C.leafDeep, 6),
  вишня:
    line('M32 64C34 40 46 22 62 14', C.leafDeep, 4) + line('M68 66C70 44 68 28 62 14', C.leafDeep, 4) +
    p('M62 14C74 4 90 8 94 20C82 26 68 24 62 14Z', C.leaf) +
    dot(30, 72, 18, C.beet) + dot(68, 74, 18, C.tomato) + dot(24, 66, 4, C.pink) + dot(62, 68, 4, '#FFB3A6'),
  гриб:
    p('M38 50C40 66 34 78 34 84C34 94 66 94 66 84C66 78 60 66 62 50Z', C.milk) +
    p('M56 50C58 66 58 78 56 91C64 90 66 88 66 84C66 78 60 66 62 50Z', '#F1D9BE') +
    p('M8 54C8 26 28 10 50 10C72 10 92 26 92 54C78 60 22 60 8 54Z', C.tomato) +
    dot(32, 32, 7, C.milk) + dot(58, 24, 5.5, C.milk) + dot(72, 42, 7, C.milk) + dot(48, 46, 5, C.milk) + dot(21, 47, 3.5, C.milk),
  дом:
    p('M20 46H80V90H20Z', C.sky) + p('M20 46H80V54H20Z', C.skyDeep) +
    p('M64 16H74V34H64Z', C.woodDeep) +
    p('M50 10L94 48H6Z', C.tomato) + p('M50 10L94 48H80L50 22L20 48H6Z', C.tomatoDeep) +
    p('M28 62H48V80H28Z', C.white) + p('M31 65H45V77H31Z', C.sun) + line('M38 64V78M30 71H46', C.white, 2.5) +
    p('M56 62H72V90H56Z', C.woodDeep) + dot(68, 77, 2, C.sun) + dot(50, 36, 5, C.sun),
  ежевика:
    line('M52 30C52 20 56 12 62 8', C.leafDeep, 4) +
    [[34, 40], [50, 38], [66, 40], [28, 53], [43, 52], [58, 52], [72, 53], [36, 66], [51, 66], [65, 66], [43, 79], [58, 79], [50, 89]]
      .map(([x, y], i) => dot(x!, y!, 9.5, i % 3 === 0 ? '#8A5CC4' : i % 3 === 1 ? C.plum : '#54308A') + dot(x! - 3, y! - 3, 2, '#C9ACEF')).join('') +
    leaf(50, 32, -70, 0.9) + leaf(50, 32, 70, 0.9) + leaf(50, 34, -30, 0.7) + leaf(50, 34, 30, 0.7),
  ёлка:
    p('M44 78H56V94H44Z', C.woodDeep) + p('M50 38L84 82H16Z', C.leafDeep) + p('M50 22L76 60H24Z', C.leaf) + p('M50 6L68 38H32Z', '#4DBB68') +
    dot(40, 52, 4, C.sun) + dot(62, 54, 4, C.tomato) + dot(32, 74, 4.5, C.pink) + dot(52, 71, 4.5, C.sun) + dot(70, 75, 4.5, C.sky) + dot(51, 30, 3.5, C.tomato),
  жук:
    line('M24 44L8 36M22 58H6M26 72L10 82M76 44L92 36M78 58H94M74 72L90 82', C.ink, 4.5) +
    line('M42 20C40 12 34 8 28 8M58 20C60 12 66 8 72 8', C.ink, 3.5) +
    p('M30 34C30 14 70 14 70 34Z', C.ink) + dot(41, 25, 4, C.white) + dot(59, 25, 4, C.white) + dot(41.5, 25.5, 2) + dot(58.5, 25.5, 2) +
    `<ellipse cx="50" cy="60" rx="30" ry="32" fill="${C.leaf}"/>` + p('M50 28C68 28 80 42 80 60C80 78 68 92 50 92Z', C.leafDeep) +
    line('M50 30V90', C.ink, 3) + dot(35, 50, 5, C.sun) + dot(38, 72, 5, C.sun) + dot(65, 50, 5, C.sun) + dot(62, 72, 5, C.sun),
  зонт:
    line('M50 16V80C50 92 34 92 34 81', C.ink, 5) +
    p('M6 54C8 28 28 14 50 14C72 14 92 28 94 54C86 47 78 47 72 54C66 46 56 46 50 54C44 46 34 46 28 54C22 47 14 47 6 54Z', C.beet) +
    p('M28 54C30 34 40 20 50 14C60 20 70 34 72 54C66 46 56 46 50 54C44 46 34 46 28 54Z', C.pink) + dot(50, 12, 3.5),
  ирис:
    line('M50 92V52', C.leafDeep, 5) + leaf(50, 94, -28, 1.5) + leaf(50, 94, 26, 1.7, C.leafDeep) +
    p('M50 50C34 44 32 20 50 6C68 20 66 44 50 50Z', C.lilac) +
    p('M50 48C34 36 14 38 10 56C22 66 42 62 50 48Z', C.plum) + p('M50 48C66 36 86 38 90 56C78 66 58 62 50 48Z', C.plum) +
    p('M50 46C42 54 42 66 50 72C58 66 58 54 50 46Z', '#54308A') +
    line('M46 49L26 54M54 49L74 54M50 52V62', C.sun, 4),
  йогурт:
    p('M22 30H78L70 92H30Z', C.white) + p('M24.5 48H75.5L72 76H28Z', C.pink) +
    p('M18 22H82V32H18Z', C.beet) + p('M60 22C66 14 78 12 86 16L82 22Z', C.pink) +
    p('M50 73C38 66 36 54 44 53C48 53 50 56 50 57C50 56 52 53 56 53C64 54 62 66 50 73Z', C.tomato) + leaf(50, 57, -55, 0.35) + leaf(50, 57, 55, 0.35),
  капуста:
    dot(50, 54, 38, C.leafDeep) + p('M12 56C10 30 30 14 48 18C30 34 28 66 44 90C26 90 13 76 12 56Z', C.leaf) + p('M88 56C90 30 70 14 52 18C70 34 72 66 56 90C74 90 87 76 88 56Z', C.leaf) +
    dot(50, 54, 24, C.lime) + p('M30 44C38 30 58 28 70 42C58 44 44 54 42 74C32 68 26 56 30 44Z', '#D6EE8C') +
    line('M50 74C50 62 56 52 66 48M54 62C58 62 62 62 66 60', C.leaf, 3),
  лейка:
    line('M62 44C84 30 96 54 74 74', C.skyDeep, 6) + line('M38 38C40 16 62 16 64 38', C.skyDeep, 6) +
    p('M34 60L14 38L20 32L42 48Z', C.skyDeep) + p('M6 36L22 22L26 32L14 42Z', C.sun) +
    p('M30 38H72L76 90H28Z', C.sky) + p('M60 38H72L76 90H62Z', C.skyDeep) + dot(46, 58, 4.5, C.white) + dot(46, 74, 4.5, C.white) + dot(37, 66, 4.5, C.white) + dot(55, 66, 4.5, C.white) + dot(46, 66, 4, C.sun),
  морковь:
    leaf(50, 34, -28, 1) + leaf(50, 34, 28, 1) + leaf(50, 36, 0, 1.15, C.leafDeep) +
    p('M50 30C70 26 78 40 70 56L52 94C51 96 49 96 48 94L30 56C22 40 30 26 50 30Z', '#FF8A25') +
    p('M58 30C70 28 78 40 70 56L52 94C62 66 66 46 58 30Z', '#E86C12') + line('M30 48H42M36 62H46M60 54H68', C.ink, 2.5),
  носок:
    p('M34 24H66V56C80 62 92 70 86 82C80 94 58 90 46 82C36 76 34 70 34 58Z', C.tomato) +
    p('M34 34H66V42H34Z', C.sun) + p('M34 48H66V56H34Z', C.white) + p('M30 10H70V26H30Z', C.white) + line('M40 13V23M50 13V23M60 13V23', C.pink, 3) +
    p('M70 58C84 64 91 71 86 82C83 88 77 90 71 90C64 80 64 68 70 58Z', C.sun),
  огурец:
    p('M20 80C4 62 22 40 42 26C58 14 80 8 90 22C98 36 84 54 68 68C52 84 32 94 20 80Z', C.leaf) +
    p('M20 80C32 90 52 78 66 64C82 48 94 34 90 22C98 36 84 54 68 68C52 84 32 94 20 80Z', C.leafDeep) +
    [[34, 58], [48, 44], [64, 32], [38, 72], [54, 60], [70, 46], [80, 28]].map(([x, y]) => dot(x!, y!, 2.6, C.lime)).join('') +
    p('M84 14C88 2 98 6 96 12C96 18 90 20 90 22Z', C.sun),
  помидор:
    p('M50 28C78 14 94 36 90 58C86 82 68 92 50 92C32 92 14 82 10 58C6 36 22 14 50 28Z', C.tomato) +
    p('M78 26C92 32 93 46 90 58C86 82 68 92 50 92C76 84 86 54 78 26Z', C.tomatoDeep) +
    p('M50 30C44 40 34 42 26 38C34 34 34 26 36 22C42 24 46 24 48 22L46 10H54L53 22C58 24 62 24 66 20C66 28 68 34 74 36C66 42 56 40 50 30Z', C.leaf) + `<ellipse cx="25" cy="52" rx="4" ry="8" fill="#FF9A86"/>`,
  редис:
    leaf(48, 40, -30, 1.1) + leaf(52, 40, 30, 1.1, C.leafDeep) + leaf(50, 40, 0, 1.2) +
    line('M50 80C50 88 48 92 42 96', C.milk, 4) + p('M50 36C76 34 82 52 74 66C68 77 58 82 50 86C42 82 32 77 26 66C18 52 24 34 50 36Z', C.beet) +
    p('M31 72C44 78 56 78 69 72C63 80 56 83 50 86C44 83 37 80 31 72Z', C.milk) + `<ellipse cx="34" cy="50" rx="4" ry="7" fill="${C.pink}"/>`,
  свёкла:
    line('M50 46C46 30 38 18 30 12M50 46V8M50 46C54 30 62 18 72 12', C.beet, 5) +
    leaf(38, 30, -34, 0.95) + leaf(50, 26, 0, 0.8) + leaf(63, 30, 36, 0.95, C.leafDeep) +
    line('M50 88C50 92 54 96 60 97', '#7E1645', 4) + p('M50 42C78 38 86 56 76 72C68 84 56 88 50 92C44 88 32 84 24 72C14 56 22 38 50 42Z', '#8E1B50') +
    p('M66 42C84 48 84 60 76 72C68 84 56 88 50 92C68 78 72 60 66 42Z', '#6B123B') + line('M32 58C36 54 42 53 46 54M30 66H40', C.pink, 3),
  тыква:
    p('M46 30C44 18 48 10 60 8L62 16C56 18 55 22 56 30Z', C.leafDeep) +
    `<ellipse cx="24" cy="60" rx="18" ry="28" fill="#E86C12"/><ellipse cx="76" cy="60" rx="18" ry="28" fill="#E86C12"/><ellipse cx="37" cy="60" rx="18" ry="31" fill="#FF8A25"/><ellipse cx="63" cy="60" rx="18" ry="31" fill="#FF8A25"/><ellipse cx="50" cy="61" rx="13" ry="32" fill="#FFA53D"/>` +
    leaf(54, 32, 78, 0.9) + line('M46 30C36 30 32 22 24 24', C.leaf, 3),
  улитка:
    p('M8 84C8 78 20 78 34 78H66C74 78 74 66 74 52C74 42 90 42 90 54C90 76 84 88 70 88H14C10 88 8 86 8 84Z', '#FF9F5A') +
    line('M78 48L74 34M86 48L90 34', '#FF9F5A', 3.5) + dot(74, 32, 4) + dot(90, 32, 4) + dot(84, 58, 2.2) + line('M80 66C83 68 86 67 88 65', C.ink, 2) +
    dot(42, 52, 30, C.beet) + line('M42 52C42 46 50 46 50 53C50 62 34 62 33 51C32 38 52 34 59 47C66 64 48 74 36 70', C.pink, 5),
  фонарь:
    line('M34 24C34 4 66 4 66 24', C.ink, 4) + p('M28 24H72L64 14H36Z', C.tomatoDeep) + p('M30 24H70L74 78H26Z', '#FFE58A') +
    p('M50 38C62 52 60 70 50 70C40 70 38 52 50 38Z', C.sunDeep) + p('M50 52C56 60 55 70 50 70C45 70 44 60 50 52Z', C.white) +
    line('M31 25L27 78M69 25L73 78', C.tomatoDeep, 4) + p('M20 78H80V90H20Z', C.tomatoDeep) + p('M24 24H76V29H24Z', C.tomato),
  хлеб:
    p('M12 50C4 30 24 20 38 22C50 14 92 18 90 42C90 48 86 50 84 52V82H16V52Z', C.woodDeep) +
    p('M12 50C4 30 20 22 34 22C52 22 66 34 58 50L56 82H16V52Z', C.wood) + p('M18 46C14 34 24 28 34 28C46 28 54 38 50 48L49 76H22V52Z', '#FFE0A8') +
    line('M68 28C74 30 76 34 76 40M78 26C82 28 84 32 84 37', '#FFE0A8', 3.5),
  цветок:
    line('M50 94V54', C.leafDeep, 5) + leaf(50, 88, -62, 0.9) + leaf(50, 82, 62, 0.9) +
    [0, 60, 120, 180, 240, 300].map((a) => `<ellipse transform="rotate(${a} 50 36)" cx="50" cy="16" rx="10" ry="14" fill="${a % 120 ? C.white : '#FFE3EA'}"/>`).join('') + dot(50, 36, 11, C.sun) + dot(47, 33, 3, C.white),
  чашка:
    line('M70 46C94 40 94 74 66 72', C.skyDeep, 7) + p('M16 38H76C76 66 68 84 60 86H32C24 84 16 66 16 38Z', C.sky) + p('M16 38H76V46H16.4Z', C.skyDeep) +
    p('M12 86H80C78 93 70 94 64 94H28C22 94 14 93 12 86Z', C.skyDeep) + dot(46, 64, 9, C.white) + dot(46, 64, 4, C.sun) +
    line('M34 28C30 22 38 18 34 10M54 28C50 22 58 18 54 10', C.white, 4),
  шишка:
    line('M50 20V6', C.woodDeep, 6) + p('M50 14C76 18 82 46 74 66C68 82 58 92 50 96C42 92 32 82 26 66C18 46 24 18 50 14Z', '#7A3F22') +
    [[38, 26], [62, 26], [28, 40], [50, 38], [72, 40], [38, 52], [62, 52], [31, 66], [50, 65], [69, 66], [42, 79], [58, 79]]
      .map(([x, y]) => p(`M${x! - 11} ${y! - 6}C${x! - 8} ${y! + 10} ${x! + 8} ${y! + 10} ${x! + 11} ${y! - 6}Z`, C.wood)).join('') + leaf(48, 14, -64, 0.8) + leaf(52, 14, 64, 0.8),
  щётка:
    p('M46 6C56 6 58 12 57 20L55 52H37L35 20C34 12 36 6 46 6Z', C.tomato) + dot(46, 16, 3.5, C.milk) + p('M14 50H78V66H14Z', C.teal) + p('M14 60H78V66H14Z', '#1E8E7D') +
    line('M19 68V90M27 68V92M35 68V90M43 68V92M51 68V90M59 68V92M67 68V90M74 68V90', C.ink, 4) + dot(88, 30, 6, C.white) + dot(80, 40, 4, C.white) + dot(90, 46, 3, C.white),
  съел:
    line('M50 26C50 16 54 10 62 8', C.woodDeep, 5) + leaf(56, 18, 70, 0.7) +
    p('M50 28C70 16 90 28 90 50C78 48 70 58 76 68C70 70 68 78 72 86C64 94 56 90 50 90C28 96 10 74 10 52C10 26 32 18 50 28Z', C.tomato) +
    p('M90 50C78 48 70 58 76 68C70 70 68 78 72 86C64 88 58 80 62 72C56 58 70 40 90 44Z', C.milk) + `<ellipse cx="25" cy="48" rx="4.5" ry="9" fill="#FF9A86"/>`,
  сыр:
    p('M6 56L70 20C86 24 94 38 94 56Z', '#FFE16B') + p('M6 56H94V84H6Z', C.sun) +
    `<ellipse cx="28" cy="70" rx="8" ry="6.5" fill="${C.sunDeep}"/><ellipse cx="62" cy="74" rx="6" ry="5" fill="${C.sunDeep}"/><ellipse cx="66" cy="42" rx="9" ry="6" fill="${C.sunDeep}"/>` + p('M80 56C80 68 94 68 94 60V56Z', C.sunDeep) + p('M40 56C40 63 52 63 52 56Z', C.sunDeep),
  дождь:
    p('M24 58C6 58 6 34 24 34C26 14 56 10 62 28C82 22 96 54 74 58Z', C.white) + p('M24 58C14 58 9 50 10 44C24 52 64 54 85 44C85 52 80 58 74 58Z', '#CFEAF8') +
    [[26, 66], [46, 70], [66, 66], [36, 82], [58, 84]].map(([x, y]) => p(`M${x} ${y}C${x! + 7} ${y! + 9} ${x! + 5} ${y! + 14} ${x} ${y! + 14}C${x! - 5} ${y! + 14} ${x! - 7} ${y! + 9} ${x} ${y}Z`, C.skyDeep)).join(''),
  эскимо:
    p('M43 66H57V92C57 98 43 98 43 92Z', C.wood) + p('M24 34C24 -2 76 -2 76 34V72H24Z', C.milk) + p('M24 34C24 -2 76 -2 76 34V54C70 62 66 50 60 56C54 64 50 50 42 56C34 64 30 52 24 56Z', '#7A3F22') +
    line('M36 20L42 16M56 16L62 20M44 32L50 30M62 34L66 38M34 42L38 46', C.sun, 3.5) + line('M33 32C33 24 35 21 37 18', '#B5714A', 0.1),
  юла:
    p('M45 6H55V26H45Z', C.woodDeep) + p('M38 4H62V12H38Z', C.wood) + p('M50 22C76 24 92 38 92 50H8C8 38 24 24 50 22Z', C.tomato) + p('M8 50H92C88 66 62 78 50 94C38 78 12 66 8 50Z', C.skyDeep) +
    p('M8 45H92V56H8Z', C.sun) + [20, 35, 50, 65, 80].map((x) => dot(x, 50.5, 3, C.tomato)).join('') + p('M36 26C24 30 18 36 16 42H28C28 36 30 31 36 26Z', '#FF9A86'),
  яблоко:
    line('M50 28C50 18 52 12 58 8', C.woodDeep, 5) + leaf(54, 20, 66, 0.85) + p('M50 30C70 18 92 30 90 54C88 78 70 96 50 88C30 96 12 78 10 54C8 30 30 18 50 30Z', C.tomato) +
    p('M78 27C90 34 91 44 90 54C88 78 70 96 50 88C76 84 86 56 78 27Z', C.tomatoDeep) + `<ellipse cx="25" cy="48" rx="4.5" ry="9" fill="#FF9A86"/>`,
  // --- Слова для середины и конца ---
  ананас:
    leaf(50, 38, 0, 1.1, C.leafDeep) + leaf(46, 38, -30, 1) + leaf(54, 38, 30, 1) + leaf(44, 40, -62, 0.8) + leaf(56, 40, 62, 0.8) +
    `<ellipse cx="50" cy="66" rx="25" ry="30" fill="${C.sunDeep}"/>` + line('M32 48L66 88M44 38L74 72M27 66L50 94M68 48L34 88M56 38L26 72M73 66L50 94', '#C97B12', 3),
  бельё:
    line('M4 20C30 30 70 30 96 20', C.woodDeep, 4) + p('M12 26L26 30L34 28L46 38L40 48L36 45V74H12V45L6 47L2 38Z', C.sky) + p('M56 30L92 24V56L82 82L74 60L66 82L56 58Z', C.tomato) + [[20, 25], [62, 27], [84, 24]].map(([x, y]) => `<rect x="${x! - 2}" y="${y! - 6}" width="5" height="13" rx="2" fill="${C.sun}"/>`).join(''),
  борщ:
    line('M36 34C32 28 40 24 36 16M56 34C52 28 60 24 56 16', C.lilac, 4) + p('M8 46H92C92 74 74 90 50 90C26 90 8 74 8 46Z', C.skyDeep) + `<ellipse cx="50" cy="46" rx="42" ry="11" fill="${C.sky}"/><ellipse cx="50" cy="47" rx="35" ry="8" fill="${C.beet}"/>` + `<ellipse cx="44" cy="45" rx="10" ry="4" fill="${C.white}"/>` + leaf(60, 50, 70, 0.4) + dot(28, 47, 2.5, C.leaf),
  бусы:
    [[12, 26], [15, 42], [23, 57], [35, 68], [50, 73], [65, 68], [77, 57], [85, 42], [88, 26]].map(([x, y], i) => dot(x!, y!, 10, [C.tomato, C.sun, C.teal][i % 3])).join('') + dot(50, 73, 13, C.beet) + dot(46, 69, 3, C.pink),
  ведро:
    line('M16 38C16 2 84 2 84 38', C.ink, 4) + p('M12 36H88L78 88C77 93 72 94 68 94H32C28 94 23 93 22 88Z', C.sky) + p('M70 36H88L78 88C77 93 72 94 68 94H60Z', C.skyDeep) + `<ellipse cx="50" cy="36" rx="38" ry="8" fill="${C.skyDeep}"/>` + dot(42, 64, 9, C.sun),
  гвоздь:
    `<g transform="rotate(38 50 50)">` + p('M45 18H55V82L50 98L45 82Z', '#9AA3B5') + p('M50 18H55V82L50 98Z', '#6F7890') + `<rect x="32" y="8" width="36" height="12" rx="5" fill="#6F7890"/></g>`,
  горох:
    p('M6 44C30 88 74 88 96 30C98 26 92 22 89 26C66 48 36 52 12 38C7 36 4 40 6 44Z', C.leaf) + p('M12 46C36 62 68 56 90 32C72 78 34 80 12 46Z', C.leafDeep) + [[28, 58], [44, 63], [60, 59], [74, 48]].map(([x, y]) => dot(x!, y!, 9.5, C.lime) + dot(x! - 3, y! - 3, 2.2, C.white)).join('') + line('M92 27C94 20 90 14 84 14', C.leafDeep, 4),
  диван:
    p('M16 34C16 24 24 20 32 20H68C76 20 84 24 84 34V60H16Z', C.beet) + p('M50 20H51V60H49V20Z', '#8E1B50') + p('M4 46C4 36 20 36 20 46V58H80V46C80 36 96 36 96 46V78H4Z', C.pink) + `<rect x="20" y="54" width="60" height="14" rx="6" fill="${C.beet}"/>` + line('M14 80V88M86 80V88', C.woodDeep, 6),
  ёж: `<g transform="translate(2 12) scale(0.69)">${HEDGEHOG('happy')}</g>`,
  жираф:
    p('M42 96L46 44H66L74 96Z', C.sun) + line('M46 18V6M62 16V4', C.woodDeep, 4) + dot(46, 6, 4, C.woodDeep) + dot(62, 4, 4, C.woodDeep) + p('M36 20C40 10 68 8 72 22C74 34 66 48 48 48C30 50 14 46 14 38C14 28 28 32 36 20Z', C.sun) + p('M14 38C14 30 24 32 28 34C32 40 30 46 26 47C18 46 14 43 14 38Z', C.wood) + p('M70 18L88 12L84 26L72 28Z', C.wood) + dot(50, 26, 4) + [[58, 60, 6], [50, 76, 7], [66, 80, 6], [62, 38, 4]].map(([x, y, r]) => dot(x!, y!, r!, C.wood)).join(''),
  заяц:
    `<ellipse transform="rotate(-10 36 26)" cx="36" cy="26" rx="10" ry="24" fill="#CFC6E8"/><ellipse transform="rotate(10 64 26)" cx="64" cy="26" rx="10" ry="24" fill="#CFC6E8"/><ellipse transform="rotate(-10 36 28)" cx="36" cy="28" rx="5" ry="17" fill="${C.pink}"/><ellipse transform="rotate(10 64 28)" cx="64" cy="28" rx="5" ry="17" fill="${C.pink}"/>` +
    `<ellipse cx="50" cy="66" rx="31" ry="28" fill="#CFC6E8"/>` + dot(38, 60, 4.5) + dot(62, 60, 4.5) + dot(28, 72, 5, C.pink) + dot(72, 72, 5, C.pink) + p('M45 68H55L50 74Z', C.tomatoDeep) + p('M44 79H56V89H44Z', C.white) + line('M50 74V79M50 80V88', C.ink, 2),
  змея:
    line('M16 82C40 96 60 84 48 68C36 52 50 40 70 46', C.leaf, 15) + line('M20 83C40 93 54 82 46 68C40 54 50 44 68 47', C.lime, 4) + p('M60 34C74 24 94 34 92 48C90 60 72 62 62 56C54 50 54 38 60 34Z', C.leaf) + dot(76, 42, 4) + line('M91 50L99 54M96 52L98 47', C.tomato, 3),
  зуб: p('M22 14C34 6 42 14 50 14C58 14 66 6 78 14C92 26 82 50 78 62C74 78 72 94 64 92C56 90 58 66 50 66C42 66 44 90 36 92C28 94 26 78 22 62C18 50 8 26 22 14Z', '#DDEBFA') + p('M26 18C36 12 44 20 50 20C56 20 62 14 70 17C62 22 40 26 30 44C24 38 18 26 26 18Z', C.white) + dot(40, 40, 3) + dot(60, 40, 3) + line('M43 49C47 54 53 54 57 49', C.ink, 3),
  йод:
    `<rect x="38" y="6" width="24" height="18" rx="5" fill="${C.ink}"/>` + p('M40 24H60V34C74 38 76 46 76 54V88C76 93 73 95 69 95H31C27 95 24 93 24 88V54C24 46 26 38 40 34Z', C.woodDeep) + p('M24 54H76V80H24Z', C.milk) + line('M50 59V75M42 67H58', C.tomato, 6),
  какаду:
    p('M44 34C34 26 30 12 34 4C42 10 46 16 48 24C48 14 54 6 62 2C64 14 60 24 56 32Z', C.sun) + p('M30 46C30 28 62 22 68 42C74 64 62 88 36 98C40 84 28 66 30 46Z', '#E8E1F5') + p('M34 54C46 54 58 62 54 80C42 84 32 70 34 54Z', '#C9BCE8') + p('M66 38C80 38 84 48 76 58C74 52 70 50 66 50Z', C.ink) + dot(54, 42, 4) + dot(60, 52, 4, C.pink) + line('M22 92H84', C.woodDeep, 6),
  камыш:
    line('M34 96V20M52 96V10M70 96V28', C.leafDeep, 4) + [[34, 18], [52, 8], [70, 26]].map(([x, y]) => `<rect x="${x! - 7}" y="${y!}" width="14" height="32" rx="7" fill="${C.woodDeep}"/>`).join('') + line('M44 96C40 76 24 66 16 60M60 96C64 78 80 66 90 64', C.leaf, 6),
  карандаш: `<g transform="rotate(42 50 50)"><rect x="38" y="16" width="24" height="60" fill="${C.sun}"/><rect x="50" y="16" width="12" height="60" fill="${C.sunDeep}"/><rect x="38" y="4" width="24" height="14" rx="5" fill="${C.pink}"/>` + p('M38 76H62L50 98Z', '#FFD9AE') + p('M46 90H54L50 98Z', C.ink) + '</g>',
  ключ: dot(28, 34, 22, C.sunDeep) + dot(28, 34, 10, C.milk) + line('M42 48L84 86', C.sunDeep, 11) + line('M66 72L76 60M78 82L89 70', C.sunDeep, 9),
  кольцо: `<circle cx="50" cy="62" r="28" fill="none" stroke="${C.sunDeep}" stroke-width="10"/>` + p('M34 12H66L76 24L50 44L24 24Z', C.sky) + p('M24 24H76L50 44Z', C.skyDeep) + p('M42 24L50 12L58 24L50 44Z', '#BFE6FA'),
  конфета: p('M30 50L6 32L10 50L6 68Z', C.pink) + p('M70 50L94 32L90 50L94 68Z', C.pink) + dot(50, 50, 25, C.tomato) + line('M38 32C44 44 44 56 38 68M56 28C62 42 62 58 56 72', C.milk, 5),
  кофта: p('M32 14C40 24 60 24 68 14L92 30L98 74L82 78L78 50V92H22V50L18 78L2 74L8 30Z', C.teal) + p('M22 82H78V92H22ZM2 70L18 74L18 80L2 76ZM98 70L82 74V80L98 76Z', '#1E8E7D') + line('M50 24V82', C.milk, 3) + dot(50, 38, 4, C.sun) + dot(50, 54, 4, C.sun) + dot(50, 70, 4, C.sun),
  лев: [0, 36, 72, 108, 144, 180, 216, 252, 288, 324].map((a) => `<ellipse transform="rotate(${a} 50 52)" cx="50" cy="18" rx="14" ry="16" fill="${C.woodDeep}"/>`).join('') + dot(50, 52, 35, C.woodDeep) + dot(50, 54, 28, C.sun) + dot(39, 48, 4) + dot(61, 48, 4) + p('M43 57H57L50 65Z', C.ink) + line('M50 65C48 72 42 72 39 69M50 65C52 72 58 72 61 69', C.ink, 3),
  лук: line('M46 28C40 18 40 10 36 4M52 28C54 16 58 10 62 4', C.leaf, 6) + p('M50 22C58 36 86 42 86 64C86 82 68 92 50 92C32 92 14 82 14 64C14 42 42 36 50 22Z', C.wood) + line('M50 34C34 48 32 74 40 90M50 34C66 48 68 74 60 90', C.woodDeep, 3) + line('M42 94L38 99M50 94V99M58 94L62 99', C.woodDeep, 2.5),
  лыжи: `<g transform="rotate(20 50 50)">` + p('M30 96V22C30 8 42 2 42 14V96Z', C.tomato) + p('M56 96V22C56 8 68 2 68 14V96Z', C.tomato) + `<rect x="28" y="52" width="16" height="12" rx="3" fill="${C.ink}"/><rect x="54" y="52" width="16" height="12" rx="3" fill="${C.ink}"/></g>`,
  майка: p('M26 8H36C38 30 62 30 64 8H74C74 28 80 36 88 40V94H12V40C20 36 26 28 26 8Z', C.sky) + p('M12 62H88V74H12Z', C.white) + p('M12 50H88V56H12Z', C.skyDeep),
  мак: line('M50 96C50 78 48 70 50 56', C.leafDeep, 5) + leaf(50, 90, -58, 0.8) + p('M50 58C24 66 8 46 14 28C26 30 28 14 50 12C72 14 74 30 86 28C92 46 76 66 50 58Z', C.tomato) + p('M50 58C36 52 34 34 50 28C66 34 64 52 50 58Z', C.tomatoDeep) + dot(50, 42, 8),
  мёд: p('M24 30H76C86 36 88 46 88 58C88 82 74 94 50 94C26 94 12 82 12 58C12 46 14 36 24 30Z', C.sunDeep) + `<rect x="18" y="16" width="64" height="16" rx="7" fill="${C.wood}"/>` + p('M24 48H76V74H24Z', C.milk) + `<ellipse cx="50" cy="61" rx="11" ry="8" fill="${C.sun}"/><ellipse cx="46" cy="52" rx="6" ry="4" fill="${C.sky}"/><ellipse cx="55" cy="52" rx="6" ry="4" fill="${C.sky}"/>` + line('M47 55V67M53 55V67', C.ink, 3),
  мяч: dot(50, 52, 40, C.tomato) + p('M50 12C72 12 90 30 90 52C90 58 89 62 87 67C62 60 48 38 50 12Z', C.sky) + p('M12 40C34 42 58 62 60 91C32 96 6 72 12 40Z', C.sun) + line('M50 12C48 38 62 60 87 67M12 40C34 42 58 62 60 91', C.milk, 4),
  нота: line('M36 78V20L80 10V68', C.plum, 7) + p('M36 18L80 8V24L36 34Z', C.plum) + `<ellipse transform="rotate(-20 26 80)" cx="26" cy="80" rx="14" ry="10" fill="${C.plum}"/><ellipse transform="rotate(-20 70 70)" cx="70" cy="70" rx="14" ry="10" fill="${C.plum}"/>`,
  окно: `<rect x="12" y="10" width="76" height="76" rx="6" fill="${C.wood}"/><rect x="20" y="18" width="60" height="60" fill="${C.sky}"/>` + dot(66, 32, 8, C.sun) + p('M20 78V64C36 54 48 70 80 58V78Z', C.leaf) + line('M50 18V78M20 46H80', C.wood, 6) + `<rect x="6" y="84" width="88" height="9" rx="4" fill="${C.woodDeep}"/>`,
  орех: p('M50 14C80 14 92 36 88 58C84 82 66 92 50 92C34 92 16 82 12 58C8 36 20 14 50 14Z', C.wood) + p('M50 14C80 14 92 36 88 58C84 82 66 92 50 92Z', '#BF7638') + line('M50 14V92', C.woodDeep, 4) + line('M36 28C24 36 40 44 28 54C20 62 38 66 32 78M64 28C76 36 60 44 72 54C80 62 62 66 68 78', C.woodDeep, 3.5),
  очки: `<circle cx="26" cy="56" r="19" fill="#CFEAF8" stroke="${C.ink}" stroke-width="6"/><circle cx="74" cy="56" r="19" fill="#CFEAF8" stroke="${C.ink}" stroke-width="6"/>` + line('M45 52C48 48 52 48 55 52M8 50L14 26M92 50L86 26', C.ink, 6) + line('M18 52L26 45M66 52L74 45', C.white, 4),
  плащ: p('M34 18H66L88 86H12Z', C.sun) + p('M34 22L6 60L18 66L34 44ZM66 22L94 60L82 66L66 44Z', C.sunDeep) + p('M36 20C34 2 66 2 64 20L50 30Z', C.sunDeep) + line('M50 30V86', C.sunDeep, 4) + dot(56, 42, 3.5) + dot(57, 56, 3.5) + dot(58, 70, 3.5),
  подъезд: `<rect x="10" y="8" width="80" height="80" fill="#C9BCE8"/>` + p('M2 34L20 22H80L98 34Z', C.tomatoDeep) + `<rect x="28" y="36" width="44" height="52" fill="${C.woodDeep}"/><rect x="33" y="42" width="15" height="24" fill="#FFE58A"/><rect x="52" y="42" width="15" height="24" fill="#FFE58A"/>` + dot(47, 74, 2.5, C.sun) + dot(53, 74, 2.5, C.sun) + `<rect x="18" y="86" width="64" height="6" fill="#8A7FA8"/><rect x="10" y="92" width="80" height="6" fill="#6F6590"/>`,
  рыба: p('M70 50L96 26C90 42 90 58 96 74Z', C.sunDeep) + p('M40 24C48 10 62 12 66 28Z', C.sunDeep) + p('M4 52C16 24 54 14 78 50C54 86 16 80 4 52Z', '#FF8A25') + p('M34 27C42 42 42 60 34 75C46 80 66 70 78 50C66 32 48 22 34 27Z', C.sun) + dot(20, 46, 4.5) + line('M50 40C54 46 54 54 50 60M60 42C63 47 63 53 60 58', C.sunDeep, 3),
  самолёт: p('M6 58C6 44 24 40 40 40L62 40L88 38C98 40 96 54 84 58L30 66C16 68 6 66 6 58Z', C.white) + p('M6 58C6 66 16 68 30 66L84 58C90 56 94 52 94 47L20 58Z', '#CFD6EA') + p('M74 40L84 12H94L90 40Z', C.tomato) + p('M40 52H62L50 90H38Z', C.tomato) + p('M42 40L50 18H58L58 40Z', C.tomatoDeep) + [[22, 50], [34, 48], [46, 47], [58, 46]].map(([x, y]) => dot(x!, y!, 3.5, C.skyDeep)).join(''),
  сердце: p('M50 90C10 64 2 42 12 24C22 8 42 12 50 28C58 12 78 8 88 24C98 42 90 64 50 90Z', C.tomato) + p('M88 24C98 42 90 64 50 90C70 66 82 46 74 14C80 15 85 18 88 24Z', C.tomatoDeep) + `<ellipse transform="rotate(30 26 34)" cx="26" cy="34" rx="6" ry="10" fill="#FF9A86"/>`,
  снег: [0, 60, 120].map((a) => `<g transform="rotate(${a} 50 50)">${line('M50 6V94M38 16L50 28L62 16M38 84L50 72L62 84', C.skyDeep, 6)}</g>`).join('') + dot(50, 50, 9, C.sky),
  солнце: SUN,
  стол: `<rect x="4" y="30" width="92" height="14" rx="5" fill="${C.wood}"/><rect x="12" y="44" width="76" height="10" fill="${C.woodDeep}"/>` + p('M14 54H24L20 94H14ZM76 54H86V94H80Z', C.woodDeep) + p('M42 30C38 18 42 12 50 12C58 12 62 18 58 30Z', C.sky) + dot(50, 8, 5, C.tomato),
  суп: line('M36 32C32 26 40 22 36 14M58 32C54 26 62 22 58 14', C.lilac, 4) + p('M10 46H90C90 74 72 88 50 88C28 88 10 74 10 46Z', C.tomato) + `<ellipse cx="50" cy="46" rx="40" ry="11" fill="${C.tomatoDeep}"/><ellipse cx="50" cy="47" rx="33" ry="8" fill="${C.sun}"/>` + dot(38, 47, 4, '#FF8A25') + dot(52, 49, 4, '#FF8A25') + leaf(66, 50, 60, 0.35) + p('M18 62H82L79 68H21Z', C.sun),
  таз: p('M6 40H94L82 78C80 84 76 86 70 86H30C24 86 20 84 18 78Z', C.teal) + `<ellipse cx="50" cy="40" rx="44" ry="10" fill="#1E8E7D"/><ellipse cx="50" cy="42" rx="37" ry="7" fill="#BFE6FA"/>` + dot(36, 36, 9, C.white) + dot(50, 32, 11, C.white) + dot(64, 36, 8, C.white) + dot(46, 28, 3, C.sky),
  трамвай: line('M50 18L38 4H62L50 18', C.ink, 3.5) + `<rect x="14" y="18" width="72" height="66" rx="12" fill="${C.tomato}"/><rect x="21" y="28" width="58" height="26" rx="5" fill="#BFE6FA"/>` + p('M14 62H86V72H14Z', C.milk) + dot(28, 67, 5, C.sun) + dot(72, 67, 5, C.sun) + `<rect x="24" y="84" width="14" height="8" fill="${C.ink}"/><rect x="62" y="84" width="14" height="8" fill="${C.ink}"/>` + line('M6 95H94', C.ink, 4) + line('M50 28V54', C.tomato, 4),
  утюг: p('M30 40C36 18 82 16 88 40V52H78V42C74 32 50 32 46 42Z', C.ink) + p('M4 76C8 56 24 46 44 46H92L96 76Z', C.sky) + p('M4 76H96V86H4Z', '#8E98AE') + dot(66, 60, 6, C.tomato) + line('M28 62H50', C.white, 4),
  ухо: p('M28 58C14 26 34 4 58 8C84 12 88 42 72 58C62 68 66 92 46 92C34 92 30 80 32 72Z', '#FFD9AE') + line('M38 44C32 24 46 16 58 20C72 26 70 42 60 50C52 56 56 68 48 76M44 48C50 40 58 44 54 52', '#E39A66', 5),
  флаг: line('M20 8V96', C.woodDeep, 7) + p('M24 12C44 2 60 24 90 12V56C60 68 44 46 24 56Z', C.tomato) + p('M24 27C44 17 60 39 90 27V41C60 53 44 31 24 41Z', C.milk) + dot(20, 7, 5, C.sun),
  часы: dot(50, 50, 43, C.skyDeep) + dot(50, 50, 35, C.white) + line('M50 50V27M50 50L66 58', C.ink, 6) + dot(50, 50, 4.5, C.tomato) + [[50, 20], [80, 50], [50, 80], [20, 50]].map(([x, y]) => dot(x!, y!, 3.5, C.tomato)).join(''),
  чайник: line('M34 26C36 6 66 6 68 26', C.ink, 6) + p('M76 50L94 34L98 42L82 70Z', C.leafDeep) + p('M24 34H76C88 48 88 72 76 90H24C12 72 12 48 24 34Z', C.leaf) + `<rect x="30" y="24" width="42" height="12" rx="5" fill="${C.leafDeep}"/>` + dot(51, 22, 5, C.sun) + dot(50, 62, 14, C.milk) + dot(50, 62, 6, C.tomato),
  шар: line('M50 76C42 84 58 90 50 99', C.ink, 3) + p('M50 4C76 4 86 24 82 42C78 60 62 72 50 74C38 72 22 60 18 42C14 24 24 4 50 4Z', C.tomato) + p('M43 80L50 72L57 80Z', C.tomatoDeep) + `<ellipse transform="rotate(20 34 28)" cx="34" cy="28" rx="6" ry="11" fill="#FF9A86"/>`,
  шарф: p('M10 22C30 40 70 40 90 22L94 38C70 58 30 58 6 38Z', C.tomato) + p('M56 46L78 42L86 88L62 92Z', C.tomato) + p('M59 60L81 56L83 66L61 70Z', C.sun) + p('M24 33L36 38L34 53L20 48Z', C.sun) + line('M64 92L65 99M72 91L73 98M80 90L81 97', C.tomatoDeep, 4),
  щит: p('M50 4L90 16V48C90 74 70 90 50 98C30 90 10 74 10 48V16Z', C.ink) + p('M50 13L82 22V48C82 68 66 82 50 88C34 82 18 68 18 48V22Z', C.sky) + p('M50 13L82 22V48H50ZM18 48H50V88C34 82 18 68 18 48Z', C.sun) + dot(50, 48, 10, C.tomato),
  экран: line('M36 94H64M50 78V94', C.ink, 7) + `<rect x="4" y="12" width="92" height="66" rx="8" fill="${C.ink}"/><rect x="12" y="20" width="76" height="50" rx="3" fill="${C.sky}"/>` + p('M12 70V56C34 44 54 62 88 50V70Z', C.leaf) + dot(70, 34, 8, C.sun) + p('M26 40C20 40 20 32 27 32C29 26 40 26 41 33C47 32 47 40 42 40Z', C.white),
  юбка: p('M32 12H68V24H32Z', C.sun) + p('M32 24H68L94 84C80 94 70 82 60 90C52 96 44 82 34 90C24 94 14 90 6 84Z', C.pink) + line('M42 28L30 82M50 28V84M58 28L72 80', C.beet, 3.5),
  яхта: line('M48 8V70', C.woodDeep, 5) + p('M54 10C72 26 82 46 84 62H54Z', C.tomato) + p('M43 20C32 34 24 48 20 62H43Z', C.milk) + p('M43 20C32 34 24 48 20 62H28C32 48 36 36 43 28Z', '#E6D3C6') + p('M6 68H94C90 84 80 90 70 90H28C18 90 10 82 6 68Z', C.skyDeep) + line('M2 96C12 90 20 100 32 95C44 90 54 100 66 95C78 90 88 100 98 95', C.sky, 5),
  ящик: `<rect x="8" y="26" width="84" height="64" rx="4" fill="${C.wood}"/>` + line('M10 46H90M10 68H90', C.woodDeep, 4) + `<rect x="8" y="26" width="13" height="64" fill="${C.woodDeep}"/><rect x="79" y="26" width="13" height="64" fill="${C.woodDeep}"/>` + dot(32, 22, 11, C.tomato) + dot(52, 19, 12, C.sun) + dot(71, 23, 10, C.tomato) + p('M8 26H92V36H8Z', '#E9A766'),
} as const;

export type PictureName = keyof typeof PICTURES;
