-- 絵巻船の大掃除：ステージ9の報酬と繰り返し報酬を入れる（公開状態・ほかのステージは触らない）
-- ステージ9「決戦！ホコリ一掃！」（画面では「大掃除最終日：決戦！ホコリ一掃！」。前のステージと同じく「大掃除最終日：」は付けない）
-- 素材のアイコンも一緒に入れる（アイコンがまだ無いときだけ）
-- ※思い出の名前は、ステージ1〜3が「大掃除1日目の思い出」、4が「2日目」…8が「6日目」なので、ステージ9は「大掃除7日目の思い出」にした
begin;

insert into items (name, kind, icon_url) values
  ('大掃除7日目の思い出', 'other', '/rewards/icons/memory-cleaning-day1.svg'),
  ('【絵馬】師走の大掃除', 'other', '/rewards/icons/ema-issun.svg'),
  ('丈夫な木材', 'material', '/rewards/icons/sturdy-timber.svg'),
  ('鬼のツノ', 'material', '/rewards/icons/oni-horn.svg'),
  ('黄の絵具', 'material', '/rewards/icons/yellow-paint.svg')
on conflict (name) do nothing;

update items set icon_url = v.icon_url
from (values
  ('大掃除7日目の思い出', '/rewards/icons/memory-cleaning-day1.svg'),
  ('【絵馬】師走の大掃除', '/rewards/icons/ema-issun.svg'),
  ('丈夫な木材', '/rewards/icons/sturdy-timber.svg'),
  ('鬼のツノ', '/rewards/icons/oni-horn.svg'),
  ('黄の絵具', '/rewards/icons/yellow-paint.svg')
) as v(name, icon_url)
where items.name = v.name and items.icon_url is null;

update event_stages
   set name = '決戦！ホコリ一掃！'
 where stage_no = 9
   and event_id = (select id from events where slug = 'emaki-ship-cleaning-2026-12')
   and coalesce(name, '') = '';

delete from event_rewards
 where event_id = (select id from events where slug = 'emaki-ship-cleaning-2026-12')
   and stage_id in (
     select s.id from event_stages s
     join events e on e.id = s.event_id
     where e.slug = 'emaki-ship-cleaning-2026-12' and s.stage_no = 9
   );

insert into event_rewards (event_id, stage_id, item_id, quantity, required_points, sort_order)
select e.id, s.id, i.id, v.quantity, v.points, v.sort_order
from (values
  (9, '大掃除7日目の思い出', 1, 100, 10),
  (9, '【絵馬】師走の大掃除', 1, 210, 20),
  (9, '交換札', 1, 330, 30),
  (9, '五虎退(ほうき係)の強化片', 50, 460, 40),
  (9, '【絵馬】師走の大掃除', 1, 600, 50),
  (9, '五虎退(ほうき係)の強化片', 50, 740, 60),
  (9, '丈夫な木材', 2, 900, 70),
  (9, '五虎退(ほうき係)の強化片', 50, 1060, 80),
  (9, '大掃除7日目の思い出', 1, 1240, 90),
  (9, '五虎退(ほうき係)の強化片', 50, 1420, 100),
  (9, '鬼のツノ', 1, 1610, 110),
  (9, '五虎退(ほうき係)の強化片', 50, 1810, 120),
  (9, '五虎退(ほうき係)の強化片', 50, 2020, 130),
  (9, '黄の絵具', 1, 2240, 140),
  (9, '五虎退(ほうき係)の強化片', 50, 2460, 150),
  (9, '大掃除7日目の思い出', 1, 2700, 160)
) as v(stage_no, item_name, quantity, points, sort_order)
join events e on e.slug = 'emaki-ship-cleaning-2026-12'
join event_stages s on s.event_id = e.id and s.stage_no = v.stage_no
join items i on i.name = v.item_name;

update event_stages s
   set repeat_item_id = i.id, repeat_quantity = 20, repeat_start_points = 2700, repeat_interval = 730
  from events e, items i
 where e.slug = 'emaki-ship-cleaning-2026-12' and s.event_id = e.id and s.stage_no = 9 and i.name = '絵馬Pt';

commit;
