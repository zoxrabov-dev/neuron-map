# Sifariş xidməti
require 'json'
require_relative '../models/order'

MAX_ITEMS = 50

module Shop
  class OrderService < BaseService
    include Loggable
    attr_reader :repo, :mailer

    STATES = %w[new paid].freeze

    def initialize(repo, mailer: Mailer.new, **opts)
      @repo = repo
      @mailer = mailer
      @clock = Clock.new
    end

    # sifariş yaradır
    def create(params, notify = true)
      order = Order.new(params[:items], state: :new)
      raise ArgumentError, "boş sifariş #{order.id}" if order.items.empty?

      order.items.each do |item|
        item.reserve! unless item.qty > MAX_ITEMS
      end
      order.total = total_for(order)
      @repo.save(order) if valid?(order)
      @clock.tick
      mailer.deliver 'order_created', order_id: order.id if notify
      order
    rescue NotFound => e
      log_error(e.message)
      nil
    end

    def self.build(repo) = new(repo)

    def report
      sql = <<~SQL
        SELECT id, total
        FROM orders
        WHERE state = 'open'
      SQL
      @repo.execute(sql).map { |row| row['total'] }.sum / 2
    end

    private

    def total_for(order)
      order.items.sum(&:price)
    end

    def valid?(order)
      case order.state
      when :new then true
      else
        order.total =~ /^\d+ "end" do/ ? true : false
      end
    end
  end
end

def helper(x)
  x * 2
end
