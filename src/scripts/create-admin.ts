import "dotenv/config";

import { createInterface } from "node:readline/promises";

import { prisma } from "../config/database.js";
import { hashPassword } from "../features/admin-auth/password.service.js";

// Read password without displaying characters in the terminal.
function readHiddenInput(prompt: string): Promise<string> {
  if (!process.stdin.isTTY || !process.stdout.isTTY) {
    return Promise.reject(new Error("An interactive terminal is required."));
  }

  return new Promise((resolve, reject) => {
    let value = "";

    const cleanup = () => {
      process.stdin.off("data", onData);
      process.stdin.setRawMode(false);
      process.stdin.pause();
      process.stdout.write("\n");
    };

    const onData = (chunk: string) => {
      for (const character of chunk) {
        if (character === "\u0003") {
          cleanup();
          reject(new Error("INPUT_CANCELLED"));
          return;
        }

        if (character === "\r" || character === "\n") {
          cleanup();
          resolve(value);
          return;
        }

        if (character === "\u007f" || character === "\b") {
          value = Array.from(value).slice(0, -1).join("");
          continue;
        }

        if (character >= " ") {
          value += character;
        }
      }
    };

    process.stdout.write(prompt);
    process.stdin.setEncoding("utf8");
    process.stdin.setRawMode(true);
    process.stdin.resume();
    process.stdin.on("data", onData);
  });
}

async function main(): Promise<void> {
  const readline = createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  let email: string;

  try {
    email = (await readline.question("Admin email: ")).trim().toLowerCase();
  } finally {
    readline.close();
  }

  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("INVALID_ADMIN_EMAIL");
  }

  const existingAdmin = await prisma.adminUser.findUnique({
    where: { email },
    select: { id: true },
  });

  if (existingAdmin) {
    throw new Error(
      "ADMIN_ALREADY_EXISTS. This script does not reset passwords.",
    );
  }

  const password = await readHiddenInput("Admin password (hidden): ");

  const passwordConfirmation = await readHiddenInput(
    "Confirm password (hidden): ",
  );

  if (password !== passwordConfirmation) {
    throw new Error("PASSWORDS_DO_NOT_MATCH");
  }

  const passwordHash = await hashPassword(password);

  const admin = await prisma.adminUser.create({
    data: {
      email,
      passwordHash,
    },
    select: {
      id: true,
      email: true,
      createdAt: true,
    },
  });

  console.log("\nAdmin account created successfully.");
  console.log({
    id: admin.id,
    email: admin.email,
    createdAt: admin.createdAt,
  });
}

main()
  .catch((error: unknown) => {
    console.error(
      "Admin creation failed:",
      error instanceof Error ? error.message : "UNKNOWN_ERROR",
    );

    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
