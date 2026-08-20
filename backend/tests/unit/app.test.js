import { afterEach, describe, expect, it, vi } from "vitest";
import request from "supertest";
import app from "../../src/app.js";

const originalNodeEnv = process.env.NODE_ENV;

afterEach(() => {
  process.env.NODE_ENV = originalNodeEnv;
  vi.restoreAllMocks();
});

describe("app wiring", () => {
  it("serves the home page", async () => {
    const response = await request(app).get("/");

    expect(response.status).toBe(200);
    expect(response.text).toBe("Welcome to home page");
  });

  it("mounts the healthcheck route under /api/v1", async () => {
    const response = await request(app).get("/api/v1/healthcheck");

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      success: true,
      data: { message: "Server is running" },
    });
  });

  it("rejects unauthenticated access to a protected route", async () => {
    const response = await request(app).get("/api/v1/projects");

    expect(response.status).toBe(401);
    expect(response.body).toMatchObject({
      success: false,
      message: "Unauthorized request",
    });
  });

  it("returns validation errors as a 422 with the offending fields", async () => {
    const response = await request(app)
      .post("/api/v1/auth/register")
      .send({ email: "not-an-email", username: "AB", password: "" });

    expect(response.status).toBe(422);
    expect(response.body.message).toBe("Recieved data is not valid");
    expect(response.body.errors.length).toBeGreaterThan(0);
  });
});

describe("global error handler", () => {
  // the global handler is the last layer registered on the real app; mount it on a
  // throwaway app so arbitrary errors can be pushed through it
  const errorHandler = (app.router ?? app._router).stack.at(-1).handle;

  const buildErrorApp = async (error) => {
    const express = (await import("express")).default;
    const testApp = express();
    testApp.get("/boom", (req, res, next) => next(error));
    testApp.use(errorHandler);
    return testApp;
  };

  it("maps a mongo duplicate key error to a 409", async () => {
    const duplicate = Object.assign(new Error("dup"), {
      code: 11000,
      keyValue: { email: "anoop@example.com" },
    });

    const response = await request(await buildErrorApp(duplicate)).get("/boom");

    expect(response.status).toBe(409);
    expect(response.body.message).toBe("Email already exists");
  });

  it("maps an unknown error to a 500 without leaking the stack", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});

    const response = await request(
      await buildErrorApp(new Error("kaboom")),
    ).get("/boom");

    expect(response.status).toBe(500);
    expect(response.body).toMatchObject({
      success: false,
      message: "Internal Server Error",
      error: "kaboom",
    });
    expect(response.body.stack).toBeUndefined();
  });
});
