module Api
  module V1
    class ContactsController < ApplicationController
      # フォーム（Server Action）を通さずに直接送られると honeypot を素通りされるので、frontend からだけ受ける
      before_action :require_frontend!

      # POST /api/v1/contacts
      def create
        unless ContactMailer.configured?
          return render_error(:unavailable, "現在お問い合わせは受け付けていません", status: :service_unavailable)
        end

        contact = Contact.new(contact_params)
        if contact.valid?
          deliver(contact)
        else
          render_error(:invalid, "入力内容に誤りがあります", status: :unprocessable_content, details: contact.errors.to_hash)
        end
      end

      private

      # ジョブの仕組みを持たないので、その場で送る。届かなかったことは送り主に返す
      def deliver(contact)
        ContactMailer.with(contact: contact.to_h).notify.deliver_now
        head :accepted
      rescue StandardError => e
        Rails.logger.error("お問い合わせのメールを送れなかった: #{e.class}")
        render_error(:delivery_failed, "送信できませんでした。時間をおいてもう一度お試しください", status: :bad_gateway)
      end

      def contact_params
        params.expect(contact: %i[name email subject message website])
      end
    end
  end
end
