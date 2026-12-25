require "test_helper"

class MarkdownRendererTest < ActiveSupport::TestCase
  def render(markdown) = MarkdownRenderer.new(markdown).render.html

  test "コードブロックは言語名を data-lang に持ち、キーボードでスクロールできる" do
    html = render("```ruby\nputs 1\n```")
    assert_includes html, 'data-lang="ruby"'
    assert_includes html, '<pre class="highlight" tabindex="0">'
  end

  test "記号を含む言語名もそのまま付ける" do
    assert_includes render("```c++\nint x;\n```"), 'data-lang="c++"'
  end

  test "言語の無いコードブロックには data-lang を付けない" do
    assert_not_includes render("```\nplain\n```"), "data-lang"
  end

  test "許していない属性やタグは落とす" do
    html = render(%(<p onclick="x()" data-lang="evil">a</p><script>alert(1)</script>))
    assert_not_includes html, "onclick"
    assert_not_includes html, "<script"
  end
end
