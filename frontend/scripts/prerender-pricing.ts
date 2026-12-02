// Writes dist/pricing.md and fills the pricing placeholders in dist/llms.txt
// and dist/llms-full.txt from src/generated/plans.json (saved by
// scripts/fetch-plans.ts in `prebuild`), so those files carry the prices the
// backend sells, never a number typed into them. Fails the build when the
// plans are missing or a placeholder is left over.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildPricingMarkdown, fillPricingPlaceholders, type PublicPlan } from "../src/lib/pricing-page";

const rootDir = join(dirname(fileURLToPath(import.meta.url)), "..");
const distDir = join(rootDir, "dist");
const plansFile = join(rootDir, "src", "generated", "plans.json");

if (!existsSync(plansFile)) throw new Error(`${plansFile} is missing — run scripts/fetch-plans.ts first`);
const plans = JSON.parse(readFileSync(plansFile, "utf8")) as PublicPlan[];

writeFileSync(join(distDir, "pricing.md"), buildPricingMarkdown(plans));
console.log("wrote /pricing.md");

for (const name of ["llms.txt", "llms-full.txt"]) {
  const file = join(distDir, name);
  const source = readFileSync(file, "utf8");
  if (!source.includes("{{pricing.")) throw new Error(`${name}: no {{pricing.*}} placeholder — prices would not be filled`);
  const filled = fillPricingPlaceholders(source, plans);
  if (filled.includes("{{")) throw new Error(`${name}: unknown placeholder left: ${filled.match(/\{\{[^}]*\}\}/)?.[0]}`);
  writeFileSync(file, filled);
  console.log(`filled pricing in /${name}`);
}
