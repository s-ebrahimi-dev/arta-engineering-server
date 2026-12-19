import {
  randomBytes,
  scrypt as scryptCallback,
  timingSafeEqual,
} from "node:crypto";

const KEY_LENGTH = 64;
const SALT_LENGTH = 16;

const SCRYPT_COST = 1 << 15;
const SCRYPT_BLOCK_SIZE = 8;
const SCRYPT_PARALLELIZATION = 1;
const SCRYPT_MAX_MEMORY = 64 * 1024 * 1024;

// Derive a password key using scrypt.
function deriveKey(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scryptCallback(
      password,
      salt,
      KEY_LENGTH,
      {
        N: SCRYPT_COST,
        r: SCRYPT_BLOCK_SIZE,
        p: SCRYPT_PARALLELIZATION,
        maxmem: SCRYPT_MAX_MEMORY,
      },
      (error, derivedKey) => {
        if (error) {
          reject(error);
          return;
        }

        resolve(derivedKey);
      },
    );
  });
}

// Hash Password
export async function hashPassword(password: string): Promise<string> {
  if (password.length < 12) {
    throw new Error("PASSWORD_TOO_SHORT");
  }

  if (Buffer.byteLength(password, "utf8") > 1024) {
    throw new Error("PASSWORD_TOO_LONG");
  }

  const salt = randomBytes(SALT_LENGTH);

  const derivedKey = await deriveKey(password, salt);

  return [
    "scrypt",
    "v1",
    salt.toString("hex"),
    derivedKey.toString("hex"),
  ].join("$");
}

// Verify Password
export async function verifyPassword(
  password: string,
  storedHash: string,
): Promise<boolean> {
  if (Buffer.byteLength(password, "utf8") > 1024) {
    return false;
  }

  const parts = storedHash.split("$");

  if (
    parts.length !== 4 ||
    parts[0] !== "scrypt" ||
    parts[1] !== "v1" ||
    !/^[a-f0-9]{32}$/i.test(parts[2]) ||
    !/^[a-f0-9]{128}$/i.test(parts[3])
  ) {
    return false;
  }

  const salt = Buffer.from(parts[2], "hex");
  const storedKey = Buffer.from(parts[3], "hex");

  const derivedKey = await deriveKey(password, salt);

  return timingSafeEqual(derivedKey, storedKey);
}
