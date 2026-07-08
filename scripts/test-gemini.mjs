import { GoogleGenerativeAI } from "@google/generative-ai";
import { readFileSync } from "node:fs";

const env = readFileSync(".env", "utf8");
const match = env.match(/^GEMINI_API_KEY="?([^"\n]+)"?/m);
const key = match?.[1]?.trim();
if (!key) {
  console.log("NO_KEY");
  process.exit(1);
}

const genAI = new GoogleGenerativeAI(key);
const models = [
  "gemini-2.5-flash",
  "gemini-flash-latest",
  "gemini-2.0-flash",
];

for (const model of models) {
  try {
    const m = genAI.getGenerativeModel({ model });
    const r = await m.generateContent('Classify "ok" as Opt-Out, Wrong Number, Dispute, or Payment. JSON only: {"classification":"...","confidence":0.5}');
    console.log(`${model}: OK`);
    console.log(r.response.text().slice(0, 120));
  } catch (e) {
    console.log(`${model}: FAIL`);
    console.log(e.message?.slice(0, 200) || e);
  }
}
