// IndexedDB Offline Vault for storing real media Blobs and user-imported items
window.VibemateStorage = (() => {
  const DB_NAME = 'vibemate-offline-db';
  const DB_VERSION = 1;
  const BLOB_STORE = 'mediaBlobs';
  const CUSTOM_STORE = 'customItems';

  let dbPromise = null;

  function openDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(BLOB_STORE)) {
          db.createObjectStore(BLOB_STORE, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(CUSTOM_STORE)) {
          db.createObjectStore(CUSTOM_STORE, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return dbPromise;
  }

  async function saveBlob(id, blob, meta = {}) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(BLOB_STORE, 'readwrite');
      tx.objectStore(BLOB_STORE).put({
        id,
        blob,
        mimeType: blob.type || meta.mimeType || 'application/octet-stream',
        sizeBytes: blob.size,
        savedAt: Date.now(),
        filename: meta.filename || `${id}.bin`,
      });
      tx.oncomplete = () => resolve(blob.size);
      tx.onerror = () => reject(tx.error);
    });
  }

  async function getBlobRecord(id) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(BLOB_STORE, 'readonly');
      const req = tx.objectStore(BLOB_STORE).get(id);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  }

  async function deleteBlob(id) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(BLOB_STORE, 'readwrite');
      tx.objectStore(BLOB_STORE).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  async function listBlobsMeta() {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(BLOB_STORE, 'readonly');
      const req = tx.objectStore(BLOB_STORE).getAll();
      req.onsuccess = () => {
        const rows = (req.result || []).map((r) => ({
          id: r.id,
          mimeType: r.mimeType,
          sizeBytes: r.sizeBytes,
          savedAt: r.savedAt,
          filename: r.filename,
        }));
        resolve(rows);
      };
      req.onerror = () => reject(req.error);
    });
  }

  async function clearAllBlobs() {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(BLOB_STORE, 'readwrite');
      tx.objectStore(BLOB_STORE).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  async function saveCustomItem(item) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(CUSTOM_STORE, 'readwrite');
      tx.objectStore(CUSTOM_STORE).put(item);
      tx.oncomplete = () => resolve(item);
      tx.onerror = () => reject(tx.error);
    });
  }

  async function listCustomItems() {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(CUSTOM_STORE, 'readonly');
      const req = tx.objectStore(CUSTOM_STORE).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  }

  async function deleteCustomItem(id) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(CUSTOM_STORE, 'readwrite');
      tx.objectStore(CUSTOM_STORE).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  // Generate a real playable WAV audio file for built-in synth/radio items
  // so offline downloads produce genuine playable audio files even with zero network.
  function synthesizeWavBlob(item, seconds = 12) {
    const sampleRate = 22050;
    const totalSamples = sampleRate * seconds;
    const buffer = new ArrayBuffer(44 + totalSamples * 2);
    const view = new DataView(buffer);

    const writeStr = (offset, str) => {
      for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
    };
    writeStr(0, 'RIFF');
    view.setUint32(4, 36 + totalSamples * 2, true);
    writeStr(8, 'WAVE');
    writeStr(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeStr(36, 'data');
    view.setUint32(40, totalSamples * 2, true);

    const chords = [
      [220.0, 261.63, 329.63], // Am
      [174.61, 220.0, 261.63], // F
      [196.0, 246.94, 293.66], // G
      [164.81, 196.0, 246.94], // Em
    ];
    const seed = (item.id || 'vm').split('').reduce((a, c) => a + c.charCodeAt(0), 0);
    const tempo = item.category === 'Music' ? 2.0 : 1.25;

    for (let i = 0; i < totalSamples; i++) {
      const t = i / sampleRate;
      const chordIdx = Math.floor((t * tempo) / 2) % chords.length;
      const notes = chords[(chordIdx + seed) % chords.length];
      let sample = 0;
      for (let n = 0; n < notes.length; n++) {
        sample += Math.sin(2 * Math.PI * notes[n] * t) * (0.22 / notes.length);
      }
      // Subtle bass pulse
      const beatEnv = Math.exp(-((t * tempo) % 1) * 4.5);
      sample += Math.sin(2 * Math.PI * (notes[0] * 0.5) * t) * 0.24 * beatEnv;
      // Fade in/out
      const fadeIn = Math.min(1, t / 0.25);
      const fadeOut = Math.min(1, (seconds - t) / 0.4);
      const val = Math.max(-1, Math.min(1, sample * fadeIn * fadeOut));
      view.setInt16(44 + i * 2, Math.floor(val * 32767), true);
    }

    return new Blob([buffer], { type: 'audio/wav' });
  }

  async function downloadWithProgress(item, onProgress) {
    // 1. If there is already a local cached blob (e.g. imported file), verify it
    const existing = await getBlobRecord(item.id);
    if (existing) {
      onProgress(100);
      return existing;
    }

    // 2. If item has a real remote mediaUrl, stream-download with real progress
    if (item.mediaUrl) {
      try {
        const res = await fetch(item.mediaUrl);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const contentLength = Number(res.headers.get('content-length')) || 0;
        const mimeType = res.headers.get('content-type') || 'video/mp4';

        if (res.body && res.body.getReader) {
          const reader = res.body.getReader();
          const chunks = [];
          let received = 0;
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            chunks.push(value);
            received += value.byteLength;
            if (contentLength > 0) {
              onProgress(Math.min(98, Math.round((received / contentLength) * 100)));
            } else {
              onProgress(Math.min(92, Math.round(15 + (received / 500000) * 15)));
            }
          }
          const blob = new Blob(chunks, { type: mimeType });
          const ext = mimeType.includes('audio') ? 'mp3' : 'mp4';
          await saveBlob(item.id, blob, {
            mimeType,
            filename: `${item.title.replace(/[^a-z0-9-_]+/gi, '_')}.${ext}`,
          });
          onProgress(100);
          return await getBlobRecord(item.id);
        }

        const blob = await res.blob();
        await saveBlob(item.id, blob, { mimeType });
        onProgress(100);
        return await getBlobRecord(item.id);
      } catch (error) {
        throw new Error(`Unable to save remote media: ${error.message || 'network or CORS error'}`);
      }
    }

    // 3. Offline-first fallback: generate a real playable WAV audio track blob
    onProgress(35);
    await new Promise((r) => setTimeout(r, 120));
    onProgress(70);
    const wavBlob = synthesizeWavBlob(item, 14);
    await saveBlob(item.id, wavBlob, {
      mimeType: 'audio/wav',
      filename: `${item.title.replace(/[^a-z0-9-_]+/gi, '_')}.wav`,
    });
    onProgress(100);
    return await getBlobRecord(item.id);
  }

  return {
    saveBlob,
    getBlobRecord,
    deleteBlob,
    listBlobsMeta,
    clearAllBlobs,
    saveCustomItem,
    listCustomItems,
    deleteCustomItem,
    downloadWithProgress,
    synthesizeWavBlob,
  };
})();
