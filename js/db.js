/* IndexedDB persistence layer */
const DB = (() => {
  const DB_NAME = "stockResearchDesk";
  const DB_VERSION = 1;
  let db;
  function open() {
    return new Promise((resolve, reject) => {
      if (db) return resolve(db);
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const d = request.result;
        if (!d.objectStoreNames.contains("stocks")) d.createObjectStore("stocks", { keyPath: "ticker" });
        if (!d.objectStoreNames.contains("researchSnapshots")) {
          const s = d.createObjectStore("researchSnapshots", { keyPath: "id", autoIncrement: true });
          s.createIndex("ticker", "ticker", { unique: false });
        }
        if (!d.objectStoreNames.contains("settings")) d.createObjectStore("settings", { keyPath: "id" });
        if (!d.objectStoreNames.contains("trades")) {
          const t = d.createObjectStore("trades", { keyPath: "id", autoIncrement: true });
          t.createIndex("ticker", "ticker", { unique: false });
        }
      };
      request.onsuccess = () => { db = request.result; resolve(db); };
      request.onerror = () => reject(request.error);
    });
  }
  async function request(store, mode, action) {
    const d = await open();
    return new Promise((resolve, reject) => {
      const tx = d.transaction(store, mode);
      const req = action(tx.objectStore(store));
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
      tx.onabort = () => reject(tx.error);
    });
  }
  const all = store => request(store, "readonly", s => s.getAll());
  const get = (store, key) => request(store, "readonly", s => s.get(key));
  const put = (store, value) => request(store, "readwrite", s => s.put(value));
  const add = (store, value) => request(store, "readwrite", s => s.add(value));
  const del = (store, key) => request(store, "readwrite", s => s.delete(key));
  async function saveStock(stock, raw, isNew) {
    await put("stocks", stock);
    await add("researchSnapshots", { ticker: stock.ticker, importedAt: new Date().toISOString(), raw, stock });
  }
  async function snapshots(ticker) {
    const d = await open();
    return new Promise((resolve, reject) => {
      const tx = d.transaction("researchSnapshots", "readonly");
      const req = tx.objectStore("researchSnapshots").index("ticker").getAll(ticker);
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  }
  return { open, all, get, put, add, del, saveStock, snapshots };
})();