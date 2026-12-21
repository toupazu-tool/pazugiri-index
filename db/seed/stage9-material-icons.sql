-- 絵巻船の大掃除：ステージ9で新しく足す素材「丈夫な木材」と「大掃除7日目の思い出」にアイコンを付ける
-- 「大掃除7日目の思い出」は1日目と同じ memory-cleaning-day1.svg
-- アイコンのファイル（public/rewards/icons/sturdy-timber.svg）を含むコードを出す前に流してよい（出す順番は docs/stage-quota.md）
-- アイコンがまだ無いときだけ入れる（あとから付けたアイコンは上書きしない）。公開状態・ステージ・報酬は触らない
-- 何度流しても同じ結果になる
begin;
insert into items (name, kind, icon_url) values
  ('丈夫な木材', 'material', '/rewards/icons/sturdy-timber.svg'),
  ('大掃除7日目の思い出', 'other', '/rewards/icons/memory-cleaning-day1.svg')
on conflict (name) do nothing;

update items set icon_url = v.icon_url
from (values
  ('丈夫な木材', '/rewards/icons/sturdy-timber.svg'),
  ('大掃除7日目の思い出', '/rewards/icons/memory-cleaning-day1.svg')
) as v(name, icon_url)
where items.name = v.name and items.icon_url is null;
commit;
