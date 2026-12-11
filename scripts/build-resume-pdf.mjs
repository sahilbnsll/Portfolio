// Prints the résumé page's one-page A4 sheet to a PDF. Needs the site running: `npm run dev` (or
// `npm start`), then
//
//   npm run resume:pdf                 # from http://localhost:3000, to resume-print.pdf (not served)
//   npm run resume:pdf -- http://localhost:3001
//   npm run resume:pdf -- http://localhost:3000 --replace   # over public/Sahil_Bansal_Resume.pdf
//
// public/Sahil_Bansal_Resume.pdf (what /resume.pdf serves) is Sahil's own résumé, uploaded by
// him. Only --replace writes over it, and only when he asks for the printed sheet instead.
// It refuses to write a PDF that is not exactly one page.
import { chromium } from "playwright";
import { PDFDocument } from "pdf-lib";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const args = process.argv.slice(2);
const base = (args.find((a) => !a.startsWith("--")) ?? "http://localhost:3000").replace(/\/$/, "");
const target = args.includes("--replace") ? "../public/Sahil_Bansal_Resume.pdf" : "../resume-print.pdf";
const out = fileURLToPath(new URL(target, import.meta.url));

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  const res = await page.goto(`${base}/resume`, { waitUntil: "networkidle", timeout: 120_000 });
  if (!res?.ok()) throw new Error(`${base}/resume answered ${res?.status()}`);
  await page.evaluate(() => document.fonts.ready);
  await page.emulateMedia({ media: "print" });
  const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true, displayHeaderFooter: false });
  const pages = (pdf.toString("latin1").match(/\/Type\s*\/Page[^s]/g) ?? []).length;
  if (pages !== 1) throw new Error(`the résumé printed on ${pages} pages; it must fit on one`);
  // Chromium only writes the page title; add who wrote it and what it is about (read by search
  // engines and applicant-tracking systems), from the same data the site uses. Dates stay as printed.
  const skills = JSON.parse(readFileSync(new URL("../src/data/skills.json", import.meta.url), "utf8"));
  const doc = await PDFDocument.load(pdf, { updateMetadata: false });
  doc.setAuthor("Sahil Bansal");
  doc.setSubject("Resume of Sahil Bansal, DevOps & Platform Engineer (AWS, Kubernetes, Terraform)");
  doc.setKeywords(["Sahil Bansal", "DevOps Engineer", "Platform Engineer", "SRE", ...skills.categories.flatMap((c) => c.skills.map((s) => s.name))].filter((k, i, a) => a.indexOf(k) === i));
  doc.setCreator("sahilbansal.net/resume");
  writeFileSync(out, await doc.save({ useObjectStreams: false }));
  console.log(`wrote ${out} (1 page)`);
} finally {
  await browser.close();
}
