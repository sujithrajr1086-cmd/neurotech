import "./sites-env.mjs";
import { copyFileSync, existsSync } from "node:fs";
import { spawn } from "node:child_process";

if (!existsSync("dist/server/wrangler.json")) throw new Error("Run npm run build first.");
// Wrangler resolves development secrets beside its generated configuration.
// Both locations are ignored by Git; never copy this into dist/client.
if (existsSync(".dev.vars")) copyFileSync(".dev.vars", "dist/server/.dev.vars");
const child = spawn(process.execPath, ["./node_modules/wrangler/bin/wrangler.js", "dev", "--config", "dist/server/wrangler.json", "--local", "--persist-to", ".wrangler/state", "--ip", "127.0.0.1", "--inspector-port", "0", "--port", "3000"], { stdio: "inherit", windowsHide: true });
child.on("exit", code => { process.exitCode = code ?? 1; });
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => child.kill(signal));
