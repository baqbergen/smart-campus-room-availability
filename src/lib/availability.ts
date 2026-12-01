
import { minutesToTime } from './time';

const MINUTES_PER_DAY = 1440;
export const MAX_BOOKING_MINUTES = 120;

export type Booking = {
  start: number;
  end: number;
  label: string;
};

export type AvailabilityResult =
  | { status: 'available' }
  | { status: 'unavailable'; reason: string };

export function checkAvailability(params: {
  start: number;
  end: number;
  currentTime: number;
  roomBlocked: boolean;
  bookings: Booking[];
}): AvailabilityResult {
  const { start, end, currentTime, roomBlocked, bookings } = params;

  if (start < 0 || end > MINUTES_PER_DAY) {
    return {
      status: 'unavailable',
      reason: 'Times must be within 00:00–24:00.',
    };
  }

  if (start >= end) {
    return {
      status: 'unavailable',
      reason: 'Start time must be earlier than end time.',
    };
  }

  if (start <= currentTime) {
    return {
      status: 'unavailable',
      reason: `Start time must be after the current time (${minutesToTime(currentTime)}).`,
    };
  }

  if (end - start > MAX_BOOKING_MINUTES) {
    return {
      status: 'unavailable',
      reason: `Bookings cannot exceed ${MAX_BOOKING_MINUTES} minutes (${MAX_BOOKING_MINUTES / 60} hours). Requested duration: ${end - start} minutes. Please shorten your time slot.`,
    };
  }

  
if (roomBlocked) {
  return {
    status: 'unavailable',
    reason: 'This room is currently blocked and cannot be booked.',
  };
}


  for (const b of bookings) {
    if (start < b.end && end > b.start) {
      return {
        status: 'unavailable',
        reason: `Overlaps an existing booking (${minutesToTime(b.start)}–${minutesToTime(b.end)}).`,
      };
    }
  }

  return { status: 'available' };
}
