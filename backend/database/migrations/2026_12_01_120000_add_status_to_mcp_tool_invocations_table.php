<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// The HTTP status the MCP client received for each tools/call, so the admin
// panel can show it per call (api_key_requests already records it for REST).
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('mcp_tool_invocations', function (Blueprint $table) {
            $table->unsignedSmallInteger('status')->nullable()->after('response');
        });
    }

    public function down(): void
    {
        Schema::table('mcp_tool_invocations', function (Blueprint $table) {
            $table->dropColumn('status');
        });
    }
};
