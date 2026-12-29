<?php
use App\Http\Controllers\OrderController;

$app->get('/ping', function ($req) use ($clock) {
    return $clock->now();
});
Route::get('/orders/{id}', [OrderController::class, 'show']);
Route::post('/orders', 'OrderController@store');
?>
<form id="search" action="/search" method="post">
  <input name="q" class="field big" value="<?= $query ?>">
</form>
