import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import multer from "multer";

const app = express();

// basic configurations
app.use(express.json({ limit: "16kb" }));
app.use(express.urlencoded({ extended: true, limit: "16kb" }));
app.use(express.static("public"));
app.use(cookieParser());
// cors configurations
const allowedOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(",")
      .map((origin) => origin.trim())
      .filter(Boolean)
  : ["http://localhost:5173"];

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  }),
);

// import the routes

import healthCheckRouter from "./routes/healthcheck.routes.js";
import authRouter from "./routes/auth.routes.js";
import projectRouter from "./routes/project.routes.js";
import taskRouter from "./routes/task.routes.js";
import noteRouter from "./routes/note.routes.js";
import { cookie } from "express-validator";

import { ApiError } from "./utils/api-error.js";

app.use("/api/v1/healthcheck", healthCheckRouter);
app.use("/api/v1/auth", authRouter);
app.use("/api/v1/projects", projectRouter);
app.use("/api/v1/tasks", taskRouter);
app.use("/api/v1/notes", noteRouter);

app.get("/", (req, res) => {
  res.send("Welcome to home page");
});

// Unknown routes must not fall through to the SPA/host with a bare 404
app.use("/api", (req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.originalUrl} not found`,
    errors: [],
  });
});

// Global Error Handler
app.use((err, req, res, next) => {
  const logError = (error) => {
    console.error(
      `[${req.method} ${req.originalUrl}] ${error?.name}: ${error?.message}`,
      error?.stack,
    );
    if (error?.cause) {
      console.error("Caused by:", error.cause);
    }
  };

  if (err instanceof ApiError) {
    // 5xx responses always indicate a bug or an unavailable dependency
    if ((err.statusCode || 500) >= 500) {
      logError(err);
    }
    return res.status(err.statusCode || 500).json({
      success: false,
      message: err.message,
      errors: err.errors,
      stack: process.env.NODE_ENV === "development" ? err.stack : undefined,
    });
  }

  // Handle mongoose duplicate key error specifically
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || "field";
    return res.status(409).json({
      success: false,
      message: `${field.charAt(0).toUpperCase() + field.slice(1)} already exists`,
      errors: [],
    });
  }

  // Mongoose schema validation failures are client errors, not 500s
  if (err.name === "ValidationError") {
    return res.status(400).json({
      success: false,
      message: "Received data is not valid",
      errors: Object.values(err.errors || {}).map((error) => ({
        [error.path]: error.message,
      })),
    });
  }

  // A malformed ObjectId in the URL is a client error
  if (err.name === "CastError") {
    return res.status(400).json({
      success: false,
      message: `Invalid value for ${err.path}`,
      errors: [],
    });
  }

  // Multer rejections (oversized files, unexpected fields) reached the client as 500s
  if (err instanceof multer.MulterError) {
    return res.status(err.code === "LIMIT_FILE_SIZE" ? 413 : 400).json({
      success: false,
      message:
        err.code === "LIMIT_FILE_SIZE"
          ? "File is too large. Maximum allowed size is 10MB"
          : `File upload failed: ${err.message}`,
      errors: [],
    });
  }

  // Malformed JSON bodies rejected by express.json()
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({
      success: false,
      message: "Request body is not valid JSON",
      errors: [],
    });
  }

  logError(err);
  return res.status(500).json({
    success: false,
    message: "Internal Server Error",
    // never leak internal failure details outside development
    error: process.env.NODE_ENV === "development" ? err.message : undefined,
  });
});

export default app;
