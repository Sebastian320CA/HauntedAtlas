import type { LibraryEntry, LibraryStore, StoredPage } from "@/contracts";
import { applyTouch, mergeSaved, monotonicNow } from "./logic";

/** Library kept in memory: the mock for tests, and the fallback when the browser cannot save. */
export function createMemoryLibrary(): LibraryStore {
  const books = new Map<string, { entry: LibraryEntry; pages: StoredPage[] }>();
  return {
    persistent: false,
    async list() {
      return [...books.values()].map((b) => b.entry).sort((a, b) => b.updatedAt - a.updatedAt);
    },
    async save(meta, pages) {
      books.set(meta.id, { entry: mergeSaved(books.get(meta.id)?.entry, meta, monotonicNow()), pages });
    },
    async load(id) {
      const found = books.get(id);
      return found ? { entry: { ...found.entry }, pages: found.pages } : null;
    },
    async touch(id, pageIndex) {
      const found = books.get(id);
      if (found) found.entry = applyTouch(found.entry, pageIndex, monotonicNow());
    },
    async remove(id) {
      books.delete(id);
    },
  };
}
