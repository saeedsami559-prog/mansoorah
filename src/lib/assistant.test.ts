import { describe, expect, it } from 'vitest';
import { answer, detectIntent, matchRegion, matchServices, normalize, siteFacts, type Strings } from './assistant';
import en from '../i18n/en.json';
import ar from '../i18n/ar.json';
import { SERVICES } from '../data/services';

const S = { en: en.assistant as unknown as Strings, ar: ar.assistant as unknown as Strings };

describe('assistant – understanding', () => {
  it.each([
    ['How much is a smart lock installation?', 'service'],
    ['كم سعر تركيب القفل الذكي؟', 'service'],
    ['My wifi is weak upstairs', 'service'],
    ['الواي فاي ضعيف في الطابق العلوي', 'service'],
    ['Can I cancel my booking?', 'cancel'],
    ['هل أقدر ألغي الحجز؟', 'cancel'],
    ['Do you add VAT?', 'vat'],
    ['كيف أدفع؟', 'payment'],
    ['Which areas do you cover?', 'regions'],
    ['هل عندكم فنيين في صلالة', 'regions'],
    ['are your technicians verified?', 'technicians'],
    ['I want to join as a technician', 'join'],
    ['السلام عليكم', 'greeting'],
    ['how do I contact you', 'contact'],
    ['tell me about the new home package', 'package'],
    ['what is the meaning of life', 'unknown'],
  ])('%s → %s', (q, intent) => {
    expect(detectIntent(q)).toBe(intent);
  });

  it('ignores Arabic spelling variants and diacritics', () => {
    expect(normalize('إضاءةُ')).toBe(normalize('اضاءه'));
    expect(matchServices('الإضاءة الذكية').map((s) => s.slug)).toEqual(['smart-lighting']);
  });
  it('does not match short words inside other words', () => {
    expect(matchServices('please contact me')).toEqual([]); // "ac" inside "contact"
    expect(detectIntent('شكرا معكم')).toBe('thanks'); // «كم» inside «معكم» is not a price question
  });
  it('finds a region from a wilayat name', () => {
    expect(matchRegion('do you serve Barka?')?.id).toBe('batinah-south');
    expect(matchRegion('في صحار')?.id).toBe('batinah-north');
  });
});

describe('assistant – answers are grounded in site data', () => {
  it('quotes the catalogue price for every service, in both languages', () => {
    for (const svc of SERVICES) {
      const r1 = answer(svc.title.en, 'en', S.en);
      expect(r1.text).toContain(`${svc.price} OMR`);
      expect(r1.actions[0]).toEqual({ kind: 'book', slug: svc.slug });
      const r2 = answer(svc.title.ar, 'ar', S.ar);
      expect(r2.text).toContain(`${svc.price} ر.ع.`);
    }
  });
  it('lists technicians by region', () => {
    const r = answer('Do you have technicians in Salalah?', 'en', S.en);
    expect(r.intent).toBe('regions');
    expect(r.text).toContain('Ali Almasoudi');
  });
  it('offers WhatsApp when it does not know', () => {
    const r = answer('asdfgh', 'en', S.en);
    expect(r.intent).toBe('unknown');
    expect(r.actions).toContainEqual({ kind: 'whatsapp' });
  });
  it('builds facts for the online AI from the same data', () => {
    const f = siteFacts('en');
    for (const svc of SERVICES) expect(f).toContain(`${svc.price} OMR`);
  });
});
