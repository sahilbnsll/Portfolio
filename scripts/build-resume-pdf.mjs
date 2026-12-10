// Prints the résumé page's one-page A4 sheet to public/Sahil_Bansal_Resume.pdf, so the PDF that
// recruiters download is always the same résumé the site shows (same data, same wording) and never
// drifts from it. Needs the site running: `npm run dev` (or `npm start`), then
//
//   npm run resume:pdf                 # from http://localhost:3000
//   npm run resume:pdf -- http://localhost:3001
//
// Commit the PDF it writes. It refuses to write a PDF that is not exactly one page.
import { chromium } from "playwright";
import { PDFDocument } from "pdf-lib";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const base = (process.argv[2] ?? "http://localhost:3000").replace(/\/$/, "");
const out = fileURLToPath(new URL("../public/Sahil_Bansal_Resume.pdf", import.meta.url));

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
