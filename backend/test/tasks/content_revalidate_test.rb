require "test_helper"
require "rake"

class ContentRevalidateTaskTest < ActiveSupport::TestCase
  setup do
    Rails.application.load_tasks unless Rake::Task.task_defined?("content:revalidate")
    Rake::Task["content:revalidate"].reenable
  end

  test "frontend に届かなくてもデプロイを止めない" do
    original = ENV.delete("FRONTEND_URL")
    out, = capture_io { Rake::Task["content:revalidate"].invoke }
    assert_match "revalidate: 失敗", out
  ensure
    ENV["FRONTEND_URL"] = original
  end
end
