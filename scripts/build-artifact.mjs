// Builds artifact/job-dashboard.html from artifact/template.html + data/ranked-jobs.json + data/status.json.
import { readFileSync, writeFileSync, existsSync } from "fs";
import { fileURLToPath } from "url";
import path from "path";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const jobs = JSON.parse(readFileSync(path.join(root, "data/ranked-jobs.json"), "utf8"));
const statusFile = path.join(root, "data/status.json");
const statuses = existsSync(statusFile) ? JSON.parse(readFileSync(statusFile, "utf8")) : {};
const readJson = (f, d) => (existsSync(path.join(root, f)) ? JSON.parse(readFileSync(path.join(root, f), "utf8")) : d);
const reports = readJson("data/reports.json", {});
const research = readJson("data/research.json", {});
const hidden = readJson("data/hidden.json", {});
const jd = {};
for (const j of jobs) {
  const m = j.url.match(/rec_idx=(\d+)/) || j.url.match(/greetinghr\.com\/(?:[a-z]{2}\/)?o\/(\d+)/) || j.url.match(/jobkorea\.co\.kr\/Recruit\/GI_Read\/(\d+)/i);
  const id = m && (m[0].startsWith("rec_idx") ? m[1] : m[0].toLowerCase().startsWith("jobkorea") ? `jk${m[1]}` : `g${m[1]}`);
  const f = path.join(root, "data/jd", `${id}.txt`);
  if (id && existsSync(f)) jd[id] = readFileSync(f, "utf8");
}
const cvFile = path.join(root, "data/cv.md");
const cv = existsSync(cvFile) ? readFileSync(cvFile, "utf8") : "";
const data = JSON.stringify({ jobs, statuses, reports, research, hidden, jd, cv, updated: new Date().toLocaleDateString("sv-SE") }).replace(/</g, "\\u003c");
const tpl = readFileSync(path.join(root, "artifact/template.html"), "utf8");
if (!tpl.includes("__DATA__")) throw new Error("template is missing the __DATA__ placeholder");
writeFileSync(path.join(root, "artifact/job-dashboard.html"), tpl.replace("__DATA__", () => data));
console.log(`artifact/job-dashboard.html: ${jobs.length} jobs, ${Object.keys(statuses).length} statuses, ${Object.keys(reports).length} reports, ${Object.values(hidden).filter(Boolean).length} hidden, ${Object.keys(jd).length} JDs, cv ${cv ? "yes" : "no"}`);
