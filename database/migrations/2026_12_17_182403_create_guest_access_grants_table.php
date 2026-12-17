<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('guest_access_grants', function (Blueprint $table) {
            $table->id();
            $table->string('recipient_email', 254);
            $table->char('token_hash', 64)->unique();
            $table->string('scope_type', 100);
            $table->unsignedBigInteger('scope_id');
            $table->timestamp('sent_at');
            $table->timestamp('expires_at');
            $table->timestamp('email_verified_at')->nullable();
            $table->timestamp('revoked_at')->nullable();
            $table->timestamps();

            $table->index(['scope_type', 'scope_id']);
            $table->index('recipient_email');
            $table->index('expires_at');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('guest_access_grants');
    }
};
