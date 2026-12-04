// Builds artifact/job-dashboard.html from artifact/template.html + data/ranked-jobs.json + data/status.json.
import { readFileSync, writeFileSync, existsSync } from "fs";
import { fileURLToPath } from "url";
import path from "path";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const jobs = JSON.parse(readFileSync(path.join(root, "data/ranked-jobs.json"), "utf8"));
const statusFile = path.join(root, "data/status.json");
const statuses = existsSync(statusFile) ? JSON.parse(readFileSync(statusFile, "utf8")) : {};
const data = JSON.stringify({ jobs, statuses, updated: new Date().toLocaleDateString("sv-SE") }).replace(/</g, "\\u003c");
const tpl = readFileSync(path.join(root, "artifact/template.html"), "utf8");
if (!tpl.includes("__DATA__")) throw new Error("template is missing the __DATA__ placeholder");
writeFileSync(path.join(root, "artifact/job-dashboard.html"), tpl.replace("__DATA__", () => data));
console.log(`artifact/job-dashboard.html: ${jobs.length} jobs, ${Object.keys(statuses).length} statuses`);
