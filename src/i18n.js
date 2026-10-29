import zhHK from './zh-HK.js';

export const localeStorageKey = 'thomas-express.locale';
export const normalizeLocale = (value) => (value === 'zh-HK' ? 'zh-HK' : 'en-HK');
export function readStoredLocale(storage) {
  try {
    return normalizeLocale(storage.getItem(localeStorageKey));
  } catch {
    return 'en-HK';
  }
}

export function translate(locale, message, values = {}) {
  if (typeof message !== 'string') return message;
  let result = message;
  if (normalizeLocale(locale) === 'zh-HK') {
    result = Object.hasOwn(zhHK, message) ? zhHK[message] : message;
    const length = message.match(/^(.+) must contain (\d+–\d+) characters\.$/);
    const required = message.match(/^(.+) is required \((\d+–\d+) characters\)\.$/);
    if (length) result = `${translate(locale, length[1])}必須為 ${length[2]} 個字元。`;
    if (required) result = `請填寫${translate(locale, required[1])}（${required[2]} 個字元）。`;
  }
  return result.replace(/\{(\w+)\}/g, (placeholder, key) =>
    Object.hasOwn(values, key) ? String(values[key]) : placeholder,
  );
}

const placeNames = {
  'kwun-tong': ['Kwun Tong', '觀塘'],
  central: ['Central', '中環'],
  'sha-tin': ['Sha Tin', '沙田'],
  'mong-kok': ['Mong Kok', '旺角'],
  'tsuen-wan': ['Tsuen Wan', '荃灣'],
  'central-point': ['Central Parcel Studio', '中環包裹站'],
  'sha-tin-point': ['Sha Tin Neighbourhood Point', '沙田社區自提點'],
  'mong-kok-point': ['Mong Kok Parcel Studio', '旺角包裹站'],
};
export const localizePlace = (place, locale) =>
  placeNames[place?.id]?.[normalizeLocale(locale) === 'zh-HK' ? 1 : 0] ?? place?.name ?? '';
export const formatDate = (value, locale) =>
  new Intl.DateTimeFormat(normalizeLocale(locale), {
    timeZone: 'Asia/Hong_Kong',
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date(value));
