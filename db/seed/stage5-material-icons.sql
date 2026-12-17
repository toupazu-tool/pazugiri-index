-- 絵巻船の大掃除：ステージ5で新しく足した素材「葉っぱ」「獣の牙」に、新しく作ったアイコンを付ける
-- アイコンのファイル（public/rewards/icons/leaf.svg・beast-fang.svg）を含むコードを出したあとに流す
-- アイコンがまだ無いときだけ入れる（あとから付けたアイコンは上書きしない）。公開状態・ステージ・報酬は触らない
-- 何度流しても同じ結果になる
begin;
update items set icon_url = v.icon_url
from (values
  ('葉っぱ', '/rewards/icons/leaf.svg'),
  ('獣の牙', '/rewards/icons/beast-fang.svg')
) as v(name, icon_url)
where items.name = v.name and items.icon_url is null;
commit;
