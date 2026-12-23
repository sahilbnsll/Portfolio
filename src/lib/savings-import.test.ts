import { describe, expect, it } from "vitest";
import { classify, importCommand, parseBill, parseCsv, staysPut } from "./savings-import";

const NOW = new Date(2026, 11, 23);
const g = (service: string, usage: string, cost: number, qty = 0) => ({
  Keys: [service, usage],
  Metrics: {
    UnblendedCost: { Amount: String(cost), Unit: "USD" },
    UsageQuantity: { Amount: String(qty), Unit: "N/A" },
  },
});
const EC2 = "Amazon Elastic Compute Cloud - Compute";
const cli = (Groups: unknown[], Start = "2026-11-01", more = {}) =>
  JSON.stringify({
    GroupDefinitions: [
      { Type: "DIMENSION", Key: "SERVICE" },
      { Type: "DIMENSION", Key: "USAGE_TYPE" },
    ],
    ResultsByTime: [{ TimePeriod: { Start, End: "2026-12-01" }, Total: {}, Groups, Estimated: false }],
    ...more,
  });
const ok = (text: string) => {
  const r = parseBill(text, NOW);
  if (!r.ok) throw new Error(r.error);
  return r.bill;
};

describe("reading an AWS bill", () => {
  it("reads the command's output, down to usage types", () => {
    const b = ok(
      cli([
        g(EC2, "USE1-BoxUsage:m6i.large", 600, 6000),
        g(EC2, "USE1-BoxUsage:m7g.large", 300, 3000),
        g(EC2, "USE1-SpotUsage:c7g.large", 100, 3000),
        g("EC2 - Other", "USE1-EBS:VolumeUsage.gp2", 200, 2000),
        g("EC2 - Other", "USE1-NatGateway-Bytes", 90, 2000),
        g("EC2 - Other", "USE1-DataTransfer-Regional-Bytes", 10, 1000),
        g("Amazon Virtual Private Cloud", "USE1-PublicIPv4:IdleAddress", 7.3, 1460),
        g("Amazon Elastic Container Service", "USE1-Fargate-vCPU-Hours:perCPU", 50),
        g("Amazon Elastic Container Service for Kubernetes", "USE1-AmazonEKS-Hours:extendedSupport", 365, 730),
        g("Amazon Relational Database Service", "USE1-InstanceUsage:db.m6g.large", 80),
        g("Amazon Relational Database Service", "USE1-ExtendedSupport:Yr1-Yr2:PostgreSQL12", 40),
        g("Amazon Simple Storage Service", "TimedStorage-ByteHrs", 23, 1000),
        g("AmazonCloudWatch", "USE1-DataProcessing-Bytes", 12, 24),
        g("Savings Plans for AWS Compute usage", "ComputeSP:1yrNoUpfront", 70),
        g("Tax", "", 99),
      ]),
    );
    expect(b.lines).toEqual({
      ec2: 1000,
      fargate: 50,
      lambda: 0,
      db: 120,
      ebs: 200,
      s3: 23,
      nat: 90,
      network: 17,
      logs: 12,
      committed: 70,
      other: 365,
    });
    expect(b.counts).toEqual({ gp2Gb: 2000, idleIps: 2, eksExtended: 1 });
    expect(b.facts.rdsExtendedUsd).toBe(40);
    expect(b.facts.arm?.ec2).toBeCloseTo(0.4);
    expect(b.facts.arm?.fargate).toBe(0);
    expect(b.facts.arm?.db).toBe(1);
    expect(b.facts.spot).toBeCloseTo(0.1);
    expect(b.period).toBe("November 2026");
    expect(b.detailed).toBe(true);
  });

  it("nets Savings Plan rows against the usage they cover, and leaves credits out", () => {
    const b = ok(
      cli([
        g(EC2, "BoxUsage:m6i.large", 500),
        g(EC2, "BoxUsage:m6i.large", -300),
        g("Amazon Simple Storage Service", "TimedStorage-ByteHrs", 50),
        g("AWS Lambda", "Credit", -40),
      ]),
    );
    expect(b.lines.ec2).toBe(200);
    expect(b.lines.lambda).toBe(0);
    expect(b.notes.join(" ")).toContain("$40 a month of credits");
  });

  it("warns when AWS cut the output off", () => {
    expect(ok(cli([g("AWS Lambda", "Request", 5)], "2026-11-01", { NextPageToken: "x" })).notes[0]).toMatch(
      /cut this output off/,
    );
  });

  it("reads Cost Explorer's own CSV and averages whole months only", () => {
    const b = ok(
      [
        '"Service","EC2-Instances($)","EC2-Other($)","Relational Database Service($)","Tax($)","Total costs($)"',
        '"Service total","2500","1000","400","50","3950"',
        '"2026-10-01","1000.0","400.0","200.0","20","1620"',
        '"2026-11-01","1400.0","400.0","200.0","20","2020"',
        '"2026-12-01","100.0","200.0","","10","310"',
      ].join("\r\n"),
    );
    expect(b.lines).toMatchObject({ ec2: 1200, ebs: 200, nat: 100, network: 100, db: 200, other: 0 });
    expect(b.period).toBe("Average of 2 months");
    expect(b.detailed).toBe(false);
    expect(b.counts).toEqual({});
    expect(b.notes.join(" ")).toMatch(/December 2026 isn't over/);
    expect(b.notes.join(" ")).toMatch(/EC2-Other/);
  });

  it("reads the same table the other way round, and a plain list", () => {
    expect(ok("Service,2026-10-01,2026-11-01\nAWS Lambda,10,20\nTotal,10,20").lines.lambda).toBe(15);
    expect(ok("Service;Cost\nAmazon Simple Storage Service;$1,234.50\nAWS Lambda;12").lines).toMatchObject({
      s3: 1235,
      lambda: 12,
    });
  });

  it("says what is wrong with a file it can't use", () => {
    for (const [text, why] of [
      ["", /nothing in it/],
      ['{"ResultsByTime": [', /cut off/],
      ['{"hello": 1}', /isn't from Cost Explorer/],
      [JSON.stringify({ ResultsByTime: [{ Total: {}, Groups: [] }] }), /no breakdown/],
      ["name,age\nSam,40", /No services/],
    ] as const) {
      const r = parseBill(text, NOW);
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.error).toMatch(why);
    }
  });

  it("puts services on the right line", () => {
    expect(classify("EC2-ELB")).toEqual({ network: 1 });
    expect(classify("Amazon ElastiCache")).toEqual({ db: 1 });
    expect(classify("Amazon Elastic MapReduce", "BoxUsage:m5.xlarge")).toEqual({ other: 1 });
    expect(classify("Amazon Elastic Container Service for Kubernetes")).toEqual({ other: 1 });
    expect(classify("Amazon CloudFront", "US-DataTransfer-Out-Bytes")).toEqual({ other: 1 });
    expect(classify(EC2, "HeavyUsage:m5.large")).toEqual({ committed: 1 });
    expect(classify("Tax")).toBeNull();
  });

  it("knows Graviton and GPU instances from x86", () => {
    for (const t of ["m7g.large", "c7gn.xlarge", "im4gn.large", "g5.xlarge", "p4d.24xlarge", "a1.large"])
      expect(staysPut(`BoxUsage:${t}`)).toBe(true);
    for (const t of ["m7i.large", "m7i-flex.large", "t3.micro", "r6id.large", "x1e.xlarge"])
      expect(staysPut(`BoxUsage:${t}`)).toBe(false);
    expect(staysPut("InstanceUsage:db.r7g.large")).toBe(true);
  });

  it("parses quotes, line breaks and tabs", () => {
    expect(parseCsv('a,"b ""c"", d"\r\n"e\nf",g')).toEqual([
      ["a", 'b "c", d'],
      ["e\nf", "g"],
    ]);
    expect(parseCsv("a\tb,c\n1\t2")).toEqual([
      ["a", "b,c"],
      ["1", "2"],
    ]);
  });

  it("asks for the last whole month, across a new year too", () => {
    expect(importCommand(NOW)).toContain("Start=2026-11-01,End=2026-12-01");
    expect(importCommand(new Date(2027, 0, 5))).toContain("Start=2026-12-01,End=2027-01-01");
  });
});
