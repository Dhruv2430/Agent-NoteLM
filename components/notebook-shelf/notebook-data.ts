export type NotebookCoverVariant =
  | "forest"
  | "deep-forest"
  | "sage"
  | "warm-paper"
  | "cream"
  | "muted-yellow";

export type NotebookPattern = "ruled" | "dots" | "grid";

export interface NotebookItem {
  id: string;
  title: string;
  category?: string;
  updatedAtLabel?: string;
  coverVariant: NotebookCoverVariant;
  pattern: NotebookPattern;
  pinned?: boolean;
}
