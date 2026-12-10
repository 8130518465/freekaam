/* Decrypt a FreeKaam CSV envelope locally. No file or password is uploaded. */
(() => {
  'use strict';
  const form = document.getElementById('csvDecryptForm');
  const fileInput = document.getElementById('csvEncryptedFile');
  const passwordInput = document.getElementById('csvDecryptPassword');
  const status = document.getElementById('csvDecryptStatus');
  const button = document.getElementById('csvDecryptButton');
  const MAX_FILE_BYTES = 50 * 1024 * 1024;

  form.addEventListener('submit', async event => {
    event.preventDefault();
    const file = fileInput.files?.[0];
    const password = passwordInput.value;
    if (!file) {
      status.textContent = 'Choose a FreeKaam encrypted CSV file first.';
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      status.textContent = 'This encrypted file is larger than 50 MB.';
      return;
    }
    if (!password) {
      status.textContent = 'Enter the CSV export password.';
      return;
    }

    button.disabled = true;
    status.textContent = 'Decrypting locally in this browser…';
    try {
      const text = await file.text();
      const result = window.FreeKaamVaultCrypto.decryptCsvEnvelope(text, password);
      const blob = new Blob([result.plaintext], { type: result.mimeType });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = result.filename;
      anchor.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      status.textContent = 'CSV decrypted and downloaded. Treat the new CSV as confidential; it is no longer password-encrypted.';
      passwordInput.value = '';
    } catch (error) {
      status.textContent = error?.message || 'Could not decrypt this file. No plaintext CSV was created.';
    } finally {
      button.disabled = false;
    }
  });
})();
