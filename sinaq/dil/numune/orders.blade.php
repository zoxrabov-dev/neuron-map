@extends('layouts.app')
@section('content')
<h1 id="head">{{ $page->title }}</h1>
@foreach ($orders as $order)
  <div class="card">
    {{ $order->customer->name }} {!! money($order->total) !!}
    <a href="{{ route('orders.show', $order) }}">Bax</a>
  </div>
@endforeach
@include('partials.footer')
<form action="/orders" method="POST">@csrf <input name="email"></form>
@endsection
