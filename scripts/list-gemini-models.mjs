import { readFileSync } from "node:fs";

const env = readFileSync(".env", "utf8");
const match = env.match(/^GEMINI_API_KEY="?([^"\n]+)"?/m);
const key = match?.[1]?.trim();
if (!key) {
  console.log("NO_KEY");
  process.exit(1);
}

const res = await fetch(
  `https://generativelanguage.googleapis.com/v1beta/models?key=${key}`
);
const data = await res.json();
if (!res.ok) {
  console.log("LIST_FAIL", data);
  process.exit(1);
}

for (const m of data.models ?? []) {
  if (m.supportedGenerationMethods?.includes("generateContent")) {
    console.log(m.name.replace("models/", ""));
  }
}
