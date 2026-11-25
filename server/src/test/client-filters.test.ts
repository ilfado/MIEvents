import { test } from "node:test";
import assert from "node:assert/strict";
import { applyClientFilters, eventToIcs, geoEvents, pruneExpiredSaved, savedView, withSaved } from "@mievents/shared";
import type { MiEvent } from "@mievents/shared";

function ev(id: string, over: Partial<MiEvent> = {}): MiEvent {
  return {
    id,
    title: id,
    description: null,
    category: "altro",
    type: null,
    start: "2026-11-05",
    end: null,
    timeStart: null,
    timeEnd: null,
    venue: "V",
    address: "A",
    city: "MILANO",
    province: "MI",
    cap: null,
    organizer: null,
    website: null,
    programUrl: null,
    source: "t",
    sourceUrl: "https://x/" + id,
    lat: 45.4,
    lon: 9.1,
    saved: false,
    fetchedAt: "2026-11-03T00:00:00Z",
    priceMin: null,
    priceMax: null,
    priceBand: null,
    big: false,
    ...over,
  };
}

const items = [
  ev("a", { title: "Sagra della birra", category: "sagra", city: "SENAGO", priceBand: "gratis", start: "2026-11-05", saved: true }),
  ev("b", { title: "Concerto punk", category: "concerto", city: "MILANO", priceBand: "fino10", start: "2026-11-06", description: "ingresso 8 euro" }),
  ev("c", { title: "Mostra", category: "mostra", city: "MILANO", priceBand: "fino20", start: "2026-11-20", lat: null, lon: null }),
];

test("applyClientFilters: q multi-parola su title/venue/city/desc, accenti ignorati", () => {
  assert.deepEqual(applyClientFilters(items, { q: "birra sagra", city: "", category: "", priceBand: "", from: "", to: "" }).map((e) => e.id), ["a"]);
  assert.deepEqual(applyClientFilters(items, { q: "8 euro", city: "", category: "", priceBand: "", from: "", to: "" }).map((e) => e.id), ["b"]);
});

test("applyClientFilters: city/category/priceBand/from-to/saved", () => {
  const f = { q: "", city: "", category: "" as const, priceBand: "" as const, from: "", to: "" };
  assert.deepEqual(applyClientFilters(items, { ...f, city: "MILANO" }).map((e) => e.id), ["b", "c"]);
  assert.deepEqual(applyClientFilters(items, { ...f, category: "concerto" }).map((e) => e.id), ["b"]);
  assert.deepEqual(applyClientFilters(items, { ...f, priceBand: "gratis" }).map((e) => e.id), ["a"]);
  assert.deepEqual(applyClientFilters(items, { ...f, from: "2026-11-06" }).map((e) => e.id), ["b", "c"]);
  assert.deepEqual(applyClientFilters(items, { ...f, to: "2026-11-06" }).map((e) => e.id), ["a", "b"]);
  assert.deepEqual(applyClientFilters(items, { ...f, category: "saved" }).map((e) => e.id), ["a"]);
});

test("geoEvents: solo con coordinate", () => {
  assert.deepEqual(geoEvents(items).map((e) => e.id), ["a", "b"]);
});

test("applyClientFilters: priceBand ad insiemi (fino10 include gratis, fino20 include gratis+fino10+fino20)", () => {
  const f = { q: "", city: "", category: "" as const, from: "", to: "" };
  assert.deepEqual(applyClientFilters(items, { ...f, priceBand: "gratis" }).map((e) => e.id), ["a"]);
  assert.deepEqual(applyClientFilters(items, { ...f, priceBand: "fino10" }).map((e) => e.id).sort(), ["a", "b"]);
  assert.deepEqual(applyClientFilters(items, { ...f, priceBand: "fino20" }).map((e) => e.id).sort(), ["a", "b", "c"]);
  assert.deepEqual(applyClientFilters(items, { ...f, priceBand: "cari" }).map((e) => e.id), []);
});

test("withSaved: applica i salvati da localStorage agli eventi", () => {
  const out = withSaved(items, new Set(["b"]));
  assert.deepEqual(out.map((e) => e.saved), [false, true, false]);
  const f = { q: "", city: "", category: "saved" as const, priceBand: "" as const, from: "", to: "" };
  assert.deepEqual(applyClientFilters(out, f).map((e) => e.id), ["b"]);
});

test("savedView: solo salvati odierni/futuri, ordinati per data", () => {
  const items2 = [
    ev("s1", { start: "2026-11-10" }),
    ev("s2", { start: "2026-11-05" }),
    ev("s3", { start: "2026-11-01", end: "2026-11-02" }),
    ev("s4", { start: "2026-11-20" }),
  ];
  const ids = new Set(["s1", "s2", "s3", "s4"]);
  const out = savedView(items2, ids, "2026-11-03");
  assert.deepEqual(out.map((e) => e.id), ["s2", "s1", "s4"]);
});

test("pruneExpiredSaved: rimuove i salvati con evento passato", () => {
  const items2 = [ev("p1", { start: "2026-10-01" }), ev("f1", { start: "2026-11-10" })];
  const next = pruneExpiredSaved(new Set(["p1", "f1", "gone"]), items2, "2026-11-03");
  assert.deepEqual([...next], ["f1"]);
});

test("eventToIcs: VEVENT valido con DTSTART/SUMMARY/LOCATION/UID", () => {
  const ics = eventToIcs(ev("x1", { title: "Concerto, gratis", venue: "Alcatraz", address: "Via Valtellina 25", city: "MILANO", start: "2026-11-10", timeStart: "21:00" }), "2026-11-03T10:00:00Z");
  assert.ok(ics.includes("BEGIN:VEVENT"));
  assert.ok(ics.includes("DTSTART:20261110T210000"));
  assert.ok(ics.includes("SUMMARY:Concerto" + String.fromCharCode(92) + ", gratis"));
  assert.ok(ics.includes("LOCATION:Alcatraz" + String.fromCharCode(92) + ", Via Valtellina 25" + String.fromCharCode(92) + ", MILANO"));
  assert.ok(ics.includes("UID:x1@mievents"));
  assert.ok(ics.includes("END:VCALENDAR"));
});
