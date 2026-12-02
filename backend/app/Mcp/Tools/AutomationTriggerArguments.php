<?php

namespace App\Mcp\Tools;

use Laravel\Mcp\Server\Tools\ToolInputSchema;

/**
 * Shared `triggers[]` schema + legacy argument folding for the automation
 * create/update tools. An agent written against the one-trigger shape
 * (trigger_type, keywords, posts… at the top level) still works: those
 * fields become triggers[0].
 */
trait AutomationTriggerArguments
{
    private const LEGACY_TRIGGER_FIELDS = ['trigger_type', 'post_match', 'posts', 'include_replies', 'keyword_mode', 'keywords', 'reply_enabled', 'reply_texts'];

    protected function triggerSchema(ToolInputSchema $schema): ToolInputSchema
    {
        return $schema->raw('triggers', ["type" => "array", "description" => "One or more triggers. Each: trigger_type (comment, story_reply or dm); enabled (default true); label; for comment triggers post_match (specific or any) and, for specific, posts [{id}] from the Instagram media picker, include_replies, and an optional public reply (reply_enabled + reply_texts, max 5); keyword_mode (any, contains or exact) with keywords (max 30).", "items" => ["type" => "object", "properties" => ["id" => ["type" => "integer"], "trigger_type" => ["type" => "string", "enum" => ["comment", "story_reply", "dm"]], "enabled" => ["type" => "boolean"], "label" => ["type" => "string"], "post_match" => ["type" => "string", "enum" => ["specific", "any"]], "posts" => ["type" => "array", "items" => ["type" => "object", "properties" => ["id" => ["type" => "string"], "thumbnail_url" => ["type" => "string"], "permalink" => ["type" => "string"], "caption" => ["type" => "string"]], "required" => ["id"]]], "include_replies" => ["type" => "boolean"], "keyword_mode" => ["type" => "string", "enum" => ["any", "contains", "exact"]], "keywords" => ["type" => "array", "items" => ["type" => "string"]], "reply_enabled" => ["type" => "boolean"], "reply_texts" => ["type" => "array", "items" => ["type" => "string"]]], "required" => ["trigger_type"]]]);
    }

    /** @param  array<string, mixed>  $arguments */
    protected function foldLegacyTrigger(array $arguments): array
    {
        $legacy = array_intersect_key($arguments, array_flip(self::LEGACY_TRIGGER_FIELDS));
        if ($legacy === [] || array_key_exists('triggers', $arguments)) {
            return array_diff_key($arguments, $legacy);
        }

        $arguments = array_diff_key($arguments, $legacy);
        if (! empty($legacy['trigger_type'])) {
            $arguments['triggers'] = [$legacy];
        }

        return $arguments;
    }
}
