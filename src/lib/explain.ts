import type { AvailabilityResult } from './availability';

export type ExplainInput = {
  roomName: string;
  startLabel: string;
  endLabel: string;
  durationMinutes: number;
  result: AvailabilityResult;
};

export type ExplainOutput = {
  explanation: string;
  source: 'mock' | 'fallback';
};

export type ExplainOptions = {
  shouldTimeout?: boolean;
  shouldError?: boolean;
  shouldMalform?: boolean;
};

const MAX_EXPLANATION_LENGTH = 300;
const MAX_ROOM_NAME_LENGTH = 100;
const MAX_REASON_LENGTH = 300;

export const FALLBACK_EXPLANATION =
  'The availability check is complete. No further explanation can be provided.';

export const SYSTEM_INSTRUCTION =
  'You are a study room availability explainer for a single fictional campus room. ' +
  'Use only the facts provided. Write at most two sentences. ' +
  'Do not change the availability decision. Do not invent booking details, time slots, or room information.';

function isValidTimeLabel(label: string): boolean {
  const match = /^(\d{2}):(\d{2})$/.exec(label);
  if (!match) return false;
  const h = parseInt(match[1], 10);
  const m = parseInt(match[2], 10);
  return h >= 0 && h <= 23 && m >= 0 && m <= 59;
}

function validateInput(input: ExplainInput): boolean {
  if (!input || typeof input !== 'object') return false;

  const { roomName, startLabel, endLabel, durationMinutes, result } = input;

  if (
    typeof roomName !== 'string' ||
    roomName.trim().length === 0 ||
    roomName.length > MAX_ROOM_NAME_LENGTH
  ) {
    return false;
  }

  if (typeof startLabel !== 'string' || !isValidTimeLabel(startLabel)) {
    return false;
  }

  if (typeof endLabel !== 'string' || !isValidTimeLabel(endLabel)) {
    return false;
  }

  if (
    typeof durationMinutes !== 'number' ||
    !Number.isFinite(durationMinutes) ||
    !Number.isInteger(durationMinutes) ||
    durationMinutes < 1 ||
    durationMinutes > 1440
  ) {
    return false;
  }

  if (!result || typeof result !== 'object' || !('status' in result)) {
    return false;
  }

  if (result.status !== 'available' && result.status !== 'unavailable') {
    return false;
  }

  if (result.status === 'unavailable') {
    if (
      typeof result.reason !== 'string' ||
      result.reason.trim().length === 0 ||
      result.reason.length > MAX_REASON_LENGTH
    ) {
      return false;
    }
  }

  return true;
}

function validateOutput(raw: string): boolean {
  if (typeof raw !== 'string') return false;
  const trimmed = raw.trim();
  return trimmed.length > 0 && trimmed.length <= MAX_EXPLANATION_LENGTH;
}

function mapResultToExplanation(input: ExplainInput): string {
  const { result, startLabel, endLabel, durationMinutes } = input;

  if (result.status === 'available') {
    return `This room is available from ${startLabel} to ${endLabel} (${durationMinutes} minutes). The slot does not overlap any existing booking and meets all booking rules.`;
  }

  const reason = result.reason;

  if (reason.includes('exceed') && reason.includes('minutes')) {
    return `Your requested slot is ${durationMinutes} minutes, which exceeds the maximum booking length. Shorten your request to 120 minutes or less to check a valid slot.`;
  }

  if (reason.includes('blocked')) {
    return 'This room is currently blocked and cannot be booked. Try again later when the block is lifted.';
  }

  if (reason.includes('Overlaps')) {
    return 'Your requested time overlaps with an existing booking. Choose a slot that starts after the existing booking ends.';
  }

  if (reason.includes('after the current time')) {
    return 'Your start time must be later than the current time. Pick a start time in the future.';
  }

  if (reason.includes('within 00:00')) {
    return 'Your requested time falls outside the 00:00–24:00 day range. Use a time within the same day.';
  }

  if (reason.includes('Start time must be earlier')) {
    return 'Your start time is not earlier than your end time. Adjust your times so the start comes before the end.';
  }

  return '';
}

async function mockLLMAdapter(
  input: ExplainInput,
  options?: ExplainOptions,
): Promise<string> {
  if (options?.shouldTimeout) {
    throw new Error('Request timed out');
  }

  if (options?.shouldError) {
    throw new Error('Adapter error');
  }

  if (options?.shouldMalform) {
    return '';
  }

  return mapResultToExplanation(input);
}

export async function explainAvailability(
  input: ExplainInput,
  options?: ExplainOptions,
): Promise<ExplainOutput> {
  if (!validateInput(input)) {
    return { explanation: FALLBACK_EXPLANATION, source: 'fallback' };
  }

  try {
    let raw = await mockLLMAdapter(input, options);

    if (typeof raw === 'string' && raw.length > MAX_EXPLANATION_LENGTH) {
      raw = raw.slice(0, MAX_EXPLANATION_LENGTH);
    }

    if (!validateOutput(raw)) {
      return { explanation: FALLBACK_EXPLANATION, source: 'fallback' };
    }

    return { explanation: raw.trim(), source: 'mock' };
  } catch {
    return { explanation: FALLBACK_EXPLANATION, source: 'fallback' };
  }
}
