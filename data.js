/* Data layer for the ONE central portfolio app (index.html).
   Mirrors the Bethany Portfolio 2026 architecture:
   - Local Studio Mode (default) -> 3-layer browser persistence (localStorage + IndexedDB + window.name)
     plus direct HTML file auto-save via FileSystemFileHandle.
   - Live Mode (optional) -> Firebase Auth + Firestore when firebase-config.js is filled in. */
(function () {
  const cfg = window.FIREBASE_CONFIG || {};
  const live = !!(cfg.apiKey && cfg.projectId);
  const V = '10.12.2', BASE = 'https://www.gstatic.com/firebasejs/' + V + '/';
  const ADMINS = (window.ADMIN_EMAILS || (window.ADMIN_EMAIL ? [window.ADMIN_EMAIL] : [])).map(e => e.trim().toLowerCase());
  const DEMO_ADMIN = 'studio@thecableguyyy.com';
  if (!live && !ADMINS.includes(DEMO_ADMIN)) ADMINS.push(DEMO_ADMIN);
  let fb = null;

  async function loadFirebase() {
    if (!live) return null;
    if (fb) return fb;
    try {
      const [app, auth, fs] = await Promise.all([
        import(BASE + 'firebase-app.js'),
        import(BASE + 'firebase-auth.js'),
        import(BASE + 'firebase-firestore.js')
      ]);
      const a = app.initializeApp(cfg);
      fb = { auth, fs, A: auth.getAuth(a), db: fs.getFirestore(a) };
      return fb;
    } catch (e) {
      console.warn('Firebase load skipped, using local studio storage:', e);
      return null;
    }
  }

  // All 39 unique photographs & emblem from @the_cable_guyyy (ig & ig2 deduplicated)
  const PORTFOLIO_IMAGES = [
    "ig2_01.jpg", "ig2_02.jpg", "ig2_03.jpg", "ig2_04.jpg", "ig2_05.jpg",
    "ig2_06.jpg", "ig2_07.jpg", "ig2_08.jpg", "ig2_09.jpg", "ig2_10.jpg",
    "ig2_11.jpg", "ig2_12.jpg", "ig2_13.jpg", "ig2_14.jpg", "ig2_15.jpg",
    "ig2_16.jpg", "ig2_17.jpg", "ig2_18.jpg", "ig2_19.jpg", "ig2_20.jpg",
    "ig2_21.jpg", "ig2_22.jpg", "ig2_23.jpg", "ig2_24.jpg", "ig2_25.jpg",
    "ig2_26.jpg", "ig2_27.jpg", "ig2_28.jpg", "ig2_29.jpg", "ig2_31.jpg",
    "ig2_32.jpg", "ig2_33.jpg", "ig2_34.jpg", "ig2_35.jpg", "ig2_36.jpg",
    "ig2_37.jpg", "ig2_38.jpg", "ig2_39.jpg", "ig2_40.jpg"
  ];

  const IMAGE_FOLDER = "./images/";
  const FALLBACK_IMAGE_FOLDERS = [
    "./images/",
    "./assets/ig2/",
    "./assets/ig/"
  ];

  const LS_STORAGE_KEY = "CalebPortfolioStudio2026_LS_v1";
  const WIN_NAME_PREFIX = "__CALEB_PORTFOLIO_2026_V1__:";
  let linkedFileHandle = null;
  let inMemoryStatesCache = null;

  function openStudioDB() {
    return new Promise((resolve, reject) => {
      try {
        const req = indexedDB.open('CalebPortfolioStudio2026', 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains('slots')) db.createObjectStore('slots');
          if (!db.objectStoreNames.contains('handles')) db.createObjectStore('handles');
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      } catch (err) {
        reject(err);
      }
    });
  }

  function readSyncBackupStates() {
    let merged = {};
    try {
      if (window.name && window.name.indexOf(WIN_NAME_PREFIX) === 0) {
        const parsed = JSON.parse(window.name.slice(WIN_NAME_PREFIX.length));
        if (parsed && typeof parsed === 'object') merged = Object.assign(merged, parsed);
      }
    } catch (e) {}
    try {
      const rawLS = localStorage.getItem(LS_STORAGE_KEY);
      if (rawLS) {
        const parsedLS = JSON.parse(rawLS);
        if (parsedLS && typeof parsedLS === 'object') {
          Object.keys(parsedLS).forEach((k) => {
            const incoming = parsedLS[k];
            const existing = merged[k];
            if (!existing || !existing.updatedAt || (incoming && incoming.updatedAt >= existing.updatedAt)) {
              merged[k] = incoming;
            }
          });
        }
      }
    } catch (e) {}
    return merged;
  }

  function writeSyncBackupStates(allStates) {
    const serialized = JSON.stringify(allStates);
    try {
      localStorage.setItem(LS_STORAGE_KEY, serialized);
    } catch (e) {}
    try {
      window.name = WIN_NAME_PREFIX + serialized;
    } catch (e) {}
  }

  async function saveSlotState(slotId, data) {
    const payload = (data && typeof data === 'object' && !Array.isArray(data))
      ? Object.assign({}, data, { updatedAt: Date.now() })
      : data;

    if (!inMemoryStatesCache) {
      inMemoryStatesCache = readSyncBackupStates();
    }
    inMemoryStatesCache[slotId] = payload;
    writeSyncBackupStates(inMemoryStatesCache);

    try {
      const db = await openStudioDB();
      await new Promise((resolve) => {
        const tx = db.transaction('slots', 'readwrite');
        tx.objectStore('slots').put(payload, slotId);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    } catch (e) {}

    if (live) {
      try {
        const f = await loadFirebase();
        if (f) {
          await f.fs.setDoc(f.fs.doc(f.db, 'caleb_portfolio_slots', String(slotId)), { value: payload }, { merge: true });
        }
      } catch (e) {}
    }
  }

  async function loadAllSlotStates() {
    const syncStates = readSyncBackupStates();
    let dbStates = {};
    try {
      const db = await openStudioDB();
      dbStates = await new Promise((resolve) => {
        const tx = db.transaction('slots', 'readonly');
        const store = tx.objectStore('slots');
        const result = {};
        const cursorReq = store.openCursor();
        cursorReq.onsuccess = (e) => {
          const cursor = e.target.result;
          if (cursor) {
            result[cursor.key] = cursor.value;
            cursor.continue();
          } else {
            resolve(result);
          }
        };
        cursorReq.onerror = () => resolve({});
      });
    } catch (e) {
      dbStates = {};
    }

    const merged = Object.assign({}, dbStates);
    Object.keys(syncStates).forEach((k) => {
      const sVal = syncStates[k];
      const dVal = merged[k];
      if (!dVal) {
        merged[k] = sVal;
      } else if (Array.isArray(sVal) && Array.isArray(dVal)) {
        merged[k] = sVal.length >= dVal.length ? sVal : dVal;
      } else if (sVal && sVal.updatedAt && (!dVal.updatedAt || sVal.updatedAt >= dVal.updatedAt)) {
        merged[k] = sVal;
      }
    });

    if (live) {
      try {
        const f = await loadFirebase();
        if (f) {
          const snap = await f.fs.getDocs(f.fs.collection(f.db, 'caleb_portfolio_slots'));
          snap.docs.forEach(d => {
            const remoteVal = d.data() && d.data().value;
            if (remoteVal) merged[d.id] = remoteVal;
          });
        }
      } catch (e) {}
    }

    inMemoryStatesCache = merged;
    writeSyncBackupStates(merged);
    return merged;
  }

  async function saveLinkedFileHandleToDB(handle) {
    linkedFileHandle = handle;
    try {
      const db = await openStudioDB();
      await new Promise((resolve) => {
        const tx = db.transaction('handles', 'readwrite');
        tx.objectStore('handles').put(handle, 'portfolio_html_handle');
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    } catch (e) {}
  }

  async function loadLinkedFileHandleFromDB() {
    if (linkedFileHandle) return linkedFileHandle;
    try {
      const db = await openStudioDB();
      return await new Promise((resolve) => {
        const tx = db.transaction('handles', 'readonly');
        const req = tx.objectStore('handles').get('portfolio_html_handle');
        req.onsuccess = () => {
          linkedFileHandle = req.result || null;
          resolve(linkedFileHandle);
        };
        req.onerror = () => resolve(null);
      });
    } catch (e) {
      return null;
    }
  }

  async function registerCustomSlotInDB(slotId, gridName) {
    const states = await loadAllSlotStates();
    const list = Array.isArray(states.__custom_slots__) ? states.__custom_slots__ : [];
    if (!list.some(item => item.slotId === slotId)) {
      list.push({ slotId, gridName });
      await saveSlotState('__custom_slots__', list);
    }
  }

  async function clearAllSavedStates() {
    try { localStorage.removeItem(LS_STORAGE_KEY); } catch (e) {}
    try { if (window.name && window.name.indexOf(WIN_NAME_PREFIX) === 0) window.name = ''; } catch (e) {}
    inMemoryStatesCache = {};
    try {
      const db = await openStudioDB();
      const tx = db.transaction('slots', 'readwrite');
      tx.objectStore('slots').clear();
    } catch (e) {}
  }

  const DB = {
    live,
    DEMO_ADMIN,
    PORTFOLIO_IMAGES,
    IMAGE_FOLDER,
    FALLBACK_IMAGE_FOLDERS,
    LS_STORAGE_KEY,
    WIN_NAME_PREFIX,
    openStudioDB,
    saveSlotState,
    loadAllSlotStates,
    saveLinkedFileHandleToDB,
    loadLinkedFileHandleFromDB,
    registerCustomSlotInDB,
    clearAllSavedStates
  };

  window.DB = DB;
  window.PORTFOLIO_IMAGES = PORTFOLIO_IMAGES;
  window.IMAGE_FOLDER = IMAGE_FOLDER;
  window.openStudioDB = openStudioDB;
  window.saveSlotState = saveSlotState;
  window.loadAllSlotStates = loadAllSlotStates;
  window.saveLinkedFileHandleToDB = saveLinkedFileHandleToDB;
  window.loadLinkedFileHandleFromDB = loadLinkedFileHandleFromDB;
  window.registerCustomSlotInDB = registerCustomSlotInDB;
})();
