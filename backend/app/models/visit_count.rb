# 来場者数（日ごと）。昔のサイトのカウンターのように合計・今日・昨日を出す。
# 同じ人を何度も数えないための判定はブラウザ側（1 日 1 回だけ数えてもらう）で行い、
# サーバーは IP など訪問者を見分ける情報を保存しない
class VisitCount < ApplicationRecord
  validates :date, presence: true, uniqueness: true
  validates :count, numericality: { only_integer: true, greater_than_or_equal_to: 0 }

  # 今日の数を 1 増やす。同時に来ても数え漏れないよう、DB の中で加算する
  def self.increment_today!
    upsert(
      { date: Date.current, count: 1 },
      unique_by: :date,
      on_duplicate: Arel.sql("count = visit_counts.count + 1, updated_at = CURRENT_TIMESTAMP")
    )
  end

  # { total:, today:, yesterday: }
  def self.summary
    today = Date.current
    by_date = where(date: [ today, today - 1 ]).pluck(:date, :count).to_h
    { total: sum(:count), today: by_date.fetch(today, 0), yesterday: by_date.fetch(today - 1, 0) }
  end
end
