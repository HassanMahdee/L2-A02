import assert from "node:assert/strict";
import http from "node:http";
import { after, before, describe, it } from "node:test";
import jwt from "jsonwebtoken";
import app from "../dist/app.js";
import { initDb, pool } from "../dist/config/db.js";
import config from "../dist/config/env.js";

const uniqueTag = Date.now();
const org1Email = `test_org1_${uniqueTag}@eventhive.test`;
const org2Email = `test_org2_${uniqueTag}@eventhive.test`;
const attEmail = `test_att_${uniqueTag}@eventhive.test`;

let server;
let baseUrl;
let org1Id;
let org1Token;
let org2Token;
let attToken;
let futureEventId;
let pastEventId;
let freeEventId;
let booking1Id;
let raceBookingId;
let raceBookingToken;

async function request(method, path, { body, token, useBearer = true, rawJson } = {}) {
  const headers = {};
  if (body !== undefined || rawJson !== undefined) {
    headers["Content-Type"] = "application/json";
  }
  if (token) {
    headers.Authorization = useBearer ? `Bearer ${token}` : token;
  }

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: rawJson !== undefined ? rawJson : body !== undefined ? JSON.stringify(body) : undefined,
  });

  const json = await res.json();
  return { status: res.status, json };
}

describe("EventHive API Integration Tests", () => {
  before(async () => {
    await initDb();
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    const address = server.address();
    assert.ok(address && typeof address === "object");
    baseUrl = `http://127.0.0.1:${address.port}`;
  });

  after(async () => {
    try {
      await pool.query(
        `DELETE FROM bookings
         WHERE attendee_id IN (SELECT id FROM users WHERE email LIKE '%@eventhive.test')
            OR event_id IN (
              SELECT id FROM events
              WHERE organizer_id IN (SELECT id FROM users WHERE email LIKE '%@eventhive.test')
            )`,
      );
      await pool.query(
        `DELETE FROM events
         WHERE organizer_id IN (SELECT id FROM users WHERE email LIKE '%@eventhive.test')`,
      );
      await pool.query("DELETE FROM users WHERE email LIKE '%@eventhive.test'");
    } finally {
      if (server) {
        await new Promise((resolve) => server.close(resolve));
      }
      await pool.end();
    }
  });

  it("GET / returns 200 with connected Neon database tables", async () => {
    const res = await request("GET", "/");
    assert.equal(res.status, 200);
    assert.equal(res.json.success, true);
    assert.equal(res.json.data.database, "connected");
    assert.deepEqual(res.json.data.tables, ["bookings", "events", "users"]);
  });

  it("POST /api/v1/auth/signup validates inputs, defaults role to attendee, and blocks duplicates", async () => {
    const bad = await request("POST", "/api/v1/auth/signup", {
      body: { name: " ", email: "bad", password: "123", role: "admin" },
    });
    assert.equal(bad.status, 400);
    assert.equal(bad.json.success, false);
    assert.equal(bad.json.message, "Validation Error");
    assert.ok(Array.isArray(bad.json.errors) && bad.json.errors.length >= 3);

    const org1 = await request("POST", "/api/v1/auth/signup", {
      body: {
        name: "Sarah Connor",
        email: `  ${org1Email.toUpperCase()}  `,
        password: "securePassword123",
        role: "organizer",
      },
    });
    assert.equal(org1.status, 201);
    assert.equal(org1.json.data.email, org1Email);
    assert.equal(org1.json.data.role, "organizer");
    assert.equal("password" in org1.json.data, false);
    org1Id = org1.json.data.id;

    const dup = await request("POST", "/api/v1/auth/signup", {
      body: { name: "Dup", email: org1Email, password: "securePassword123" },
    });
    assert.equal(dup.status, 409);

    const att = await request("POST", "/api/v1/auth/signup", {
      body: { name: "Kyle Reese", email: attEmail, password: "securePassword123" },
    });
    assert.equal(att.status, 201);
    assert.equal(att.json.data.role, "attendee");

    const org2 = await request("POST", "/api/v1/auth/signup", {
      body: {
        name: "John Doe",
        email: org2Email,
        password: "securePassword123",
        role: "organizer",
      },
    });
    assert.equal(org2.status, 201);
  });

  it("POST /api/v1/auth/login returns JWT + user and identical 401 message for bad credentials", async () => {
    const badEmail = await request("POST", "/api/v1/auth/login", {
      body: { email: `missing_${uniqueTag}@eventhive.test`, password: "securePassword123" },
    });
    const badPass = await request("POST", "/api/v1/auth/login", {
      body: { email: org1Email, password: "wrongPassword" },
    });
    assert.equal(badEmail.status, 401);
    assert.equal(badPass.status, 401);
    assert.equal(badEmail.json.message, badPass.json.message);

    const org1Login = await request("POST", "/api/v1/auth/login", {
      body: { email: org1Email, password: "securePassword123" },
    });
    assert.equal(org1Login.status, 200);
    assert.ok(org1Login.json.data.token);
    assert.deepEqual(Object.keys(org1Login.json.data.user).sort(), ["email", "id", "name", "role"]);
    org1Token = org1Login.json.data.token;

    const org2Login = await request("POST", "/api/v1/auth/login", {
      body: { email: org2Email, password: "securePassword123" },
    });
    org2Token = org2Login.json.data.token;

    const attLogin = await request("POST", "/api/v1/auth/login", {
      body: { email: attEmail, password: "securePassword123" },
    });
    attToken = attLogin.json.data.token;
  });

  it("POST /api/v1/events enforces RBAC, dual Authorization headers, bounds, and organizer_id from JWT", async () => {
    assert.equal((await request("POST", "/api/v1/events", { body: {} })).status, 401);
    assert.equal((await request("POST", "/api/v1/events", { token: "bad.jwt.token", body: {} })).status, 401);

    const attendeeCreate = await request("POST", "/api/v1/events", {
      token: attToken,
      body: {
        title: "Blocked Event",
        description: "Desc",
        category: "tech",
        date: "2027-12-10T10:00:00.000Z",
        location: "Dhaka",
        total_seats: 10,
        price: 100,
      },
    });
    assert.equal(attendeeCreate.status, 403);

    const overflowPrice = await request("POST", "/api/v1/events", {
      token: org1Token,
      body: {
        title: "Overflow Event",
        description: "Too pricey",
        category: "tech",
        date: "2027-12-10T10:00:00.000Z",
        location: "Dhaka",
        total_seats: 10,
        price: 100_000_000,
      },
    });
    assert.equal(overflowPrice.status, 400);

    // Raw Authorization: <token> (without Bearer prefix) + spoofed organizer_id
    const createdFuture = await request("POST", "/api/v1/events", {
      token: org1Token,
      useBearer: false,
      body: {
        title: `TypeScript Summit ${uniqueTag}`,
        description: "Enterprise TypeScript deep dive",
        category: "tech",
        date: "2027-12-10T10:00:00.000Z",
        location: "Dhaka Tech Hub",
        total_seats: 10,
        price: 1500,
        organizer_id: 999999,
      },
    });
    assert.equal(createdFuture.status, 201);
    assert.equal(createdFuture.json.data.available_seats, 10);
    assert.equal(createdFuture.json.data.price, "1500.00");
    assert.equal(createdFuture.json.data.organizer_id, org1Id);
    futureEventId = createdFuture.json.data.id;

    const createdFree = await request("POST", "/api/v1/events", {
      token: org1Token,
      body: {
        title: `Free Meetup ${uniqueTag}`,
        description: "Open community event",
        category: "community",
        date: "2027-12-20T10:00:00.000Z",
        location: "Online",
        total_seats: 5,
        price: 0,
      },
    });
    assert.equal(createdFree.status, 201);
    assert.equal(createdFree.json.data.price, "0.00");
    freeEventId = createdFree.json.data.id;

    const createdPast = await request("POST", "/api/v1/events", {
      token: org1Token,
      body: {
        title: `Past Event ${uniqueTag}`,
        description: "Historical event",
        category: "tech",
        date: "2020-01-01T10:00:00.000Z",
        location: "Old Hall",
        total_seats: 10,
        price: 100,
      },
    });
    assert.equal(createdPast.status, 201);
    pastEventId = createdPast.json.data.id;
  });

  it("GET /api/v1/events and GET /api/v1/events/:id handle search, nested organizer, 400, and 404", async () => {
    const searchHit = await request("GET", `/api/v1/events?search=${encodeURIComponent(`summit ${uniqueTag}`)}`);
    assert.equal(searchHit.status, 200);
    assert.equal(searchHit.json.data.length, 1);
    assert.equal(searchHit.json.data[0].id, futureEventId);

    const searchEmpty = await request("GET", `/api/v1/events?search=NoSuchEvent_${uniqueTag}`);
    assert.equal(searchEmpty.status, 200);
    assert.deepEqual(searchEmpty.json.data, []);

    assert.equal((await request("GET", "/api/v1/events/12abc")).status, 400);
    // Overflow INT4 path parameter maps PG 22003 -> 400 instead of 500
    assert.equal((await request("GET", "/api/v1/events/9999999999999")).status, 400);
    assert.equal((await request("GET", "/api/v1/events/99999999")).status, 404);

    const single = await request("GET", `/api/v1/events/${futureEventId}`);
    assert.equal(single.status, 200);
    assert.deepEqual(single.json.data.organizer, {
      id: org1Id,
      name: "Sarah Connor",
      email: org1Email,
    });
  });

  it("POST /api/v1/bookings enforces business rules and locks concurrent seat inventory", async () => {
    const badQty = await request("POST", "/api/v1/bookings", {
      token: attToken,
      body: { event_id: futureEventId, tickets_booked: 0 },
    });
    assert.equal(badQty.status, 400);
    assert.equal(badQty.json.errors[0].field, "tickets_booked");

    assert.equal(
      (await request("POST", "/api/v1/bookings", {
        token: attToken,
        body: { event_id: 99999999, tickets_booked: 1 },
      })).status,
      404,
    );
    assert.equal(
      (await request("POST", "/api/v1/bookings", {
        token: org1Token,
        body: { event_id: futureEventId, tickets_booked: 1 },
      })).status,
      403,
    );
    assert.equal(
      (await request("POST", "/api/v1/bookings", {
        token: attToken,
        body: { event_id: pastEventId, tickets_booked: 1 },
      })).status,
      400,
    );

    const booked = await request("POST", "/api/v1/bookings", {
      token: attToken,
      body: { event_id: futureEventId, tickets_booked: 2 },
    });
    assert.equal(booked.status, 201);
    assert.equal(booked.json.data.total_price, "3000.00");
    assert.equal(booked.json.data.status, "confirmed");
    booking1Id = booked.json.data.id;

    // 8 seats remain: two parallel bookings for 5 seats must yield one 201 and one 400
    const [raceA, raceB] = await Promise.all([
      request("POST", "/api/v1/bookings", {
        token: attToken,
        body: { event_id: futureEventId, tickets_booked: 5 },
      }),
      request("POST", "/api/v1/bookings", {
        token: org2Token,
        body: { event_id: futureEventId, tickets_booked: 5 },
      }),
    ]);
    assert.deepEqual([raceA.status, raceB.status].sort(), [201, 400]);
    raceBookingId = raceA.status === 201 ? raceA.json.data.id : raceB.json.data.id;
    raceBookingToken = raceA.status === 201 ? attToken : org2Token;
  });

  it("PATCH /api/v1/events/:id checks 404/403, adjusts seats, and keeps old booking prices frozen", async () => {
    assert.equal(
      (await request("PATCH", `/api/v1/events/${futureEventId}`, { token: org1Token, body: {} })).status,
      400,
    );
    assert.equal(
      (await request("PATCH", `/api/v1/events/${futureEventId}`, {
        token: org2Token,
        body: { title: "Unauthorized" },
      })).status,
      403,
    );
    assert.equal(
      (await request("PATCH", "/api/v1/events/99999999", {
        token: org1Token,
        body: { title: "Missing" },
      })).status,
      404,
    );
    assert.equal(
      (await request("PATCH", `/api/v1/events/${futureEventId}`, {
        token: org1Token,
        body: { total_seats: 6 }, // 7 confirmed tickets already sold
      })).status,
      400,
    );

    const updated = await request("PATCH", `/api/v1/events/${futureEventId}`, {
      token: org1Token,
      body: { title: `TypeScript Masterclass ${uniqueTag}`, total_seats: 20, price: 2500 },
    });
    assert.equal(updated.status, 200);
    assert.equal(updated.json.data.available_seats, 13);

    const bookings = await request("GET", "/api/v1/bookings", { token: attToken });
    assert.equal(bookings.status, 200);
    const originalBooking = bookings.json.data.find((b) => b.id === booking1Id);
    assert.ok(originalBooking);
    assert.equal(originalBooking.total_price, "3000.00");
    assert.deepEqual(Object.keys(originalBooking.event).sort(), ["date", "id", "location", "title"]);
  });

  it("DELETE /api/v1/events/:id blocks confirmed bookings, cancels restore seats, then cascade deletes", async () => {
    assert.equal(
      (await request("DELETE", `/api/v1/events/${futureEventId}`, { token: org1Token })).status,
      400,
    );
    assert.equal(
      (await request("PATCH", `/api/v1/bookings/${booking1Id}/cancel`, { token: org2Token })).status,
      403,
    );
    assert.equal(
      (await request("PATCH", "/api/v1/bookings/99999999/cancel", { token: attToken })).status,
      404,
    );

    // Book free event, shift date to past directly to verify 400 on past-event cancel
    const freeBook = await request("POST", "/api/v1/bookings", {
      token: attToken,
      body: { event_id: freeEventId, tickets_booked: 1 },
    });
    assert.equal(freeBook.status, 201);
    assert.equal(freeBook.json.data.total_price, "0.00");
    await pool.query("UPDATE events SET date = '2020-01-01T10:00:00.000Z' WHERE id = $1", [freeEventId]);
    assert.equal(
      (await request("PATCH", `/api/v1/bookings/${freeBook.json.data.id}/cancel`, { token: attToken })).status,
      400,
    );

    const cancel1 = await request("PATCH", `/api/v1/bookings/${booking1Id}/cancel`, { token: attToken });
    assert.equal(cancel1.status, 200);
    assert.equal(cancel1.json.data.status, "cancelled");
    assert.equal(
      (await request("PATCH", `/api/v1/bookings/${booking1Id}/cancel`, { token: attToken })).status,
      409,
    );

    const cancel2 = await request("PATCH", `/api/v1/bookings/${raceBookingId}/cancel`, {
      token: raceBookingToken,
      useBearer: false,
    });
    assert.equal(cancel2.status, 200);

    const afterCancelEvent = await request("GET", `/api/v1/events/${futureEventId}`);
    assert.equal(afterCancelEvent.json.data.available_seats, 20);

    const deleted = await request("DELETE", `/api/v1/events/${futureEventId}`, { token: org1Token });
    assert.equal(deleted.status, 200);
    assert.equal(deleted.json.data, null);
    assert.equal((await request("GET", `/api/v1/events/${futureEventId}`)).status, 404);
  });

  it("Handles malformed JSON (400), oversized body (413), expired JWT (401), and unknown routes (404)", async () => {
    const badJson = await request("POST", "/api/v1/auth/login", { rawJson: "{ bad" });
    assert.equal(badJson.status, 400);

    const hugePayload = await request("POST", "/api/v1/auth/login", {
      body: { email: "a@b.com", password: "x".repeat(120_000) },
    });
    assert.equal(hugePayload.status, 413);

    const expiredToken = jwt.sign({ id: org1Id, role: "organizer" }, config.jwtSecret, {
      expiresIn: -10,
    });
    const expiredRes = await request("GET", "/api/v1/bookings", { token: expiredToken });
    assert.equal(expiredRes.status, 401);

    const notFound = await request("GET", "/api/v1/unknown-endpoint");
    assert.equal(notFound.status, 404);
  });
});
