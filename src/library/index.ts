import type { LibraryStore } from "@/contracts";
import { createIndexedDbLibrary } from "./idb";
import { createMemoryLibrary } from "./memory";

export { createMemoryLibrary } from "./memory";
export { createIndexedDbLibrary } from "./idb";
export { bookTitle, isFinished, progressPercent, titleFromFileName } from "./logic";

/**
 * The library for this browser: IndexedDB when it works, memory when it does not (private
 * windows of some browsers, blocked storage). It never throws: if saving fails once, it
 * keeps working in memory and reports `persistent: false`.
 */
export function createLibrary(): LibraryStore {
  const memory = createMemoryLibrary();
  if (typeof indexedDB === "undefined") return memory;
  const disk = createIndexedDbLibrary();
  let useMemory = false;

  const run = async <T>(onDisk: () => Promise<T>, inMemory: () => Promise<T>): Promise<T> => {
    if (!useMemory) {
      try {
        return await onDisk();
      } catch {
        useMemory = true;
      }
    }
    return inMemory();
  };

  return {
    get persistent() {
      return !useMemory;
    },
    list: () => run(() => disk.list(), () => memory.list()),
    save: (meta, pages) => run(() => disk.save(meta, pages), () => memory.save(meta, pages)),
    load: (id) => run(() => disk.load(id), () => memory.load(id)),
    touch: (id, pageIndex) => run(() => disk.touch(id, pageIndex), () => memory.touch(id, pageIndex)),
    remove: (id) => run(() => disk.remove(id), () => memory.remove(id)),
  };
}
