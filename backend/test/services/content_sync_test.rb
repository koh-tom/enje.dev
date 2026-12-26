require "test_helper"

class ContentSyncTest < ActiveSupport::TestCase
  setup do
    @root = Pathname(Dir.mktmpdir)
    (@root / "posts").mkpath
    (@root / "projects").mkpath
  end

  teardown { FileUtils.rm_rf(@root) }

  def write_post(name, body)
    (@root / "posts" / name).write(body)
  end

  # 正しい記事のフロントマターに extra を足して lint し、エラーを返す
  def lint_post(extra = "", body: "本文。")
    write_post("2026-01-02-sample.md", "---\ntitle: 見本\ntags: [Ruby]\n#{extra}\n---\n\n#{body}\n")
    ContentSync.new(root: @root).lint
  end

  test "Markdown から記事とタグを作り、再実行しても増えない" do
    write_post("2026-01-02-first.md", "---\ntitle: 最初\ntags: [Ruby, 新しいタグ]\n---\n\n本文。\n")
    sync = ContentSync.new(root: @root)

    assert_difference [ "Post.count", "Tag.count" ], 1 do
      result = sync.call
      assert_equal 1, result.posts
    end
    assert_no_difference([ "Post.count", "Tag.count" ]) { sync.call }

    post = Post.find_by!(slug: "first")
    assert post.published?
    assert_equal Time.zone.parse("2026-01-02"), post.published_at
    assert_equal %w[Ruby 新しいタグ], post.tags.map(&:name)
  end

  test "draft: true は下書きになる" do
    write_post("2026-01-02-d.md", "---\ntitle: t\ndraft: true\ntags: []\n---\n本文")
    ContentSync.new(root: @root).call
    assert Post.find_by!(slug: "d").draft?
  end

  test "ファイルが消えた公開記事は下書きに戻る" do
    result = ContentSync.new(root: @root).call
    assert_equal %w[enje-dev hello-world older-post scheduled-post], result.unpublished.sort
    assert posts(:published).reload.draft?
  end

  test "lint はフロントマターの不備を列挙する" do
    write_post("bad-name.md", "---\ntags: x\n---\n")
    errors = ContentSync.new(root: @root).lint
    assert errors.any? { _1.include?("YYYY-MM-DD-slug.md") }
    assert errors.any? { _1.include?("title は必須") }
    assert errors.any? { _1.include?("tags は文字列の配列") }
  end

  test "slug が重複していたらエラー" do
    write_post("2026-01-01-same.md", "---\ntitle: a\ntags: []\n---\n")
    write_post("2026-01-02-same.md", "---\ntitle: b\ntags: []\n---\n")
    assert_raises(ArgumentError) { ContentSync.new(root: @root).call }
  end

  test "プロジェクトも同期される" do
    (@root / "projects" / "03-tool.md").write("---\nname: Tool\ntech_stack: [Zig]\ngithub: https://example.com\n---\n説明")
    ContentSync.new(root: @root).call
    project = Project.find_by!(slug: "tool")
    assert_equal 3, project.position
    assert_equal [ "Zig" ], project.tech_stack
    assert project.published?
  end

  test "lint はフロントマターで上書きした slug の形を確かめる" do
    assert_empty lint_post("slug: ok-slug")
    assert lint_post("slug: Bad_Slug").any? { _1.include?("slug は小文字英数字とハイフンだけ") }
  end

  test "lint は実在しない公開日を弾く" do
    assert_empty lint_post("published_at: 2026-02-28")
    assert_empty lint_post("published_at: \"2026-02-28 21:00\"")
    %w[2026-13-45 2026-02-30 tomorrow].each do |value|
      assert lint_post("published_at: \"#{value}\"").any? { _1.include?("published_at が日付ではありません") }, value
    end
  end

  test "lint は制作物の github と demo が http(s) の URL か確かめる" do
    project = ->(links) {
      (@root / "projects" / "01-tool.md").write("---\nname: Tool\ntech_stack: [Zig]\n#{links}\n---\n説明")
      ContentSync.new(root: @root).lint
    }
    assert_empty project.call("github: https://github.com/x/y\ndemo: \"\"")
    assert project.call("github: github.com/x/y").any? { _1.include?("github は http(s) の URL") }
    assert project.call("demo: \"javascript:alert(1)\"").any? { _1.include?("demo は http(s) の URL") }
  end

  test "lint はフロントマターの知らないキーを弾く" do
    assert lint_post("draf: true").any? { _1.include?("知らないキーがあります: draf") }
  end

  test "lint は「キー: 値」でないフロントマターを弾き、落ちない" do
    write_post("2026-01-02-scalar.md", "---\nただの文字列\n---\n本文")
    assert ContentSync.new(root: @root).lint.any? { _1.include?("「キー: 値」の形") }
  end

  test "lint は slug が同じになる別名のタグを弾き、大文字小文字の違いは許す" do
    write_post("2026-01-01-a.md", "---\ntitle: a\ntags: [Next.js, ruby]\n---\n本文")
    write_post("2026-01-02-b.md", "---\ntitle: b\ntags: [Next JS, Ruby]\n---\n本文")
    errors = ContentSync.new(root: @root).lint
    assert_equal 1, errors.size
    assert_includes errors.first, "\"next-js\""
  end

  test "lint は 1 つの記事で重複したタグを弾く" do
    write_post("2026-01-02-dupe.md", "---\ntitle: t\ntags: [Ruby, ruby, Zig]\n---\n本文")
    assert ContentSync.new(root: @root).lint.any? { _1.include?("同じタグが重複しています: Ruby") }
  end

  test "lint は本文が空の公開記事を弾き、下書きなら許す" do
    assert lint_post(body: "").any? { _1.include?("本文が空です") }
    assert_empty lint_post("draft: true", body: "")
  end

  test "lint は cover_image がサイト内に実在するパスか確かめる" do
    assert_empty lint_post("cover_image: /images/enje-pixel.png")
    assert lint_post("cover_image: https://example.com/a.png").any? { _1.include?("/ で始まる") }
    assert lint_post("cover_image: //example.com/a.png").any? { _1.include?("/ で始まる") }
    assert lint_post("cover_image: /images/nope.png").any? { _1.include?("画像がありません") }
  end

  test "Markdown が同じでも、古い版で描いた本文は同期で描き直す" do
    write_post("2026-01-02-code.md", "---\ntitle: t\ntags: []\n---\n\n```ruby\nputs 1\n```\n")
    sync = ContentSync.new(root: @root)
    sync.call
    post = Post.find_by!(slug: "code")
    post.update_columns(body_html: "<p>古い</p>", rendered_version: 0)

    sync.call

    post.reload
    assert_equal MarkdownRenderer::VERSION, post.rendered_version
    assert_includes post.body_html, 'data-lang="ruby"'
  end

  test "最新の版で描いた本文は、Markdown が同じなら描き直さない" do
    write_post("2026-01-02-same.md", "---\ntitle: t\ntags: []\n---\n本文")
    sync = ContentSync.new(root: @root)
    sync.call
    post = Post.find_by!(slug: "same")
    post.update_columns(body_html: "<p>そのまま</p>")

    sync.call

    assert_equal "<p>そのまま</p>", post.reload.body_html
  end
end
