<?php

test('returns only the generic health status without authentication', function () {
    $this->getJson(route('api.health'))
        ->assertOk()
        ->assertExactJson(['status' => 'ok']);
});

test('rejects state-changing requests to the health endpoint', function () {
    $this->postJson(route('api.health'))->assertMethodNotAllowed();
});
