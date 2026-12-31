import type { ExtractedClaim, RetrievalMethod, SourceDocument } from '@citationguard/engine';

export interface Workspace {
  source: string;
  answer: string;
  files: SourceDocument[];
  claims: ExtractedClaim[];
  claimsEdited?: boolean;
  retrieval?: RetrievalMethod;
}

async function transact<T>(mode: IDBTransactionMode, operation: (store: IDBObjectStore) => IDBRequest<T>) {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('citationguard-workspace', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('drafts');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = db.transaction('drafts', mode);
      const request = operation(transaction.objectStore('drafts'));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = () => reject(transaction.error ?? new Error('Workspace storage was interrupted.'));
      transaction.onerror = () => reject(transaction.error);
    });
  } finally {
    db.close();
  }
}

export const saveWorkspace = (workspace: Workspace) => transact('readwrite', store => store.put(workspace, 'current'));
export const restoreWorkspace = () => transact<Workspace | undefined>('readonly', store => store.get('current'));
export const clearWorkspace = () => transact('readwrite', store => store.delete('current'));
