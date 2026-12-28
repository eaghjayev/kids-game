-- Профили детей и копия их прогресса.
-- Родитель — это запись в auth.users, своей таблицы у него нет.
-- Имён, прозвищ и возраста здесь нет намеренно: они остаются на телефоне.

-- Внутренние функции: эта схема не видна через API
create schema private;
revoke all on schema private from public;

-- ───────────── Дети ─────────────

create table public.children (
  -- Номер может придумать сам телефон: профиль создают и без интернета
  id uuid primary key default gen_random_uuid(),
  parent_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  -- Название картинки из игры, латиницей: вписать сюда имя по-русски не получится
  picture text not null check (picture ~ '^[a-z0-9-]{1,30}$'),
  created_at timestamptz not null default now()
);

comment on table public.children is 'Профили детей. Без имён и возраста: прозвище хранится только на телефоне.';

create index children_parent_id_idx on public.children (parent_id);

-- Не больше восьми профилей на семью. Замок нужен, чтобы два одновременных запроса не обошли счёт.
create function private.limit_children() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended(new.parent_id::text, 0));
  if (select count(*) from public.children c where c.parent_id = new.parent_id) >= 8 then
    raise exception 'too many children' using errcode = 'check_violation';
  end if;
  return new;
end $$;

create trigger limit_children before insert on public.children
  for each row execute function private.limit_children();

-- ───────────── Прогресс ─────────────

create table public.progress (
  child_id uuid primary key references public.children (id) on delete cascade,
  data jsonb not null default '{}' check (jsonb_typeof(data) = 'object'),
  -- Номер попытки: растёт, когда взрослый начинает сначала
  epoch integer not null default 0 check (epoch >= 0),
  updated_at timestamptz not null default now()
);

comment on table public.progress is 'Копия прогресса. Записывают только функции save_progress и reset_progress.';

-- ───────────── Кто что видит ─────────────

alter table public.children enable row level security;
alter table public.progress enable row level security;

-- Сначала забираем всё, потом выдаём ровно то, что нужно
revoke all on public.children, public.progress from public, anon, authenticated;
grant select, delete on public.children to authenticated;
-- parent_id в списке нет: записать ребёнка на чужую семью или передать его нельзя
grant insert (id, picture), update (picture) on public.children to authenticated;
grant select on public.progress to authenticated;
grant all on public.children, public.progress to service_role;

create policy "родитель видит своих детей" on public.children
  for select to authenticated using ((select auth.uid()) = parent_id);
create policy "родитель добавляет своих детей" on public.children
  for insert to authenticated with check ((select auth.uid()) = parent_id);
create policy "родитель меняет своих детей" on public.children
  for update to authenticated using ((select auth.uid()) = parent_id) with check ((select auth.uid()) = parent_id);
create policy "родитель удаляет своих детей" on public.children
  for delete to authenticated using ((select auth.uid()) = parent_id);

create policy "родитель видит прогресс детей" on public.progress
  for select to authenticated using (
    exists (select 1 from public.children c where c.id = child_id and c.parent_id = (select auth.uid()))
  );

-- ───────────── Соединяем прогресс с двух телефонов ─────────────

-- Списки (буквы, дни, наряды): всё, что есть хотя бы на одном телефоне, порядок сохраняется
create function private.merge_lists(a jsonb, b jsonb) returns jsonb
language sql immutable set search_path = '' as $$
  select coalesce(jsonb_agg(v order by n), '[]'::jsonb)
  from (
    select v, min(n) as n
    from jsonb_array_elements(
      (case when jsonb_typeof(a) = 'array' then a else '[]'::jsonb end) ||
      (case when jsonb_typeof(b) = 'array' then b else '[]'::jsonb end)
    ) with ordinality as e (v, n)
    where jsonb_typeof(v) = 'string' and length(v #>> '{}') <= 20
    group by v
  ) t
$$;

-- Числа по ключам (сколько раз пройдена ступенька): берём большее
create function private.merge_numbers(a jsonb, b jsonb) returns jsonb
language sql immutable set search_path = '' as $$
  select coalesce(jsonb_object_agg(k, n), '{}'::jsonb)
  from (
    select k, max((v #>> '{}')::numeric) as n
    from (
      select * from jsonb_each(case when jsonb_typeof(a) = 'object' then a else '{}'::jsonb end)
      union all
      select * from jsonb_each(case when jsonb_typeof(b) = 'object' then b else '{}'::jsonb end)
    ) as e (k, v)
    where jsonb_typeof(v) = 'number' and length(k) <= 20
    group by k
  ) t
$$;

-- Сила букв {"А": {"s": 3, "day": "2026-12-28"}}: берём запись с более поздним днём, в один день — новую
create function private.merge_strength(a jsonb, b jsonb) returns jsonb
language sql immutable set search_path = '' as $$
  select coalesce(jsonb_object_agg(k, v), '{}'::jsonb)
  from (
    select distinct on (k) k, v
    from (
      select k, v, 0 as fresh from jsonb_each(case when jsonb_typeof(a) = 'object' then a else '{}'::jsonb end) as x (k, v)
      union all
      select k, v, 1 from jsonb_each(case when jsonb_typeof(b) = 'object' then b else '{}'::jsonb end) as y (k, v)
    ) e
    where jsonb_typeof(v) = 'object' and length(k) <= 20
    order by k, coalesce(v ->> 'day', '') collate "C" desc, fresh desc
  ) t
$$;

-- Названия полей — как в src/store.ts. Незнакомые поля отбрасываем: на сервер попадает только то, что перечислено.
create function private.merge_progress(old jsonb, new jsonb) returns jsonb
language sql immutable set search_path = '' as $$
  select jsonb_build_object(
    'planted', private.merge_lists(old -> 'planted', new -> 'planted'),
    'closed', private.merge_lists(old -> 'closed', new -> 'closed'),
    'days', private.merge_lists(old -> 'days', new -> 'days'),
    'gifts', private.merge_lists(old -> 'gifts', new -> 'gifts'),
    'levels', private.merge_numbers(old -> 'levels', new -> 'levels'),
    'taught', private.merge_numbers(old -> 'taught', new -> 'taught'),
    'flowers', greatest(
      case when jsonb_typeof(old -> 'flowers') = 'number' then (old ->> 'flowers')::numeric else 0 end,
      case when jsonb_typeof(new -> 'flowers') = 'number' then (new ->> 'flowers')::numeric else 0 end
    ),
    'strength', private.merge_strength(old -> 'strength', new -> 'strength')
  ) || (
    -- Это меняется туда и обратно, поэтому берём последнее присланное
    select coalesce(jsonb_object_agg(k, coalesce(new -> k, old -> k)), '{}'::jsonb)
    from unnest(array['tally', 'shaky', 'wear', 'today', 'startUnit', 'goal', 'max']) as k
    where coalesce(new -> k, old -> k) is not null
  )
$$;

-- ───────────── Что вызывает игра ─────────────

/*
 * Игра присылает весь свой прогресс и получает соединённый.
 * Функция работает с правами владельца, поэтому сама проверяет, чей это ребёнок.
 */
create function public.save_progress(child uuid, data jsonb, epoch integer default 0) returns public.progress
language plpgsql security definer set search_path = '' as $$
declare
  saved public.progress;
begin
  -- Строка ребёнка заодно служит замком: два телефона сохраняют по очереди
  perform 1 from public.children c where c.id = child and c.parent_id = (select auth.uid()) for update;
  if not found then
    raise exception 'child not found' using errcode = 'insufficient_privilege';
  end if;
  if data is null or jsonb_typeof(data) <> 'object' then
    raise exception 'progress must be an object' using errcode = 'invalid_parameter_value';
  end if;
  if octet_length(data::text) > 131072 then
    raise exception 'progress is too large' using errcode = 'program_limit_exceeded';
  end if;

  insert into public.progress (child_id) values (child) on conflict (child_id) do nothing;
  select * into saved from public.progress p where p.child_id = child;

  -- Телефон ещё не знает, что начали сначала: его старый прогресс не берём, отдаём нынешний
  if save_progress.epoch is distinct from saved.epoch then
    return saved;
  end if;

  update public.progress p
    set data = private.merge_progress(p.data, save_progress.data), updated_at = now()
    where p.child_id = child
    returning * into saved;
  return saved;
end $$;

-- «Начать сначала»: стирает прогресс на сервере и не даёт старому телефону его вернуть
create function public.reset_progress(child uuid) returns public.progress
language plpgsql security definer set search_path = '' as $$
declare
  saved public.progress;
begin
  perform 1 from public.children c where c.id = child and c.parent_id = (select auth.uid()) for update;
  if not found then
    raise exception 'child not found' using errcode = 'insufficient_privilege';
  end if;
  insert into public.progress as p (child_id, epoch) values (child, 1)
    on conflict (child_id) do update set data = '{}', epoch = p.epoch + 1, updated_at = now()
    returning * into saved;
  return saved;
end $$;

revoke all on all functions in schema private from public, anon, authenticated;
revoke all on function public.save_progress(uuid, jsonb, integer), public.reset_progress(uuid) from public, anon;
grant execute on function public.save_progress(uuid, jsonb, integer), public.reset_progress(uuid) to authenticated;
