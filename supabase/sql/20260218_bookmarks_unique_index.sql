-- Remove duplicate rows per (user_id, title, url), keeping the newest row.
WITH ranked AS (
  SELECT
    id,
    ROW_NUMBER() OVER (
      PARTITION BY user_id, title, url
      ORDER BY created_at DESC, id DESC
    ) AS rn
  FROM public.bookmarks
)
DELETE FROM public.bookmarks b
USING ranked r
WHERE b.id = r.id
  AND r.rn > 1;

-- Enforce idempotency for concurrent inserts/syncs.
CREATE UNIQUE INDEX IF NOT EXISTS bookmarks_user_title_url_unique
ON public.bookmarks (user_id, title, url);
