export type BookmarkItem = {
  id: string;
  title: string;
  url: string;
  createdAt: string;
};

export type BookmarkFieldErrors = {
  title?: string;
  url?: string;
};
