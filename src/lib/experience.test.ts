import { describe, expect, it } from "vitest";
import careerData from "../data/career.json";
import educationData from "../data/education.json";
import { duration, metricParts, techMentioned, toMonths } from "./experience";

const NOW = new Date(Date.UTC(2026, 9, 7)); // Oct 2026, fixed so tests never drift

describe("toMonths", () => {
  it("reads month-year and year-only dates", () => {
    expect(toMonths("Jun 2024")).toBe(2024 * 12 + 5);
    expect(toMonths("2019")).toBe(2019 * 12);
  });

  it("treats a missing end as now, and rejects nonsense", () => {
    expect(toMonths(undefined, NOW)).toBe(2026 * 12 + 9);
    expect(toMonths("Smarch 2024")).toBeNull();
    expect(toMonths("soon")).toBeNull();
  });
});

describe("duration", () => {
  it("counts both ends of a month range, like LinkedIn", () => {
    expect(duration("Jun 2024", "Jun 2026")).toBe("2 yrs 1 mo");
    expect(duration("Mar 2026", "Apr 2026")).toBe("2 mos");
    expect(duration("Jan 2024", "Jun 2024")).toBe("6 mos");
    expect(duration("Jun 2023", "Jun 2023")).toBe("1 mo");
  });

  it("counts whole years for year-only ranges", () => {
    expect(duration("2019", "2023")).toBe("4 yrs");
  });

  it("runs to now when there is no end date", () => {
    expect(duration("Jan 2026", undefined, NOW)).toBe("10 mos");
  });

  it("returns null for reversed or unreadable ranges", () => {
    expect(duration("Jun 2026", "Jun 2024")).toBeNull();
    expect(duration("whenever", "Jun 2024")).toBeNull();
  });
});

describe("metricParts", () => {
  const metrics = (s: string) => metricParts(s).filter((p) => p.metric).map((p) => p.text);

  it("flags figures that carry a claim", () => {
    expect(metrics("a 99.99% available platform (500+ merchants)")).toEqual(["99.99%", "500+"]);
    expect(metrics("40% AWS spend reduction (~$40k/yr) for 1,000+ users")).toEqual(["40%", "~$40k/yr", "1,000+"]);
  });

  it("leaves names with digits and plain numbers alone", () => {
    expect(metrics("n8n on AWS EC2 with Auth0 and S3 since 2024")).toEqual([]);
  });

  it("keeps the full text when parts are joined back", () => {
    const s = "Reduced TTR by 40% and improved velocity by 30%";
    expect(metricParts(s).map((p) => p.text).join("")).toBe(s);
  });
});

describe("techMentioned", () => {
  it("lists tools in the order they are first named, without duplicates", () => {
    expect(techMentioned(["Docker on AWS, then Terraform", "more Docker"])).toEqual(["Docker", "AWS", "Terraform"]);
  });

  it("matches whole words only", () => {
    expect(techMentioned(["Reactive systems and awesome dashboards"])).toEqual([]);
  });

  it("caps the list", () => {
    expect(techMentioned(["AWS Terraform Docker Prometheus Grafana Dagster ClickHouse"], 3)).toHaveLength(3);
  });

  // Guard against invented badges: every badge must appear in that role's own text.
  it("only ever shows tools the real experience data mentions", () => {
    const orgs = [...careerData.career, ...educationData.education];
    for (const org of orgs) {
      for (const p of org.positions) {
        const text = (p.description ?? []).join(" ");
        for (const tech of techMentioned(p.description ?? [])) {
          const spelled = tech === "Kubernetes" ? /Kubernetes|EKS/ : tech === "React" ? /React/ : new RegExp(tech.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
          expect(text, `${org.name}: ${tech}`).toMatch(spelled);
        }
      }
    }
  });
});
