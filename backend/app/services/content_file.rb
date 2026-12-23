require "yaml"
require "date"

# content/ 配下の Markdown 1 ファイルを表す。フロントマターの検証も担う。
class ContentFile
  FRONTMATTER = /\A---\s*\n(.*?)\n---\s*\n?(.*)\z/m
  POST_FILENAME = /\A(\d{4}-\d{2}-\d{2})-([a-z0-9]+(?:-[a-z0-9]+)*)\.md\z/
  PROJECT_FILENAME = /\A(\d{2})-([a-z0-9]+(?:-[a-z0-9]+)*)\.md\z/
  # 書いてよいフロントマターのキー。綴りを間違えたキー（draf: true など）は黙って無視されるので弾く
  POST_KEYS = %w[title slug published_at tags excerpt cover_image draft].freeze
  PROJECT_KEYS = %w[name slug position summary period tech_stack github demo cover_image draft].freeze

  attr_reader :path, :type, :meta, :body, :errors

  def initialize(path, type:)
    @path = Pathname(path)
    @type = type
    @errors = []
    parse
  end

  def valid? = errors.empty?
  def slug = meta["slug"]
  def relative_path = path.relative_path_from(Rails.root).to_s

  # Post / Project の属性ハッシュに変換する
  def attributes
    type == :post ? post_attributes : project_attributes
  end

  private

  def parse
    match = path.read.match(FRONTMATTER)
    return errors << "#{relative_path}: フロントマター（--- で囲んだ YAML）がありません" unless match

    @meta = YAML.safe_load(match[1], permitted_classes: [ Date, Time ]) || {}
    @body = match[2].to_s.strip
    return errors << "#{relative_path}: フロントマターは「キー: 値」の形にしてください" unless @meta.is_a?(Hash)

    validate_known_keys
    type == :post ? validate_post : validate_project
    validate_body
    validate_cover_image
  rescue Psych::SyntaxError => e
    errors << "#{relative_path}: フロントマターの YAML が不正です（#{e.message}）"
  end

  def validate_post
    name_match = path.basename.to_s.match(POST_FILENAME)
    errors << "#{relative_path}: ファイル名は YYYY-MM-DD-slug.md にしてください" unless name_match
    meta["slug"] ||= name_match && name_match[2]
    meta["published_at"] ||= name_match && name_match[1]
    validate_slug

    require_string("title")
    require_list("tags")
    validate_unique_tags
    optional_string("excerpt", "cover_image")
    optional_bool("draft")
    errors << "#{relative_path}: published_at が日付ではありません" unless valid_time?(meta["published_at"])
  end

  def validate_project
    name_match = path.basename.to_s.match(PROJECT_FILENAME)
    errors << "#{relative_path}: ファイル名は NN-slug.md（NN は表示順）にしてください" unless name_match
    meta["slug"] ||= name_match && name_match[2]
    meta["position"] ||= name_match && name_match[1].to_i
    validate_slug

    require_string("name")
    require_list("tech_stack")
    optional_string("summary", "period", "github", "demo", "cover_image")
    optional_url("github", "demo")
    optional_bool("draft")
  end

  # 同じタグを 2 回書くと（大文字小文字違いも含む）同期で一意制約に当たるので弾く
  def validate_unique_tags
    return unless meta["tags"].is_a?(Array) && meta["tags"].all?(String)

    dupes = meta["tags"].group_by(&:downcase).values.select { _1.size > 1 }.map(&:first)
    errors << "#{relative_path}: tags に同じタグが重複しています: #{dupes.join(', ')}" if dupes.any?
  end

  # 公開するのに本文が空だと白紙のページが出るので弾く（下書きは書きかけでよい）
  def validate_body
    return if body.present? || meta["draft"] == true

    errors << "#{relative_path}: 本文が空です（書きかけなら draft: true にしてください）"
  end

  # frontend は next/image で外部ドメインを許可していないので、frontend/public からのパスに限る
  def validate_cover_image
    image = meta["cover_image"]
    return if image.blank? || !image.is_a?(String)
    unless image.start_with?("/") && !image.start_with?("//")
      return errors << "#{relative_path}: cover_image は / で始まる frontend/public からのパスにしてください（#{image}）"
    end

    # frontend が同じリポジトリにあるとき（CI と手元）だけ、画像が実在するかも見る。
    # Render の backend だけのイメージには frontend/public が無い
    public_dir = Rails.root.join("..", "frontend", "public")
    return unless public_dir.directory?

    errors << "#{relative_path}: cover_image の画像がありません（frontend/public#{image}）" unless public_dir.join(image.delete_prefix("/")).file?
  end

  def validate_known_keys
    unknown = meta.keys.map(&:to_s) - (type == :post ? POST_KEYS : PROJECT_KEYS)
    errors << "#{relative_path}: 知らないキーがあります: #{unknown.join(', ')}（docs/CONTENT.md を参照）" if unknown.any?
  end

  # フロントマターで slug を上書きしたときも URL に使える形か確かめる
  def validate_slug
    return if meta["slug"].nil? || meta["slug"].to_s.match?(Publishable::SLUG_FORMAT)

    errors << "#{relative_path}: slug は小文字英数字とハイフンだけにしてください（#{meta['slug']}）"
  end

  # 2026-13-45 のように形だけ日付で、実在しない日時も弾く
  def valid_time?(value)
    return true if value.is_a?(Date) || value.is_a?(Time)
    return false unless value.to_s.match?(/\A\d{4}-\d{2}-\d{2}/)

    # Time.zone.parse は 2/30 を 3/2 に繰り上げるので、日付の部分は Date で厳密に読む
    Date.iso8601(value.to_s[0, 10]) && Time.zone.parse(value.to_s).present?
  rescue ArgumentError
    false
  end

  def require_string(*keys)
    keys.each { |k| errors << "#{relative_path}: #{k} は必須です" unless meta[k].is_a?(String) && meta[k].present? }
  end

  def optional_string(*keys)
    keys.each { |k| errors << "#{relative_path}: #{k} は文字列にしてください" if meta.key?(k) && !meta[k].nil? && !meta[k].is_a?(String) }
  end

  # リンクとして出すので http(s) の URL に限る（javascript: なども弾く）
  def optional_url(*keys)
    keys.each do |k|
      next if meta[k].blank? || !meta[k].is_a?(String)

      uri = URI.parse(meta[k]) rescue nil
      errors << "#{relative_path}: #{k} は http(s) の URL にしてください" unless uri.is_a?(URI::HTTP) && uri.host.present?
    end
  end

  def require_list(key)
    errors << "#{relative_path}: #{key} は文字列の配列にしてください" unless meta[key].is_a?(Array) && meta[key].all?(String)
  end

  def optional_bool(key)
    errors << "#{relative_path}: #{key} は true / false にしてください" if meta.key?(key) && ![ true, false ].include?(meta[key])
  end

  def post_attributes
    {
      slug: meta["slug"],
      title: meta["title"],
      excerpt: meta["excerpt"].to_s,
      body_markdown: body,
      status: meta["draft"] ? :draft : :published,
      published_at: Time.zone.parse(meta["published_at"].to_s),
      cover_image: meta["cover_image"],
      source_path: relative_path
    }
  end

  def project_attributes
    {
      slug: meta["slug"],
      name: meta["name"],
      summary: meta["summary"].to_s,
      body_markdown: body,
      period: meta["period"],
      tech_stack: meta["tech_stack"],
      github_url: meta["github"],
      demo_url: meta["demo"],
      cover_image: meta["cover_image"],
      status: meta["draft"] ? :draft : :published,
      position: meta["position"].to_i,
      source_path: relative_path
    }
  end
end
