import { writeFile } from "node:fs/promises";

const config = {
  url: process.env.SUPABASE_URL || "",
  publishableKey: process.env.SUPABASE_PUBLISHABLE_KEY || ""
};

const target = new URL("./runtime-config.js", import.meta.url);
await writeFile(
  target,
  "window.LITTLEBLOOM_CONFIG = " + JSON.stringify(config) + ";\n",
  { encoding: "utf8", mode: 0o644 }
);

console.log("LittleBloom runtime config generated. Supabase configured:", Boolean(config.url && config.publishableKey));
