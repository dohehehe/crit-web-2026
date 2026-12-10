# Supabase Schema

> Auto-generated. Run `npm run supabase:schema` to refresh.

- Updated: 2026-12-10T10:44:07.956Z
- Tables: 16

## `authors`

| Column | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| `content` | jsonb | no |  |  |
| `content_en` | jsonb | no |  |  |
| `created_at` | timestamp with time zone | yes | now() |  |
| `email` | text | no |  |  |
| `id` | uuid | yes | gen_random_uuid() | PK |
| `img_url` | text | no |  |  |
| `name` | text | no |  |  |
| `slug` | text | no |  |  |

## `banner`

| Column | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| `created_at` | timestamp with time zone | yes | now() |  |
| `id` | uuid | yes | gen_random_uuid() | PK |
| `img_url` | text | no |  |  |
| `is_active` | boolean | no |  |  |
| `link_url` | text | no |  |  |

## `categories`

| Column | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| `created_at` | timestamp with time zone | yes | now() |  |
| `id` | uuid | yes | gen_random_uuid() | PK |
| `is_active` | boolean | no |  |  |
| `name` | text | no |  |  |
| `section_id` | uuid | no | gen_random_uuid() | FK → sections.id |
| `slug` | text | no |  |  |
| `sort_order` | numeric | no |  |  |
| `updated_at` | timestamp with time zone | no |  |  |

## `editors`

| Column | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| `created_at` | timestamp with time zone | yes | now() |  |
| `description` | jsonb | no |  |  |
| `id` | uuid | yes | gen_random_uuid() | PK |
| `link_url` | text | no |  |  |
| `name` | text | no |  |  |
| `name_en` | text | no |  |  |
| `order` | numeric | no |  |  |

## `info`

| Column | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| `created_at` | timestamp with time zone | yes | now() |  |
| `email` | text | no |  |  |
| `id` | uuid | yes | gen_random_uuid() | PK |
| `info_text` | jsonb | no |  |  |
| `insta` | text | no |  |  |
| `manifesto_text` | jsonb | no |  |  |
| `submission_text` | jsonb | no |  |  |
| `subscription_text` | jsonb | no |  |  |
| `youtube` | text | no |  |  |

## `issues`

| Column | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| `cover_img` | jsonb | no |  |  |
| `created_at` | timestamp with time zone | yes | now() |  |
| `description` | jsonb | no |  |  |
| `file_url` | text | no |  |  |
| `id` | uuid | yes | gen_random_uuid() | PK |
| `is_active` | boolean | no |  |  |
| `issue_number` | text | no |  |  |
| `slug` | text | no |  |  |
| `title` | text | no |  |  |

## `keywords`

| Column | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| `created_at` | timestamp with time zone | yes | now() |  |
| `id` | uuid | yes | gen_random_uuid() | PK |
| `name` | text | no |  |  |
| `slug` | text | no |  |  |

## `notice`

| Column | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| `content` | jsonb | no |  |  |
| `created_at` | timestamp with time zone | yes | now() |  |
| `date` | date | no |  |  |
| `id` | uuid | yes | gen_random_uuid() | PK |
| `is_active` | boolean | no |  |  |
| `is_primary` | boolean | no |  |  |
| `title` | text | no |  |  |

## `notice_popup`

| Column | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| `content` | jsonb | no |  |  |
| `created_at` | timestamp with time zone | yes | now() |  |
| `id` | uuid | yes | gen_random_uuid() | PK |
| `is_active` | boolean | no |  |  |
| `link_url` | text | no |  |  |
| `thumbnail_img` | text | no |  |  |

## `post_author`

| Column | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| `author_id` | uuid | no | gen_random_uuid() | FK → authors.id |
| `created_at` | timestamp with time zone | yes | now() |  |
| `id` | uuid | yes | gen_random_uuid() | PK |
| `post_id` | uuid | no | gen_random_uuid() | FK → posts.id |

## `post_contributor`

| Column | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| `author_id` | uuid | no | gen_random_uuid() | FK → authors.id |
| `created_at` | timestamp with time zone | yes | now() |  |
| `id` | uuid | yes | gen_random_uuid() | PK |
| `post_id` | uuid | no | gen_random_uuid() | FK → posts.id |

## `post_keywords`

| Column | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| `created_at` | timestamp with time zone | yes | now() |  |
| `id` | uuid | yes | gen_random_uuid() | PK |
| `keyword_id` | uuid | no | gen_random_uuid() | FK → keywords.id |
| `post_id` | uuid | no | gen_random_uuid() | FK → posts.id |

## `posts`

| Column | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| `category_id` | uuid | no | gen_random_uuid() | FK → categories.id |
| `content` | jsonb | no |  |  |
| `content_en` | jsonb | no |  |  |
| `created_at` | timestamp with time zone | yes | now() |  |
| `date` | date | no |  |  |
| `description` | text | no |  |  |
| `end_at` | timestamp with time zone | no |  |  |
| `id` | uuid | yes | gen_random_uuid() | PK |
| `is_active` | boolean | no |  |  |
| `is_primary` | boolean | no |  |  |
| `issue_id` | uuid | no | gen_random_uuid() | FK → issues.id |
| `section_id` | uuid | no | gen_random_uuid() | FK → sections.id |
| `slug` | text | no |  |  |
| `sort_order` | numeric | no |  |  |
| `start_at` | timestamp with time zone | no |  |  |
| `subtitle` | text | no |  |  |
| `subtitle_en` | text | no |  |  |
| `thumnail_img` | jsonb | no |  |  |
| `title` | text | no |  |  |
| `updated_at` | timestamp with time zone | no |  |  |
| `video_url` | text | no |  |  |
| `view_count` | numeric | no |  |  |
| `workshop_url` | text | no |  |  |

## `roles`

| Column | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| `created_at` | timestamp with time zone | yes | now() |  |
| `id` | uuid | yes | gen_random_uuid() | PK |
| `name` | text | no |  |  |

## `sections`

| Column | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| `created_at` | timestamp with time zone | yes | now() |  |
| `id` | uuid | yes | gen_random_uuid() | PK |
| `is_active` | boolean | no |  |  |
| `name` | text | no |  |  |
| `slug` | text | no |  |  |
| `sort_order` | numeric | no |  |  |
| `updated_at` | timestamp with time zone | no |  |  |

## `users`

| Column | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| `created_at` | timestamp with time zone | yes | now() |  |
| `email` | text | no |  |  |
| `id` | uuid | yes | gen_random_uuid() | PK |
| `name` | text | yes |  |  |
| `role_id` | uuid | no | gen_random_uuid() | FK → roles.id |

