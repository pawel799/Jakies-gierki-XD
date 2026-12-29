import assert from "node:assert/strict";
import { test } from "node:test";
import { kluczLimitu } from "../src/worker/limit.ts";

test("limit pokoi liczy całe /64 jako jedno łącze", () => {
  assert.equal(kluczLimitu("83.1.2.3"), "83.1.2.3");
  assert.equal(kluczLimitu("::ffff:83.1.2.3"), "::ffff:83.1.2.3");
  assert.equal(kluczLimitu("2a02:a31a:0001:0:aaaa:bbbb:cccc:dddd"), "2a02:a31a:1:0::/64");
  assert.equal(kluczLimitu("2A02:A31A:1::5"), "2a02:a31a:1:0::/64");
  assert.notEqual(kluczLimitu("2a02:a31a:1:1::5"), kluczLimitu("2a02:a31a:1:2::5"));
  assert.equal(kluczLimitu(null), "nieznany");
});
