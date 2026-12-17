import { isNight, omanHour, skyAt, skyBody } from './sky';
import { describe, expect, it } from 'vitest';
import { formatOMR, formatOmaniPhone, formatNumber } from './format';
import { bookingTotal, packageSaving } from './pricing';
import { isValidOmaniMobile, normalizeOmaniMobile } from './phone';
import { availableSlots, bookingDays, canCancelFree, isSlotBookable, slotState, SLOTS } from './slots';
import { newBookingId, sampleBookings } from './bookings';
import { buildIcs, googleCalendarUrl } from './ics';
import { SERVICES, STARTER_PACKAGE, getService } from '../data/services';
import { TECHNICIANS, isPartner, ratingBreakdown } from '../data/technicians';
import { toISODate } from './dates';
import { detectIntent } from './assistant';

describe('price formatting', () => {
  it('uses Western digits and the right currency label', () => {
    expect(formatOMR(25, 'en')).toBe('25 OMR');
    expect(formatOMR(25, 'ar')).toBe('25 ر.ع.');
    expect(formatOMR(12.5, 'en')).toBe('12.5 OMR');
    expect(formatNumber(1250)).toBe('1,250');
  });
  it('formats Omani phone numbers', () => {
    expect(formatOmaniPhone('96891234567')).toBe('+968 9123 4567');
    expect(formatOmaniPhone('91234567')).toBe('+968 9123 4567');
  });
});

describe('booking total', () => {
  it('adds no VAT and no fees', () => {
    expect(bookingTotal(25)).toEqual({ servicePrice: 25, vat: 0, fees: 0, total: 25 });
    expect(bookingTotal(10).total).toBe(10);
  });
  it('rejects invalid prices', () => {
    expect(() => bookingTotal(-1)).toThrow();
    expect(() => bookingTotal(Number.NaN)).toThrow();
  });
  it('matches the catalogue prices from the brief', () => {
    const prices = Object.fromEntries(SERVICES.map((s) => [s.slug, s.price]));
    expect(prices).toEqual({
      'smart-door-lock': 25,
      'security-cameras': 30,
      'video-doorbell': 18,
      'smart-lighting': 20,
      'iot-hub': 20,
      'wifi-network': 15,
      'smart-ac-controller': 12,
      'tech-repair': 10,
    });
  });
  it('prices the starter package consistently with its parts', () => {
    const sum = STARTER_PACKAGE.components.reduce((n, slug) => n + (getService(slug)?.price ?? 0), 0);
    expect(sum).toBe(STARTER_PACKAGE.separatePrice);
    expect(packageSaving(STARTER_PACKAGE.price, STARTER_PACKAGE.separatePrice)).toBe(10);
  });
});

describe('Omani phone validation', () => {
  it.each(['91234567', '71234567', '+968 9123 4567', '00968 91234567', '968-9123-4567'])('accepts %s', (n) => {
    expect(isValidOmaniMobile(n)).toBe(true);
  });
  it.each(['', '1234567', '912345678', '81234567', '+971 501234567', 'abcdefgh', '24123456'])('rejects %s', (n) => {
    expect(isValidOmaniMobile(n)).toBe(false);
  });
  it('normalizes to 8 digits', () => {
    expect(normalizeOmaniMobile('+968 9123 4567')).toBe('91234567');
  });
});

describe('slot availability', () => {
  // Tuesday 1 Dec 2026, 08:00 local
  const now = new Date(2026, 11, 1, 8, 0);
  it('offers the next 14 days starting today', () => {
    const days = bookingDays(now);
    expect(days).toHaveLength(14);
    expect(days[0].iso).toBe('2026-12-01');
    expect(days[0].isToday).toBe(true);
    expect(days.filter((d) => d.isFriday)).toHaveLength(2);
  });
  it('limits Fridays to afternoon slots', () => {
    const friday = '2026-12-04';
    expect(slotState('said-albalushi', friday, '09:00', now)).toBe('closed');
    expect(slotState('said-albalushi', friday, '11:00', now)).toBe('closed');
    expect(['available', 'booked']).toContain(slotState('said-albalushi', friday, '16:00', now));
  });
  it('blocks same-day slots inside the 2-hour lead time', () => {
    const late = new Date(2026, 11, 1, 13, 0);
    expect(slotState('said-albalushi', '2026-12-01', '09:00', late)).toBe('past');
    expect(slotState('said-albalushi', '2026-12-01', '14:00', late)).toBe('past');
    expect(slotState('said-albalushi', '2026-12-01', '16:00', late)).not.toBe('past');
  });
  it('is deterministic and leaves most slots open', () => {
    const a = availableSlots('omar-albalushi', '2026-12-02', now);
    const b = availableSlots('omar-albalushi', '2026-12-02', now);
    expect(a).toEqual(b);
    const total = TECHNICIANS.flatMap((t) => bookingDays(now).flatMap((d) => SLOTS.map((s) => slotState(t.id, d.iso, s, now))));
    const booked = total.filter((s) => s === 'booked').length;
    expect(booked).toBeGreaterThan(0);
    expect(booked / total.length).toBeLessThan(0.35);
  });
  it('rejects unknown or unavailable slots', () => {
    expect(isSlotBookable('said-albalushi', '2026-12-02', '10:30', now)).toBe(false);
    expect(isSlotBookable('said-albalushi', '2026-12-04', '09:00', now)).toBe(false);
  });
  it('applies the 3-hour free cancellation rule', () => {
    expect(canCancelFree('2026-12-01', '14:00', 3, new Date(2026, 11, 1, 10, 0))).toBe(true);
    expect(canCancelFree('2026-12-01', '14:00', 3, new Date(2026, 11, 1, 11, 30))).toBe(false);
  });
});

describe('bookings', () => {
  it('creates MNS-YYYY-XXXX ids without collisions', () => {
    const now = new Date(2026, 10, 24);
    const id = newBookingId(now, () => 0.5);
    expect(id).toMatch(/^MNS-2026-\d{4}$/);
    let i = 0;
    const seq = [0.5, 0.5, 0.1];
    const next = newBookingId(now, () => seq[i++], [id]);
    expect(next).not.toBe(id);
  });
  it('seeds one future upcoming and one completed booking', () => {
    const now = new Date(2026, 10, 24, 9);
    const [upcoming, completed] = sampleBookings(now);
    expect(upcoming.status).toBe('upcoming');
    expect(upcoming.date > toISODate(now)).toBe(true);
    expect(completed.status).toBe('completed');
    expect(upcoming.total).toBe(getService(upcoming.slug)?.price);
    expect(completed.total).toBe(getService(completed.slug)?.price);
  });
});

describe('calendar export', () => {
  it('converts Oman time (UTC+4) to UTC', () => {
    const ics = buildIcs(
      {
        uid: 'MNS-2026-1234',
        title: 'Smart lock',
        description: 'Test',
        location: 'Seeb',
        date: '2026-12-02',
        slot: '09:00',
        durationMinutes: 90,
      },
      new Date(Date.UTC(2026, 10, 24)),
    );
    expect(ics).toContain('DTSTART:20261202T050000Z');
    expect(ics).toContain('DTEND:20261202T063000Z');
    expect(ics.startsWith('BEGIN:VCALENDAR')).toBe(true);
    expect(ics).toContain('TRIGGER:-P1D');
  });

  it('builds the same visit as a Google Calendar link', () => {
    const url = new URL(
      googleCalendarUrl({
        uid: 'x',
        title: 'Lock',
        description: 'd',
        location: 'Seeb',
        date: '2026-12-02',
        slot: '09:00',
        durationMinutes: 90,
      }),
    );
    expect(url.hostname).toBe('calendar.google.com');
    expect(url.searchParams.get('dates')).toBe('20261202T050000Z/20261202T063000Z');
  });
});

describe('technicians', () => {
  it('has the 6 team members plus 6 labelled example shops, all with valid skills', () => {
    expect(TECHNICIANS).toHaveLength(12);
    expect(TECHNICIANS.filter(isPartner)).toHaveLength(6);
    for (const t of TECHNICIANS.filter(isPartner)) {
      expect(t.shop!.en).toContain('example');
      expect(t.shop!.ar).toContain('مثال');
      expect(t.cv!.length).toBeGreaterThan(0);
    }
    expect(new Set(TECHNICIANS.map((t) => t.id)).size).toBe(12);
    const slugs = new Set(SERVICES.map((s) => s.slug));
    for (const t of TECHNICIANS) for (const s of t.skills) expect(slugs.has(s)).toBe(true);
  });
  it('every service has at least 3 technicians', () => {
    for (const s of SERVICES) expect(TECHNICIANS.filter((t) => t.skills.includes(s.slug)).length).toBeGreaterThanOrEqual(3);
  });
  it('rating breakdown sums to 100', () => {
    for (const t of TECHNICIANS) expect(ratingBreakdown(t).reduce((a, b) => a + b, 0)).toBe(100);
  });
});

describe('sample reviews', () => {
  it('every technician gets 5 complete reviews', async () => {
    const { reviewsFor } = await import('../data/reviews');
    for (const t of TECHNICIANS) {
      const r = reviewsFor(t);
      expect(r).toHaveLength(5);
      for (const x of r) {
        expect(x.text?.en).toBeTruthy();
        expect(x.name?.ar).toBeTruthy();
        expect(x.area?.en).toBeTruthy();
      }
    }
  });
});

describe('sky (from Smart Plant Pot)', () => {
  it('is dark at midnight and bright at noon', () => {
    expect(skyAt(0).top[2]).toBeLessThan(60);
    expect(skyAt(12).top[2]).toBeGreaterThan(200);
    expect(isNight(23)).toBe(true);
    expect(isNight(10)).toBe(false);
  });
  it('uses Oman time (UTC+4)', () => {
    expect(omanHour(new Date(Date.UTC(2026, 11, 17, 6, 30)))).toBeCloseTo(10.5);
    expect(omanHour(new Date(Date.UTC(2026, 11, 17, 22, 0)))).toBe(2);
  });
  it('puts the sun high at noon and low at sunrise', () => {
    expect(skyBody(12.4).y).toBeLessThan(0.2);
    expect(skyBody(6).y).toBeGreaterThan(0.9);
  });
});

describe('smart home explorer', () => {
  it('scores 0 for an empty plan and 100 for every device', async () => {
    const { smartScore, PILLARS, SCENARIOS } = await import('../data/scenarios');
    const all = PILLARS.flatMap((p) => p.devices);
    expect(smartScore(new Set()).score).toBe(0);
    expect(smartScore(new Set(all)).score).toBe(100);
    expect(PILLARS.reduce((n, p) => n + p.weight, 0)).toBe(100);
    const slugs = new Set(SERVICES.map((s) => s.slug));
    for (const d of all) expect(slugs.has(d)).toBe(true);
    for (const sc of SCENARIOS) for (const st of sc.steps) expect(slugs.has(st.device)).toBe(true);
  });
  it('suggests the biggest step up next', async () => {
    const { nextBest, PILLARS } = await import('../data/scenarios');
    const all = PILLARS.flatMap((p) => p.devices);
    expect(nextBest(new Set(), all)).toBe('smart-door-lock');
    expect(nextBest(new Set(all), all)).toBeNull();
  });
});

describe('assistant commands', () => {
  it('opens pages, starts bookings and adds to the plan', async () => {
    const { parseCommand } = await import('./assistant');
    expect(parseCommand('افتح المستكشف')).toEqual({ kind: 'go', page: 'explore', to: '/explore' });
    expect(parseCommand('open my bookings')).toMatchObject({ kind: 'go', page: 'bookings' });
    expect(parseCommand('احجز لي كاميرات مراقبة')).toEqual({ kind: 'book', slug: 'security-cameras' });
    expect(parseCommand('Book a smart lock')).toEqual({ kind: 'book', slug: 'smart-door-lock' });
    expect(parseCommand('أضف القفل الذكي إلى خطتي')).toEqual({ kind: 'plan', slug: 'smart-door-lock' });
    expect(parseCommand('كم سعر القفل الذكي؟')).toBeNull();
    expect(parseCommand('how do I book?')).toBeNull();
    expect(parseCommand('ابدأ جولة الحكّام')).toEqual({ kind: 'tour' });
    expect(parseCommand("Start the judges' tour")).toEqual({ kind: 'tour' });
  });
});

describe('judges tour', () => {
  it('visits only real pages and has text in both languages', async () => {
    const { TOUR } = await import('../data/tour');
    expect(TOUR.length).toBeGreaterThanOrEqual(6);
    for (const st of TOUR) for (const l of st.lines) expect(l.en.trim() && l.ar.trim()).toBeTruthy();
    expect(TOUR.map((s) => s.route)).toContain('/explore');
  });
});

describe('assistant small talk', () => {
  it('understands greetings, how are you, who are you, abilities and goodbye in both languages', () => {
    expect(detectIntent('اعلان المنصوره كيف الحال')).toBe('howAreYou');
    expect(detectIntent('اهلا منصور كيفك')).toBe('howAreYou');
    expect(detectIntent('how are you?')).toBe('howAreYou');
    expect(detectIntent('من انت؟')).toBe('who');
    expect(detectIntent('what can you do')).toBe('abilities');
    expect(detectIntent('مع السلامة')).toBe('bye');
    expect(detectIntent('رائع')).toBe('praise');
    expect(detectIntent('السلام عليكم')).toBe('greeting');
    expect(detectIntent('كم سعر القفل الذكي')).toBe('service');
  });
});

import { safeNext } from '../pages/auth/shared';
describe('safeNext', () => {
  it('keeps same-site paths and rejects redirects to other sites', () => {
    expect(safeNext('/bookings', '/')).toBe('/bookings');
    expect(safeNext('//evil.example', '/')).toBe('/');
    expect(safeNext('/\\evil.example', '/')).toBe('/');
    expect(safeNext('/\tevil', '/')).toBe('/');
    expect(safeNext('https://evil.example', '/')).toBe('/');
    expect(safeNext(null, '/x')).toBe('/x');
  });
});
