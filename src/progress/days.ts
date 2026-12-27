/** Дни — строки ГГГГ-ММ-ДД по местному времени. */
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const num = (key: string) => {
  const [y, m, d] = key.split('-').map(Number);
  return Date.UTC(y!, m! - 1, d!) / 86400000;
};
export const gap = (from: string, to: string) => num(to) - num(from);

/**
 * Сколько дней подряд поливали огород. Один пропущенный день прощаем:
 * малыш мог заболеть или уехать к бабушке.
 */
export function streakOf(days: string[], today = dayKey()): number {
  const list = [...new Set(days)].sort();
  if (!list.length || gap(list[list.length - 1]!, today) > 2) return 0;
  let n = 1;
  for (let i = list.length - 1; i > 0; i--) {
    if (gap(list[i - 1]!, list[i]!) > 2) break;
    n++;
  }
  return n;
}

const NAMES = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
/** Текущая неделя с понедельника */
export function weekOf(days: string[], now = new Date()) {
  const shift = (now.getDay() + 6) % 7;
  return NAMES.map((name, i) => {
    const key = dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - shift + i));
    return { name, done: days.includes(key), today: i === shift, future: i > shift };
  });
}
