/* FreeKaam local vault cryptography.
   SJCL is vendored under vendor/ with its upstream BSD/GPL license.
   AES-256-GCM with 128-bit tags; PBKDF2-HMAC-SHA256; 310,000 iterations.
*/
(() => {
  'use strict';
  const root = window;
  const sjcl = root.sjcl;
  if (!sjcl?.mode?.gcm || !sjcl?.misc?.pbkdf2 || !root.crypto?.getRandomValues) {
    throw new Error('The secure vault cryptography module is unavailable.');
  }

  const ITERATIONS = 310000;
  const META_KEY = '__freekaam_vault_meta_v1__';
  const PREFIX = 'FKVAULT1:';
  const VERIFIER = 'FreeKaam local vault verification v1';
  const hexBytes = bytes => Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
  const randomBits = size => {
    const bytes = new Uint8Array(size);
    root.crypto.getRandomValues(bytes);
    return sjcl.codec.hex.toBits(hexBytes(bytes));
  };
  const bitsToBase64 = bits => sjcl.codec.base64.fromBits(bits);
  const base64ToBits = value => sjcl.codec.base64.toBits(value);
  const keyFromPassword = (password, saltBits) =>
    sjcl.misc.pbkdf2(password, saltBits, ITERATIONS, 256);

  function seal(keyBits, plaintext, associatedName) {
    const nonce = randomBits(12);
    const cipher = new sjcl.cipher.aes(keyBits);
    const plainBits = sjcl.codec.utf8String.toBits(String(plaintext));
    const aadBits = sjcl.codec.utf8String.toBits(String(associatedName));
    const ciphertext = sjcl.mode.gcm.encrypt(cipher, plainBits, nonce, aadBits, 128);
    return PREFIX + JSON.stringify({
      v: 1,
      nonce: bitsToBase64(nonce),
      ciphertext: bitsToBase64(ciphertext)
    });
  }

  function open(keyBits, envelope, associatedName) {
    if (typeof envelope !== 'string' || !envelope.startsWith(PREFIX)) {
      throw new Error('Encrypted vault data has an invalid format.');
    }
    let item;
    try {
      item = JSON.parse(envelope.slice(PREFIX.length));
    } catch {
      throw new Error('Encrypted vault data is damaged.');
    }
    if (!item || item.v !== 1 || typeof item.nonce !== 'string' ||
        typeof item.ciphertext !== 'string') {
      throw new Error('Encrypted vault data has an unsupported format.');
    }
    try {
      const cipher = new sjcl.cipher.aes(keyBits);
      const plainBits = sjcl.mode.gcm.decrypt(
        cipher,
        base64ToBits(item.ciphertext),
        base64ToBits(item.nonce),
        sjcl.codec.utf8String.toBits(String(associatedName)),
        128
      );
      return sjcl.codec.utf8String.fromBits(plainBits);
    } catch {
      throw new Error('Vault authentication failed. The password may be wrong or the data may be damaged.');
    }
  }

  function createMetadata(password) {
    const saltBits = randomBits(16);
    const keyBits = keyFromPassword(password, saltBits);
    const meta = {
      version: 1,
      algorithm: 'AES-256-GCM',
      kdf: 'PBKDF2-HMAC-SHA256',
      iterations: ITERATIONS,
      salt: bitsToBase64(saltBits),
      verifier: seal(keyBits, VERIFIER, META_KEY),
      state: 'migrating',
      createdAt: new Date().toISOString()
    };
    return { meta, keyBits };
  }

  function unlock(password, meta) {
    if (!meta || meta.version !== 1 || meta.algorithm !== 'AES-256-GCM' ||
        meta.kdf !== 'PBKDF2-HMAC-SHA256' || meta.iterations !== ITERATIONS ||
        typeof meta.salt !== 'string' || typeof meta.verifier !== 'string' ||
        !['migrating', 'ready'].includes(meta.state)) {
      throw new Error('The vault settings are invalid or unsupported. Do not reset or clear this browser data.');
    }
    const keyBits = keyFromPassword(password, base64ToBits(meta.salt));
    const check = open(keyBits, meta.verifier, META_KEY);
    if (check !== VERIFIER) {
      throw new Error('Incorrect vault password. No data was changed.');
    }
    return keyBits;
  }

  function installStorageAdapter(storage, StorageConstructor, getKey) {
    const prototype = StorageConstructor.prototype;
    const native = {
      getItem: prototype.getItem,
      setItem: prototype.setItem,
      removeItem: prototype.removeItem,
      clear: prototype.clear,
      key: prototype.key
    };

    prototype.getItem = function (name) {
      if (this !== storage) return native.getItem.call(this, name);
      const storageName = String(name);
      if (storageName === META_KEY) return native.getItem.call(this, storageName);
      const raw = native.getItem.call(this, storageName);
      if (raw === null) return null;
      const keyBits = getKey();
      if (!keyBits) throw new Error('FreeKaam is locked. Unlock the vault before using business data.');
      if (raw.startsWith(PREFIX)) return open(keyBits, raw, storageName);
      const protectedValue = seal(keyBits, raw, storageName);
      native.setItem.call(this, storageName, protectedValue);
      return raw;
    };

    prototype.setItem = function (name, value) {
      if (this !== storage) return native.setItem.call(this, name, value);
      const storageName = String(name);
      const storageValue = String(value);
      if (storageName === META_KEY) return native.setItem.call(this, storageName, storageValue);
      const keyBits = getKey();
      if (!keyBits) throw new Error('FreeKaam is locked. Unlock the vault before saving business data.');
      const protectedValue = seal(keyBits, storageValue, storageName);
      return native.setItem.call(this, storageName, protectedValue);
    };

    prototype.removeItem = function (name) {
      if (this !== storage) return native.removeItem.call(this, name);
      const storageName = String(name);
      if (storageName === META_KEY) throw new Error('The vault security record cannot be deleted by app data operations.');
      if (!getKey()) throw new Error('FreeKaam is locked. Unlock the vault before changing business data.');
      return native.removeItem.call(this, storageName);
    };

    prototype.clear = function () {
      if (this !== storage) return native.clear.call(this);
      if (!getKey()) throw new Error('FreeKaam is locked. Unlock the vault before changing business data.');
      for (let i = native.key.call(this, 0), index = native.key.call(this, 0); index !== null;) {
        // Use a snapshot because removing an item shifts Storage.key() indexes.
        break;
      }
      const keys = [];
      for (let i = 0; i < this.length; i++) {
        const name = native.key.call(this, i);
        if (name !== null && name !== META_KEY) keys.push(name);
      }
      for (const name of keys) native.removeItem.call(this, name);
    };

    return native;
  }

  root.FreeKaamVaultCrypto = {
    ITERATIONS,
    META_KEY,
    PREFIX,
    createMetadata,
    unlock,
    encrypt: seal,
    decrypt: open,
    installStorageAdapter
  };
})();
