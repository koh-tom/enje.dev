class Post < ApplicationRecord
  include Publishable

  has_many :post_tags, dependent: :destroy
  has_many :tags, -> { order(:name) }, through: :post_tags

  validates :title, presence: true
  validates :published_at, presence: true, if: :published?

  # Markdown が変わったときに加え、描いた MarkdownRenderer が古いときも描き直す
  before_save :render_markdown, if: -> { will_save_change_to_body_markdown? || rendered_version != MarkdownRenderer::VERSION }

  scope :published, -> { where(status: :published).where(published_at: ..Time.current) }
  scope :newest_first, -> { order(published_at: :desc, id: :desc) }
  # joins で絞ると includes(:tags) がそのタグだけを読み込むので、記事の id で絞る
  scope :tagged_with, ->(tag_slug) {
    where(id: PostTag.joins(:tag).where(tags: { slug: tag_slug }).select(:post_id))
  }

  def to_param = slug

  # 前後の記事（公開済みのみ）。公開日時が同じ記事は id で順序を決める。
  # ETag と応答の両方で使うので、記事がない（nil）場合も含めて 1 回だけ引く
  def previous_post
    return @previous_post if defined?(@previous_post)

    @previous_post = Post.published
      .where("(posts.published_at, posts.id) < (?, ?)", published_at, id)
      .newest_first.first
  end

  def next_post
    return @next_post if defined?(@next_post)

    @next_post = Post.published
      .where("(posts.published_at, posts.id) > (?, ?)", published_at, id)
      .order(:published_at, :id).first
  end

  def reload(*)
    remove_instance_variable(:@previous_post) if defined?(@previous_post)
    remove_instance_variable(:@next_post) if defined?(@next_post)
    super
  end

  private

  def render_markdown
    rendered = MarkdownRenderer.new(body_markdown).render
    self.body_html = rendered.html
    self.toc = rendered.toc
    self.reading_time = ReadingTime.minutes(body_markdown)
    self.excerpt = rendered.excerpt if excerpt.blank?
    self.rendered_version = MarkdownRenderer::VERSION
  end
end
