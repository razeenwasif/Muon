import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import ts from "typescript";

const loadNextConfig = async () => {
  const source = await readFile(new URL("../next.config.ts", import.meta.url), "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.ES2022,
      target: ts.ScriptTarget.ES2022,
    },
  });
  const encoded = Buffer.from(outputText).toString("base64");
  return import(`data:text/javascript;base64,${encoded}#${Date.now()}-${Math.random()}`);
};

const getHeadersBySource = async (source) => {
  const { default: config } = await loadNextConfig();
  const rules = await config.headers();
  const rule = rules.find((candidate) => candidate.source === source);
  assert.ok(rule, `Expected headers rule for ${source}`);
  return new Map(rule.headers.map((header) => [header.key, header.value]));
};

test("global security headers include CSP and browser hardening defaults", async () => {
  const headers = await getHeadersBySource("/:path*");

  assert.match(headers.get("Content-Security-Policy"), /default-src 'self'/);
  assert.match(headers.get("Content-Security-Policy"), /frame-ancestors 'none'/);
  assert.equal(headers.get("X-Frame-Options"), "DENY");
  assert.equal(headers.get("X-Content-Type-Options"), "nosniff");
  assert.equal(headers.get("Referrer-Policy"), "strict-origin-when-cross-origin");
  assert.equal(headers.get("Strict-Transport-Security"), undefined);
});

test("api routes add no-store caching on top of security headers", async () => {
  const headers = await getHeadersBySource("/api/:path*");

  assert.equal(headers.get("Cache-Control"), "no-store");
  assert.equal(headers.get("X-Frame-Options"), "DENY");
});

test("HSTS is production opt-in", async () => {
  const previousNodeEnv = process.env.NODE_ENV;
  const previousHsts = process.env.VECTOR_ENABLE_HSTS;

  try {
    process.env.NODE_ENV = "production";
    process.env.VECTOR_ENABLE_HSTS = "true";

    const headers = await getHeadersBySource("/:path*");
    assert.equal(
      headers.get("Strict-Transport-Security"),
      "max-age=31536000; includeSubDomains",
    );
  } finally {
    if (previousNodeEnv === undefined) {
      delete process.env.NODE_ENV;
    } else {
      process.env.NODE_ENV = previousNodeEnv;
    }

    if (previousHsts === undefined) {
      delete process.env.VECTOR_ENABLE_HSTS;
    } else {
      process.env.VECTOR_ENABLE_HSTS = previousHsts;
    }
  }
});
