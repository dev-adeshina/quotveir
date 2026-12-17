<?php

use Illuminate\Support\Facades\DB;

test('configures a strict utf8mb4 MySQL connection', function () {
    $connection = config('database.connections.mysql');

    expect($connection['driver'])->toBe('mysql');
    expect($connection['charset'])->toBe('utf8mb4');
    expect($connection['collation'])->toBe('utf8mb4_unicode_ci');
    expect($connection['strict'])->toBeTrue();
});

test('keeps feature tests on an isolated in-memory SQLite database', function () {
    expect(DB::connection()->getDriverName())->toBe('sqlite');
    expect(config('database.connections.sqlite.database'))->toBe(':memory:');
});

test('commits successful transactions and rolls back failed transactions', function () {
    DB::statement(
        'CREATE TEMPORARY TABLE foundation_transaction_probe (id INTEGER PRIMARY KEY, value VARCHAR(64) NOT NULL)',
    );

    try {
        DB::transaction(function (): void {
            DB::table('foundation_transaction_probe')->insert([
                'id' => 1,
                'value' => 'committed',
            ]);
        });

        expect(DB::table('foundation_transaction_probe')->value('value'))
            ->toBe('committed');

        expect(fn () => DB::transaction(function (): void {
            DB::table('foundation_transaction_probe')->insert([
                'id' => 2,
                'value' => 'rolled back',
            ]);

            throw new RuntimeException('rollback probe');
        }))->toThrow(RuntimeException::class, 'rollback probe');

        expect(DB::table('foundation_transaction_probe')->count())->toBe(1);
    } finally {
        DB::statement('DROP TABLE IF EXISTS foundation_transaction_probe');
    }
});
