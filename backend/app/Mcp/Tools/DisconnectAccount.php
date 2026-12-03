<?php

namespace App\Mcp\Tools;

use App\Mcp\NextSteps;
use App\Mcp\Reply;
use App\Services\Social\YouTubeDisconnector;
use Illuminate\Support\Facades\Validator;
use Laravel\Mcp\Server\Tools\Annotations\IsDestructive;
use Laravel\Mcp\Server\Tools\Annotations\IsOpenWorld;
use Laravel\Mcp\Server\Tools\Annotations\IsReadOnly;
use Laravel\Mcp\Server\Tools\Annotations\Title;
use Laravel\Mcp\Server\Tools\ToolInputSchema;

#[Title('Disconnect a social account')]
#[IsReadOnly(false)]
#[IsDestructive(true)]
#[IsOpenWorld(false)]
class DisconnectAccount extends ViewsMaxTool
{
    public function name(): string
    {
        return 'disconnect_account';
    }

    public function description(): string
    {
        return 'Disconnect a social account by platform (e.g. x, youtube, tiktok). '
            .'Fully disconnects it — nothing is left half-connected — and any '
            .'pending posts targeting that platform will fail to publish.';
    }

    public function schema(ToolInputSchema $schema): ToolInputSchema
    {
        return $schema->string('platform')->description('Platform to disconnect.')->required();
    }

    protected function run(array $arguments): array|Reply
    {
        $validated = Validator::validate($arguments, ['platform' => 'required|string|max:40']);
        $platform = CreatePost::normalizePlatforms([$validated['platform']])[0];

        $user = $this->user();

        // Accounts live in two stores (newer SocialAccount + legacy Connection);
        // remove from both, mirroring what the Connections page offers. Beehiiv
        // is a separate connection type (API key, not OAuth) in its own model.
        $removed = 0;
        if ($platform === 'youtube') {
            // Revokes the Google grant and clears every store that shares it.
            $result = YouTubeDisconnector::disconnect($user);
            $removed += $result['social_accounts'] + $result['connections'] + $result['channels'];
        }
        // Through the model, never a bulk delete: SocialAccountObserver is how
        // per-channel billing learns a channel came off.
        $accounts = $user->socialAccounts()->where('platform', $platform)->get();
        $accounts->each->delete();
        $removed += $accounts->count()
            + $user->connections()->where('provider', $platform)->delete();

        if ($platform === 'beehiiv') {
            $removed += $user->beehiivConnection()->delete();
        }

        if ($removed === 0) {
            // Nothing to disconnect: the end state the user asked for already holds.
            return Reply::state('not_connected', "No connected {$platform} account found.", NextSteps::NOT_CONNECTED);
        }

        return [
            'disconnected' => true,
            'platform' => $platform,
            'next_steps' => 'Tell the user it is disconnected. Posts already scheduled for it will fail; '
                . 'get_connect_url gives the page to connect it again.',
        ];
    }
}
