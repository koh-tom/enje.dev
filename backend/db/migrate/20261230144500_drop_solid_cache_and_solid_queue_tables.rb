# Solid Cache と Solid Queue をやめたので、そのテーブルを消す。
# 中身はキャッシュとジョブの一時的な記録だけで、戻す必要はない
class DropSolidCacheAndSolidQueueTables < ActiveRecord::Migration[8.1]
  TABLES = %w[
    solid_queue_blocked_executions
    solid_queue_claimed_executions
    solid_queue_failed_executions
    solid_queue_ready_executions
    solid_queue_recurring_executions
    solid_queue_scheduled_executions
    solid_queue_jobs
    solid_queue_pauses
    solid_queue_processes
    solid_queue_recurring_tasks
    solid_queue_semaphores
    solid_cache_entries
  ].freeze

  def up
    TABLES.each { |table| drop_table table, if_exists: true }
  end

  def down
    raise ActiveRecord::IrreversibleMigration
  end
end
