import { useMemo, useState, useRef } from 'react';
import { Clock, DoorClosed, DoorOpen, AlertTriangle, CheckCircle2, CalendarClock, Info, Sparkles, Loader2 } from 'lucide-react';
import { minutesToTime, timeToMinutes } from '@/lib/time';
import { checkAvailability, MAX_BOOKING_MINUTES, type AvailabilityResult, type Booking } from '@/lib/availability';
import { explainAvailability, type ExplainOutput } from '@/lib/explain';

const CURRENT_TIME = 540;
const ROOM_NAME = 'Study Room B-204';
const SAMPLE_BOOKINGS: Booking[] = [
  { start: 600, end: 660, label: 'Existing booking' },
];

export default function App() {
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [roomBlocked, setRoomBlocked] = useState(false);
  const [result, setResult] = useState<AvailabilityResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [explanation, setExplanation] = useState<ExplainOutput | null>(null);
  const [isExplaining, setIsExplaining] = useState(false);
  const explainRequestId = useRef(0);

  const bookings = SAMPLE_BOOKINGS;
  const requestedInterval = useMemo(() => {
    const s = timeToMinutes(startTime);
    const e = timeToMinutes(endTime);
    if (s !== null && e !== null) {
      return `${minutesToTime(s)} – ${minutesToTime(e)} (${e - s} min)`;
    }
    return null;
  }, [startTime, endTime]);

  function handleCheck(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setResult(null);
    setExplanation(null);
    explainRequestId.current++;
    setIsExplaining(false);

    const start = timeToMinutes(startTime);
    const end = timeToMinutes(endTime);

    if (start === null || end === null) {
      setError('Please enter valid times in 24-hour HH:MM format.');
      return;
    }

    setResult(
      checkAvailability({
        start,
        end,
        currentTime: CURRENT_TIME,
        roomBlocked,
        bookings,
      }),
    );
  }

  function handleReset() {
    setStartTime('');
    setEndTime('');
    setRoomBlocked(false);
    setResult(null);
    setError(null);
    setExplanation(null);
    explainRequestId.current++;
    setIsExplaining(false);
  }

  async function handleExplain() {
    if (!result) return;

    const start = timeToMinutes(startTime);
    const end = timeToMinutes(endTime);
    if (start === null || end === null) return;

    setIsExplaining(true);
    setExplanation(null);
    const requestId = ++explainRequestId.current;

    try {
      const output = await explainAvailability({
        roomName: ROOM_NAME,
        startLabel: minutesToTime(start),
        endLabel: minutesToTime(end),
        durationMinutes: end - start,
        result,
      });

      if (requestId !== explainRequestId.current) return;
      setExplanation(output);
    } catch {
      if (requestId !== explainRequestId.current) return;
      setExplanation({ explanation: 'The availability check is complete. No further explanation can be provided.', source: 'fallback' });
    } finally {
      if (requestId === explainRequestId.current) {
        setIsExplaining(false);
      }
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-sky-50 text-slate-800">
      <div className="mx-auto max-w-3xl px-4 py-10 sm:py-16">
        <header className="mb-8 text-center">
          <div className="mb-3 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-600 text-white shadow-lg shadow-sky-200">
            <CalendarClock className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Smart Campus Room Availability
          </h1>
          <p className="mt-2 text-sm text-slate-500 sm:text-base">
            Check whether a study room is free for your desired time slot.
          </p>
        </header>

        <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <DoorClosed className="h-5 w-5 text-sky-600" />
            <h2 className="font-semibold text-slate-900">Room Info</h2>
          </div>
          <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-slate-400">Room</dt>
              <dd className="mt-1 text-sm font-semibold text-slate-700">{ROOM_NAME}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-slate-400">Current time</dt>
              <dd className="mt-1 text-sm font-semibold text-slate-700">
                {minutesToTime(CURRENT_TIME)} <span className="text-slate-400">(540 min)</span>
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-slate-400">Status</dt>
              <dd className="mt-1 flex items-center gap-1.5 text-sm font-semibold">
                {roomBlocked ? (
                  <>
                    <span className="inline-block h-2 w-2 rounded-full bg-red-500" />
                    <span className="text-red-600">Blocked</span>
                  </>
                ) : (
                  <>
                    <span className="inline-block h-2 w-2 rounded-full bg-emerald-500" />
                    <span className="text-emerald-600">Open</span>
                  </>
                )}
              </dd>
            </div>
          </dl>

          <div className="mt-5">
            <p className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-400">
              Existing bookings today
            </p>
            <ul className="space-y-2">
              {bookings.map((b, i) => (
                <li
                  key={i}
                  className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-sm"
                >
                  <span className="font-medium text-slate-700">{b.label}</span>
                  <span className="font-mono text-slate-500">
                    {minutesToTime(b.start)} – {minutesToTime(b.end)}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <label className="mt-5 flex cursor-pointer items-center gap-3 rounded-lg bg-slate-50 px-3 py-2.5 text-sm">
            <input
              type="checkbox"
              checked={roomBlocked}
              onChange={(e) => {
                setRoomBlocked(e.target.checked);
                setExplanation(null);
                explainRequestId.current++;
                setIsExplaining(false);
              }}
              className="h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
            />
            <span className="text-slate-700">Mark this room as blocked (for testing)</span>
          </label>
        </section>

        <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <Clock className="h-5 w-5 text-sky-600" />
            <h2 className="font-semibold text-slate-900">Check a time slot</h2>
          </div>
          <form onSubmit={handleCheck} className="mt-4 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="start-time" className="mb-1.5 block text-sm font-medium text-slate-700">
                  Start time
                </label>
                <input
                  id="start-time"
                  type="time"
                  value={startTime}
                  onChange={(e) => {
                    setStartTime(e.target.value);
                    setExplanation(null);
                    explainRequestId.current++;
                    setIsExplaining(false);
                  }}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-200"
                  placeholder="HH:MM"
                />
                <p className="mt-1 text-xs text-slate-400">Must be after {minutesToTime(CURRENT_TIME)}</p>
              </div>
              <div>
                <label htmlFor="end-time" className="mb-1.5 block text-sm font-medium text-slate-700">
                  End time
                </label>
                <input
                  id="end-time"
                  type="time"
                  value={endTime}
                  onChange={(e) => {
                    setEndTime(e.target.value);
                    setExplanation(null);
                    explainRequestId.current++;
                    setIsExplaining(false);
                  }}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-200"
                  placeholder="HH:MM"
                />
                <p className="mt-1 text-xs text-slate-400">Max {MAX_BOOKING_MINUTES} minutes after start</p>
              </div>
            </div>

            {error && (
              <div className="flex items-start gap-2 rounded-lg bg-red-50 px-3 py-2.5 text-sm text-red-700">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {requestedInterval && (
              <p className="text-xs text-slate-500">
                Requested slot: <span className="font-mono font-medium text-slate-700">{requestedInterval}</span>
              </p>
            )}

            <div className="flex flex-col gap-3 sm:flex-row">
              <button
                type="submit"
                className="flex-1 rounded-lg bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700 focus:outline-none focus:ring-2 focus:ring-sky-300"
              >
                Check availability
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="flex-1 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-200 sm:flex-none"
              >
                Reset
              </button>
            </div>
          </form>
        </section>

        {result && (
          <section
            className={`mb-6 rounded-2xl border p-5 shadow-sm ${
              result.status === 'available'
                ? 'border-emerald-200 bg-emerald-50'
                : 'border-red-200 bg-red-50'
            }`}
          >
            <div className="flex items-start gap-3">
              {result.status === 'available' ? (
                <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-600" />
              ) : (
                <AlertTriangle className="mt-0.5 h-6 w-6 shrink-0 text-red-600" />
              )}
              <div>
                <h3
                  className={`text-lg font-bold ${
                    result.status === 'available' ? 'text-emerald-800' : 'text-red-800'
                  }`}
                >
                  {result.status === 'available' ? 'Available' : 'Unavailable'}
                </h3>
                {requestedInterval && (
                  <p
                    className={`mt-1 font-mono text-sm font-medium ${
                      result.status === 'available' ? 'text-emerald-700' : 'text-red-700'
                    }`}
                  >
                    {requestedInterval}
                  </p>
                )}
                {result.status === 'available' ? (
                  <p className="mt-1 text-sm text-emerald-700">
                    This time slot is valid and free. You can proceed with booking.
                  </p>
                ) : (
                  <p className="mt-1 text-sm text-red-700">{result.reason}</p>
                )}
              </div>
            </div>
          </section>
        )}

        {result && (
          <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <Sparkles className="h-5 w-5 text-sky-600" />
              <h2 className="font-semibold text-slate-900">Explanation</h2>
              <span className="ml-auto rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-500">
                Mock mode
              </span>
            </div>

            <div className="mt-4 space-y-3">
              <button
                type="button"
                onClick={handleExplain}
                disabled={isExplaining}
                className="flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700 focus:outline-none focus:ring-2 focus:ring-sky-300 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isExplaining ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Generating explanation...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Explain availability
                  </>
                )}
              </button>

              {explanation && (
                <div className="flex items-start gap-3 rounded-lg bg-slate-50 px-4 py-3">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                      {explanation.source === 'mock' ? 'Mock explanation' : 'Fallback explanation'}
                    </p>
                    <p className="mt-1 text-sm text-slate-700">{explanation.explanation}</p>
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <Info className="h-5 w-5 text-slate-400" />
            <h2 className="font-semibold text-slate-900">Rules</h2>
          </div>
          <ul className="mt-3 space-y-2 text-sm text-slate-600">
            <li className="flex items-start gap-2">
              <DoorOpen className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
              Time must be within 00:00–24:00 and start after the current time.
            </li>
            <li className="flex items-start gap-2">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
              Maximum booking length is {MAX_BOOKING_MINUTES} minutes.
            </li>
            <li className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
              Blocked rooms and slots overlapping existing bookings are rejected. Touching endpoints are allowed.
            </li>
          </ul>
        </section>

        <footer className="mt-8 text-center text-xs text-slate-400">
          This prototype only checks availability — it does not save or confirm bookings.
        </footer>
      </div>
    </div>
  );
}
