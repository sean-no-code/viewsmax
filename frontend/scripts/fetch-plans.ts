// Saves the plans on sale (GET /api/public/plans) to src/generated/plans.json
// so the build can bake real prices into the landing page, /pricing.md and
// /llms.txt (see src/lib/pricing-page.ts). Runs as `prebuild`, where a missing
// or empty answer fails the build rather than ship pages without prices; as
// `predev` it runs with --optional and only warns.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { loadEnv } from "vite";
import type { PublicPlan } from "../src/lib/pricing-page";

const rootDir = join(dirname(fileURLToPath(import.meta.url)), "..");
const outFile = join(rootDir, "src", "generated", "plans.json");
const optional = process.argv.includes("--optional");
const mode = process.argv.includes("--dev") ? "development" : "production";

// CI passes VITE_API_BASE_URL in the environment; locally it comes from .env.
const apiBase = process.env.VITE_API_BASE_URL || loadEnv(mode, rootDir, "VITE_").VITE_API_BASE_URL;

function isPlan(p: unknown): p is PublicPlan {
  const plan = p as PublicPlan;
  return !!plan && typeof plan.name === "string" && typeof plan.display_name === "string"
    && typeof plan.price === "number" && typeof plan.currency === "string";
}

async function fetchPlans(): Promise<PublicPlan[]> {
  if (!apiBase) throw new Error("VITE_API_BASE_URL is not set");
  const url = `${apiBase.replace(/\/$/, "")}/api/public/plans`;
  const res = await fetch(url, { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(15_000) });
  if (!res.ok) throw new Error(`${url} answered HTTP ${res.status}`);
  const plans = (await res.json())?.data;
  if (!Array.isArray(plans) || plans.length === 0 || !plans.every(isPlan)) {
    throw new Error(`${url} returned no usable plans`);
  }
  return plans;
}

try {
  const plans = await fetchPlans();
  mkdirSync(dirname(outFile), { recursive: true });
  writeFileSync(outFile, JSON.stringify(plans, null, 2) + "\n");
  console.log(`plans: ${plans.map((p) => `${p.name} ${p.price} ${p.currency}`).join(", ")}`);
} catch (e) {
  const message = `Could not fetch plans: ${(e as Error).message}`;
  if (!optional) {
    console.error(message);
    process.exit(1);
  }
  console.warn(`${message} — prices stay hidden until the API is reachable.`);
}
