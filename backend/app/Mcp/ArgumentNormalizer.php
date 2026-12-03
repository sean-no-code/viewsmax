<?php

namespace App\Mcp;

/**
 * Brings a tool call's arguments into line with the tool's input schema
 * before the tool sees them.
 *
 * AI clients send arguments that are close but not exact: "YouTube" for
 * youtube, "20" for 20, "true" for true, one string where a list is expected,
 * a JSON-encoded string where an object is expected. Each used to come back as
 * a tool error, which Claude's connector directory counts against the server.
 * Whatever has one obvious reading is accepted; a value outside an enum is
 * reported with the list of valid values.
 *
 * Arguments the schema does not declare are dropped, so a tool that forwards
 * its arguments to a controller cannot pass along fields nobody declared
 * (update_offer once accepted an undeclared `links` that replaced, and so
 * deleted, every tracking link of the offer).
 */
final class ArgumentNormalizer
{
    /**
     * Names AI clients use for a value we know by another name. `published`
     * is what a post's per-platform targets say once they are out, so a
     * client reads it there and sends it back as the post status `posted`.
     */
    private const ALIASES = ['twitter' => 'x', 'published' => 'posted'];

    private const BOOLEAN_WORDS = [
        'true' => true, '1' => true, 'yes' => true,
        'false' => false, '0' => false, 'no' => false,
    ];

    /**
     * @param  array<string, mixed>  $schema  the tool's inputSchema
     * @return array{0: array<string, mixed>, 1: list<string>} [arguments, problems]
     */
    public static function normalize(array $arguments, array $schema): array
    {
        $properties = (array) ($schema['properties'] ?? []);
        $problems = [];
        $clean = [];

        foreach ($arguments as $name => $value) {
            if (array_key_exists($name, $properties)) {
                $clean[$name] = self::value($value, (array) $properties[$name], (string) $name, $problems);
            }
        }

        return [$clean, $problems];
    }

    private static function value(mixed $value, array $schema, string $path, array &$problems): mixed
    {
        if ($value === null) {
            return null;
        }

        return match ($schema['type'] ?? null) {
            'string' => self::string($value, $schema, $path, $problems),
            'integer' => self::number($value, wholeOnly: true),
            'number' => self::number($value, wholeOnly: false),
            'boolean' => self::boolean($value),
            'array' => self::list($value, $schema, $path, $problems),
            'object' => self::object($value, $schema, $path, $problems),
            default => $value,
        };
    }

    private static function string(mixed $value, array $schema, string $path, array &$problems): mixed
    {
        if (is_int($value) || is_float($value)) {
            $value = (string) $value;
        }

        $enum = $schema['enum'] ?? null;
        if (! is_string($value) || ! is_array($enum) || $enum === []) {
            return $value;
        }

        $given = self::squash($value);
        $byName = [];
        foreach ($enum as $option) {
            $byName[self::squash((string) $option)] = $option;
        }

        $match = $byName[$given] ?? $byName[self::ALIASES[$given] ?? ''] ?? null;
        if ($match !== null) {
            return $match;
        }

        $problems[] = sprintf('%s must be one of: %s (got "%s").', $path, implode(', ', $enum), $value);

        return $value;
    }

    /** Compare enum values without case, spaces, dashes or underscores. */
    private static function squash(string $value): string
    {
        return (string) preg_replace('/[^a-z0-9]+/', '', strtolower($value));
    }

    private static function number(mixed $value, bool $wholeOnly): mixed
    {
        if (is_string($value) && is_numeric(trim($value))) {
            $value = trim($value) + 0;
        }

        if ($wholeOnly && is_float($value) && floor($value) === $value) {
            return (int) $value;
        }

        return $value;
    }

    private static function boolean(mixed $value): mixed
    {
        if (is_int($value) && ($value === 0 || $value === 1)) {
            return (bool) $value;
        }

        if (is_string($value)) {
            return self::BOOLEAN_WORDS[strtolower(trim($value))] ?? $value;
        }

        return $value;
    }

    private static function list(mixed $value, array $schema, string $path, array &$problems): mixed
    {
        $items = (array) ($schema['items'] ?? []);
        $ofObjects = ($items['type'] ?? null) === 'object';

        if (is_string($value)) {
            $decoded = self::decoded($value);

            $value = match (true) {
                is_array($decoded) && array_is_list($decoded) => $decoded,
                is_array($decoded) => [$decoded],
                $ofObjects => $value,
                default => array_values(array_filter(array_map('trim', explode(',', $value)), fn ($v) => $v !== '')),
            };
        } elseif (is_scalar($value)) {
            $value = [$value];
        } elseif (is_array($value) && $value !== [] && ! array_is_list($value) && $ofObjects) {
            $value = [$value];
        }

        if (! is_array($value) || $items === []) {
            return $value;
        }

        return array_map(fn ($item) => self::value($item, $items, $path, $problems), $value);
    }

    private static function object(mixed $value, array $schema, string $path, array &$problems): mixed
    {
        if (is_string($value) && is_array($decoded = self::decoded($value))) {
            $value = $decoded;
        }

        if (! is_array($value)) {
            return $value;
        }

        // Inside an object, keys the schema does not name are kept: objects
        // such as `options` are documented in prose, not fully declared.
        foreach ((array) ($schema['properties'] ?? []) as $name => $property) {
            if (array_key_exists($name, $value)) {
                $value[$name] = self::value($value[$name], (array) $property, "{$path}.{$name}", $problems);
            }
        }

        return $value;
    }

    /** A JSON list or object sent as a string, decoded; null when it is not one. */
    private static function decoded(string $value): ?array
    {
        $value = trim($value);

        if ($value === '' || ! in_array($value[0], ['[', '{'], true)) {
            return null;
        }

        $decoded = json_decode($value, true);

        return is_array($decoded) ? $decoded : null;
    }
}
