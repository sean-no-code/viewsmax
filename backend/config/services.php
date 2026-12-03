<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Third Party Services
    |--------------------------------------------------------------------------
    |
    | This file is for storing the credentials for third party services such
    | as Mailgun, Postmark, AWS and more. This file provides the de facto
    | location for this type of information, allowing packages to have
    | a conventional file to locate the various service credentials.
    |
    */

    'youtube' => [
        'key' => env('YOUTUBE_API_KEY'),
        'fetch_period_days' => env('YOUTUBE_FETCH_PERIOD_DAYS', 7),
        'video_cache_duration_hours' => env('YOUTUBE_VIDEO_CACHE_DURATION_HOURS', 1),
        'channel_cache_duration_hours' => env('YOUTUBE_CHANNEL_CACHE_DURATION_HOURS', 24),
        'sample_size' => env('YOUTUBE_AVERAGE_SAMPLE_SIZE', 30),
        'max_pages' => env('YOUTUBE_MAX_PAGES', 5),
        'max_search_results' => env('YOUTUBE_MAX_SEARCH_RESULTS', 50),
        // search.list pages per duration bucket (each page = 100 quota units;
        // a term costs 2 buckets × this many pages).
        'search_pages' => env('YOUTUBE_SEARCH_PAGES', 1),
        'always_fetch_api_for_multiplier' => env('ALWAYS_FETCH_API_FOR_MULTIPLIER', false),
        'min_outlier_score' => env('YOUTUBE_MIN_OUTLIER_SCORE', 20),

        // YouTube Data API quota: what each call costs and how far each tier
        // may spend before the gate (App\Support\Quota\CacheQuotaGate) says
        // no. Google's default is 100 search.list calls, 100 videos.insert
        // calls and 10,000 units a day, reset at midnight Pacific; the day's
        // counters here roll over then too. See App\Support\Quota.
        'quota' => [
            // YOUTUBE_QUOTA_GATE_ENABLED=false: count everything, refuse nothing.
            'enabled' => env('YOUTUBE_QUOTA_GATE_ENABLED', true),
            // Units per call, as Google bills them. A resource listed here is
            // counted; analytics_reports is a separate quota, kept at 0 for visibility.
            'units' => [
                'search_list' => 100,
                'videos_insert' => 1600,
                'thumbnails_set' => 50,
                'videos_list' => 1,
                'channels_list' => 1,
                'playlist_items_list' => 1,
                'playlists_list' => 1,
                'other' => 1,
                'analytics_reports' => 0,
            ],
            // Calls the day's shared counter may reach before a tier is refused.
            // The counter is project-wide, the thresholds per tier, so free
            // users stop first and paid users keep headroom above them. Set an
            // env value blank for unlimited, 0 to refuse the tier outright.
            // Admins are never limited. Unlisted resources are counted only.
            'thresholds' => [
                'search_list' => [
                    'free' => env('YOUTUBE_QUOTA_SEARCH_FREE', 48),
                    'paid' => env('YOUTUBE_QUOTA_SEARCH_PAID', 90),
                    'admin' => null,
                ],
                'videos_insert' => [
                    'free' => env('YOUTUBE_QUOTA_UPLOAD_FREE', 10),
                    'paid' => env('YOUTUBE_QUOTA_UPLOAD_PAID', 90),
                    'admin' => null,
                ],
            ],
            // Fresh fetches one user may trigger per day, on top of the shared
            // counter above: a cached search costs nothing and is never
            // limited; only a term that has to go to YouTube counts. Blank =
            // unlimited, 0 = none. Admins are never limited.
            'per_user' => [
                'search_list' => [
                    'free' => env('YOUTUBE_QUOTA_SEARCH_PER_USER_FREE', 2),
                    'paid' => env('YOUTUBE_QUOTA_SEARCH_PER_USER_PAID', 20),
                    'admin' => null,
                ],
                // YouTube uploads one user may start per day (each 1,600 units).
                'videos_insert' => [
                    'free' => env('YOUTUBE_QUOTA_UPLOAD_PER_USER_FREE', 1),
                    'paid' => env('YOUTUBE_QUOTA_UPLOAD_PER_USER_PAID', 10),
                    'admin' => null,
                ],
                // Outlier breakdowns one user may generate per day. Not YouTube
                // quota — each is a Gemini video analysis (money) — but rationed
                // by the same gate. Reusing an existing breakdown never counts.
                'breakdowns' => [
                    'free' => env('BREAKDOWNS_PER_USER_FREE', 2),
                    'paid' => env('BREAKDOWNS_PER_USER_PAID', 20),
                    'admin' => null,
                ],
            ],
            // Google's daily allocation per resource — what the alerts in
            // config/monitoring.php measure against. 100 each is the default
            // project quota; raise these when the extension is granted.
            'daily_limits' => [
                'search_list' => env('YOUTUBE_QUOTA_SEARCH_DAILY_LIMIT', 100),
                'videos_insert' => env('YOUTUBE_QUOTA_UPLOAD_DAILY_LIMIT', 100),
            ],
            // Days of ledger rows (youtube_quota_spends) kept by youtube-quota:prune.
            'retention_days' => (int) env('YOUTUBE_QUOTA_RETENTION_DAYS', 90),
        ],
    ],

    'outliers' => [
        // "Add a creator channel by @handle" (REST endpoint + MCP tools). Kill switch:
        // each add spends YouTube quota or CaptAPI credits.
        'channel_ingest_enabled' => env('OUTLIER_CHANNEL_INGEST_ENABLED', true),
        // Copy TikTok/Instagram thumbnails onto the media disk at ingest. Their CDN
        // URLs are signed and expire within days, and fbcdn is on most tracker
        // blocklists, so the raw URLs don't render reliably in the app.
        'rehost_thumbnails' => env('OUTLIER_REHOST_THUMBNAILS', true),
    ],

    'postmark' => [
        'token' => env('POSTMARK_TOKEN'),
    ],

    'resend' => [
        'key' => env('RESEND_KEY'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    'slack' => [
        'notifications' => [
            'bot_user_oauth_token' => env('SLACK_BOT_USER_OAUTH_TOKEN'),
            'channel' => env('SLACK_BOT_USER_DEFAULT_CHANNEL'),
        ],
    ],

    'openai' => [
        'api_key' => env('OPENAI_API_KEY'),
        'chat_api_url' => env('OPENAI_CHAT_API_URL', 'https://api.openai.com/v1/chat/completions'),
        'image_api_url' => env('OPENAI_IMAGE_API_URL', 'https://api.openai.com/v1/images/generations'),
        'model' => env('OPENAI_MODEL', 'gpt-4-turbo'), // Default to gpt-4-turbo for larger context window (128k tokens)
    ],

    'anthropic' => [
        'api_key' => env('ANTHROPIC_API_KEY'),
        'api_url' => env('ANTHROPIC_API_URL', 'https://api.anthropic.com/v1/messages'),
        'model' => env('ANTHROPIC_MODEL', 'claude-sonnet-5-5'),
        'max_output_tokens' => env('ANTHROPIC_MAX_OUTPUT_TOKENS', 16384),
        // Per-user hourly budget shared by every action that calls Anthropic
        // (App\Support\AnthropicRateLimit). 0 = no limit.
        'user_calls_per_hour' => (int) env('ANTHROPIC_USER_CALLS_PER_HOUR', 30),
        'timeout' => env('ANTHROPIC_TIMEOUT', 600),
    ],

    'gemini' => [
        'api_key' => env('GEMINI_API_KEY'),
        'api_url' => env('GEMINI_API_URL', 'https://generativelanguage.googleapis.com/v1beta/models'),
        // Thumbnail generation (App\Services\GeminiService).
        'model' => env('GEMINI_MODEL', 'gemini-3-pro-image-preview'),

        // Video understanding (App\Services\GeminiVideoService): outlier breakdowns
        // and the free transcript tools watch the actual video. YouTube goes by
        // URL; TikTok/Instagram files are uploaded through the File API at base_url.
        'base_url' => env('GEMINI_BASE_URL', 'https://generativelanguage.googleapis.com'),
        'video_model' => env('GEMINI_VIDEO_MODEL', 'gemini-3.8-flash'),
        // Billing is per second of video (~91 tokens/s), so every request clips the
        // input: a cap on the public transcript tool bounds abuse, a cap on
        // breakdowns keeps hour-long outliers inside the job timeout.
        'breakdown_max_video_seconds' => (int) env('GEMINI_BREAKDOWN_MAX_VIDEO_SECONDS', 1500),
        'transcript_max_video_seconds' => (int) env('GEMINI_TRANSCRIPT_MAX_VIDEO_SECONDS', 900),
        // $ per 1M tokens, used only for the cost_usd in the gemini log line. Output includes
        // thinking tokens. Google's intro pricing doubles after price_doubles_after.
        'price_input_per_m' => (float) env('GEMINI_VIDEO_PRICE_INPUT_PER_M', 0.75),
        'price_output_per_m' => (float) env('GEMINI_VIDEO_PRICE_OUTPUT_PER_M', 3.75),
        'price_doubles_after' => env('GEMINI_VIDEO_PRICE_DOUBLES_AFTER', '2026-12-31'),
        'timeout' => (int) env('GEMINI_VIDEO_TIMEOUT', 200),
        'download_timeout' => (int) env('GEMINI_VIDEO_DOWNLOAD_TIMEOUT', 60),
        'download_max_bytes' => (int) env('GEMINI_VIDEO_DOWNLOAD_MAX_BYTES', 200 * 1024 * 1024),
        // Canned in local/development/testing unless USE_LIVE_IN_APIS_DEVELOPMENT=true (config/app.php).
    ],

    'thumbnail' => [
        'default_service' => env('THUMBNAIL_SERVICE', 'openai'), // 'openai', 'gemini', 'flux', or 'flux2'
    ],

    'google' => [
        'client_id' => env('GOOGLE_CLIENT_ID'),
        'client_secret' => env('GOOGLE_CLIENT_SECRET'),
        'redirect_uri' => env('GOOGLE_REDIRECT_URI'),

        // Google Connected Apps domain verification: the console hands out a
        // token that /.well-known/google-connected-apps must publish. Paste it
        // here (comma-separate several to verify more than one app); the route
        // 404s while this is empty.
        'connected_apps_verification_tokens' => env('GOOGLE_CONNECTED_APPS_VERIFICATION_TOKENS'),
    ],

    'replicates' => [
        'api_key' => env('REPLICATES_API_KEY'),
        'api_url' => env('REPLICATES_API_URL', 'https://api.replicate.com/v1'),
        'model_version' => env('REPLICATES_MODEL_VERSION', 'your-model-version'),
        'destination_namespace' => env('REPLICATES_DESTINATION_NAMESPACE', 'iclicksee'),
    ],

    'huggingface' => [
        'api_key' => env('HUGGINGFACE_API_KEY'),
        'api_url' => env('HUGGINGFACE_API_URL', 'https://huggingface.co/api'),
        'namespace' => env('HUGGINGFACE_NAMESPACE', 'iclicksee'),
        'model_type' => env('HUGGINGFACE_MODEL_TYPE', 'lora'),
    ],

    'youtube_transcript' => [
        'api_key' => env('YOUTUBE_TRANSCRIPT_API_KEY'),
        'api_url' => env('YOUTUBE_TRANSCRIPT_API_URL', 'https://www.youtube-transcript.io/api'),
    ],

    'comfyui' => [
        'server_url' => env('COMFYUI_SERVER_URL'),
        'enabled' => env('COMFYUI_ENABLED', true),
        'lora_path' => env('COMFYUI_LORA_PATH', 'models/loras'),
        // Steps: 30-40 recommended (more steps = sharper but slower)
        'default_steps' => env('COMFYUI_DEFAULT_STEPS', 35),
        // CFG/Guidance: 3.5-5.0 for Flux (too low = blank images, too high = artifacts)
        'default_cfg' => env('COMFYUI_DEFAULT_CFG', 3.5),
        'default_width' => env('COMFYUI_DEFAULT_WIDTH', 1280),
        'default_height' => env('COMFYUI_DEFAULT_HEIGHT', 720),
        // SSH settings for uploading LoRA files via SCP (used by model:push-to-comfyui command)
        'ssh_host' => env('COMFYUI_SSH_HOST'),
        'ssh_user' => env('COMFYUI_SSH_USER', 'ubuntu'),
        'ssh_key_path' => env('COMFYUI_SSH_KEY_PATH'),
        'remote_lora_path' => env('COMFYUI_REMOTE_LORA_PATH', '/home/ubuntu/ComfyUI/models/loras'),
    ],

    // Choose which service to use for custom AI model thumbnail generation
    // Options: 'replicate', 'comfyui'
    'ai_model_thumbnail' => [
        'default_service' => env('AI_MODEL_THUMBNAIL_SERVICE', 'comfyui'),
    ],

    // Copy Thumbnail feature configuration (ComfyUI-based face/style transfer)
    'copy_thumbnail' => [
        'enabled' => env('COPY_THUMBNAIL_ENABLED', true),
        // Output resolution (applied to workflow nodes 175, 399, 420)
        'default_width' => env('COPY_THUMBNAIL_WIDTH', 1024),
        'default_height' => env('COPY_THUMBNAIL_HEIGHT', 1024),
        // DW Pose Estimator toggle (node 475)
        'dw_pose_enabled' => env('COPY_THUMBNAIL_DW_POSE_ENABLED', false),
        // Sampler settings (node 346)
        'default_steps' => env('COPY_THUMBNAIL_STEPS', 25),
        'default_cfg' => env('COPY_THUMBNAIL_CFG', 1),
        'default_denoise' => env('COPY_THUMBNAIL_DENOISE', .85),
        // FluxGuidance (node 345)
        'guidance' => env('COPY_THUMBNAIL_GUIDANCE', 3.5),
    ],

    // Flux 2 Image Generation feature configuration
    'flux2' => [
        'enabled' => env('FLUX2_ENABLED', true),
        // Quality presets (megapixel values)
        'quality_presets' => [
            'fast' => 0.3,
            'normal' => 0.5,
            'high' => 1.0,
            'very_high' => 2.0,
        ],
        'default_quality' => env('FLUX2_DEFAULT_QUALITY', 'fast'),
        // Steps configuration
        'default_steps' => env('FLUX2_DEFAULT_STEPS', 4),
        // Refine option (uses node 172 for refinement pass)
        'refine_enabled' => env('FLUX2_REFINE_ENABLED', false),
        // Inpainting switch (node 162)
        'inpainting_enabled' => env('FLUX2_INPAINTING_ENABLED', true),
        // LoRA files for different generation methods
        'head_swap_lora' => env('FLUX2_HEAD_SWAP_LORA', 'bfs_head_v1_flux-klein_9b_step3500_rank128.safetensors'),
        'generation_lora' => env('FLUX2_GENERATION_LORA', 'bfs_head_v1_flux-klein_9b_step3500_rank128.safetensors'), // Default to head swap LoRA since it exists
        // Timeout and polling settings (seconds)
        'timeout' => env('FLUX2_TIMEOUT', 360), // 6 minutes max
        'poll_base_time' => env('FLUX2_POLL_BASE_TIME', 20), // Base poll time in seconds (~20s for fast quality)
        'poll_step_multiplier' => env('FLUX2_POLL_STEP_MULTIPLIER', 5), // Additional seconds per step
        // Webhook settings
        'webhook_enabled' => env('FLUX2_WEBHOOK_ENABLED', false), // Webhook feature disabled by default
        'webhook_url' => env('FLUX2_WEBHOOK_URL'), // Custom webhook URL (for ngrok, etc.)
        'webhook_timeout' => env('FLUX2_WEBHOOK_TIMEOUT', 30), // Webhook timeout in seconds
        // Polling interval when webhooks are disabled (seconds)
        'poll_interval' => env('FLUX2_POLL_INTERVAL', 1), // Poll every 1 second when webhooks disabled
        // Number of images (batch size)
        'default_number_of_images' => env('FLUX2_DEFAULT_NUMBER_OF_IMAGES', 1),
        'max_number_of_images' => env('FLUX2_MAX_NUMBER_OF_IMAGES', 10),
        // Prompts appended to user input
        'generation_prompt_suffix' => "realistic shadow contact, natural skin texture, and uniform sharpness.\nPhotorealistic, high quality, sharp details, 4K",
    ],

    'stripe' => [
        'key' => env('STRIPE_KEY'),
        'secret' => env('STRIPE_SECRET'),
        'webhook_secret' => env('STRIPE_WEBHOOK_SECRET'),
        'signature_check' => env('STRIPE_SIGNATURE_CHECK', true),
        // Normalized to an int here: a set-but-empty env var comes through as
        // '' (env() only defaults when the var is absent), and consumers do
        // date math with this value.
        'subscription_grace_period_hours' => is_numeric(env('SUBSCRIPTION_GRACE_PERIOD_HOURS', 24))
            ? (int) env('SUBSCRIPTION_GRACE_PERIOD_HOURS', 24)
            : 24,
        'default_plan' => env('STRIPE_DEFAULT_PLAN', 'starter'),
        'success_url' => env('STRIPE_SUCCESS_URL'),
        'cancel_url' => env('STRIPE_CANCEL_URL'),
        // Where the Billing Portal returns the user after they update a card /
        // pay an invoice. Falls back to the billing page in the SPA.
        'portal_return_url' => env('STRIPE_PORTAL_RETURN_URL'),
        // Fallback recurring price when checkout is started without a price_id:
        // must be one of the tiered prices below (the Starter monthly one).
        'trial_price_id' => env('STRIPE_TRIAL_PRICE_ID'),
        // The coupon the cancel dialog's retention offer puts on a subscription
        // (RetentionOffer). Set it to a coupon made in the dashboard; left empty,
        // RetentionCoupon creates one with RetentionOffer's terms on first use.
        // Stripe coupons are immutable, so new terms mean a NEW coupon here.
        'retention_coupon_id' => env('STRIPE_RETENTION_COUPON_ID'),
        // The recurring Stripe prices behind each paid tier on sale, keyed by
        // plans.name: a monthly and a yearly price, both tiered/graduated per
        // channel with the bands in config/pricing.php (plans:sync-stripe-prices
        // verifies that). A retired tier (pro, creator_*) is not listed: its row
        // keeps the price id it was sold at, and a tier's old flat ids live in
        // plans.legacy_prices, which is what renewals go by. Read by PlanSeeder,
        // the per-channel migration and plans:sync-stripe-prices. Stripe prices
        // are immutable, so a price change in the dashboard means a NEW id here.
        'prices' => [
            'starter' => ['month' => env('STRIPE_PRICE_STARTER_MONTHLY'), 'year' => env('STRIPE_PRICE_STARTER_YEARLY')],
            'creator' => ['month' => env('STRIPE_PRICE_CREATOR_MONTHLY'), 'year' => env('STRIPE_PRICE_CREATOR_YEARLY')],
            'agency' => ['month' => env('STRIPE_PRICE_AGENCY_MONTHLY'), 'year' => env('STRIPE_PRICE_AGENCY_YEARLY')],
        ],
    ],

    'tiktok' => [
        'client_key' => env('TIKTOK_CLIENT_KEY'),
        'client_secret' => env('TIKTOK_CLIENT_SECRET'),
        // Content Sharing Guidelines, Technical Consideration 2(d): video that
        // already lives on our storage must be pulled by TikTok, not pushed as
        // chunks. Defaults on, so compliance does not depend on remembering to
        // set it; turn it off only where TikTok cannot reach the app to pull.
        'video_pull_from_url' => env('TIKTOK_VIDEO_PULL_FROM_URL', true),
    ],

    'perplexity' => [
        'api_key' => env('PERPLEXITY_API_KEY'),
        'api_url' => env('PERPLEXITY_API_URL', 'https://api.perplexity.ai/chat/completions'),
        'model' => env('PERPLEXITY_MODEL', 'sonar-reasoning-pro'),
        'timeout' => env('PERPLEXITY_TIMEOUT', 600),
    ],

    'klaviyo' => [
        // Marketing list: consenting signups are subscribed at registration
        // (SubscribeToKlaviyo) and erased users are deleted (UserErasure).
        'api_key' => env('KLAVIYO_API_KEY'),
        'api_url' => env('KLAVIYO_API_URL', 'https://a.klaviyo.com'),
        'list_id' => env('KLAVIYO_LIST_ID'),
    ],

    'kit' => [
        // Newsletter: consenting signups are subscribed with this tag at registration
        // (AuthController::register). Leave KIT_API_KEY unset outside production so
        // local/staging signups never reach the live list.
        'api_key' => env('KIT_API_KEY'),
        // Kit's v3 create-tag endpoint authenticates with the secret key, not
        // the public one (/tags and /tags/{id}/subscribe take api_key). Without
        // this, a tag that doesn't exist in the account yet cannot be created
        // and the subscribe is skipped. Optional: leave it unset and create the
        // tags by hand in Kit instead.
        'api_secret' => env('KIT_API_SECRET'),
        'tag' => env('KIT_TAG', 'viewsmax: new subscriber'),
        // Agent signups (the API host's /register during an AI-agent OAuth
        // connection) get this tag as well, so the list can tell them apart.
        'agent_tag' => 'viewsmax: new subscriber ai agent',
    ],

    'captapi' => [
        // TikTok / Instagram video + channel details for outlier ingest, and the
        // downloadable media URLs Gemini analyses (App\Services\CaptApiOutlierService).
        // Key is server-side only.
        'api_key' => env('CAPTAPIKEY'),
        'base_url' => env('CAPTAPI_BASE_URL', 'https://api.captapi.com/v1'),
        // Seconds to wait for /tiktok/transcript (CaptAPI transcribes the audio, so it
        // runs well past a metadata call). Keep under the web server's upstream timeout.
        'transcript_timeout' => (int) env('CAPTAPI_TRANSCRIPT_TIMEOUT', 60),
    ],

];
