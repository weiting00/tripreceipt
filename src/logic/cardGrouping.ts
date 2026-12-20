import type { Card } from '@/types';

/**
 * 信用卡兩層模型：
 * 第一層＝AI 抓到的「卡別 + 卡號」，第二層＝使用者給這組號碼的卡片名稱。
 * 卡別只有幾種，必須用下拉選；卡號必須是收據上明確印出的末四碼。
 */
export const CARD_BRANDS = ['Mastercard', 'VISA', 'JCB', 'AMEX', '其他'] as const;
export type CardBrand = (typeof CARD_BRANDS)[number];

/** Radix Select 不允許空字串當 value，用這個當「未辨識」。 */
export const NO_BRAND = '__none__';

const BRAND_ALIASES: Record<string, CardBrand> = {
  master: 'Mastercard',
  mastercard: 'Mastercard',
  visa: 'VISA',
  jcb: 'JCB',
  amex: 'AMEX',
  americanexpress: 'AMEX',
};

export function cleanLast4(value: string | null | undefined): string | null {
  if (!value) return null;
  const s = String(value).trim();
  return /^\d{4}$/.test(s) ? s : null;
}

/** 把 AI 或使用者填的卡別收斂到固定選項；認不出來但非空白時歸「其他」。 */
export function normalizeBrand(value: string | null | undefined): CardBrand | '' {
  const s = (value ?? '').trim();
  if (!s) return '';
  const key = s.toLowerCase().replace(/[\s.\-_]+/g, '');
  const alias = BRAND_ALIASES[key];
  if (alias) return alias;
  const exact = CARD_BRANDS.find((b) => b.toLowerCase() === key);
  if (exact) return exact;
  const partial = CARD_BRANDS.find((b) => key.includes(b.toLowerCase()));
  if (partial) return partial;
  if (key.includes('master')) return 'Mastercard';
  if (key.includes('amex') || key.includes('americanexpress')) return 'AMEX';
  return '其他';
}

/** 舊資料可能沒有 brand 欄位，從名稱推回卡別。 */
export function cardBrand(card: Card): CardBrand | '' {
  if (card.brand) return normalizeBrand(card.brand);
  const name = (card.nickname ?? '').toLowerCase();
  return CARD_BRANDS.find((b) => name.includes(b.toLowerCase())) ?? '';
}

/** 卡別 + 卡號的識別鍵，用來把之後相同號碼的收據歸到同一張卡。 */
export function cardIdentityKey(brand: string, last4: string | null): string {
  return `${normalizeBrand(brand) || '其他'}|${cleanLast4(last4) ?? ''}`;
}

/** 使用者沒幫卡片取名字時，對帳分組就是「卡別 + 卡號」。 */
export function defaultCardName(brand: string, last4: string | null): string {
  return [normalizeBrand(brand), cleanLast4(last4)].filter(Boolean).join(' ');
}

export function findCardByIdentity(
  cards: Card[],
  brand: string | null | undefined,
  last4: string | null | undefined,
): Card | undefined {
  const b = normalizeBrand(brand);
  const l = cleanLast4(last4);
  if (!b && !l) return undefined;
  if (b && l) {
    const exact = cards.find((c) => cardBrand(c) === b && c.last4 === l);
    if (exact) return exact;
  }
  if (l) {
    const byNumber = cards.filter((c) => c.last4 === l);
    if (byNumber.length === 1) return byNumber[0];
  }
  if (b) {
    const byBrand = cards.filter((c) => cardBrand(c) === b && !c.last4);
    if (byBrand.length === 1) return byBrand[0];
  }
  return undefined;
}
