module Api
  module V1
    # 来場者カウンター。数えるかどうか（1 日 1 回か）はブラウザ側で判定する
    class VisitsController < ApplicationController
      before_action :require_frontend!, only: :create

      # GET /api/v1/visits
      def show
        response.cache_control.replace(no_store: true)
        render json: { data: VisitCount.summary }
      end

      # POST /api/v1/visits  今日の数を 1 増やして、増えた後の数を返す
      def create
        VisitCount.increment_today!
        render json: { data: VisitCount.summary }, status: :created
      end
    end
  end
end
