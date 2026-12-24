import { describe, expect, it } from "vitest";
import { parsePlan, renames, review, SAMPLE_PLAN, toComment } from "./tfplan";

const change = (address: string, actions: string[], before: object | null, after: object | null, more: object = {}) => ({
  address,
  type: address.split(".")[0],
  change: { actions, before, after, ...more },
});
const json = (...resource_changes: unknown[]) => JSON.stringify({ format_version: "1.2", terraform_version: "1.9.0", planned_values: {}, resource_changes });
const titles = (input: string) => review(parsePlan(input)).findings.map((f) => `${f.level}: ${f.title}`);

describe("terraform plan checker", () => {
  it("reads the text terraform prints", () => {
    const p = parsePlan(SAMPLE_PLAN);
    expect(p.changes.map((c) => [c.address, c.action])).toEqual([
      ["aws_db_instance.orders", "replace"],
      ["aws_security_group.bastion", "update"],
      ["aws_s3_bucket.invoices", "delete"],
      ["aws_s3_bucket.invoice_archive", "create"],
      ["aws_iam_role_policy.deployer", "update"],
      ["aws_ecs_service.api", "update"],
    ]);
    const [db, sg, bucket, , policy, svc] = p.changes;
    expect(db.forces).toEqual(["identifier"]);
    expect(db.before.identifier).toBe("orders");
    expect(db.after.identifier).toBe("orders-prod");
    expect("address" in db.after).toBe(false);
    expect(sg.after.ingress).toEqual([{ cidr_blocks: ["0.0.0.0/0"], description: "temporary, for debugging", from_port: 22, ipv6_cidr_blocks: [], protocol: "tcp", to_port: 22 }]);
    expect(sg.before.ingress).toEqual([]);
    expect(bucket.orphan).toBe(true);
    expect(policy.after.policy).toEqual({ Statement: [{ Action: "*", Effect: "Allow", Resource: "*" }], Version: "2012-10-17" });
    expect(policy.before.policy).toEqual({ Statement: [{ Action: "ecs:UpdateService", Effect: "Allow", Resource: "*" }], Version: "2012-10-17" });
    expect(svc.after.desired_count).toBe(4);
  });

  it("finds what is wrong with the sample, and says nothing about the harmless change", () => {
    const r = review(parsePlan(SAMPLE_PLAN));
    expect(r.verdict).toBe("stop");
    expect(r.counts).toEqual({ create: 1, update: 3, delete: 1, replace: 1 });
    const t = r.findings.map((f) => f.title);
    expect(t).toContain("Replaced, and it holds data");
    expect(t).toContain("SSH open to the internet");
    expect(t).toContain("Full admin in a policy");
    expect(t).toContain("Looks like a rename, planned as a delete");
    expect(r.findings.some((f) => f.address === "aws_ecs_service.api")).toBe(false);
    expect(r.findings.find((f) => f.address === "aws_db_instance.orders")!.why).toContain("skip_final_snapshot");
  });

  it("survives colour codes, Windows line ends and CI timestamps", () => {
    const noisy = SAMPLE_PLAN.split("\n").map((l) => `2026-12-24T10:00:00.1234567Z \u001b[1m${l}\u001b[0m`).join("\r\n");
    expect(titles(noisy)).toEqual(titles(SAMPLE_PLAN));
  });

  it("reads terraform show -json", () => {
    const t = titles(
      json(
        change("aws_dynamodb_table.users", ["delete"], { name: "users" }, null),
        change("aws_lb.web", ["delete", "create"], { name: "web" }, { name: "web2" }, { replace_paths: [["name"]] }),
        change("aws_vpc_security_group_ingress_rule.pg", ["create"], null, { cidr_ipv4: "0.0.0.0/0", from_port: 5432, to_port: 5432, ip_protocol: "tcp" }),
        change("aws_vpc_security_group_ingress_rule.https", ["create"], null, { cidr_ipv4: "0.0.0.0/0", from_port: 443, to_port: 443, ip_protocol: "tcp" }),
        change("aws_iam_policy.x", ["create"], null, { policy: JSON.stringify({ Statement: { Effect: "Allow", Action: "*", Resource: "*" } }) }),
        change("aws_db_instance.a", ["update"], { engine_version: "14.9" }, { engine_version: "15.4", apply_immediately: true }),
        change("aws_instance.same", ["no-op"], {}, {}),
      ),
    );
    expect(t).toEqual([
      "stop: Deleted, and it holds data",
      "stop: PostgreSQL open to the internet",
      "stop: Full admin in a policy",
      "look: Replaced, with a gap",
      "look: Database restarts on apply",
      "note: Port 443 open to the internet",
    ]);
  });

  it("only reports a door this plan opens, not one that was open already", () => {
    const open = { ingress: [{ cidr_blocks: ["0.0.0.0/0"], from_port: 22, to_port: 22, protocol: "tcp" }] };
    expect(titles(json(change("aws_security_group.old", ["update"], open, { ...open, tags: { a: "b" } })))).toEqual([]);
    expect(titles(json(change("aws_security_group.all", ["create"], null, { ingress: [{ cidr_blocks: ["0.0.0.0/0"], from_port: 0, to_port: 0, protocol: "-1" }] })))).toEqual(["stop: Every port open to the internet"]);
  });

  it("offers a moved block only for a likely rename", () => {
    const one = parsePlan(json(change("aws_s3_bucket.a", ["delete"], { bucket: "x" }, null), change("aws_s3_bucket.b", ["create"], null, { bucket: "x" })));
    expect(renames(one.changes)).toEqual([{ from: "aws_s3_bucket.a", to: "aws_s3_bucket.b" }]);
    const two = parsePlan(json(change("aws_s3_bucket.a", ["delete"], { bucket: "x" }, null), change("aws_s3_bucket.b", ["create"], null, { bucket: "y" }), change("aws_s3_bucket.c", ["create"], null, { bucket: "z" })));
    expect(renames(two.changes)).toEqual([]);
  });

  it("knows when nothing changes, and warns about a plan that removes most things", () => {
    expect(review(parsePlan("No changes. Your infrastructure matches the configuration.")).verdict).toBe("clear");
    const many = Array.from({ length: 12 }, (_, i) => change(`aws_ssm_parameter.p${i}`, ["delete"], { name: `p${i}` }, null));
    expect(titles(json(...many))[0]).toBe("stop: 12 resources go away");
  });

  it("explains input it can't use", () => {
    expect(() => parsePlan("")).toThrow(/Paste a plan/);
    expect(() => parsePlan("hello there")).toThrow(/can't find any resource changes/);
    expect(() => parsePlan('{"version":4,"terraform_version":"1.9","resources":[]}')).toThrow(/state file/);
    expect(() => parsePlan('{"resource_changes": [')).toThrow(/cut off/);
    expect(() => parsePlan('{"@level":"info"}\n{"@level":"info"}')).toThrow(/log/);
    expect(() => parsePlan(json(null, { change: 4 }, { address: "x" }))).not.toThrow();
  });

  it("reads modules, indexes and blocks", () => {
    const p = parsePlan(`  # module.net["a"].aws_security_group.db[0] will be created
  + resource "aws_security_group" "db" {
      + name = "db -> main"
      + ingress {
          + cidr_blocks = ["0.0.0.0/0"]
          + from_port   = 3306
          + to_port     = 3306
          + protocol    = "tcp"
        }
      + tags = {
          + "Name" = "db"
        }
    }

Plan: 1 to add, 0 to change, 0 to destroy.`);
    expect(p.changes[0].type).toBe("aws_security_group");
    expect(p.changes[0].after).toMatchObject({ name: "db -> main", tags: { Name: "db" } });
    expect(review(p).findings[0].title).toBe("MySQL open to the internet");
  });

  it("writes a comment without the plan's values", () => {
    const md = toComment(review(parsePlan(SAMPLE_PLAN)), "https://x.test/terraform-plan");
    expect(md).toContain("aws_db_instance.orders");
    expect(md).not.toContain("c1x2y3");
  });
});
