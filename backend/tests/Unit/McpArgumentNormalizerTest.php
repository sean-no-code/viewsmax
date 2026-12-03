<?php

namespace Tests\Unit;

use App\Mcp\ArgumentNormalizer;
use PHPUnit\Framework\TestCase;

/**
 * AI clients send arguments that are close to the schema but not exact
 * ("YouTube", "20", a single string for a list). Each of those used to come
 * back as a tool error; the normalizer accepts what is unambiguous.
 */
class McpArgumentNormalizerTest extends TestCase
{
    private const SCHEMA = [
        'type' => 'object',
        'properties' => [
            'platform' => ['type' => 'string', 'enum' => ['youtube', 'tiktok', 'instagram', 'x']],
            'privacy' => ['type' => 'string', 'enum' => ['PUBLIC_TO_EVERYONE', 'SELF_ONLY']],
            'caption' => ['type' => 'string'],
            'limit' => ['type' => 'integer'],
            'min_score' => ['type' => 'number'],
            'featured' => ['type' => 'boolean'],
            'tags' => ['type' => 'array', 'items' => ['type' => 'string']],
            'platforms' => ['type' => 'array', 'items' => ['type' => 'string', 'enum' => ['youtube', 'tiktok', 'x']]],
            'media' => ['type' => 'array', 'items' => ['type' => 'object', 'properties' => [
                'type' => ['type' => 'string', 'enum' => ['image', 'video']],
                'url' => ['type' => 'string'],
            ]]],
            'options' => ['type' => 'object', 'properties' => [
                'tiktok' => ['type' => 'object', 'properties' => [
                    'privacy_level' => ['type' => 'string', 'enum' => ['PUBLIC_TO_EVERYONE', 'SELF_ONLY']],
                    'disable_comment' => ['type' => 'boolean'],
                ]],
            ]],
        ],
    ];

    private function normalize(array $arguments): array
    {
        return ArgumentNormalizer::normalize($arguments, self::SCHEMA);
    }

    public function test_enum_values_match_whatever_the_case_or_spacing(): void
    {
        [$args, $problems] = $this->normalize([
            'platform' => ' YouTube ',
            'privacy' => 'public to everyone',
        ]);

        $this->assertSame([], $problems);
        $this->assertSame('youtube', $args['platform']);
        $this->assertSame('PUBLIC_TO_EVERYONE', $args['privacy']);
    }

    public function test_twitter_is_read_as_x_where_x_is_allowed(): void
    {
        [$args, $problems] = $this->normalize(['platform' => 'Twitter', 'platforms' => ['twitter', 'TikTok']]);

        $this->assertSame([], $problems);
        $this->assertSame('x', $args['platform']);
        $this->assertSame(['x', 'tiktok'], $args['platforms']);
    }

    public function test_a_value_outside_the_enum_is_reported_with_the_valid_values(): void
    {
        [, $problems] = $this->normalize(['platform' => 'Vimeo']);

        $this->assertSame(['platform must be one of: youtube, tiktok, instagram, x (got "Vimeo").'], $problems);
    }

    public function test_numeric_strings_become_numbers(): void
    {
        [$args] = $this->normalize(['limit' => '20', 'min_score' => ' 2.5 ']);

        $this->assertSame(20, $args['limit']);
        $this->assertSame(2.5, $args['min_score']);
    }

    public function test_a_whole_float_becomes_an_integer_and_other_text_is_left_for_validation(): void
    {
        [$args] = $this->normalize(['limit' => 20.0]);
        $this->assertSame(20, $args['limit']);

        [$args] = $this->normalize(['limit' => 'twenty']);
        $this->assertSame('twenty', $args['limit']);
    }

    public function test_boolean_words_become_booleans(): void
    {
        foreach (['true' => true, 'False' => false, '1' => true, '0' => false, 'yes' => true, 'no' => false] as $given => $expected) {
            [$args] = $this->normalize(['featured' => (string) $given]);
            $this->assertSame($expected, $args['featured'], "featured: {$given}");
        }

        [$args] = $this->normalize(['featured' => 1]);
        $this->assertTrue($args['featured']);
    }

    public function test_a_single_value_becomes_a_list(): void
    {
        [$args] = $this->normalize(['tags' => 'hooks']);
        $this->assertSame(['hooks'], $args['tags']);

        [$args] = $this->normalize(['tags' => 'hooks, q3-ideas ,']);
        $this->assertSame(['hooks', 'q3-ideas'], $args['tags']);

        [$args, $problems] = $this->normalize(['platforms' => 'TikTok']);
        $this->assertSame([], $problems);
        $this->assertSame(['tiktok'], $args['platforms']);
    }

    public function test_a_json_encoded_list_or_object_is_decoded(): void
    {
        [$args] = $this->normalize(['tags' => '["hooks","q3"]']);
        $this->assertSame(['hooks', 'q3'], $args['tags']);

        [$args] = $this->normalize(['options' => '{"tiktok":{"privacy_level":"self_only"}}']);
        $this->assertSame(['tiktok' => ['privacy_level' => 'SELF_ONLY']], $args['options']);
    }

    public function test_a_single_object_becomes_a_list_of_one_and_its_fields_are_normalized(): void
    {
        [$args, $problems] = $this->normalize(['media' => ['type' => 'Video', 'url' => 'https://example.com/a.mp4']]);

        $this->assertSame([], $problems);
        $this->assertSame([['type' => 'video', 'url' => 'https://example.com/a.mp4']], $args['media']);
    }

    public function test_nested_object_fields_are_normalized_and_unknown_nested_keys_are_kept(): void
    {
        [$args, $problems] = $this->normalize(['options' => [
            'tiktok' => ['privacy_level' => 'Self_Only', 'disable_comment' => 'true', 'auto_add_music' => true],
            'pinterest' => ['board_id' => '123'],
        ]]);

        $this->assertSame([], $problems);
        $this->assertSame([
            'tiktok' => ['privacy_level' => 'SELF_ONLY', 'disable_comment' => true, 'auto_add_music' => true],
            'pinterest' => ['board_id' => '123'],
        ], $args['options']);
    }

    public function test_arguments_the_schema_does_not_declare_are_dropped(): void
    {
        [$args] = $this->normalize(['caption' => 'hi', 'links' => [], 'user_id' => 9]);

        $this->assertSame(['caption' => 'hi'], $args);
    }

    public function test_free_text_is_not_changed_and_null_is_kept(): void
    {
        [$args] = $this->normalize(['caption' => "  Line one\n", 'limit' => null]);

        $this->assertSame("  Line one\n", $args['caption']);
        $this->assertNull($args['limit']);
    }

    public function test_a_tool_without_arguments_has_an_empty_schema(): void
    {
        [$args, $problems] = ArgumentNormalizer::normalize(['anything' => 1], ['type' => 'object', 'properties' => (object) []]);

        $this->assertSame([], $args);
        $this->assertSame([], $problems);
    }
}
