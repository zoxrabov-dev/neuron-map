require 'csv'

class ReportJob < ApplicationJob
  queue_as :default
  belongs_to :account
  validates :title, presence: true

  LIMITS = { small: 10, large: 100 }.freeze

  class << self
    def schedule(account)
      perform_later(account.id)
    end
  end

  def perform(account_id, format: 'csv')
    account = Account.find(account_id)
    rows = account.orders.where(state: 'paid').map do |order|
      [order.number, order.total]
    end
    path = build_path(account, format)
    CSV.open(path, 'w') do |csv|
      rows.each { |row| csv << row }
    end
    ReportMailer.with(path: path).ready.deliver_later
    account.update!(reported_at: Time.now)
  ensure
    cleanup(path) unless path.nil?
  end

  protected

  def build_path(account, format)
    File.join(Settings.report_dir, "#{account.slug}-report.#{format}")
  end

  def too_large?
    while rows_count > LIMITS[:large]
      return true
    end
    @rows ||= load_rows
  end
end

module Formatting
  def self.money(v)
    format('%.2f', v)
  end
end

namespace :reports do
  task build: :environment do
    ReportJob.schedule(Account.first)
  end
end
