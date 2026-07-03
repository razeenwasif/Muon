import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import ts from "typescript";

const loadPasswordModule = async () => {
  const source = await readFile(new URL("../src/lib/password.ts", import.meta.url), "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.ES2022,
      target: ts.ScriptTarget.ES2022,
    },
  });
  const encoded = Buffer.from(outputText).toString("base64");
  return import(`data:text/javascript;base64,${encoded}`);
};

const password = await loadPasswordModule();

test("password credentials verify the original password only", () => {
  const credentials = password.createPasswordCredentials("vector-demo");

  assert.equal(typeof credentials.passwordSalt, "string");
  assert.equal(typeof credentials.passwordHash, "string");
  assert.equal(credentials.passwordSalt.length > 10, true);
  assert.equal(credentials.passwordHash.length > 10, true);
  assert.equal(password.verifyPassword("vector-demo", credentials.passwordSalt, credentials.passwordHash), true);
  assert.equal(password.verifyPassword("wrong-password", credentials.passwordSalt, credentials.passwordHash), false);
});

test("password verification rejects malformed expected hashes", () => {
  const credentials = password.createPasswordCredentials("vector-demo");

  assert.equal(password.verifyPassword("vector-demo", credentials.passwordSalt, "short"), false);
});
