# 本文 HTML をどの版の MarkdownRenderer で描いたか。0 は「この列ができる前に描いた」
class AddRenderedVersionToPostsAndProjects < ActiveRecord::Migration[8.1]
  def change
    add_column :posts, :rendered_version, :integer, null: false, default: 0
    add_column :projects, :rendered_version, :integer, null: false, default: 0
  end
end
