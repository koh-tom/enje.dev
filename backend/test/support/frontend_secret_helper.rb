# frontend の共有秘密（FRONTEND_API_SECRET）を決めて、そのあいだだけテストを動かす
module FrontendSecretHelper
  SECRET = "test-frontend-secret".freeze

  def with_frontend_secret(value = SECRET)
    saved = ENV.values_at("FRONTEND_API_SECRET", "REVALIDATE_SECRET")
    ENV["FRONTEND_API_SECRET"] = value
    ENV.delete("REVALIDATE_SECRET")
    yield
  ensure
    ENV["FRONTEND_API_SECRET"], ENV["REVALIDATE_SECRET"] = saved
  end

  def frontend_headers(secret = SECRET) = { "X-Frontend-Secret" => secret }
end
