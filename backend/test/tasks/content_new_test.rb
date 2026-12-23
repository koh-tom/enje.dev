require "test_helper"
require "rake"

class ContentNewTaskTest < ActiveSupport::TestCase
  setup do
    Rails.application.load_tasks unless Rake::Task.task_defined?("content:new")
    @created = []
  end

  teardown { @created.each { FileUtils.rm_f(_1) } }

  def run_new(type, slug, title)
    Rake::Task["content:new"].reenable
    out, = capture_io { Rake::Task["content:new"].invoke(type, slug, title) }
    @created << Rails.root.join(out[/created (\S+)/, 1])
    @created.last
  end

  test "記事とプロジェクトの雛形は引用符入りのタイトルでも content:lint を通る" do
    post = run_new("post", "zz-scaffold-test", '彼は"天才"だ: 本当')
    project = run_new("project", "zz-scaffold-test", "道具: 改")

    errors = ContentSync.new.lint.grep(/zz-scaffold-test/)
    assert_empty errors
    assert_includes post.read, 'title: "彼は\"天才\"だ: 本当"'
    assert_includes project.read, 'name: "道具: 改"'
  end
end
