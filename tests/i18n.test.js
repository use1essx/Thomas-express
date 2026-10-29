import assert from 'node:assert/strict';
import { test } from 'node:test';
import { statuses } from '../shared/catalog.js';
import {
  normalizeLocale,
  readStoredLocale,
  translate,
  localizePlace,
  formatDate,
} from '../src/i18n.js';

test('only supported locale values are used and English remains the default', () => {
  assert.equal(normalizeLocale('zh-HK'), 'zh-HK');
  for (const value of [undefined, null, 'en-HK', 'zh-TW', '<script>'])
    assert.equal(normalizeLocale(value), 'en-HK');
});
test('translates controls and every shipment state without changing machine values', () => {
  assert.equal(translate('zh-HK', 'Sign in'), '登入');
  assert.equal(translate('en-HK', 'Sign in'), 'Sign in');
  for (const label of Object.values(statuses)) assert.notEqual(translate('zh-HK', label), label);
  assert.equal(translate('zh-HK', 'Ready for pickup'), '待領取');
});
test('interpolates data without translating account identifiers or unknown messages', () => {
  assert.equal(
    translate('zh-HK', 'View parcel {tracking}', { tracking: 'TEDEMO000001' }),
    '查看包裹 TEDEMO000001',
  );
  assert.equal(translate('en-HK', 'Hello, {name}', { name: 'Alice' }), 'Hello, Alice');
  assert.equal(
    translate('zh-HK', 'A user-written parcel description'),
    'A user-written parcel description',
  );
});
test('localizes API validation, authentication and handover messages', () => {
  assert.equal(translate('zh-HK', 'Username or password is incorrect.'), '用戶名稱或密碼不正確。');
  assert.equal(
    translate('zh-HK', 'Sender name must contain 1–180 characters.'),
    '寄件人姓名必須為 1–180 個字元。',
  );
  assert.equal(
    translate('zh-HK', 'Receiver phone is required (8–8 characters).'),
    '請填寫收件人電話（8–8 個字元）。',
  );
  assert.match(
    translate('zh-HK', 'Incorrect receipt code. Five incorrect attempts lock this code.'),
    /收件碼/,
  );
});
test('dates use the selected locale and keep Hong Kong time', () => {
  const instant = '2026-10-29T15:00:00.000Z';
  assert.match(formatDate(instant, 'en-HK'), /Oct/);
  assert.match(formatDate(instant, 'zh-HK'), /月/);
  assert.match(formatDate(instant, 'zh-HK'), /23:00/);
});
test('localizes fixed places while preserving unknown user-provided names', () => {
  const district = { id: 'kwun-tong', name: 'Kwun Tong 觀塘' };
  assert.equal(localizePlace(district, 'zh-HK'), '觀塘');
  assert.equal(localizePlace(district, 'en-HK'), 'Kwun Tong');
  assert.equal(
    localizePlace({ id: 'central-point', name: 'Central Parcel Studio' }, 'zh-HK'),
    '中環包裹站',
  );
  assert.equal(localizePlace({ id: 'custom', name: 'My own name' }, 'zh-HK'), 'My own name');
});
test('invalid or blocked browser storage safely falls back to English', () => {
  assert.equal(readStoredLocale({ getItem: () => 'zh-HK' }), 'zh-HK');
  assert.equal(readStoredLocale({ getItem: () => 'unknown' }), 'en-HK');
  assert.equal(
    readStoredLocale({
      getItem: () => {
        throw new Error('storage blocked');
      },
    }),
    'en-HK',
  );
});
