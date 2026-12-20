-- 絵巻船の大掃除：ステージ8の報酬と繰り返し報酬を入れる（公開状態・ほかのステージは触らない）
-- ステージ8「プロもあらわる」（画面では「大掃除6日目：プロもあらわる」）
-- 素材のアイコンも一緒に入れる（アイコンがまだ無いときだけ）
-- ※290pt の緑の枠の「Lv 1」のカードは、既存の「【絵馬】師走の大掃除」（木村さん確認：絵馬）
begin;

insert into items (name, kind, icon_url) values
  ('大掃除6日目の思い出', 'other', '/rewards/icons/memory-cleaning-day1.svg'),
  ('木の枝', 'material', '/rewards/icons/tree-branch.svg'),
  ('葉っぱ', 'material', '/rewards/icons/leaf.svg'),
  ('ウロコ', 'material', '/rewards/icons/scale.svg'),
  ('鉄', 'material', '/rewards/icons/iron.svg'),
  ('粘土', 'material', '/rewards/icons/clay.svg'),
  ('青の絵具', 'material', '/rewards/icons/blue-paint.svg'),
  ('【絵馬】師走の大掃除', 'other', '/rewards/icons/ema-issun.svg')
on conflict (name) do nothing;

update items set icon_url = v.icon_url
from (values
  ('大掃除6日目の思い出', '/rewards/icons/memory-cleaning-day1.svg'),
  ('木の枝', '/rewards/icons/tree-branch.svg'),
  ('葉っぱ', '/rewards/icons/leaf.svg'),
  ('ウロコ', '/rewards/icons/scale.svg'),
  ('鉄', '/rewards/icons/iron.svg'),
  ('粘土', '/rewards/icons/clay.svg'),
  ('青の絵具', '/rewards/icons/blue-paint.svg'),
  ('【絵馬】師走の大掃除', '/rewards/icons/ema-issun.svg')
) as v(name, icon_url)
where items.name = v.name and items.icon_url is null;

update event_stages
   set name = 'プロもあらわる'
 where stage_no = 8
   and event_id = (select id from events where slug = 'emaki-ship-cleaning-2026-12')
   and coalesce(name, '') = '';

delete from event_rewards
 where event_id = (select id from events where slug = 'emaki-ship-cleaning-2026-12')
   and stage_id in (
     select s.id from event_stages s
     join events e on e.id = s.event_id
     where e.slug = 'emaki-ship-cleaning-2026-12' and s.stage_no = 8
   );

insert into event_rewards (event_id, stage_id, item_id, quantity, required_points, sort_order)
select e.id, s.id, i.id, v.quantity, v.points, v.sort_order
from (values
  (8, '大掃除6日目の思い出', 1, 90, 10),
  (8, '木の枝', 10, 180, 20),
  (8, '【絵馬】師走の大掃除', 1, 290, 30),
  (8, '葉っぱ', 10, 400, 40),
  (8, 'ウロコ', 1, 510, 50),
  (8, '交換札', 1, 640, 60),
  (8, '五虎退(ほうき係)の強化片', 50, 770, 70),
  (8, '鉄', 10, 910, 80),
  (8, '五虎退(ほうき係)の強化片', 50, 1060, 90),
  (8, '五虎退(ほうき係)の強化片', 50, 1210, 100),
  (8, '粘土', 10, 1380, 110),
  (8, '五虎退(ほうき係)の強化片', 50, 1540, 120),
  (8, '五虎退(ほうき係)の強化片', 50, 1720, 130),
  (8, '青の絵具', 1, 1900, 140),
  (8, '五虎退(ほうき係)の強化片', 50, 2100, 150),
  (8, '五虎退(ほうき係)の強化片', 50, 2290, 160),
  (8, '大掃除6日目の思い出', 1, 2500, 170)
) as v(stage_no, item_name, quantity, points, sort_order)
join events e on e.slug = 'emaki-ship-cleaning-2026-12'
join event_stages s on s.event_id = e.id and s.stage_no = v.stage_no
join items i on i.name = v.item_name;

update event_stages s
   set repeat_item_id = i.id, repeat_quantity = 15, repeat_start_points = 2500, repeat_interval = 730
  from events e, items i
 where e.slug = 'emaki-ship-cleaning-2026-12' and s.event_id = e.id and s.stage_no = 8 and i.name = '絵馬Pt';

commit;
