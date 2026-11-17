import { describe, it, expect } from 'vitest';
import {
  explainAvailability,
  FALLBACK_EXPLANATION,
  SYSTEM_INSTRUCTION,
  type ExplainInput,
} from './explain';

function makeValidInput(overrides?: Partial<ExplainInput>): ExplainInput {
  return {
    roomName: 'Study Room B-204',
    startLabel: '10:00',
    endLabel: '11:00',
    durationMinutes: 60,
    result: { status: 'available' },
    ...overrides,
  };
}

const UNAVAILABLE_REASONS: { label: string; reason: string; keyword: string }[] = [
  {
    label: 'duration exceeded',
    reason: 'Bookings cannot exceed 120 minutes (2 hours).',
    keyword: 'exceeds',
  },
  {
    label: 'room blocked',
    reason: 'This room is currently blocked and cannot be booked.',
    keyword: 'blocked',
  },
  {
    label: 'overlap',
    reason: 'Overlaps an existing booking (10:00–11:00).',
    keyword: 'overlaps',
  },
  {
    label: 'past time',
    reason: 'Start time must be after the current time (09:00).',
    keyword: 'current time',
  },
  {
    label: 'out of range',
    reason: 'Times must be within 00:00–24:00.',
    keyword: 'day range',
  },
  {
    label: 'invalid order',
    reason: 'Start time must be earlier than end time.',
    keyword: 'start comes before',
  },
];

describe('explainAvailability', () => {
  // --- Valid responses ---

  it('E01: available result produces a mock explanation', async () => {
    const output = await explainAvailability(makeValidInput());
    expect(output.source).toBe('mock');
    expect(output.explanation).toContain('available');
    expect(output.explanation.length).toBeLessThanOrEqual(300);
  });

  UNAVAILABLE_REASONS.forEach(({ label, reason, keyword }) => {
    it(`E02-${label}: unavailable (${label}) produces a mock explanation containing "${keyword}"`, async () => {
      const output = await explainAvailability(
        makeValidInput({ result: { status: 'unavailable', reason } }),
      );
      expect(output.source).toBe('mock');
      expect(output.explanation.toLowerCase()).toContain(keyword);
    });
  });

  // --- Input validation ---

  it('E08: empty roomName produces fallback', async () => {
    const output = await explainAvailability(makeValidInput({ roomName: '' }));
    expect(output.source).toBe('fallback');
    expect(output.explanation).toBe(FALLBACK_EXPLANATION);
  });

  it('E09: whitespace-only roomName produces fallback', async () => {
    const output = await explainAvailability(makeValidInput({ roomName: '   ' }));
    expect(output.source).toBe('fallback');
    expect(output.explanation).toBe(FALLBACK_EXPLANATION);
  });

  it('E10: roomName exceeding 100 characters produces fallback', async () => {
    const output = await explainAvailability(
      makeValidInput({ roomName: 'a'.repeat(101) }),
    );
    expect(output.source).toBe('fallback');
  });

  it('E11: malformed startLabel (not HH:MM) produces fallback', async () => {
    const output = await explainAvailability(makeValidInput({ startLabel: '10:0' }));
    expect(output.source).toBe('fallback');
  });

  it('E12: invalid hours in endLabel (25:00) produces fallback', async () => {
    const output = await explainAvailability(makeValidInput({ endLabel: '25:00' }));
    expect(output.source).toBe('fallback');
  });

  it('E13: NaN durationMinutes produces fallback', async () => {
    const output = await explainAvailability(makeValidInput({ durationMinutes: NaN }));
    expect(output.source).toBe('fallback');
  });

  it('E14: zero durationMinutes produces fallback', async () => {
    const output = await explainAvailability(makeValidInput({ durationMinutes: 0 }));
    expect(output.source).toBe('fallback');
  });

  it('E15: durationMinutes exceeding 1440 produces fallback', async () => {
    const output = await explainAvailability(makeValidInput({ durationMinutes: 1441 }));
    expect(output.source).toBe('fallback');
  });

  it('E16: null result produces fallback', async () => {
    const output = await explainAvailability(
      makeValidInput({ result: null as unknown as ExplainInput['result'] }),
    );
    expect(output.source).toBe('fallback');
  });

  it('E17: result with invalid status produces fallback', async () => {
    const output = await explainAvailability(
      makeValidInput({
        result: { status: 'maybe' } as unknown as ExplainInput['result'],
      }),
    );
    expect(output.source).toBe('fallback');
  });

  it('E18: unavailable with empty reason produces fallback', async () => {
    const output = await explainAvailability(
      makeValidInput({
        result: { status: 'unavailable', reason: '' },
      }),
    );
    expect(output.source).toBe('fallback');
  });

  // --- Failure modes ---

  it('E19: simulated timeout produces fallback', async () => {
    const output = await explainAvailability(makeValidInput(), { shouldTimeout: true });
    expect(output.source).toBe('fallback');
    expect(output.explanation).toBe(FALLBACK_EXPLANATION);
  });

  it('E20: simulated adapter error produces fallback', async () => {
    const output = await explainAvailability(makeValidInput(), { shouldError: true });
    expect(output.source).toBe('fallback');
    expect(output.explanation).toBe(FALLBACK_EXPLANATION);
  });

  it('E21: simulated malformed output (empty string) produces fallback', async () => {
    const output = await explainAvailability(makeValidInput(), { shouldMalform: true });
    expect(output.source).toBe('fallback');
    expect(output.explanation).toBe(FALLBACK_EXPLANATION);
  });

  // --- Fallback safety ---

  it('E22: fallback does not imply the room is available', async () => {
    const output = await explainAvailability(makeValidInput({ roomName: '' }));
    expect(output.source).toBe('fallback');
    expect(output.explanation).not.toMatch(/\bis (available|free|open)\b/i);
    expect(output.explanation).not.toContain('you can proceed');
    expect(output.explanation).not.toContain('booked');
  });

  // --- System instruction ---

  it('E23: system instruction exists and enforces key constraints', () => {
    expect(SYSTEM_INSTRUCTION).toContain('two sentences');
    expect(SYSTEM_INSTRUCTION).toContain('Do not change');
    expect(SYSTEM_INSTRUCTION).toContain('Do not invent');
  });

  // --- Output limits across all reason categories ---

  it('E24: every mock explanation is at most 300 characters', async () => {
    const inputs: ExplainInput[] = [
      makeValidInput(),
      ...UNAVAILABLE_REASONS.map(({ reason }) =>
        makeValidInput({ result: { status: 'unavailable', reason } }),
      ),
    ];

    for (const input of inputs) {
      const output = await explainAvailability(input);
      expect(output.source).toBe('mock');
      expect(output.explanation.length).toBeLessThanOrEqual(300);
    }
  });

  it('E25: every mock explanation is at most two sentences', async () => {
    const inputs: ExplainInput[] = [
      makeValidInput(),
      ...UNAVAILABLE_REASONS.map(({ reason }) =>
        makeValidInput({ result: { status: 'unavailable', reason } }),
      ),
    ];

    for (const input of inputs) {
      const output = await explainAvailability(input);
      expect(output.source).toBe('mock');
      const sentenceCount = output.explanation.split('.').filter((s) => s.trim().length > 0).length;
      expect(sentenceCount).toBeLessThanOrEqual(2);
    }
  });

  it('E26: unknown reason string produces fallback via empty mapper output', async () => {
    const output = await explainAvailability(
      makeValidInput({
        result: { status: 'unavailable', reason: 'Something completely unexpected happened.' },
      }),
    );
    expect(output.source).toBe('fallback');
    expect(output.explanation).toBe(FALLBACK_EXPLANATION);
  });
});
