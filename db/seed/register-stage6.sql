-- 絵巻船の大掃除：ステージ6の報酬と繰り返し報酬を入れる（公開状態・ほかのステージは触らない）
-- ステージ6「垢もピカピカに」（画面では「大掃除4日目：垢もピカピカに」）
-- 素材のアイコンも一緒に入れる（アイコンがまだ無いときだけ）
begin;

insert into items (name, kind, icon_url) values
  ('ふさふさの毛', 'material', '/rewards/icons/fluffy-fur.svg'),
  ('羽衣', 'material', '/rewards/icons/hagoromo.svg'),
  ('大掃除4日目の思い出', 'other', '/rewards/icons/memory-cleaning-day1.svg'),
  ('サンゴ', 'material', '/rewards/icons/coral.svg'),
  ('トラの毛皮', 'material', '/rewards/icons/tiger-fur.svg'),
  ('黄の絵具', 'material', '/rewards/icons/yellow-paint.svg')
on conflict (name) do nothing;

update items set icon_url = v.icon_url
from (values
  ('ふさふさの毛', '/rewards/icons/fluffy-fur.svg'),
  ('羽衣', '/rewards/icons/hagoromo.svg'),
  ('大掃除4日目の思い出', '/rewards/icons/memory-cleaning-day1.svg'),
  ('サンゴ', '/rewards/icons/coral.svg'),
  ('トラの毛皮', '/rewards/icons/tiger-fur.svg'),
  ('黄の絵具', '/rewards/icons/yellow-paint.svg')
) as v(name, icon_url)
where items.name = v.name and items.icon_url is null;

update event_stages
   set name = '垢もピカピカに'
 where stage_no = 6
   and event_id = (select id from events where slug = 'emaki-ship-cleaning-2026-12')
   and coalesce(name, '') = '';

delete from event_rewards
 where event_id = (select id from events where slug = 'emaki-ship-cleaning-2026-12')
   and stage_id in (
     select s.id from event_stages s
     join events e on e.id = s.event_id
     where e.slug = 'emaki-ship-cleaning-2026-12' and s.stage_no = 6
   );

insert into event_rewards (event_id, stage_id, item_id, quantity, required_points, sort_order)
select e.id, s.id, i.id, v.quantity, v.points, v.sort_order
from (values
  (6, 'ふさふさの毛', 5, 110, 10),
  (6, '交換札', 1, 220, 20),
  (6, '大掃除4日目の思い出', 1, 360, 30),
  (6, 'サンゴ', 1, 500, 40),
  (6, '五虎退(ほうき係)の強化片', 50, 660, 50),
  (6, 'ふさふさの毛', 5, 830, 60),
  (6, 'トラの毛皮', 1, 1010, 70),
  (6, '五虎退(ほうき係)の強化片', 50, 1210, 80),
  (6, '羽衣', 1, 1420, 90),
  (6, '黄の絵具', 1, 1640, 100),
  (6, '五虎退(ほうき係)の強化片', 50, 1870, 110),
  (6, '大掃除4日目の思い出', 1, 2120, 120)
) as v(stage_no, item_name, quantity, points, sort_order)
join events e on e.slug = 'emaki-ship-cleaning-2026-12'
join event_stages s on s.event_id = e.id and s.stage_no = v.stage_no
join items i on i.name = v.item_name;

update event_stages s
   set repeat_item_id = i.id, repeat_quantity = 13, repeat_start_points = 2120, repeat_interval = 730
  from events e, items i
 where e.slug = 'emaki-ship-cleaning-2026-12' and s.event_id = e.id and s.stage_no = 6 and i.name = '絵馬Pt';

commit;
