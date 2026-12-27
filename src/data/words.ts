import type { PictureName } from '../art/pictures.ts';

/** Все слова с картинками, поделённые на слоги. По ним собираются задания на буквы, слоги и чтение. */
const SPLIT = `а-на-нас ар-буз ба-кла-жан бель-ё борщ бу-сы вед-ро виш-ня гвоздь го-рох гриб ди-ван дождь дом
е-же-ви-ка ёж ёл-ка жи-раф жук за-яц зме-я зонт зуб и-рис йо-гурт йод ка-ка-ду ка-мыш ка-пус-та ка-ран-даш
ключ коль-цо кон-фе-та коф-та лев лей-ка лук лы-жи май-ка мак мёд мор-ковь мяч но-сок но-та о-гу-рец ок-но
о-рех оч-ки плащ подъ-езд по-ми-дор ре-дис ры-ба са-мо-лёт свёк-ла серд-це снег солн-це стол суп съел сыр таз
трам-вай тык-ва у-лит-ка у-тюг у-хо флаг фо-нарь хлеб цве-ток ча-сы чай-ник чаш-ка шар шарф шиш-ка щёт-ка щит
э-кран эс-ки-мо юб-ка ю-ла яб-ло-ко ях-та я-щик`;

export type Word = { text: PictureName; upper: string; syllables: string[] };
export const WORDS: Word[] = SPLIT.split(/\s+/).map((w) => ({
  text: w.replaceAll('-', '') as PictureName,
  upper: w.replaceAll('-', '').toUpperCase(),
  syllables: w.toUpperCase().split('-'),
}));
export const WORD = new Map(WORDS.map((w) => [w.text as string, w]));

export type Place = 'start' | 'middle' | 'end';
export const PLACES: Place[] = ['start', 'middle', 'end'];

/** Стоит ли буква в начале, внутри или в конце слова */
export const has = (w: Word, c: string, place: Place) =>
  place === 'start' ? w.upper[0] === c : place === 'end' ? w.upper.endsWith(c) : w.upper.slice(1, -1).includes(c);

export const wordsWith = (c: string, place: Place) => WORDS.filter((w) => has(w, c, place));
