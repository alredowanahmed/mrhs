/**
 * EMVCo / BanglaQR Dynamic Payload Builder & CRC-16/CCITT-FALSE Calculator
 * Pure TypeScript, zero external runtime dependencies beyond existing `qrcode`.
 *
 * When a school pastes its bank-issued static BanglaQR EMV string (starting with 000201),
 * this injects the authoritative invoice amount (Tag 54), BDT currency (Tag 53),
 * and invoice reference (Tag 62 sub-tag 01), then recalculates Tag 63 CRC-16.
 */

interface TlvEntry {
  tag: string;
  value: string;
}

export function crc16CcittFalse(input: string): string {
  let crc = 0xffff;
  for (let i = 0; i < input.length; i++) {
    crc ^= input.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

function parseTlv(raw: string): TlvEntry[] | null {
  const entries: TlvEntry[] = [];
  let idx = 0;
  while (idx < raw.length) {
    if (idx + 4 > raw.length) return null;
    const tag = raw.slice(idx, idx + 2);
    const lenStr = raw.slice(idx + 2, idx + 4);
    if (!/^\d{2}$/.test(tag) || !/^\d{2}$/.test(lenStr)) return null;
    const len = Number(lenStr);
    const start = idx + 4;
    const end = start + len;
    if (end > raw.length) return null;
    entries.push({ tag, value: raw.slice(start, end) });
    idx = end;
  }
  return entries.length > 0 ? entries : null;
}

function encodeTlv(tag: string, value: string): string {
  const len = String(value.length).padStart(2, '0');
  return `${tag}${len}${value}`;
}

export function normalizeBanglaQrPayload(raw?: string | null): string {
  if (!raw) return '';
  return raw.replace(/[\r\n]+/g, '').trim();
}

export function validateEmvBanglaQrPayload(raw?: string | null): {
  valid: boolean;
  reason?: string;
} {
  const cleaned = normalizeBanglaQrPayload(raw);
  if (!cleaned) return { valid: false, reason: 'BanglaQR EMV স্ট্রিং খালি।' };
  if (cleaned.length < 30 || cleaned.length > 1000) {
    return { valid: false, reason: 'BanglaQR EMV স্ট্রিংটির দৈর্ঘ্য সঠিক নয়।' };
  }
  if (!cleaned.startsWith('000201')) {
    return { valid: false, reason: 'বৈধ EMVCo BanglaQR স্ট্রিং "000201" দিয়ে শুরু হতে হবে।' };
  }
  const entries = parseTlv(cleaned);
  if (!entries) {
    return { valid: false, reason: 'BanglaQR EMV TLV ফরম্যাটটি সঠিক নয়।' };
  }
  // If CRC tag 63 is present with 4 chars, verify checksum
  const crcEntry = entries.find((e) => e.tag === '63');
  if (crcEntry) {
    const idx = cleaned.lastIndexOf('6304');
    if (idx >= 0 && crcEntry.value.length === 4) {
      const bodyWithHeader = cleaned.slice(0, idx + 4);
      const expected = crc16CcittFalse(bodyWithHeader);
      if (expected !== crcEntry.value.toUpperCase()) {
        return { valid: false, reason: 'BanglaQR CRC চেকসাম মেলেনি—ব্যাংকের আসল QR স্ট্রিং দিন।' };
      }
    }
  }
  return { valid: true };
}

/**
 * Produces a standards-compliant dynamic BanglaQR EMVCo string locked to the exact invoice amount.
 */
export function buildDynamicBanglaQrPayload(
  staticPayload: string,
  amount: number,
  referenceLabel?: string | null
): string | null {
  const cleaned = normalizeBanglaQrPayload(staticPayload);
  const validation = validateEmvBanglaQrPayload(cleaned);
  if (!validation.valid) return null;

  const entries = parseTlv(cleaned);
  if (!entries) return null;

  // Strip old CRC (63) and rebuild tags in place
  const filtered = entries.filter((e) => e.tag !== '63');
  const map = new Map<string, string>();
  const order: string[] = [];
  for (const e of filtered) {
    if (!map.has(e.tag)) order.push(e.tag);
    map.set(e.tag, e.value);
  }

  // Ensure dynamic Point of Initiation Method when injecting amount
  if (amount > 0) {
    if (!map.has('01')) order.splice(1, 0, '01');
    map.set('01', '12');

    if (!map.has('53')) order.push('53');
    map.set('53', '050'); // BDT ISO 4217 numeric code

    if (!map.has('54')) order.push('54');
    map.set('54', amount.toFixed(2));
  }

  // Inject clean alphanumeric invoice bill number into Tag 62 sub-tag 01
  const cleanRef = (referenceLabel || '')
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, '')
    .slice(0, 25);
  if (cleanRef) {
    const existing62 = map.get('62');
    const subEntries = existing62 ? parseTlv(existing62) || [] : [];
    const withoutBill = subEntries.filter((s) => s.tag !== '01');
    withoutBill.unshift({ tag: '01', value: cleanRef });
    const encoded62 = withoutBill.map((s) => encodeTlv(s.tag, s.value)).join('');
    if (encoded62.length <= 99) {
      if (!map.has('62')) order.push('62');
      map.set('62', encoded62);
    }
  }

  // Keep tags in canonical numeric ascending order (EMVCo best practice)
  const sortedTags = Array.from(new Set(order)).sort((a, b) => Number(a) - Number(b));
  const body = sortedTags.map((tag) => encodeTlv(tag, map.get(tag) || '')).join('') + '6304';
  const crc = crc16CcittFalse(body);
  return body + crc;
}
