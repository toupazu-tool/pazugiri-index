-- ぱずぎり目録：ステージ型のイベント（絵巻船の大掃除など）を入れられるようにする
-- 0001_init.sql のあとに 1 回だけ流す（PHP + MySQL でいう ALTER TABLE をまとめたファイル）
-- 新しいコード（ステージ型に対応した版）を本番に出す「前」に流すこと。
-- 公開ページの読み込みが、ここで足す列（ticket_item_id など）や event_stages を使うため。
-- 今までの交換所型・到達型のデータはそのまま使える（列を足すだけで、消したり書き換えたりしない）

begin;

-- 1) イベントの形に「stage（ステージ型）」を足す
--    0001 で作った「exchange か milestone だけ」の決まりを探して外し、stage も入れた決まりを付け直す
do $$
declare
  c record;
begin
  for c in
    select conname from pg_constraint
     where conrelid = 'events'::regclass and contype = 'c'
       and pg_get_constraintdef(oid) like '%event_type = ANY%'
  loop
    execute format('alter table events drop constraint %I', c.conname);
  end loop;
end;
$$;
alter table events add constraint events_event_type_check
  check (event_type in ('exchange', 'milestone', 'stage')); -- 交換所型／ポイント到達型／ステージ型

-- 2) 交換札（ステージ型で、報酬の中から集めて交換所で交換するもの）
alter table events
  add column ticket_item_id uuid references items (id) on delete restrict, -- 交換札にする素材（空なら交換札なし）
  add column ticket_required integer check (ticket_required >= 1),         -- 交換に必要な枚数（絵巻船の大掃除は 9）
  add column ticket_goal_name text;                                        -- 交換でもらえるもの（五虎退(ほうき係) など）

-- 3) ステージ（ステージ型のイベントだけが持つ）
create table event_stages (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events (id) on delete cascade, -- イベントを消すとステージも消える
  stage_no integer not null check (stage_no >= 1),                 -- ステージ番号（1〜）
  name text not null default '',                                   -- ステージ名（まだわからなければ空）
  open_at timestamptz not null,                                    -- 解放日時
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (event_id, stage_no)                                      -- 同じイベントに同じ番号は 1 つだけ
);
create trigger event_stages_updated_at before update on event_stages for each row execute function set_updated_at();

-- 4) 報酬が、どのステージのものか（ステージ型だけ。ステージを消すと、その報酬も消える）
alter table event_rewards add column stage_id uuid references event_stages (id) on delete cascade;
create index event_rewards_stage on event_rewards (stage_id);

-- 5) 報酬の種類がイベントの形と合っているかを確かめる（ステージ型の決まりを足して作り直す）
create or replace function check_reward_matches_event() returns trigger language plpgsql as $$
declare
  t text;
begin
  select event_type into t from events where id = new.event_id;
  if t = 'exchange' and new.cost_points is null then
    raise exception '交換所型のイベントの報酬には cost_points（必要ポイント）が必要です';
  end if;
  if t = 'milestone' and new.required_points is null then
    raise exception '到達型のイベントの報酬には required_points（到達ポイント）が必要です';
  end if;
  if t = 'stage' and (new.required_points is null or new.stage_id is null) then
    raise exception 'ステージ型のイベントの報酬には、ステージと required_points（到達ステージポイント）が必要です';
  end if;
  if t <> 'stage' and new.stage_id is not null then
    raise exception 'ステージは、ステージ型のイベントの報酬にだけ付けられます';
  end if;
  if new.stage_id is not null
     and not exists (select 1 from event_stages s where s.id = new.stage_id and s.event_id = new.event_id) then
    raise exception 'ほかのイベントのステージには、報酬を付けられません';
  end if;
  return new;
end;
$$;

-- 6) 報酬やステージが入っているイベントは、形を変えられないようにする（食い違うため）
create or replace function check_event_type_change() returns trigger language plpgsql as $$
begin
  if new.event_type <> old.event_type and (
       exists (select 1 from event_rewards where event_id = new.id)
       or exists (select 1 from event_stages where event_id = new.id)
     ) then
    raise exception '報酬やステージが入っているイベントは、形を変えられません（先に報酬とステージを消してください）';
  end if;
  return new;
end;
$$;

commit;
