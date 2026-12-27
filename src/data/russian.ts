/** Число с правильным окончанием: 1 ягода, 2 ягоды, 5 ягод */
export function count(n: number, one: string, few: string, many: string): string {
  const d10 = n % 10;
  const d100 = n % 100;
  const word = d10 === 1 && d100 !== 11 ? one : d10 >= 2 && d10 <= 4 && (d100 < 12 || d100 > 14) ? few : many;
  return `${n} ${word}`;
}

export const NUMBER_WORDS = ['ноль', 'один', 'два', 'три', 'четыре', 'пять', 'шесть', 'семь', 'восемь', 'девять', 'десять', 'одиннадцать', 'двенадцать', 'тринадцать'];

const PRAISE = ['Молодец!', 'Вот это да!', 'Отлично!', 'Здорово!', 'Получилось!'];
export const praise = () => pick(PRAISE);

export const int = (min: number, max: number) => min + Math.floor(Math.random() * (max - min + 1));
export const pick = <T,>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)]!;
export function shuffle<T>(list: readonly T[]): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = int(0, i);
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}
