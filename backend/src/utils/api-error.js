class ApiError extends Error {
  constructor(
    statusCode,
    message = "Something went wrong",
    errors = [],
    stack = "",
    options = {},
  ) {
    super(message);
    this.statusCode = statusCode;
    this.data = null;
    this.message = message;
    this.success = false; // statusCode > 400
    this.errors = errors;

    // keep the underlying failure reachable for logging instead of discarding it
    if (options.cause !== undefined) {
      this.cause = options.cause;
    }

    if (stack) {
      this.stack = stack;
    } else {
      Error.captureStackTrace(this, this.constructor); // generates a stack trace automatically
    }
  }
}

export { ApiError };
