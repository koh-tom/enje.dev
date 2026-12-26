class Project < ApplicationRecord
  include Publishable

  validates :name, presence: true

  # Markdown が変わったときに加え、描いた MarkdownRenderer が古いときも描き直す
  before_save :render_markdown, if: -> { will_save_change_to_body_markdown? || rendered_version != MarkdownRenderer::VERSION }

  scope :ordered, -> { order(:position, created_at: :desc) }

  def to_param = slug

  private

  def render_markdown
    self.body_html = MarkdownRenderer.new(body_markdown).render.html
    self.rendered_version = MarkdownRenderer::VERSION
  end
end
