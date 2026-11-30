import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import ts from "typescript";

// Execute the actual route with an isolated D1 substitute. This suite never
// opens the local database, sends notifications, or starts a preview server.
const require = createRequire(import.meta.url);
const source = readFileSync(
  new URL("../app/api/enquiries/route.ts", import.meta.url),
  "utf8",
);
const routeCode = ts.transpileModule(source, {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2022,
  },
}).outputText;
const origin = "http://127.0.0.1:3000";

function createHarness({ racePayload } = {}) {
  const rows = new Map();
  let calls = 0;
  let rateCount = 0;
  let injectedRace = false;
  const db = {
    prepare(sql) {
      calls += 1;
      let args;
      return {
        bind(...values) {
          args = values;
          return this;
        },
        async first() {
          if (sql === "SELECT id, payload FROM enquiries WHERE id = ?") {
            return rows.get(args[0]) ?? null;
          }
          if (sql.startsWith("INSERT INTO enquiry_rate_limits")) {
            return { count: ++rateCount };
          }
          throw new Error(`Unimplemented test query: ${sql}`);
        },
        async run() {
          if (sql.startsWith("INSERT OR IGNORE INTO enquiries")) {
            const row = {
              id: args[0],
              payload: args[6],
              fingerprint: args[7],
            };
            if (racePayload && !injectedRace) {
              injectedRace = true;
              rows.set(row.id, {
                ...row,
                payload: JSON.stringify(racePayload(JSON.parse(row.payload))),
              });
            }
            if (
              rows.has(row.id) ||
              [...rows.values()].some(
                (saved) => saved.fingerprint === row.fingerprint,
              )
            ) {
              return { meta: { changes: 0 } };
            }
            rows.set(row.id, row);
            return { meta: { changes: 1 } };
          }
          if (sql.startsWith("DELETE FROM enquiry_rate_limits")) {
            return { meta: { changes: 0 } };
          }
          throw new Error(`Unimplemented test query: ${sql}`);
        },
      };
    },
  };
  const mod = { exports: {} };
  const load = (name) => {
    if (name === "../../enquiry-db") {
      return {
        getEnquiryDb: () => db,
        getNotificationConfig: () => ({}),
      };
    }
    return require(name);
  };
  new Function("require", "module", "exports", routeCode)(
    load,
    mod,
    mod.exports,
  );
  return {
    rows,
    get calls() {
      return calls;
    },
    get rateCount() {
      return rateCount;
    },
    post(data, options = {}) {
      return mod.exports.POST(
        new Request(`${origin}/api/enquiries`, {
          method: "POST",
          headers: {
            Origin: origin,
            "Content-Type": "application/json",
            ...options.headers,
          },
          body: options.body ?? JSON.stringify(data),
        }),
      );
    },
  };
}

function enquiry(overrides = {}) {
  return {
    kind: "student",
    name: "Enquiry regression example",
    phone: "+91 (638) 590-9630",
    email: "regression@example.invalid",
    program: "python",
    message: "Synthetic test data; never stored outside this test process.",
    consent: "yes",
    idempotencyKey: crypto.randomUUID(),
    startedAt: Date.now() - 10000,
    ...overrides,
  };
}

test("saves once and accepts an unchanged retry without charging the rate limit again", async () => {
  const h = createHarness();
  const data = enquiry();
  assert.equal((await h.post(data)).status, 201);
  const retry = await h.post(data);
  assert.equal(retry.status, 200);
  assert.deepEqual(await retry.json(), { saved: true });
  assert.equal(h.rows.size, 1);
  assert.equal(h.rateCount, 1);
});

test("rejects a changed payload under a saved ID and preserves the original enquiry", async () => {
  const h = createHarness();
  const data = enquiry();
  await h.post(data);
  const retry = await h.post({ ...data, program: "ai-ml", message: "Revised" });
  assert.equal(retry.status, 409);
  assert.match((await retry.json()).error, /different details/);
  assert.equal(JSON.parse(h.rows.get(data.idempotencyKey).payload).program, "python");
  assert.equal(h.rows.size, 1);
  assert.equal(h.rateCount, 1);
});

test("compares normalized values so whitespace-only retries remain idempotent", async () => {
  const h = createHarness();
  const data = enquiry();
  await h.post(data);
  const retry = await h.post({ ...data, name: `  ${data.name}  `, website: "" });
  assert.equal(retry.status, 200);
  assert.equal(h.rows.size, 1);
});

test("rejects different details if a concurrent request claims the ID after the initial lookup", async () => {
  const h = createHarness({
    racePayload: (payload) => ({ ...payload, program: "data-analytics" }),
  });
  const data = enquiry();
  const response = await h.post(data);
  assert.equal(response.status, 409);
  assert.equal(
    JSON.parse(h.rows.get(data.idempotencyKey).payload).program,
    "data-analytics",
  );
  assert.equal(h.rows.size, 1);
});

test("accepts a concurrent identical request without inserting a duplicate", async () => {
  const h = createHarness({ racePayload: (payload) => payload });
  const response = await h.post(enquiry());
  assert.ok(response.ok);
  assert.deepEqual(await response.json(), { saved: true });
  assert.equal(h.rows.size, 1);
});

test("retains content-fingerprint deduplication across different request IDs", async () => {
  const h = createHarness();
  const data = enquiry();
  await h.post(data);
  const response = await h.post({ ...data, idempotencyKey: crypto.randomUUID() });
  assert.ok(response.ok);
  assert.deepEqual(await response.json(), { saved: true });
  assert.equal(h.rows.size, 1);
});

for (const [name, data, options, status] of [
  ["foreign origin", {}, { headers: { Origin: "https://example.invalid" } }, 403],
  ["wrong content type", {}, { headers: { "Content-Type": "text/plain" } }, 415],
  ["oversized payload", {}, { body: "x".repeat(16001) }, 413],
  ["malformed JSON", {}, { body: "{" }, 400],
  ["missing consent", { consent: "no" }, {}, 400],
  ["incomplete institution details", { kind: "college" }, {}, 400],
  ["honeypot input", { website: "https://example.invalid" }, {}, 400],
  ["future start time", { startedAt: Date.now() + 3600000 }, {}, 429],
]) {
  test(`rejects ${name} before accessing D1`, async () => {
    const h = createHarness();
    assert.equal((await h.post(enquiry(data), options)).status, status);
    assert.equal(h.calls, 0);
    assert.equal(h.rows.size, 0);
  });
}
