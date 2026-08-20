import { describe, expect, it } from "vitest";
import bcrypt from "bcrypt";
import crypto from "crypto";
import jwt from "jsonwebtoken";
import { User } from "../../../src/models/user.models.js";

const buildUser = (overrides = {}) =>
  new User({
    username: "anoop",
    email: "anoop@example.com",
    password: "secret123",
    ...overrides,
  });

/** Runs the schema's pre('save') hooks against a document without touching the database. */
const runPreSaveHooks = async (doc) => {
  for (const hook of User.schema.s.hooks._pres.get("save")) {
    await hook.fn.call(doc);
  }
};

describe("User schema", () => {
  it("lowercases and trims the username and email", () => {
    const user = buildUser({ username: "  Anoop  ", email: " A@B.COM " });

    expect(user.username).toBe("anoop");
    expect(user.email).toBe("a@b.com");
  });

  it("defaults avatar, verification flag and timestamps fields", () => {
    const user = buildUser();

    expect(user.avatar.url).toBe("https://placehold.co/200x200");
    expect(user.avatar.localPath).toBe("");
    expect(user.isEmailVerified).toBe(false);
  });

  it("requires username, email and password", () => {
    const error = new User({}).validateSync();

    expect(error.errors.username).toBeDefined();
    expect(error.errors.email).toBeDefined();
    expect(error.errors.password.message).toBe("Password is required");
  });
});

describe("User password hashing", () => {
  it("hashes the password before saving", async () => {
    const user = buildUser();

    await runPreSaveHooks(user);

    expect(user.password).not.toBe("secret123");
    expect(await bcrypt.compare("secret123", user.password)).toBe(true);
  });

  it("does not rehash when the password was not modified", async () => {
    const user = buildUser();
    await runPreSaveHooks(user);
    const hashed = user.password;

    user.unmarkModified("password");
    await runPreSaveHooks(user);

    expect(user.password).toBe(hashed);
  });

  it("isPasswordCorrect compares against the stored hash", async () => {
    const user = buildUser();
    await runPreSaveHooks(user);

    expect(await user.isPasswordCorrect("secret123")).toBe(true);
    expect(await user.isPasswordCorrect("wrong")).toBe(false);
  });
});

describe("User token helpers", () => {
  it("signs an access token containing id, email and username", () => {
    const user = buildUser();

    const decoded = jwt.verify(
      user.generateAccessToken(),
      process.env.ACCESS_TOKEN_SECRET,
    );

    expect(decoded._id).toBe(user._id.toString());
    expect(decoded.email).toBe("anoop@example.com");
    expect(decoded.username).toBe("anoop");
    expect(decoded.exp).toBeGreaterThan(decoded.iat);
  });

  it("signs a refresh token containing only the id", () => {
    const user = buildUser();

    const decoded = jwt.verify(
      user.generateRefreshToken(),
      process.env.REFRESH_TOKEN_SECRET,
    );

    expect(decoded._id).toBe(user._id.toString());
    expect(decoded.email).toBeUndefined();
  });

  it("access and refresh tokens are signed with different secrets", () => {
    const user = buildUser();

    expect(() =>
      jwt.verify(user.generateAccessToken(), process.env.REFRESH_TOKEN_SECRET),
    ).toThrow();
  });

  it("generates a temporary token whose hash matches sha256 of the plain token", () => {
    const user = buildUser();
    const before = Date.now();

    const { unHashedToken, hashedToken, tokenExpiry } =
      user.generateTemporaryToken();

    expect(unHashedToken).toMatch(/^[0-9a-f]{40}$/);
    expect(hashedToken).toBe(
      crypto.createHash("sha256").update(unHashedToken).digest("hex"),
    );
    expect(tokenExpiry).toBeGreaterThanOrEqual(before + 20 * 60 * 1000);
    expect(tokenExpiry).toBeLessThanOrEqual(Date.now() + 20 * 60 * 1000);
  });

  it("generates a different temporary token on each call", () => {
    const user = buildUser();

    expect(user.generateTemporaryToken().unHashedToken).not.toBe(
      user.generateTemporaryToken().unHashedToken,
    );
  });
});
