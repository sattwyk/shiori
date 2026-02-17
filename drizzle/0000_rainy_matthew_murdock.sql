CREATE TABLE "bookmarks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"title" text NOT NULL,
	"url" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "bookmarks_user_id_idx" ON "bookmarks" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "bookmarks_user_id_created_at_idx" ON "bookmarks" USING btree ("user_id","created_at");--> statement-breakpoint
ALTER TABLE "bookmarks"
ADD CONSTRAINT "bookmarks_user_id_auth_users_id_fk"
FOREIGN KEY ("user_id") REFERENCES "auth"."users" ("id") ON DELETE cascade;--> statement-breakpoint
ALTER TABLE "bookmarks" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "bookmarks_select_own"
ON "bookmarks"
FOR SELECT
USING ((SELECT auth.uid()) = user_id);--> statement-breakpoint
CREATE POLICY "bookmarks_insert_own"
ON "bookmarks"
FOR INSERT
WITH CHECK ((SELECT auth.uid()) = user_id);--> statement-breakpoint
CREATE POLICY "bookmarks_delete_own"
ON "bookmarks"
FOR DELETE
USING ((SELECT auth.uid()) = user_id);--> statement-breakpoint
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'bookmarks'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.bookmarks;
  END IF;
END $$;
