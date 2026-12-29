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

  test "秘密を設定した環境では、frontend の秘密が合う POST だけを数える" do
    with_frontend_secret do
      assert_difference("VisitCount.sum(:count)", 1) do
        post api_v1_visits_url, headers: frontend_headers, as: :json
      end
      assert_response :created

      assert_no_difference("VisitCount.sum(:count)") do
        post api_v1_visits_url, headers: frontend_headers("wrong"), as: :json
      end
      assert_response :forbidden
      assert_equal "forbidden", response.parsed_body.dig("error", "code")

      assert_no_difference("VisitCount.sum(:count)") { post api_v1_visits_url, as: :json }
      assert_response :forbidden
    end
  end

  test "GET は秘密が無くても読める" do
    with_frontend_secret do
      get api_v1_visits_url, as: :json
      assert_response :success
    end
  end
end
