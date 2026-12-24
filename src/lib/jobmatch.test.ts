import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { KNOWN, match, MUST_HAVES, SAMPLE_JOB, TERMS, toLetter, yearsAsked } from "./jobmatch";
import { GAPS } from "./jobmatch-gaps";

const NOW = Date.UTC(2026, 11, 24);
const data = (f: string) => readFileSync(`src/data/${f}.json`, "utf8");
const resume = data("career") + data("skills") + data("projects") + data("education");

describe("job match", () => {
  it("claims only what the résumé, projects or essays mention", () => {
    const all = resume + data("blog-content");
    for (const t of TERMS.filter((x) => x.have)) expect(t.find.test(all), t.name).toBe(true);
  });

  it("lists no gap for something the résumé says I have", () => {
    const own =
      data("career") +
      JSON.stringify((JSON.parse(data("skills")).categories as { skills: { name: string }[] }[]).map((c) => c.skills.map((s) => s.name)));
    for (const t of TERMS.filter((x) => !x.have)) expect(t.find.test(own), t.name).toBe(false);
  });

  it("points only at pages that exist", () => {
    const slugs = new Set([
      ...JSON.parse(data("projects")).projects.map((p: { href: string }) => p.href),
      ...JSON.parse(data("blog-content")).posts.map((p: { slug: string }) => `/blog/${p.slug}`),
    ]);
    for (const t of TERMS)
      if (t.have) expect(slugs.has(t.have.proof.href) || existsSync(`src/app${t.have.proof.href}/page.tsx`), t.have.proof.href).toBe(true);
  });

  it("reads the sample ad", () => {
    const m = match(SAMPLE_JOB, NOW);
    expect(m.miss.map((t) => t.id).sort()).toEqual(["datadog", "gitlab", "go", "kafka"]);
    expect(m.have.map((t) => t.id)).toEqual(expect.arrayContaining(["aws", "k8s", "terraform", "gha", "prom", "python", "cost", "oncall"]));
    expect(m.years).toMatchObject({ asked: 3, ok: true });
    expect(["strong", "good"]).toContain(m.verdict);
    expect(toLetter(m)).toContain("AWS");
  });

  it("reads years the way ads write them", () => {
    expect(yearsAsked("3-5 years of experience")).toBe(3);
    expect(yearsAsked("5+ yrs with AWS, 2 years of Python")).toBe(5);
    expect(yearsAsked("minimum of 4 to 6 years")).toBe(4);
    expect(yearsAsked("founded 20 years ago")).toBeNull();
    expect(match("7+ years. AWS, Terraform, Kubernetes, Docker", NOW)).toMatchObject({ verdict: "good", years: { ok: false } });
  });

  it("isn't fooled by ordinary words", () => {
    expect(match("Go to our site and go the extra mile. Spark joy.", NOW).miss.map((t) => t.id)).not.toContain("go");
    expect(match("We sell shoes", NOW).verdict).toBe("unclear");
    expect(match("Java, Azure, Ansible, Kafka, Splunk and AWS", NOW).verdict).toBe("weak");
  });

  it("finds every tool on the list by its own name", () => {
    for (const [id, , , specs] of GAPS)
      for (const spec of specs) {
        if (typeof spec !== "string") continue;
        expect(
          match(`We use ${spec}, daily.`, NOW).miss.some((t) => t.id === id && t.name.includes(spec)),
          spec,
        ).toBe(true);
      }
    expect(KNOWN).toBeGreaterThan(300);
    expect(new Set(TERMS.map((t) => t.id)).size).toBe(TERMS.length);
  });

  const ADS: [string, string | null, string, string[]][] = [
    [
      "data scientist",
      "machine learning",
      "Senior Data Scientist\n5+ years. Python, R, PyTorch, scikit-learn, pandas, A/B testing, statistics and SQL. Tableau a plus. PhD preferred.",
      ["PyTorch", "R", "Tableau", "a PhD", "pandas"],
    ],
    [
      "ios",
      "mobile",
      "iOS Engineer\nSwift, SwiftUI and Objective-C. Xcode, Firebase, GraphQL. CI/CD with Bitrise.",
      ["Swift", "GraphQL", "Firebase"],
    ],
    ["android", "mobile", "Android Developer: Kotlin, Jetpack Compose, REST APIs, Git", ["Android", "Kotlin"]],
    [
      "java backend",
      "backend",
      "Backend Engineer\nJava, Spring Boot, Hibernate, Kafka, RabbitMQ, microservices, Oracle Database, JUnit",
      ["Java", "Spring Boot", "RabbitMQ", "Oracle Database"],
    ],
    [
      "designer",
      "product design",
      "Product Designer\nFigma, Sketch, prototyping, design systems, user research, UX",
      ["Figma", "Sketch", "design systems"],
    ],
    ["embedded", "embedded and hardware", "Embedded Software Engineer\nEmbedded C, C++, FreeRTOS, STM32, firmware, FPGA", ["C++", "RTOS", "FPGA"]],
    ["game", "games and graphics", "Unity Developer\nC#, Unity, Unreal Engine, shaders, Blender", ["C#", "Unity"]],
    [
      "qa",
      "test engineering",
      "QA Engineer\nSelenium, Cypress, Appium, JMeter, Postman, TestRail, manual testing, Agile",
      ["Cypress", "JMeter", "Postman"],
    ],
    [
      "security",
      "security",
      "Security Analyst\nSIEM, Splunk, CrowdStrike, penetration testing, OWASP, ISO 27001, CISSP",
      ["SIEM", "Splunk", "ISO 27001"],
    ],
    [
      "salesforce",
      "business systems",
      "Salesforce Developer\nApex, Lightning, SAP integration, ServiceNow, HubSpot",
      ["Salesforce", "SAP", "ServiceNow"],
    ],
    ["web3", "blockchain", "Blockchain Engineer\nSolidity, Ethereum, Rust, smart contracts, Solana", ["Solidity", "Rust"]],
    ["network", "networks and systems", "Network Engineer\nCisco, BGP, OSPF, firewalls, Windows Server, CCNP", ["Cisco", "BGP"]],
    [
      "product",
      "product and delivery management",
      "Product Manager\nroadmaps, product strategy, Scrum, Jira, Confluence, Amplitude, go-to-market",
      ["Scrum", "Amplitude"],
    ],
  ];
  it.each(ADS)("reads a %s ad", (_, field, ad, gaps) => {
    const m = match(ad, NOW);
    expect(m.field).toBe(field);
    const names = m.miss.flatMap((t) => t.name.split(", "));
    for (const g of gaps) expect(names).toContain(g);
    expect(m.verdict).not.toBe("unclear");
    expect(m.verdict).not.toBe("strong");
  });

  it("has one plain answer for everything the recruiter mode offers to tick", () => {
    for (const name of MUST_HAVES) {
      const m = match(name, NOW);
      expect(m.have.length + m.miss.length, name).toBeGreaterThan(0);
    }
  });

  it("knows its own field, and says nothing about it", () => {
    expect(match(SAMPLE_JOB, NOW).field).toBeNull();
    expect(match("SRE. AWS, Lambda, S3, DynamoDB, Redis, Jest, Git, Terraform", NOW)).toMatchObject({ verdict: "strong", miss: [], field: null });
  });

  it("isn't fooled by words that are also tools", () => {
    const prose =
      "Express interest today. You excel at teamwork and react swiftly. We value unity, a sharp vision and a spring in your step. Sketch your ideas, segment the market, " +
      "make an impact, take the helm of nothing, dart between tasks, enjoy a pandas documentary, flutter about, stay in flux, drink from the vault, and maintain a linear outlook. " +
      "R&D team. Our HR and IT departments. Swift response guaranteed. Notion of quality. Ray of hope. Be part of the backstage crew.";
    expect(match(prose, NOW).miss.map((t) => t.name)).toEqual([]);
  });
});
