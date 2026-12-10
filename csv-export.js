/* FreeKaam encrypted CSV export helper. Loaded only after the local vault unlocks. */
(() => {
  'use strict';
  const api = window.FreeKaamVaultCrypto;
  const MAX_CSV_BYTES = 25 * 1024 * 1024;

  function download(filename, csvText) {
    if (!api?.createCsvEnvelope) {
      alert('Secure CSV export is unavailable. Refresh FreeKaam and try again.');
      return false;
    }
    if (typeof csvText !== 'string' || new TextEncoder().encode(csvText).byteLength > MAX_CSV_BYTES) {
      alert('CSV export is invalid or larger than 25 MB.');
      return false;
    }

    const password = prompt(
      'Create a password for this encrypted CSV (at least 12 characters with uppercase, lowercase, a number and a symbol). Keep it safe; it cannot be recovered.'
    );
    if (password === null) return false;
    const confirmPassword = prompt('Re-enter the encrypted CSV password to confirm.');
    if (confirmPassword === null) return false;
    if (password !== confirmPassword) {
      alert('Passwords do not match. No file was created.');
      return false;
    }

    try {
      const safeName = String(filename || 'freekaam-export.csv').replace(/[^A-Za-z0-9._-]/g, '_');
      const envelope = api.createCsvEnvelope(password, csvText, safeName);
      const blob = new Blob([envelope], { type: 'application/vnd.freekaam.encrypted-csv+json' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = safeName + '.enc';
      anchor.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      alert('Encrypted CSV downloaded. To open it in Excel, use the FreeKaam CSV Decryptor and the password you just created.');
      return true;
    } catch (error) {
      alert('Encrypted CSV export failed. No plaintext file was downloaded. ' + (error?.message || 'Please try again.'));
      return false;
    }
  }

  window.FreeKaamCSVExport = Object.freeze({ download });
})();
