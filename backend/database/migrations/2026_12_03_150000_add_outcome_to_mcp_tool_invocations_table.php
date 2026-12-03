<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// Claude's connector directory reports an error rate for the server, and the
// audit log could not say where it came from: is_error does not tell a wrong
// argument from a crash, and nothing recorded how long a call took or how big
// its result was (an oversized result is rejected by the client). All four
// columns are read by `php artisan mcp:report`.
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('mcp_tool_invocations', function (Blueprint $table) {
            // An App\Mcp\Reply outcome: ok, expected_state, bad_args,
            // upstream_api_error, server_error, too_large.
            $table->string('outcome', 24)->nullable()->after('is_error');
            $table->unsignedInteger('duration_ms')->nullable()->after('response');
            $table->unsignedInteger('response_bytes')->nullable()->after('duration_ms');
            // The caller's User-Agent, to tell Claude, ChatGPT and the rest apart.
            $table->string('client', 100)->nullable()->after('auth_mode');

            $table->index(['created_at', 'tool', 'outcome']);
        });
    }

    public function down(): void
    {
        Schema::table('mcp_tool_invocations', function (Blueprint $table) {
            $table->dropIndex(['created_at', 'tool', 'outcome']);
            $table->dropColumn(['outcome', 'duration_ms', 'response_bytes', 'client']);
        });
    }
};
