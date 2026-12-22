class Tag < ApplicationRecord
  has_many :post_tags, dependent: :destroy
  has_many :posts, through: :post_tags

  validates :name, presence: true, uniqueness: { case_sensitive: false }
  validates :slug, presence: true, uniqueness: true

  before_validation :assign_slug

  scope :with_published_count, -> {
    left_joins(posts: []).merge(Post.published)
      .select("tags.*, COUNT(posts.id) AS posts_count")
      .group("tags.id").order(:name)
  }

  # 名前からタグを取得または作成する（大文字小文字は同一視）
  def self.find_or_create_by_name!(name)
    where("lower(name) = ?", name.downcase).first || create!(name: name)
  end

  # 名前から slug を作る。parameterize は記号を落とすので、C と C++ と C# が同じ "c" に
  # ならないよう + と # を語に置き換える。日本語など空になる名前はそのまま slug にする
  def self.slug_for(name)
    name.to_s.gsub(/[+#]/, "+" => " plus ", "#" => " sharp ").parameterize.presence || name.to_s
  end

  private

  def assign_slug
    self.slug = self.class.slug_for(name) if slug.blank? && name.present?
  end
end
