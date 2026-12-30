import assert from "node:assert/strict";
import { test } from "node:test";
import { odliczanie } from "../src/tv/sylwester.ts";

const o = (d: string) => odliczanie(Date.parse(d));

test("odliczanie do polskiej północy", () => {
  assert.equal(o("2026-12-31T00:06:40+01:00"), "Do 2027: 23:53:20");
  assert.equal(o("2026-12-30T23:00:00+01:00"), "Do 2027: 1 d 01:00:00");
  assert.equal(o("2026-12-31T00:00:00+01:00"), "Do 2027: 1 d 00:00:00");
  assert.equal(o("2026-12-31T23:59:59.900+01:00"), "Do 2027: 00:00:01");
});

test("życzenia przez cały 1 stycznia, potem znowu odliczanie", () => {
  assert.equal(o("2027-01-01T00:00:00+01:00"), "Szczęśliwego 2027! 🎆");
  assert.equal(o("2027-01-01T23:59:59+01:00"), "Szczęśliwego 2027! 🎆");
  assert.equal(o("2027-01-02T00:00:00+01:00"), "Do 2028: 364 d 00:00:00");
});
