import { vi } from "vitest";

export const mockRequest = (overrides = {}) => ({
  body: {},
  params: {},
  query: {},
  cookies: {},
  headers: {},
  header: vi.fn((name) => overrides.headers?.[name]),
  get: vi.fn((name) => overrides.headers?.[name]),
  protocol: "http",
  ...overrides,
});

export const mockResponse = () => {
  const res = {};
  res.status = vi.fn(() => res);
  res.json = vi.fn(() => res);
  res.cookie = vi.fn(() => res);
  res.clearCookie = vi.fn(() => res);
  res.send = vi.fn(() => res);
  return res;
};

/** Lets pending promise chains inside asyncHandler settle. */
const flushPromises = () => new Promise((resolve) => setImmediate(resolve));

/**
 * Runs an asyncHandler-wrapped handler and returns the error passed to next(),
 * or null when the handler resolved successfully.
 */
export const runHandler = async (handler, req, res) => {
  let capturedError = null;
  const next = vi.fn((err) => {
    if (err) {
      capturedError = err;
    }
  });
  await handler(req, res, next);
  await flushPromises();
  return capturedError;
};

/** Asserts the handler rejects and returns the thrown ApiError. */
export const expectError = async (handler, req, res) => {
  const error = await runHandler(handler, req, res);
  if (!error) {
    throw new Error("Expected handler to fail, but it succeeded");
  }
  return error;
};

/** Extracts the ApiResponse passed to res.json for the last call. */
export const lastJson = (res) => res.json.mock.calls.at(-1)[0];
