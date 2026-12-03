import type { LibraryEntry, LibraryStore, StoredPage } from "@/contracts";
import { applyTouch, mergeSaved, monotonicNow } from "./logic";

const DB_NAME = "haunted-atlas";
const DB_VERSION = 1;
const BOOKS = "books";
const PAGES = "pages";

interface PagesRecord {
  id: string;
  pages: StoredPage[];
}

const request = <T>(r: IDBRequest<T>) =>
  new Promise<T>((resolve, reject) => {
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });

const finished = (tx: IDBTransaction) =>
  new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error ?? new Error("transaction aborted"));
  });

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open(DB_NAME, DB_VERSION);
    open.onupgradeneeded = () => {
      const db = open.result;
      if (!db.objectStoreNames.contains(BOOKS)) db.createObjectStore(BOOKS, { keyPath: "id" });
      if (!db.objectStoreNames.contains(PAGES)) db.createObjectStore(PAGES, { keyPath: "id" });
    };
    open.onsuccess = () => resolve(open.result);
    open.onerror = () => reject(open.error);
    open.onblocked = () => reject(new Error("IndexedDB blocked"));
  });
}

/**
 * Library saved in the browser's IndexedDB: the text of each book and where the reader stopped.
 * Only text is stored (a novel is about a megabyte), never the PDF. Rejects when the browser
 * does not allow it; `createLibrary` then falls back to memory.
 */
export function createIndexedDbLibrary(): LibraryStore {
  let db: Promise<IDBDatabase> | null = null;
  const database = () => (db ??= openDatabase());

  return {
    persistent: true,
    async list() {
      const tx = (await database()).transaction(BOOKS, "readonly");
      const all = await request(tx.objectStore(BOOKS).getAll() as IDBRequest<LibraryEntry[]>);
      return all.sort((a, b) => b.updatedAt - a.updatedAt);
    },
    async save(meta, pages) {
      const tx = (await database()).transaction([BOOKS, PAGES], "readwrite");
      const books = tx.objectStore(BOOKS);
      const old = await request(books.get(meta.id) as IDBRequest<LibraryEntry | undefined>);
      books.put(mergeSaved(old, meta, monotonicNow()));
      tx.objectStore(PAGES).put({ id: meta.id, pages } satisfies PagesRecord);
      await finished(tx);
    },
    async load(id) {
      const tx = (await database()).transaction([BOOKS, PAGES], "readonly");
      const [entry, record] = await Promise.all([
        request(tx.objectStore(BOOKS).get(id) as IDBRequest<LibraryEntry | undefined>),
        request(tx.objectStore(PAGES).get(id) as IDBRequest<PagesRecord | undefined>),
      ]);
      return entry && record ? { entry, pages: record.pages } : null;
    },
    async touch(id, pageIndex) {
      const tx = (await database()).transaction(BOOKS, "readwrite");
      const books = tx.objectStore(BOOKS);
      const entry = await request(books.get(id) as IDBRequest<LibraryEntry | undefined>);
      if (entry) books.put(applyTouch(entry, pageIndex, monotonicNow()));
      await finished(tx);
    },
    async remove(id) {
      const tx = (await database()).transaction([BOOKS, PAGES], "readwrite");
      tx.objectStore(BOOKS).delete(id);
      tx.objectStore(PAGES).delete(id);
      await finished(tx);
    },
  };
}
