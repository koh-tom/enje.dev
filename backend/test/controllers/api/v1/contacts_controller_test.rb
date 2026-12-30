require "test_helper"

class Api::V1::ContactsControllerTest < ActionDispatch::IntegrationTest
  include ActionMailer::TestHelper

  VALID = { name: "太郎", email: "taro@example.com", subject: "件名", message: "本文" }.freeze

  test "正しい入力ならメールを送って 202" do
    assert_emails 1 do
      post api_v1_contacts_url, params: { contact: VALID }, as: :json
    end
    assert_response :accepted
  end

  test "お問い合わせの中身はログに残さない" do
    log = StringIO.new
    logger = ActiveSupport::Logger.new(log)
    original = [ Rails.logger, ActionController::Base.logger, ActiveJob::Base.logger ]
    Rails.logger = ActionController::Base.logger = ActiveJob::Base.logger = logger

    post api_v1_contacts_url, params: { contact: VALID }, as: :json

    assert_response :accepted
    VALID.each_value { |value| assert_no_match value, log.string }
  ensure
    Rails.logger, ActionController::Base.logger, ActiveJob::Base.logger = original
  end

  test "メールを送れなかったら 502 で、中身はログに残さない" do
    log = StringIO.new
    original = Rails.logger
    Rails.logger = ActiveSupport::Logger.new(log)
    failing = Object.new
    def failing.notify = self
    def failing.deliver_now = raise(Net::ReadTimeout)
    ContactMailer.singleton_class.alias_method :original_with, :with
    ContactMailer.define_singleton_method(:with) { |**| failing }

    post api_v1_contacts_url, params: { contact: VALID }, as: :json

    assert_response :bad_gateway
    assert_equal "delivery_failed", response.parsed_body.dig("error", "code")
    VALID.each_value { |value| assert_no_match value, log.string }
  ensure
    Rails.logger = original
    ContactMailer.singleton_class.alias_method :with, :original_with
    ContactMailer.singleton_class.remove_method :original_with
  end

  test "不正な入力は 422 と項目ごとのエラー" do
    post api_v1_contacts_url, params: { contact: VALID.merge(email: "bad", message: "") }, as: :json
    assert_response :unprocessable_content
    details = response.parsed_body.dig("error", "details")
    assert details["email"].any?
    assert details["message"].any?
  end

  test "honeypot が埋まっていたら 422" do
    assert_no_emails do
      post api_v1_contacts_url, params: { contact: VALID.merge(website: "http://spam") }, as: :json
    end
    assert_response :unprocessable_content
  end

  test "宛先が未設定なら 503" do
    original = ENV.delete("CONTACT_TO")
    post api_v1_contacts_url, params: { contact: VALID }, as: :json
    assert_response :service_unavailable
    assert_equal "unavailable", response.parsed_body.dig("error", "code")
  ensure
    ENV["CONTACT_TO"] = original
  end

  test "contact パラメータが無ければ 422" do
    post api_v1_contacts_url, params: {}, as: :json
    assert_response :unprocessable_content
  end

  test "秘密を設定した環境では、frontend を通さないお問い合わせを断る" do
    with_frontend_secret do
      post api_v1_contacts_url, params: { contact: VALID }, as: :json
      assert_response :forbidden
    end
  end
end
