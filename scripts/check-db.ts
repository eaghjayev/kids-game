/*
 * Собирает базу с нуля из supabase/migrations и пробует обойти правила доступа.
 * Настоящий Postgres работает прямо в Node (PGlite), Docker и проект Supabase не нужны.
 * Чего здесь нет: самого Supabase. Вход, почта и API проверяются уже на тестовом проекте.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

const DIR = 'supabase/migrations/';
const A = '00000000-0000-4000-8000-00000000000a';
const B = '00000000-0000-4000-8000-00000000000b';
const KID = '11111111-1111-4111-8111-111111111111';
const NONE = '99999999-9999-4999-8999-999999999999';

let checks = 0;
const need = (ok: boolean, what: string) => {
  checks++;
  if (!ok) throw new Error(`Не так: ${what}`);
};
const same = (a: unknown, b: unknown, what: string) => need(JSON.stringify(a) === JSON.stringify(b), `${what}: ${JSON.stringify(a)}, а нужно ${JSON.stringify(b)}`);

/** open — старые проекты Supabase сами открывают новые таблицы всем, новые нет. Правила должны держаться в обоих. */
async function run(open: boolean) {
  const db = new PGlite();
  // То, что в Supabase уже есть до наших файлов
  await db.exec(`
    create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
    create schema auth;
    create table auth.users (id uuid primary key, email text);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth, public to anon, authenticated, service_role;
    ${open ? `alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
    alter default privileges in schema public grant all on functions to anon, authenticated, service_role;` : ''}
    insert into auth.users values ('${A}', 'a@example.com'), ('${B}', 'b@example.com');
  `);
  for (const f of readdirSync(DIR).filter((x) => x.endsWith('.sql')).sort()) await db.exec(readFileSync(DIR + f, 'utf8'));

  type Row = Record<string, any>;
  /** Запрос от имени родителя, гостя (null) или сервера */
  const as = async (who: string | null, sql: string, args: unknown[] = [], role = who ? 'authenticated' : 'anon'): Promise<Row[]> =>
    db.transaction(async (tx) => {
      await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [who ?? '']);
      await tx.exec(`set local role ${role}`);
      return (await tx.query<Row>(sql, args)).rows;
    });
  const refused = async (code: string, who: string | null, sql: string, args: unknown[] = []) => {
    let got = 'прошло';
    try { await as(who, sql, args); } catch (e) { got = (e as { code: string }).code; }
    need(got === code, `${sql} — ждали отказ ${code}, получили «${got}»`);
  };
  const save = async (who: string, data: unknown, epoch = 0, child = KID) =>
    (await as(who, 'select * from save_progress($1, $2, $3)', [child, JSON.stringify(data), epoch]))[0]!;

  // ── Дети
  same((await as(A, `insert into children (id, picture) values ('${KID}', 'fox') returning parent_id`))[0]!.parent_id, A, 'ребёнок записан на своего родителя');
  same((await as(A, 'select id from children')).length, 1, 'родитель видит своего ребёнка');
  same((await as(B, 'select id from children')).length, 0, 'чужой родитель не видит ребёнка');
  same((await as(B, `update children set picture = 'cat' returning id`)).length, 0, 'чужой не меняет ребёнка');
  same((await as(B, 'delete from children returning id')).length, 0, 'чужой не удаляет ребёнка');
  same((await as(A, `update children set picture = 'owl' returning picture`))[0]!.picture, 'owl', 'родитель меняет картинку');
  await refused('42501', A, `insert into children (picture, parent_id) values ('fox', '${B}')`);
  await refused('42501', A, `update children set parent_id = '${B}'`);
  await refused('23514', A, `insert into children (picture) values ('Маша')`);
  await refused('23505', B, `insert into children (id, picture) values ('${KID}', 'fox')`);
  for (const sql of ['select * from children', 'select * from progress', `insert into children (picture) values ('fox')`, `select save_progress('${KID}', '{}')`, `select reset_progress('${KID}')`]) await refused('42501', null, sql);

  // ── Прогресс: только свой и только через функцию
  const first = await save(A, { planted: ['А', 'У'], levels: { А1: 1, А2: 2 }, days: ['2026-12-27'], flowers: 3, strength: { А: { s: 2, day: '2026-12-27' } }, wear: { head: 'straw' }, goal: 2, name: 'Маша', home: { day: '', text: 'дома' } });
  need(!('name' in first.data) && !('home' in first.data), 'лишние поля не попадают на сервер');
  same((await as(A, 'select child_id from progress')).length, 1, 'родитель видит прогресс');
  same((await as(B, 'select child_id from progress')).length, 0, 'чужой не видит прогресс');
  await refused('42501', B, `select save_progress('${KID}', '{}')`);
  await refused('42501', B, `select reset_progress('${KID}')`);
  await refused('42501', A, `select save_progress('${NONE}', '{}')`);
  await refused('42501', A, `insert into progress (child_id) values ('${KID}')`);
  await refused('42501', A, `update progress set data = '{}'`);
  await refused('42501', A, 'delete from progress');
  await refused('42501', A, `select private.merge_progress('{}', '{}')`);
  await refused('22023', A, `select save_progress('${KID}', '[]')`);
  await refused('22023', A, `select save_progress('${KID}', null)`);
  await refused('54000', A, `select save_progress('${KID}', $1)`, [JSON.stringify({ x: 'я'.repeat(70000) })]);

  // ── Второй телефон, который отстал: ничего не пропадает
  const both = (await save(A, { planted: ['У', 'О'], levels: { А1: 3, А2: 1, О1: 1 }, days: ['2026-12-28'], flowers: 1, strength: { А: { s: 5, day: '2026-12-20' }, О: { s: 1, day: '2026-12-28' } }, goal: 3 })).data;
  same(both.planted, ['А', 'У', 'О'], 'буквы с двух телефонов');
  same([both.levels.А1, both.levels.А2, both.levels.О1], [3, 2, 1], 'ступеньки: берём большее');
  same(both.days, ['2026-12-27', '2026-12-28'], 'дни с двух телефонов');
  same([both.flowers, both.strength.А.s, both.strength.О.s], [3, 2, 1], 'цветы и сила букв');
  same([both.goal, both.wear.head], [3, 'straw'], 'настройка последняя, наряд не потерян');
  const again = (await save(A, both)).data;
  same(again, both, 'повторное сохранение ничего не меняет');
  const junk = (await save(A, { planted: 'А', levels: ['А1'], days: [1, null, 'x'.repeat(50)], flowers: 'много', strength: { А: 7 } })).data;
  same([junk.planted, junk.levels, junk.days, junk.flowers], [both.planted, both.levels, both.days, both.flowers], 'испорченные данные не ломают прогресс');

  // ── Начать сначала
  const reset = (await as(A, 'select * from reset_progress($1)', [KID]))[0]!;
  same([reset.data, reset.epoch], [{}, 1], 'начали сначала');
  same((await save(A, both, 0)).data, {}, 'старый телефон не вернул стёртое');
  same((await save(A, { planted: ['А'] }, 1)).data.planted, ['А'], 'новая попытка сохраняется');

  // ── Предел профилей и удаление
  for (let i = 0; i < 7; i++) await as(A, `insert into children (picture) values ('fox')`);
  await refused('23514', A, `insert into children (picture) values ('fox')`);
  await as(B, `insert into children (picture) values ('cat')`);
  same((await as(null, 'select id from children', [], 'service_role')).length, 9, 'сервер видит всех');
  await db.exec(`delete from auth.users where id = '${A}'`);
  same((await db.query('select id from children')).rows.length, 1, 'удалили аккаунт — детей нет, чужие на месте');
  same((await db.query('select child_id from progress')).rows.length, 0, 'и прогресса нет');

  // ── Новая таблица без защиты строк не должна пройти незамеченной
  same((await db.query(`select relname from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity`)).rows, [], 'защита строк включена везде');
  await db.close();
}

await run(false);
await run(true);
console.log(`База собрана с нуля, проверок доступа и прогресса: ${checks}`);
