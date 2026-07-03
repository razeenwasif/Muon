import { pbkdf2Sync, randomBytes, timingSafeEqual } from "crypto";

const PASSWORD_HASH_ITERATIONS = 310_000;
const PASSWORD_HASH_BYTES = 32;
const PASSWORD_HASH_DIGEST = "sha256";

const hashPassword = (password: string, salt: string) =>
  pbkdf2Sync(
    password,
    salt,
    PASSWORD_HASH_ITERATIONS,
    PASSWORD_HASH_BYTES,
    PASSWORD_HASH_DIGEST
  ).toString("base64url");

export const createPasswordCredentials = (password: string) => {
  const salt = randomBytes(16).toString("base64url");
  return {
    passwordSalt: salt,
    passwordHash: hashPassword(password, salt),
  };
};

export const verifyPassword = (password: string, salt: string, expectedHash: string) => {
  const actualHash = hashPassword(password, salt);
  const actualBuffer = Buffer.from(actualHash);
  const expectedBuffer = Buffer.from(expectedHash);
  return actualBuffer.length === expectedBuffer.length && timingSafeEqual(actualBuffer, expectedBuffer);
};
