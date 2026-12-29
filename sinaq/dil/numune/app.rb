require 'sinatra'

before_action :authenticate

get '/orders/:id' do
  service = Shop::OrderService.build(repo)
  json service.find(params[:id])
end

post '/orders' do |c|
  halt 422 if params['total'].nil?
  service.create(params)
end

Rails.application.routes.draw do
  get '/reports', to: 'reports#index'
  resources :orders, only: [:show]
end

describe 'OrderService' do
  let(:service) { Shop::OrderService.new(repo) }
  it 'creates an order' do
    expect(service.create({})).to be_nil
  end
end
