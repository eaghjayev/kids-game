/** Дни — строки ГГГГ-ММ-ДД по местному времени. */
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const num = (key: string) => {
  const [y, m, d] = key.split('-').map(Number);
  return Date.UTC(y!, m! - 1, d!) / 86400000;
};
export const gap = (from: string, to: string) => num(to) - num(from);

const NAMES = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
/** Текущая неделя с понедельника */
export function weekOf(days: string[], now = new Date()) {
  const shift = (now.getDay() + 6) % 7;
  return NAMES.map((name, i) => {
    const key = dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - shift + i));
    return { name, done: days.includes(key), today: i === shift, future: i > shift };
  });
}
