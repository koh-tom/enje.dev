# Next.js のサーバーからのリクエストかどうか。
# Next.js は共有秘密を X-Frontend-Secret に入れて送る（frontend の lib/api/client.ts）。
# レート制限（config/initializers/rack_attack.rb）と、frontend からしか受けない API で使う
module FrontendRequest
  # 照合する秘密。ISR 再検証の REVALIDATE_SECRET とは分ける。
  # 未設定の環境（分ける前の設定のまま）では REVALIDATE_SECRET を使う
  def self.secret
    ENV["FRONTEND_API_SECRET"].presence || ENV["REVALIDATE_SECRET"]
  end

  # request は Rack::Request でも ActionDispatch::Request でもよい
  def self.verified?(request)
    expected = secret
    given = request.get_header("HTTP_X_FRONTEND_SECRET")
    expected.present? && given.present? && ActiveSupport::SecurityUtils.secure_compare(given, expected)
  end
end
