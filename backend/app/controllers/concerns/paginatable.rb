# ?page=1&per=20 で一覧をページ分割する
module Paginatable
  extend ActiveSupport::Concern

  DEFAULT_PER = 20
  MAX_PER = 100
  # これより先は offset が bigint をあふれうるので打ち切る（記事がここまで増えることはない）
  MAX_PAGE = 10_000

  private

  def paginate(scope)
    page = integer_param(:page, 1).clamp(1, MAX_PAGE)
    per = integer_param(:per, DEFAULT_PER).clamp(1, MAX_PER)
    total = scope.count
    records = scope.offset((page - 1) * per).limit(per)
    [ records, { page:, per:, total:, total_pages: (total.to_f / per).ceil } ]
  end

  # 整数として読めない値（文字列以外の配列やハッシュを含む）は既定値にする
  def integer_param(key, default)
    value = params[key]
    return default unless value.is_a?(String)

    Integer(value, 10, exception: false) || default
  end
end
