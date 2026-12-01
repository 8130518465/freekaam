import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('FreeKaam includes all four promised tool areas', async () => {
 const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
 for(const text of ['GST Calculator','Invoice Maker','Salary Calculator','Accounting Excel Toolkit','printInvoice','gstAmount','takehome','data-csv']) assert.ok(html.includes(text),`missing ${text}`);
});
test('FreeKaam has no account, payment or backend requirement', async () => {
 const [html,js]=await Promise.all([readFile(new URL('../index.html',import.meta.url),'utf8'),readFile(new URL('../app.js',import.meta.url),'utf8')]);
 assert.doesNotMatch(html,/password|sign in|create account|checkout/i);
 assert.doesNotMatch(js,/fetch\s*\(|XMLHttpRequest|WebSocket/);
});
test('Invoice output escapes user-provided text before rendering', async () => {
 const js=await readFile(new URL('../app.js',import.meta.url),'utf8');
 assert.match(js,/replace\(\/\[&<>/);
});
test('CSV exports include sales, expenses and payroll columns', async () => {
 const js=await readFile(new URL('../app.js',import.meta.url),'utf8');
 for(const key of ['sales:','expenses:','payroll:','Invoice Total','ITC Review Notes','Net Pay']) assert.ok(js.includes(key),`missing ${key}`);
});
