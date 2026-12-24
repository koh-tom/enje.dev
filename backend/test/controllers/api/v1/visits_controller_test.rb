require "test_helper"

class Api::V1::VisitsControllerTest < ActionDispatch::IntegrationTest
  test "GET は数を返すだけで増やさず、キャッシュさせない" do
    VisitCount.create!(date: Date.current, count: 3)
    assert_no_difference("VisitCount.sum(:count)") { get api_v1_visits_url, as: :json }
    assert_response :success
    assert_equal({ "total" => 3, "today" => 3, "yesterday" => 0 }, response.parsed_body["data"])
    assert_match(/no-store/, response.headers["Cache-Control"])
  end

  test "POST は今日の数を 1 増やし、増えた後の数を返す" do
    assert_difference("VisitCount.sum(:count)", 1) { post api_v1_visits_url, as: :json }
    assert_response :created
    assert_equal 1, response.parsed_body.dig("data", "today")
  end
end
