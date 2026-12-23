# (post_id, tag_id) の一意インデックスが先頭の post_id での検索も受け持つので、post_id 単独のものは要らない
class RemoveRedundantPostIdIndexFromPostTags < ActiveRecord::Migration[8.1]
  def change
    remove_index :post_tags, :post_id, name: "index_post_tags_on_post_id"
  end
end
