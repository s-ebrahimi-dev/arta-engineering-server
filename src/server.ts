import "dotenv/config";

import app from "./app.js";

import { prisma } from "./config/database.js";

import { createEmailWorkerRuntime } from "./features/contact-inquiries/email/email-worker.factory.js";

import type { EmailWorkerRuntime } from "./features/contact-inquiries/email/email-worker.factory.js";

const PORT = Number(process.env.PORT) || 4000;

let emailWorkerRuntime: EmailWorkerRuntime | null = null;

let isShuttingDown = false;

// Start Express Server
const server = app.listen(PORT, () => {
  console.log(`Server is running at http://localhost:${PORT}`);
});

// Initialize Email Worker
const emailWorkerInitialization = (async (): Promise<void> => {
  try {
    const runtime = await createEmailWorkerRuntime();

    // Do not start the worker during shutdown.
    if (isShuttingDown) {
      runtime?.provider.close?.();
      return;
    }

    emailWorkerRuntime = runtime;

    if (runtime) {
      runtime.worker.start();
      runtime.quoteRequestWorker.start();
    } else {
      console.log("Email Workers are disabled.");
    }
  } catch {
    // Keep the API available if email initialization fails.
    console.error(
      "Email Worker initialization failed. API remains available. Pending emails stay in Outbox.",
    );
  }
})();

// Graceful Shutdown
let shutdownPromise: Promise<void> | null = null;

function shutdown(signal: string): Promise<void> {
  if (shutdownPromise) {
    return shutdownPromise;
  }

  isShuttingDown = true;

  shutdownPromise = (async () => {
    console.log(`\n${signal} received. Shutting down...`);

    try {
      // Stop accepting new HTTP requests.
      await new Promise<void>((resolve, reject) => {
        server.close((error) => {
          if (error) {
            reject(error);
            return;
          }

          resolve();
        });
      });

      console.log("HTTP server stopped.");

      // Wait for Email Worker initialization.
      await emailWorkerInitialization;

      // Stop Email Worker.
      if (emailWorkerRuntime) {
        // Stop both workers before closing the shared Email Provider.
        await Promise.all([
          emailWorkerRuntime.worker.stop(),
          emailWorkerRuntime.quoteRequestWorker.stop(),
        ]);

        emailWorkerRuntime.provider.close?.();

        console.log("Email Provider closed.");
      }
    } catch (error) {
      console.error("Error during server shutdown:", error);

      process.exitCode = 1;
    } finally {
      // Disconnect PostgreSQL.
      await prisma.$disconnect();

      console.log("Database connection closed.");
      console.log("Application shutdown completed.");
    }
  })();

  return shutdownPromise;
}

// Handle Process Signals
process.once("SIGINT", () => {
  void shutdown("SIGINT");
});

process.once("SIGTERM", () => {
  void shutdown("SIGTERM");
});
