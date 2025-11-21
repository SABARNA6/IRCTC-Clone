import dotenv from "dotenv";
dotenv.config();

import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes } from "./routes";
import { testDatabaseConnection } from "./utils/dbTest";
import { populateSampleData } from "./utils/populateSampleData";
import { setupVite, serveStatic, log } from "./vite";
import { WaitlistProcessorService } from "./services/waitlistProcessorService";

const PORT = Number(process.env.PORT) || 3000;

export async function testDbConnection() {
  // ...implementation...
}

async function start() {
  const app = express();
  app.use(express.json());
  app.use(express.urlencoded({ extended: false }));

  // Try DB connection but don't stop server if it fails
  let dbAvailable = false;
  try {
    await testDatabaseConnection();
    dbAvailable = true;
    console.log("✅ Database connection established.");
  } catch (err) {
    console.warn(
      "⚠️ Database connection failed — starting server without DB. Fallback data will be used.",
      err instanceof Error ? err.message : err
    );
  }

  // Make DB availability visible to routes/controllers
  app.locals.dbAvailable = dbAvailable;

  app.use((req, res, next) => {
    const start = Date.now();
    const path = req.path;
    let capturedJsonResponse: Record<string, any> | undefined = undefined;

    const originalResJson = res.json;
    res.json = function (bodyJson, ...args) {
      capturedJsonResponse = bodyJson;
      return originalResJson.apply(res, [bodyJson, ...args]);
    };

    res.on("finish", () => {
      const duration = Date.now() - start;
      if (path.startsWith("/api")) {
        let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
        if (capturedJsonResponse) {
          logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
        }

        if (logLine.length > 80) {
          logLine = logLine.slice(0, 79) + "…";
        }

        log(logLine);
      }
    });

    next();
  });

  // Register routes (routes should read app.locals.dbAvailable and return fallback if false)
  const server = await registerRoutes(app);

  // Populate sample data only when DB is available and in development
  if (process.env.NODE_ENV === "development" && dbAvailable) {
    try {
      await populateSampleData();
    } catch (err) {
      console.warn(
        "⚠️ Sample data population failed:",
        err instanceof Error ? err.message : err
      );
    }
  }

  // Start waitlist processor service if database is available
  if (dbAvailable) {
    try {
      WaitlistProcessorService.start();
      console.log("🔄 Waitlist processor service initialized");
    } catch (err) {
      console.warn(
        "⚠️ Waitlist processor startup failed:",
        err instanceof Error ? err.message : err
      );
    }
  }

  // importantly only setup vite in development and after
  // setting up all the other routes so the catch-all route
  // doesn't interfere with the other routes
  if (app.get("env") === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  // ALWAYS serve the app on the port specified in the environment variable PORT
  // Other ports are firewalled. Default to 5000 if not specified.
  // this serves both the API and the client.
  // It is the only port that is not firewalled.
  const port = parseInt(process.env.PORT || "5000", 10);
  const host = process.env.NODE_ENV === "production" ? "0.0.0.0" : "localhost";
  server.listen(port, host, () => {
    log(`serving on http://${host}:${port}`);
  });

  // Graceful shutdown handlers
  const shutdown = () => {
    console.log("🛑 Shutting down server...");
    WaitlistProcessorService.stop();
    server.close(() => {
      console.log("✅ Server shutdown complete");
      process.exit(0);
    });
  };

  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

start().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
