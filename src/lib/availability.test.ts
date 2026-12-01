import { describe, it, expect } from 'vitest';
import { checkAvailability, MAX_BOOKING_MINUTES, type Booking } from './availability';

const CURRENT_TIME = 540;
const DEFAULT_BOOKINGS: Booking[] = [
  { start: 600, end: 660, label: 'Existing booking' },
];

function check(start: number, end: number, bookings: Booking[] = DEFAULT_BOOKINGS, roomBlocked = false) {
  return checkAvailability({
    start,
    end,
    currentTime: CURRENT_TIME,
    roomBlocked,
    bookings,
  });
}

describe('checkAvailability', () => {
  it('T01: 660–720 touching an existing booking end → Available', () => {
    expect(check(660, 720)).toEqual({ status: 'available' });
  });

  it('T02: 540–570 starting exactly at current time → Unavailable', () => {
    const result = check(540, 570);
    expect(result.status).toBe('unavailable');
    if (result.status === 'unavailable') {
      expect(result.reason).toContain('after the current time');
    }
  });

  it('T03: 720–720 zero duration → Unavailable', () => {
    expect(check(720, 720).status).toBe('unavailable');
  });

  it('T04: 750–720 reversed interval → Unavailable', () => {
    expect(check(750, 720).status).toBe('unavailable');
  });

  it('T05: 1380–1441 ending after the day boundary → Unavailable', () => {
    expect(check(1380, 1441).status).toBe('unavailable');
  });

  it('T06: 720–840 exactly 120 minutes → Available', () => {
    expect(check(720, 840)).toEqual({ status: 'available' });
  });

  it('T07: 720–841 longer than 120 minutes → Unavailable', () => {
    const result = check(720, 841);
    expect(result.status).toBe('unavailable');
    if (result.status === 'unavailable') {
      expect(result.reason).toContain('exceed 120 minutes');
    }
  });

  it('T08: 570–600 touching an existing booking start → Available', () => {
    expect(check(570, 600)).toEqual({ status: 'available' });
  });

  it('T09: 630–690 partially overlapping an existing booking → Unavailable', () => {
    const result = check(630, 690);
    expect(result.status).toBe('unavailable');
    if (result.status === 'unavailable') {
      expect(result.reason).toContain('Overlaps an existing booking');
    }
  });

  it('T10: 570–690 containing an existing booking → Unavailable', () => {
    expect(check(570, 690).status).toBe('unavailable');
  });

  it('T11: 615–645 inside an existing booking → Unavailable', () => {
    expect(check(615, 645).status).toBe('unavailable');
  });

  it('T12: 600–660 identical to an existing booking → Unavailable', () => {
    expect(check(600, 660).status).toBe('unavailable');
  });

  it('T13: 660–720 with room blocked → Unavailable', () => {
    const result = check(660, 720, DEFAULT_BOOKINGS, true);
    expect(result.status).toBe('unavailable');
    if (result.status === 'unavailable') {
      expect(result.reason).toContain('blocked');
    }
  });

  it('T14: 630–690 with no existing bookings → Available', () => {
    expect(check(630, 690, [])).toEqual({ status: 'available' });
  });

  it('T15: checking availability does not modify the existing bookings array', () => {
    const bookings: Booking[] = [
      { start: 600, end: 660, label: 'Existing booking' },
    ];
    const snapshot = JSON.stringify(bookings);
    check(660, 720, bookings);
    expect(JSON.stringify(bookings)).toBe(snapshot);
    expect(bookings.length).toBe(1);
    expect(bookings[0]).toEqual({ start: 600, end: 660, label: 'Existing booking' });
  });

  it('T16: 1380–1440 with no conflicting bookings → Available', () => {
    expect(check(1380, 1440, [])).toEqual({ status: 'available' });
  });

  it('T18: -60–60 with negative start time → Unavailable (outside valid daily range)', () => {
    const result = checkAvailability({
      start: -60,
      end: 60,
      currentTime: CURRENT_TIME,
      roomBlocked: false,
      bookings: [],
    });
    expect(result.status).toBe('unavailable');
    if (result.status === 'unavailable') {
      expect(result.reason).toContain('within 00:00–24:00');
    }
  });

  it('T17: every existing booking is examined — first does not overlap but a later one does', () => {
    const bookings: Booking[] = [
      { start: 700, end: 720, label: 'Non-overlapping booking' },
      { start: 600, end: 660, label: 'Overlapping booking' },
    ];
    const result = check(630, 690, bookings);
    expect(result.status).toBe('unavailable');
    if (result.status === 'unavailable') {
      expect(result.reason).toContain('10:00–11:00');
    }
  });

  it('T19: 480–510 starting before the current time → Unavailable', () => {
    const result = checkAvailability({
      start: 480,
      end: 510,
      currentTime: CURRENT_TIME,
      roomBlocked: false,
      bookings: [],
    });
    expect(result.status).toBe('unavailable');
    if (result.status === 'unavailable') {
      expect(result.reason).toContain('after the current time');
    }
  });

  it('T20: max-duration message reflects MAX_BOOKING_MINUTES and the requested duration', () => {
    const result = check(720, 720 + MAX_BOOKING_MINUTES + 1);
    expect(result.status).toBe('unavailable');
    if (result.status === 'unavailable') {
      expect(result.reason).toBe(
        `Bookings cannot exceed ${MAX_BOOKING_MINUTES} minutes (${MAX_BOOKING_MINUTES / 60} hours). ` +
          `Requested duration: ${MAX_BOOKING_MINUTES + 1} minutes. Please shorten your time slot.`,
      );
    }
  });

  it('T21: 11:00–13:01 (121 minutes) → Unavailable with max and requested duration in message', () => {
    const result = check(660, 781);
    expect(result.status).toBe('unavailable');
    if (result.status === 'unavailable') {
      expect(result.reason).toContain(`cannot exceed ${MAX_BOOKING_MINUTES} minutes`);
      expect(result.reason).toContain('Requested duration: 121 minutes');
      expect(result.reason).toContain('Please shorten your time slot');
    }
  });

  it('T22: 11:00–13:00 (exactly 120 minutes, unblocked, non-overlapping) → Available', () => {
    expect(check(660, 780)).toEqual({ status: 'available' });
  });
});
