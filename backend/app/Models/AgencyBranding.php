<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Storage;

/** How an agency signs its reports and emails (see the create migration). */
class AgencyBranding extends Model
{
    public const DEFAULT_COLOR = '#E5322D';

    protected $table = 'agency_branding';

    protected $fillable = ['user_id', 'agency_name', 'logo_path', 'accent_color'];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public static function disk(): string
    {
        return config('filesystems.media_disk') ?: config('filesystems.default');
    }

    public function logoUrl(): ?string
    {
        if (! $this->logo_path) {
            return null;
        }
        $url = Storage::disk(self::disk())->url($this->logo_path);

        return preg_match('#^https?://#i', $url) ? $url : url($url);
    }

    /** The logo as a data: URI, for the PDF (dompdf fetches nothing remote). */
    public function logoDataUri(): ?string
    {
        if (! $this->logo_path || ! Storage::disk(self::disk())->exists($this->logo_path)) {
            return null;
        }
        $bytes = Storage::disk(self::disk())->get($this->logo_path);
        $mime = (new \finfo(FILEINFO_MIME_TYPE))->buffer($bytes) ?: 'image/png';

        return 'data:'.$mime.';base64,'.base64_encode($bytes);
    }

    public function toApiArray(): array
    {
        return [
            'agency_name' => $this->agency_name,
            'accent_color' => $this->accent_color ?: self::DEFAULT_COLOR,
            'logo_url' => $this->logoUrl(),
        ];
    }
}
