import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import ts from "typescript";

const loadSecurityModule = async () => {
  const source = await readFile(new URL("../src/lib/request-security.ts", import.meta.url), "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.ES2022,
      target: ts.ScriptTarget.ES2022,
    },
  });
  const encoded = Buffer.from(outputText).toString("base64");
  return import(`data:text/javascript;base64,${encoded}`);
};

const security = await loadSecurityModule();

const requestWithHeaders = (headers) =>
  new Request("http://vector.local/api/issues", {
    method: "POST",
    headers,
  });

test("isSameOriginRequest accepts matching host and forwarded protocol", () => {
  assert.equal(security.isSameOriginRequest(requestWithHeaders({
    host: "vector.local",
    origin: "http://vector.local",
  })), true);

  assert.equal(security.isSameOriginRequest(requestWithHeaders({
    "x-forwarded-host": "vector.example.com",
    "x-forwarded-proto": "https",
    origin: "https://vector.example.com",
  })), true);
});

test("isSameOriginRequest rejects mismatched origin, protocol, and malformed origin", () => {
  assert.equal(security.isSameOriginRequest(requestWithHeaders({
    host: "vector.local",
    origin: "https://evil.example",
  })), false);

  assert.equal(security.isSameOriginRequest(requestWithHeaders({
    "x-forwarded-host": "vector.example.com",
    "x-forwarded-proto": "https",
    origin: "http://vector.example.com",
  })), false);

  assert.equal(security.isSameOriginRequest(requestWithHeaders({
    host: "vector.local",
    origin: "not-a-url",
  })), false);
});

test("getMutationRequestError requires same-origin and confirmation header", () => {
  assert.equal(security.getMutationRequestError(requestWithHeaders({
    host: "vector.local",
    origin: "http://vector.local",
    [security.VECTOR_ACTION_HEADER]: security.DEFAULT_MUTATION_ACTION,
  })), null);

  assert.match(security.getMutationRequestError(requestWithHeaders({
    host: "vector.local",
    origin: "http://vector.local",
  })), /confirmation header/);

  assert.match(security.getMutationRequestError(requestWithHeaders({
    host: "vector.local",
    origin: "https://evil.example",
    [security.VECTOR_ACTION_HEADER]: security.DEFAULT_MUTATION_ACTION,
  })), /same-origin/);
});
