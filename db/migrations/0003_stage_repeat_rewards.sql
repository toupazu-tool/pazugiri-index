-- ぱずぎり目録：ステージ型のイベントに「繰り返し報酬」を入れられるようにする
-- 繰り返し報酬：そのステージの最後の到達報酬のあと、決まったポイントごとに何度でももらえる報酬
--   例）絵巻船の大掃除のステージ1：1400pt のあと、730pt ごとに 小判×1000
-- 0002_stage_events.sql のあとに 1 回だけ流す（PHP + MySQL でいう ALTER TABLE）
-- 新しいコード（繰り返し報酬に対応した版）を本番に出す「前」に流すこと。
-- 公開ページの読み込みが、ここで足す列（repeat_item_id など）を使うため。
-- 今までのデータはそのまま使える（列を足すだけ。空なら「繰り返し報酬なし」）
--
-- 繰り返し報酬は 1 ステージに 1 つなので、event_rewards ではなく event_stages に列を足す
-- （event_rewards は「到達ポイント必須」の決まりがあり、繰り返しと意味が違うため分ける）

begin;

alter table event_stages
  add column repeat_item_id uuid references items (id) on delete restrict, -- 繰り返し報酬の素材（空なら繰り返し報酬なし）
  add column repeat_quantity integer check (repeat_quantity >= 1),          -- 1 回でもらえる数（小判×1000 なら 1000）
  add column repeat_start_points integer check (repeat_start_points >= 0),  -- 繰り返しが始まるステージポイント（最後の到達報酬のポイント）
  add column repeat_interval integer check (repeat_interval >= 1),          -- 何ポイントごとにもらえるか（730 など）
  add column repeat_icon_url text;                                          -- この繰り返し報酬だけの画像（空なら素材の画像）

-- 4 つとも入っているか、4 つとも空か（中途半端な登録をさせない）
alter table event_stages add constraint event_stages_repeat_check check (
  (repeat_item_id is null and repeat_quantity is null and repeat_start_points is null and repeat_interval is null)
  or (repeat_item_id is not null and repeat_quantity is not null and repeat_start_points is not null and repeat_interval is not null)
);

commit;
