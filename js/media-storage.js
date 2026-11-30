(() => {
  const databaseName = 'rima-dipu-love-story';
  const storeName = 'media';
  let databasePromise;

  function openDatabase() {
    if (!window.indexedDB) return Promise.reject(new Error('This browser does not support local media storage.'));
    if (!databasePromise) {
      databasePromise = new Promise((resolve, reject) => {
        const request = window.indexedDB.open(databaseName, 1);
        request.onupgradeneeded = () => {
          if (!request.result.objectStoreNames.contains(storeName)) {
            request.result.createObjectStore(storeName, {keyPath: 'id'});
          }
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error || new Error('Could not open local media storage.'));
        request.onblocked = () => reject(new Error('Local media storage is busy in another tab. Close other copies and try again.'));
      });
    }
    return databasePromise;
  }

  function transact(mode, action) {
    return openDatabase().then(database => new Promise((resolve, reject) => {
      const transaction = database.transaction(storeName, mode);
      let result;
      transaction.oncomplete = () => resolve(result);
      transaction.onerror = () => reject(transaction.error || new Error('Local media storage request failed.'));
      transaction.onabort = () => reject(transaction.error || new Error('Local media storage request was cancelled.'));
      try {
        action(transaction.objectStore(storeName), value => { result = value; });
      } catch (error) {
        transaction.abort();
        reject(error);
      }
    }));
  }

  function put(item) {
    return transact('readwrite', (store, setResult) => {
      store.put(item);
      setResult(item);
    });
  }

  function get(id) {
    return transact('readonly', (store, setResult) => {
      const request = store.get(id);
      request.onsuccess = () => setResult(request.result);
    });
  }

  function getAll() {
    return transact('readonly', (store, setResult) => {
      const request = store.getAll();
      request.onsuccess = () => setResult(request.result);
    });
  }

  function remove(id) {
    return transact('readwrite', store => { store.delete(id); });
  }

  function clearTypes(types) {
    return transact('readwrite', (store, setResult) => {
      const request = store.openCursor();
      let removed = 0;
      request.onsuccess = () => {
        const cursor = request.result;
        if (!cursor) {
          setResult(removed);
          return;
        }
        if (types.includes(cursor.value.type)) {
          cursor.delete();
          removed += 1;
        }
        cursor.continue();
      };
    });
  }

  window.MediaStorage = Object.freeze({put, get, getAll, remove, clearTypes});
})();
