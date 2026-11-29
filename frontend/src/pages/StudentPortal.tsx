import React, { useState } from "react";
import { Loader2, Search } from "lucide-react";
import { StatusBanner } from "../components/StatusBanner";
import { SuppliedSeatResults } from "../components/SuppliedSeatResults";
import { planDate, roomwisePlans, searchSuppliedSeats, SuppliedSeat } from "../data/suppliedSeating";

const examDates = Array.from(new Set(roomwisePlans.map(plan => plan.date))).sort();
const hasPlans = roomwisePlans.length > 0;
const fieldClass = "w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-3 text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-rose-500 disabled:cursor-not-allowed disabled:opacity-50";

export const StudentPortal: React.FC = () => {
  const [registration, setRegistration] = useState("");
  const [date, setDate] = useState("");
  const [shift, setShift] = useState("");
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ roll: string; seats: SuppliedSeat[] } | null>(null);

  const handleSearch = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!hasPlans) return;
    const query = registration.trim().toUpperCase();
    setResult(null);
    setError(null);
    if (!query) {
      setError("Please enter your registration number or KIET UID.");
      return;
    }
    setSearching(true);
    try {
      const seats = await searchSuppliedSeats(query, undefined, shift || undefined, date || undefined);
      setResult({ roll: query, seats });
    } catch {
      setError("The seating plans could not be loaded. Please try again.");
    } finally {
      setSearching(false);
    }
  };

  return (
    <div className="baymax-portal flex flex-col">
      <section className="baymax-hero px-4 sm:px-6 lg:px-8">
        <div className="relative mx-auto max-w-6xl py-10 sm:py-16 lg:py-20">
          <div className="relative z-10 max-w-xl">
            <h1 className="text-4xl font-extrabold leading-[1.08] tracking-tight text-white sm:text-6xl">Hello there.<br />Let's find your seat<span className="text-rose-400">.</span></h1>
            <p className="mt-5 max-w-md text-sm leading-relaxed text-stone-300 sm:text-base">Enter your registration number to find your exam room and seat.</p>
          </div>
          <p className="baymax-hello" aria-hidden="true">Your personal exam companion.</p>
        </div>
      </section>
      <main className="relative z-10 mx-auto w-full max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <div className="max-w-2xl space-y-4">
          <h2 className="flex items-center gap-2 text-lg font-bold text-stone-950"><Search className="h-4 w-4 text-rose-600" />Find My Seat</h2>
          {!hasPlans && (
            <section role="status" className="rounded-2xl border border-stone-200 bg-white p-5">
              <h3 className="font-bold text-stone-900">No seating data available</h3>
              <p className="mt-2 text-sm text-stone-600">New exam assignments will appear here once added.</p>
            </section>
          )}
          <form onSubmit={handleSearch} className="seat-search-card space-y-4 rounded-3xl border border-stone-200 bg-white p-5 shadow-xl shadow-black/5 sm:p-7">
            <div>
              <label htmlFor="roll-number-input" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-stone-600">Student Registration Number *</label>
              <input id="roll-number-input" type="text" value={registration} onChange={event => setRegistration(event.target.value.toUpperCase())} placeholder="Enter registration number, enrollment number, or KIET UID" disabled={!hasPlans} required className={fieldClass} />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="exam-filter" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-stone-600">Exam Date (Optional)</label>
                <select id="exam-filter" value={date} onChange={event => setDate(event.target.value)} disabled={!hasPlans} className={fieldClass}>
                  <option value="">{hasPlans ? "All exam dates" : "No exam dates available"}</option>
                  {examDates.map(value => <option key={value} value={value}>{planDate(value)}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="shift-filter" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-stone-600">Shift (Optional)</label>
                <select id="shift-filter" value={shift} onChange={event => setShift(event.target.value)} disabled={!hasPlans} className={fieldClass}>
                  <option value="">All shifts</option>
                  <option value="Morning">Morning</option>
                  <option value="Evening">Afternoon / Evening</option>
                </select>
              </div>
            </div>
            <button type="submit" disabled={!hasPlans || searching} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-rose-600 px-6 py-3 text-sm font-semibold text-white hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50">
              {searching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
              {searching ? "Searching..." : "Find My Seat"}
            </button>
          </form>
        </div>
        {error && <StatusBanner type="error" title="Unable to search seating plans" message={error} onDismiss={() => setError(null)} />}
        {result && <SuppliedSeatResults roll={result.roll} seats={result.seats} />}
      </main>
    </div>
  );
};
