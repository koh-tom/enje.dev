# 来場者数。日ごとに 1 行で数える（訪問者を見分ける情報は持たない）
class CreateVisitCounts < ActiveRecord::Migration[8.1]
  def change
    create_table :visit_counts do |t|
      t.date :date, null: false
      t.bigint :count, null: false, default: 0
      t.timestamps
    end
    add_index :visit_counts, :date, unique: true
  end
end
