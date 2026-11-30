// Confere se todo <script> inline do export web tem o hash liberado na CSP do
// vercel.json. Rodar depois de `npx expo export -p web`.
// Uma atualização do Expo pode mudar o script de hidratação e, sem este
// aviso, a CSP passaria a bloqueá-lo em produção.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import process from "node:process";

const DIST = "dist";
const CSP_KEYS = [
  "Content-Security-Policy",
  "Content-Security-Policy-Report-Only",
];

function fail(message) {
  console.error(`[check-csp] ERRO: ${message}`);
  process.exit(1);
}

const config = JSON.parse(readFileSync("vercel.json", "utf8"));
const rule = (config.headers ?? []).find((entry) => entry.source === "/(.*)");
const header = rule?.headers.find((h) => CSP_KEYS.includes(h.key));
if (!header) fail('nenhum cabeçalho de CSP na entrada "/(.*)" do vercel.json.');

const scriptSrc = header.value
  .split(";")
  .map((d) => d.trim())
  .find((d) => d.startsWith("script-src "));
if (!scriptSrc) fail("a CSP não tem script-src.");
if (/'unsafe-inline'|'unsafe-eval'/.test(scriptSrc)) {
  fail("o script-src não pode ter 'unsafe-inline' nem 'unsafe-eval'.");
}
const allowed = new Set(scriptSrc.match(/sha256-[A-Za-z0-9+/=]+/g) ?? []);

function htmlFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return htmlFiles(path);
    return entry.name.endsWith(".html") ? [path] : [];
  });
}

let files;
try {
  files = htmlFiles(DIST);
} catch {
  fail(`pasta ${DIST}/ não encontrada. Rode "npx expo export -p web" antes.`);
}
if (files.length === 0) fail(`nenhum .html em ${DIST}/.`);

const missing = new Map();
let inlineCount = 0;
for (const file of files) {
  const html = readFileSync(file, "utf8");
  for (const [, attrs, body] of html.matchAll(
    /<script\b([^>]*)>([\s\S]*?)<\/script>/gi,
  )) {
    if (/\ssrc\s*=/i.test(attrs)) continue;
    inlineCount += 1;
    const hash = `sha256-${createHash("sha256").update(body, "utf8").digest("base64")}`;
    if (!allowed.has(hash)) {
      if (!missing.has(hash)) missing.set(hash, { body, files: [] });
      missing.get(hash).files.push(file);
    }
  }
}

if (missing.size > 0) {
  for (const [hash, { body, files: where }] of missing) {
    console.error(
      `\n'${hash}' falta no script-src (${where.length} arquivo(s), ex.: ${where[0]})`,
    );
    console.error(`  conteúdo: ${body.slice(0, 200)}`);
  }
  fail(
    "há scripts inline sem hash na CSP. Confira o conteúdo e atualize o vercel.json.",
  );
}

console.log(
  `[check-csp] OK: ${files.length} páginas, ${inlineCount} scripts inline, todos com hash na CSP.`,
);
