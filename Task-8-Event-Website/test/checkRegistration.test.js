import { test } from "node:test";
import assert from "node:assert/strict";
import { checkRegistration } from "../lib/checkRegistration.js";

const EVENT_ID = "123e4567-e89b-12d3-a456-426614174000";

test("accepts a valid registration and normalises it", () => {
  const r = checkRegistration({
    name: "  Clinton Likuka ",
    email: "  Clinton@Example.COM ",
    phone: "+237 600 000 000",
    eventId: EVENT_ID,
  });
  assert.equal(r.ok, true);
  assert.deepEqual(r.errors, {});
  assert.equal(r.value.name, "Clinton Likuka");
  assert.equal(r.value.email, "clinton@example.com");
  assert.equal(r.value.eventId, EVENT_ID);
});

test("phone and eventId are optional", () => {
  const r = checkRegistration({ name: "Ada Lovelace", email: "ada@example.com" });
  assert.equal(r.ok, true);
  assert.equal(r.value.phone, null);
  assert.equal(r.value.eventId, null);
});

test("rejects missing/short/long names", () => {
  assert.equal(checkRegistration({ email: "a@b.co" }).ok, false);
  assert.equal(checkRegistration({ name: "A", email: "a@b.co" }).errors.name !== undefined, true);
  assert.equal(
    checkRegistration({ name: "x".repeat(81), email: "a@b.co" }).ok,
    false,
  );
});

test("rejects malformed emails", () => {
  for (const email of ["", "plain", "a@b", "a b@c.com", "@c.com", "a@.com"]) {
    const r = checkRegistration({ name: "Ada Lovelace", email });
    assert.equal(r.ok, false, `email ${JSON.stringify(email)} should fail`);
    assert.ok(r.errors.email);
  }
});

test("rejects a bad phone but accepts an empty one", () => {
  assert.equal(
    checkRegistration({ name: "Ada Lovelace", email: "a@b.co", phone: "call me!" }).ok,
    false,
  );
  assert.equal(
    checkRegistration({ name: "Ada Lovelace", email: "a@b.co", phone: "  " }).ok,
    true,
  );
});

test("rejects a non-UUID eventId (tampered form field)", () => {
  const r = checkRegistration({
    name: "Ada Lovelace",
    email: "a@b.co",
    eventId: "1; DROP TABLE registrations",
  });
  assert.equal(r.ok, false);
  assert.ok(r.errors.eventId);
});

test("reports all errors together, survives junk input", () => {
  const r = checkRegistration({ name: 42, email: null, phone: {}, eventId: 7 });
  assert.equal(r.ok, false);
  assert.ok(r.errors.name && r.errors.email && r.errors.eventId);
  assert.equal(checkRegistration().ok, false);
  assert.equal(checkRegistration(null ?? {}).ok, false);
});
