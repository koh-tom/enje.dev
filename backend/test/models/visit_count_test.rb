require "test_helper"

class VisitCountTest < ActiveSupport::TestCase
  test "increment_today! は今日の行を作り、2 回目からは加算する" do
    travel_to Time.zone.local(2026, 12, 24, 10) do
      assert_difference("VisitCount.count", 1) { VisitCount.increment_today! }
      assert_no_difference("VisitCount.count") { 2.times { VisitCount.increment_today! } }
      assert_equal 3, VisitCount.find_by!(date: Date.current).count
    end
  end

  test "日付は東京時間で切り替わる" do
    travel_to Time.utc(2026, 12, 24, 15, 30) do # 東京では 12/25 0:30
      VisitCount.increment_today!
      assert_equal Date.new(2026, 12, 25), VisitCount.last.date
    end
  end

  test "summary は合計・今日・昨日を返し、無い日は 0 にする" do
    travel_to Time.zone.local(2026, 12, 24, 10) do
      VisitCount.create!(date: Date.new(2026, 12, 1), count: 10)
      VisitCount.create!(date: Date.new(2026, 12, 23), count: 4)
      assert_equal({ total: 14, today: 0, yesterday: 4 }, VisitCount.summary)

      VisitCount.increment_today!
      assert_equal({ total: 15, today: 1, yesterday: 4 }, VisitCount.summary)
    end
  end

  test "まだ誰も来ていなければ全部 0" do
    assert_equal({ total: 0, today: 0, yesterday: 0 }, VisitCount.summary)
  end
end
