-- 絵巻船の大掃除：ステージ7の報酬と繰り返し報酬を入れる（公開状態・ほかのステージは触らない）
-- ステージ7「刺客あらわる」（画面では「大掃除5日目：刺客あらわる」）
-- 素材のアイコンも一緒に入れる（アイコンがまだ無いときだけ）
begin;

insert into items (name, kind, icon_url) values
  ('サイコロ', 'material', '/rewards/icons/dice.svg'),
  ('獣の爪', 'material', '/rewards/icons/beast-claw.svg'),
  ('大掃除5日目の思い出', 'other', '/rewards/icons/memory-cleaning-day1.svg'),
  ('赤の絵具', 'material', '/rewards/icons/red-paint.svg')
on conflict (name) do nothing;

update items set icon_url = v.icon_url
from (values
  ('サイコロ', '/rewards/icons/dice.svg'),
  ('獣の爪', '/rewards/icons/beast-claw.svg'),
  ('大掃除5日目の思い出', '/rewards/icons/memory-cleaning-day1.svg'),
  ('赤の絵具', '/rewards/icons/red-paint.svg')
) as v(name, icon_url)
where items.name = v.name and items.icon_url is null;

update event_stages
   set name = '刺客あらわる'
 where stage_no = 7
   and event_id = (select id from events where slug = 'emaki-ship-cleaning-2026-12')
   and coalesce(name, '') = '';

delete from event_rewards
 where event_id = (select id from events where slug = 'emaki-ship-cleaning-2026-12')
   and stage_id in (
     select s.id from event_stages s
     join events e on e.id = s.event_id
     where e.slug = 'emaki-ship-cleaning-2026-12' and s.stage_no = 7
   );

insert into event_rewards (event_id, stage_id, item_id, quantity, required_points, sort_order)
select e.id, s.id, i.id, v.quantity, v.points, v.sort_order
from (values
  (7, 'サイコロ', 5, 140, 10),
  (7, '大掃除5日目の思い出', 1, 290, 20),
  (7, '小判', 800, 470, 30),
  (7, '獣の爪', 3, 670, 40),
  (7, '交換札', 1, 890, 50),
  (7, '五虎退(ほうき係)の強化片', 50, 1120, 60),
  (7, '赤の絵具', 1, 1380, 70),
  (7, '五虎退(ほうき係)の強化片', 50, 1660, 80),
  (7, '五虎退(ほうき係)の強化片', 50, 1960, 90),
  (7, '大掃除5日目の思い出', 1, 2280, 100)
) as v(stage_no, item_name, quantity, points, sort_order)
join events e on e.slug = 'emaki-ship-cleaning-2026-12'
join event_stages s on s.event_id = e.id and s.stage_no = v.stage_no
join items i on i.name = v.item_name;

update event_stages s
   set repeat_item_id = i.id, repeat_quantity = 14, repeat_start_points = 2280, repeat_interval = 730
  from events e, items i
 where e.slug = 'emaki-ship-cleaning-2026-12' and s.event_id = e.id and s.stage_no = 7 and i.name = '絵馬Pt';

commit;
