import { useId, useRef, useState } from "react";
import { getPickupRoute, RTC_PICKUP_STATES, searchPickupRoutes } from "../../backend/services/rtcPickup.js";

export default function RtcPickupPicker({ value, onChange, disabled }) {
  const id = useId();
  const dialog = useRef(null);
  const search = useRef(null);
  const [query, setQuery] = useState("");
  const [state, setState] = useState("");
  const selected = getPickupRoute(value);
  const matches = searchPickupRoutes(query,state);
  const featured = !query.trim() && !state ? matches.filter(route => route.featured) : [];
  const rest = featured.length ? matches.filter(route => !route.featured) : matches;
  const choice = route => (
    <li key={route.id}>
      <button type="button" aria-pressed={route.id === value}
        onClick={() => {onChange(route.id);dialog.current.close();}}
        className="min-h-12 w-full rounded-xl px-3 py-2 text-left hover:bg-orange-50 focus-visible:outline-2 focus-visible:outline-orange-600 aria-pressed:bg-orange-100">
        <span className="block font-semibold">{route.destination}</span>
        <span className="block text-xs text-stone-600">{route.city}, {route.state}{route.id === value ? " · Selected" : ""}</span>
      </button>
    </li>
  );
  return (
    <>
      <button type="button" disabled={disabled} aria-haspopup="dialog" aria-controls={id}
        aria-describedby="pickup-instructions"
        onClick={() => {setQuery("");setState("");dialog.current.showModal();search.current.focus();}}
        className="mt-2 flex min-h-12 w-full items-center justify-between gap-3 rounded-xl border border-orange-300 bg-white px-3 text-left font-semibold focus-visible:outline-2 focus-visible:outline-orange-600 disabled:opacity-50">
        {selected ? selected.destination : "Choose a pickup city or bus stand"} <span aria-hidden="true">⌄</span>
      </button>
      <dialog ref={dialog} id={id} aria-labelledby={id+"-title"}
        className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-md overflow-hidden rounded-2xl border border-orange-100 bg-white p-0 text-stone-900 shadow-2xl backdrop:bg-stone-950/45">
        <div className="flex max-h-[68dvh] min-h-0 flex-col">
          <div className="shrink-0 border-b border-orange-100 p-4">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h3 id={id+"-title"} className="font-bold">Find an RTC pickup point</h3>
              <button type="button" aria-label="Close pickup picker" onClick={() => dialog.current.close()}
                className="h-11 w-11 rounded-full text-xl hover:bg-orange-50">×</button>
            </div>
            <label className="sr-only" htmlFor={id+"-search"}>Search city or bus stand</label>
            <input ref={search} type="search" id={id+"-search"} value={query}
              onChange={e => setQuery(e.target.value)} placeholder="Search city or bus stand" maxLength={100}
              onKeyDown={e => {if (e.key === "Escape") {e.preventDefault();dialog.current.close();}}}
              className="block min-h-11 w-full rounded-xl border border-orange-200 px-3" />
            <label className="sr-only" htmlFor={id+"-state"}>Filter by state</label>
            <select id={id+"-state"} value={state} onChange={e => setState(e.target.value)}
              className="mt-2 min-h-11 w-full rounded-xl border border-orange-200 bg-white px-3">
              <option value="">Both states</option>
              {RTC_PICKUP_STATES.map(region => <option key={region}>{region}</option>)}
            </select>
          </div>
          <div className="min-h-0 overflow-y-auto overscroll-contain px-3 pb-3" aria-label="Pickup results">
            <p className="sr-only" aria-live="polite">{matches.length} matching pickup points</p>
            {featured.length > 0 && <><h4 className="px-3 pb-1 pt-3 text-xs font-bold uppercase text-stone-600">Major cities and Bhimavaram</h4>
              <ul className="space-y-1">{featured.map(choice)}</ul></>}
            {rest.length > 0 && <><h4 className="px-3 pb-1 pt-3 text-xs font-bold uppercase text-stone-600">
              {featured.length ? "Other towns" : "Matching pickup points"}</h4>
              <ul className="space-y-1">{rest.map(choice)}</ul></>}
            {matches.length === 0 && <p className="p-3 text-sm" role="status">No match. Try a nearby town or clear the state filter.</p>}
          </div>
        </div>
      </dialog>
    </>
  );
}
