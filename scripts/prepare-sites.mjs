import { access, copyFile, mkdir } from "node:fs/promises";

await access("dist/server/index.js");
await mkdir("dist/.openai", { recursive: true });
await copyFile(".openai/hosting.json", "dist/.openai/hosting.json");

console.log("Sites bundle prepared: dist/server/index.js");
