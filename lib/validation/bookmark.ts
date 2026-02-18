import { z } from "zod";

export const bookmarkInputSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Title is required.")
    .max(120, "Title must be 120 characters or fewer."),
  url: z
    .string()
    .trim()
    .url("Please enter a valid URL.")
    .refine(
      (value) => /^https?:\/\//i.test(value),
      "URL must start with http:// or https://",
    ),
});

export const bookmarkSyncSchema = z.object({
  bookmarks: z
    .array(bookmarkInputSchema)
    .min(1, "At least one bookmark is required for sync.")
    .max(100, "Sync supports up to 100 bookmarks at a time."),
});

export const bookmarkDeleteSchema = z.object({
  id: z.string().uuid("Invalid bookmark identifier."),
});

export type BookmarkInput = z.infer<typeof bookmarkInputSchema>;
