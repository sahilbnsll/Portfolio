/*
 * Reads a Terraform plan in the browser and points at what deserves a second look. Takes either
 * `terraform show -json tfplan` or the text `terraform plan` prints. Both become the same list of
 * changes with `before` and `after` objects, so every rule is written once. Pure and unit-tested.
 */

export type Action = "create" | "update" | "delete" | "replace" | "read" | "forget" | "no-op";
type Obj = Record<string, unknown>;
export type Change = {
  address: string;
  type: string;
  action: Action;
  before: Obj;
  after: Obj;
  /** the attributes that force a replacement */
  forces: string[];
  /** deleted because the code for it is gone (often a rename) */
  orphan: boolean;
  /** the new one is made before the old one goes */
  createFirst: boolean;
};
export type Plan = { changes: Change[]; format: "json" | "text" };
export type Level = "stop" | "look" | "note";
export type Finding = { level: Level; title: string; address: string; why: string; check: string; code?: string };
export type Review = { findings: Finding[]; counts: Record<"create" | "update" | "delete" | "replace", number>; verdict: Level | "clear" };

export const MAX_PLAN_BYTES = 12 * 1024 * 1024;
export class PlanError extends Error {}

const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);
const typeOf = (address: string) => {
  const parts = address.replace(/\[[^\]]*\]/g, "").split(".");
  while (parts[0] === "module") parts.splice(0, 2);
  return parts[0] === "data" ? `data.${parts[1]}` : parts[0];
};

/* ---------- JSON ---------- */

function fromJson(data: unknown): Plan {
  if (!isObj(data)) throw new PlanError("That's JSON, but not a Terraform plan.");
  if (!Array.isArray(data.resource_changes)) {
    if ("terraform_version" in data && ("resources" in data || "values" in data))
      throw new PlanError("That looks like a state file, not a plan. Run `terraform plan -out=tfplan`, then `terraform show -json tfplan`.");
    if ("format_version" in data && "planned_values" in data) return { changes: [], format: "json" };
    throw new PlanError("That's JSON, but it has no `resource_changes`. It should come from `terraform show -json tfplan`.");
  }
  const changes: Change[] = [];
  for (const r of data.resource_changes) {
    if (!isObj(r) || !isObj(r.change)) continue;
    const c = r.change;
    const acts = Array.isArray(c.actions) ? c.actions.map(String) : [];
    const action: Action =
      acts.includes("delete") && acts.includes("create")
        ? "replace"
        : ((["create", "update", "delete", "read", "forget"] as const).find((a) => acts.includes(a)) ?? "no-op");
    changes.push({
      address: String(r.address ?? ""),
      type: String(r.type ?? typeOf(String(r.address ?? ""))),
      action,
      before: isObj(c.before) ? c.before : {},
      after: isObj(c.after) ? c.after : {},
      forces: Array.isArray(c.replace_paths) ? c.replace_paths.map((p) => (Array.isArray(p) ? p.join(".") : String(p))) : [],
      orphan: /no_resource_config|no_module/.test(String(r.action_reason ?? "")),
      createFirst: acts[0] === "create" && acts.includes("delete"),
    });
  }
  return { changes, format: "json" };
}

/* ---------- the text `terraform plan` prints ---------- */

const HEADER =
  /^\s*# (\S.*?) (will be created|will be destroyed|will be updated in-place|must be replaced|will be replaced, as requested|will be read during apply|will no longer be managed by Terraform.*|is tainted, so (?:it )?must be replaced|has moved to .+)\s*$/;
type Frame = { before: Obj | unknown[] | null; after: Obj | unknown[] | null };
const UNKNOWN = Symbol("unknown");

function value(raw: string): unknown {
  const s = raw.trim().replace(/,$/, "");
  if (/^\(known after apply/.test(s)) return UNKNOWN;
  if (/^\(sensitive/.test(s)) return "(sensitive value)";
  try {
    return JSON.parse(s);
  } catch {
    return s;
  }
}

/** Splits `a -> b`, ignoring arrows inside quotes. */
function arrow(s: string): [string, string] | null {
  let quoted = false;
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '"' && s[i - 1] !== "\\") quoted = !quoted;
    else if (!quoted && s.startsWith(" -> ", i)) return [s.slice(0, i), s.slice(i + 4)];
  }
  return null;
}

function put(into: Obj | unknown[] | null, name: string | null, v: unknown, block = false) {
  if (!into || v === UNKNOWN) return;
  if (Array.isArray(into)) into.push(v);
  else if (name) {
    // nested blocks repeat: they are lists in the JSON format too
    if (block) (Array.isArray(into[name]) ? (into[name] as unknown[]) : ((into[name] = []) as unknown[])).push(v);
    else into[name] = v;
  }
}

/** The body of one resource in the plan's text, as before and after. */
function body(lines: string[]): Pick<Change, "before" | "after" | "forces"> {
  const before: Obj = {};
  const after: Obj = {};
  const forces: string[] = [];
  const stack: Frame[] = [{ before, after }];
  for (const full of lines) {
    const forced = /# forces replacement/.test(full);
    const line = full.replace(/\s+# (forces replacement|whitespace changes?).*$/, "").trim();
    if (!line || line.startsWith("#")) continue;
    const m = /^(-\/\+|\+\/-|[+\-~]|<=)?\s*(.*)$/.exec(line)!;
    const mark = m[1] ?? "";
    const text = m[2];
    if (/^resource "|^data "/.test(text)) continue;
    if (/^[}\])]/.test(text)) {
      // `}` and `)` close a frame; the resource's own closing brace is the last one
      if (stack.length > 1) stack.pop();
      continue;
    }
    const top = stack[stack.length - 1];
    const open = /^(?:("?[^"\s=]+"?)\s*(=)?\s*)?(jsonencode\(|\[|\{)$/.exec(text);
    const attr = /^("[^"]+"|[\w./:@-]+)\s*=\s*(.*)$/.exec(text);
    const name = (open?.[1] ?? attr?.[1] ?? "").replace(/"/g, "") || null;
    if (forced && name) forces.push(name);
    if (open) {
      if (open[3] === "jsonencode(") {
        // the encoded value is the one item inside: let it land under this attribute's name
        const holder = (side: Obj | unknown[] | null): Obj | unknown[] | null =>
          !side || !name
            ? null
            : (new Proxy([] as unknown[], { get: (t, k) => (k === "push" ? (v: unknown) => put(side, name, v) : Reflect.get(t, k)) }) as unknown[]);
        stack.push({ before: mark === "+" ? null : holder(top.before), after: mark === "-" ? null : holder(top.after) });
        continue;
      }
      const make = () => (open[3] === "[" ? [] : ({} as Obj));
      const block = Boolean(name) && !open[2];
      const b = mark === "+" ? null : make();
      const a = mark === "-" ? null : make();
      if (b) put(top.before, name, b, block);
      if (a) put(top.after, name, a, block);
      stack.push({ before: top.before && b, after: top.after && a });
      continue;
    }
    const raw = attr ? attr[2] : text;
    const parts = arrow(raw);
    if (parts) {
      put(top.before, name, value(parts[0]));
      const next = value(parts[1]);
      if (next !== null) put(top.after, name, next);
    } else {
      if (mark !== "+") put(top.before, name, value(raw));
      if (mark !== "-") put(top.after, name, value(raw));
    }
  }
  return { before, after, forces };
}

function fromText(text: string): Plan {
  const lines = text.split("\n");
  const heads: { at: number; address: string; says: string }[] = [];
  let end = lines.length;
  for (let i = 0; i < lines.length; i++) {
    if (/^\s*(Plan: \d|Changes to Outputs:|No changes\.)/.test(lines[i])) {
      end = Math.min(end, i);
      if (heads.length) break;
      end = lines.length;
      continue;
    }
    const m = HEADER.exec(lines[i]);
    if (m) heads.push({ at: i, address: m[1], says: m[2] });
  }
  if (!heads.length) {
    if (/No changes\.|Your infrastructure matches the configuration/.test(text)) return { changes: [], format: "text" };
    throw new PlanError(
      "I can't find any resource changes in that. Paste everything `terraform plan` printed, or the output of `terraform show -json tfplan`.",
    );
  }
  const changes = heads.map((h, i): Change => {
    const own = lines.slice(h.at + 1, heads[i + 1]?.at ?? end);
    const sign = own.find((l) => /^\s*(-\/\+|\+\/-|[+\-~]|<=) (resource|data) "/.test(l))?.trim() ?? "";
    const action: Action = /created/.test(h.says)
      ? "create"
      : /destroyed/.test(h.says)
        ? "delete"
        : /replaced/.test(h.says)
          ? "replace"
          : /in-place/.test(h.says)
            ? "update"
            : /read/.test(h.says)
              ? "read"
              : /no longer/.test(h.says)
                ? "forget"
                : /^~/.test(sign)
                  ? "update"
                  : "no-op";
    return {
      address: h.address,
      type: typeOf(h.address),
      action,
      ...body(own),
      orphan: own.some((l) => /# \(because .* is not in configuration\)/.test(l)),
      createFirst: sign.startsWith("+/-"),
    };
  });
  return { changes, format: "text" };
}

export function parsePlan(input: string): Plan {
  // colour codes, Windows line ends, a CI log's timestamps
  // eslint-disable-next-line no-control-regex
  const text = input
    .replace(/^\uFEFF/, "")
    .replace(/\u001b\[[0-9;]*m/g, "")
    .replace(/\r\n?/g, "\n")
    .replace(/^\d{4}-\d\d-\d\dT[\d:.]+Z /gm, "")
    .trim();
  if (!text) throw new PlanError("Paste a plan first.");
  if (text.startsWith("{") || text.startsWith("[")) {
    let data: unknown;
    try {
      data = JSON.parse(text);
    } catch {
      if (/^\{"@level"/.test(text))
        throw new PlanError(
          "That's the output of `terraform plan -json`, which is a log. Save the plan with `-out=tfplan`, then run `terraform show -json tfplan`.",
        );
      throw new PlanError("That JSON is cut off or damaged. Copy the whole output of `terraform show -json tfplan`.");
    }
    return fromJson(data);
  }
  return fromText(text);
}

/* ---------- the rules ---------- */

/** What is lost when one of these goes. */
const HOLDS: [RegExp, string][] = [
  [
    /^aws_(db_instance|rds_cluster|docdb_cluster|neptune_cluster|redshift_cluster)$|^google_sql_database_instance$|^azurerm_(mssql|mysql_flexible|postgresql_flexible|postgresql)_server$|^azurerm_mssql_database$/,
    "the database and everything in it",
  ],
  [/^aws_dynamodb_table$|^google_bigtable_instance$|^azurerm_cosmosdb_account$/, "the table and every item in it"],
  [/^aws_s3_bucket$|^google_storage_bucket$|^azurerm_storage_(account|container)$/, "the bucket, and its name can be taken by someone else"],
  [
    /^aws_(ebs_volume|efs_file_system|fsx_\w+)$|^google_compute_disk$|^azurerm_managed_disk$|^kubernetes_persistent_volume(_claim)?(_v1)?$/,
    "the files on the disk",
  ],
  [/^aws_kms_key$|^google_kms_crypto_key$|^azurerm_key_vault(_key)?$/, "the key, and with it everything encrypted by it"],
  [/^aws_secretsmanager_secret$|^google_secret_manager_secret$/, "the secret's value"],
  [/^aws_(elasticsearch|opensearch)_domain$/, "the search index"],
  [/^aws_cognito_user_pool$/, "every user account; passwords can't be exported"],
  [/^aws_ecr_repository$|^google_artifact_registry_repository$/, "the images your services pull"],
  [/^aws_(elasticache_\w+|msk_cluster|mq_broker)$/, "whatever is cached or queued in it"],
  [/^random_(password|id|string)$|^tls_private_key$/, "the value; everything using it gets a new one"],
];

const SERVES: [RegExp, string][] = [
  [/^aws_eks_cluster$|^google_container_cluster$|^azurerm_kubernetes_cluster$/, "the whole cluster and every workload on it"],
  [/^aws_eks_node_group$|^google_container_node_pool$/, "every pod on these nodes, at once"],
  [/^aws_(lb|alb|elb|lb_listener|alb_listener|lb_target_group)$/, "traffic: its address changes too"],
  [/^aws_cloudfront_distribution$/, "the site in front of it, for as long as it takes to deploy again"],
  [/^aws_route53_(zone|record)$|^google_dns_\w+$|^azurerm_dns_\w+$/, "the name; caches keep the old answer for a while"],
  [/^aws_(vpc|subnet|nat_gateway|internet_gateway|route_table|vpn_connection|ec2_transit_gateway)$/, "the network under everything inside it"],
  [/^aws_(ecs_service|ecs_cluster|instance|autoscaling_group|lambda_function|apigatewayv2_api|api_gateway_rest_api)$/, "the service while it's gone"],
  [/^aws_eip$/, "the address, for good; partner allowlists may name it"],
  [/^aws_iam_(role|user|policy|instance_profile)$/, "access for anything still using it"],
  [/^aws_acm_certificate$/, "HTTPS on whatever uses it"],
];

const PORTS: Record<number, string> = {
  22: "SSH",
  23: "Telnet",
  445: "SMB",
  1433: "SQL Server",
  2379: "etcd",
  3306: "MySQL",
  3389: "Remote Desktop",
  5432: "PostgreSQL",
  5601: "Kibana",
  5672: "RabbitMQ",
  6379: "Redis",
  6443: "the Kubernetes API",
  8080: "an app port",
  9090: "Prometheus",
  9200: "Elasticsearch",
  9092: "Kafka",
  11211: "Memcached",
  27017: "MongoDB",
};
const WORLD = /^(0\.0\.0\.0\/0|::\/0|\*|Internet|Any)$/i;

const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : v === undefined || v === null || v === "" ? [] : [v]);
const num = (v: unknown) => (typeof v === "number" ? v : typeof v === "string" && /^-?\d+$/.test(v) ? Number(v) : null);
const truthy = (v: unknown) => v === true || v === "true";

type Rule = { from: number | null; to: number | null; protocol: string };
/** Every way in from anywhere that this resource allows. */
function openings(type: string, o: Obj): Rule[] {
  const rule = (r: Obj, sources: unknown[]): Rule[] =>
    sources.flatMap(list).some((s) => WORLD.test(String(s)))
      ? [{ from: num(r.from_port), to: num(r.to_port), protocol: String(r.protocol ?? r.ip_protocol ?? "tcp") }]
      : [];
  if (type === "aws_security_group" || type === "aws_default_security_group")
    return list(o.ingress).flatMap((r) => (isObj(r) ? rule(r, [r.cidr_blocks, r.ipv6_cidr_blocks]) : []));
  if (type === "aws_security_group_rule") return o.type === "egress" ? [] : rule(o, [o.cidr_blocks, o.ipv6_cidr_blocks]);
  if (type === "aws_vpc_security_group_ingress_rule") return rule(o, [o.cidr_ipv4, o.cidr_ipv6]);
  if (type === "google_compute_firewall") {
    if (o.direction === "EGRESS" || !list(o.source_ranges).some((s) => WORLD.test(String(s)))) return [];
    return list(o.allow).flatMap((a) => {
      if (!isObj(a)) return [];
      const ports = list(a.ports);
      return (ports.length ? ports : ["0-65535"]).map((p) => {
        const [f, t] = String(p).split("-").map(Number);
        return { from: f, to: t ?? f, protocol: String(a.protocol ?? "tcp") };
      });
    });
  }
  if (type === "azurerm_network_security_rule") {
    if (/outbound/i.test(String(o.direction)) || /deny/i.test(String(o.access)) || !WORLD.test(String(o.source_address_prefix))) return [];
    return [...list(o.destination_port_range), ...list(o.destination_port_ranges)].map((p) => {
      if (p === "*") return { from: 0, to: 65535, protocol: "tcp" };
      const [f, t] = String(p).split("-").map(Number);
      return { from: f, to: t ?? f, protocol: String(o.protocol ?? "tcp") };
    });
  }
  return [];
}
const everything = (r: Rule) => /^(-1|all|\*)$/i.test(r.protocol) || r.from === null || (r.to ?? 0) - r.from > 1000;
const web = (r: Rule) => !everything(r) && r.from === r.to && (r.from === 80 || r.from === 443);
const key = (r: Rule) => `${r.protocol}:${r.from}-${r.to}`;

/** IAM statements, whether the policy is a string or already an object. */
function statements(o: Obj): Obj[] {
  const out: Obj[] = [];
  for (const k of ["policy", "assume_role_policy", "inline_policy"]) {
    for (const entry of list(o[k])) {
      let doc: unknown = isObj(entry) && "policy" in entry ? entry.policy : entry;
      if (typeof doc === "string") {
        try {
          doc = JSON.parse(doc);
        } catch {
          continue;
        }
      }
      if (isObj(doc)) out.push(...list(doc.Statement).filter(isObj));
    }
  }
  return out;
}
const anyone = (s: Obj) => s.Principal === "*" || (isObj(s.Principal) && list(s.Principal.AWS).includes("*"));
const allows = (s: Obj) => s.Effect !== "Deny";

const quote = (names: string[]) => names.map((n) => `\`${n}\``).join(", ");

function reviewChange(c: Change): Finding[] {
  const out: Finding[] = [];
  const add = (level: Level, title: string, why: string, check: string, code?: string) =>
    out.push({ level, title, address: c.address, why, check, ...(code ? { code } : {}) });
  const gone = c.action === "delete" || c.action === "replace";
  const b = c.before;
  const a = c.after;

  if (gone) {
    const holds = HOLDS.find(([re]) => re.test(c.type))?.[1];
    const serves = SERVES.find(([re]) => re.test(c.type))?.[1];
    const because = c.forces.length ? ` The change to ${quote(c.forces)} can't be made in place.` : "";
    if (holds) {
      const last = truthy(b.skip_final_snapshot) || truthy(a.skip_final_snapshot);
      add(
        "stop",
        c.action === "replace" ? "Replaced, and it holds data" : "Deleted, and it holds data",
        `You lose ${holds}.${because}${c.action === "replace" ? " The new one starts empty." : ""}${last ? " `skip_final_snapshot` is on, so AWS won't keep a last copy." : ""}`,
        c.orphan
          ? "If you only renamed or moved it in the code, a `moved` block keeps the real one."
          : "Take a backup you have restored once, and make sure this is on purpose. Then guard it:",
        c.orphan ? undefined : "lifecycle {\n  prevent_destroy = true\n}",
      );
    } else if (serves) {
      add(
        c.action === "replace" && c.createFirst ? "note" : "look",
        c.action === "replace" ? (c.createFirst ? "Replaced, new one first" : "Replaced, with a gap") : "Deleted while something may use it",
        `This takes away ${serves}.${because}`,
        c.action === "replace"
          ? c.createFirst
            ? "The new one is made before the old one goes. Check that traffic moves over in between."
            : "The old one goes before the new one is ready. If its name allows two at once, turn the order round:"
          : "Find out who still uses it before it goes.",
        c.action === "replace" && !c.createFirst ? "lifecycle {\n  create_before_destroy = true\n}" : undefined,
      );
    }
  }
  if (c.action === "delete" || c.action === "read" || c.action === "no-op" || c.action === "forget") return out;

  const old = new Set(openings(c.type, b).map(key));
  const rules = openings(c.type, a).filter((r) => c.action === "create" || !old.has(key(r)));
  for (const r of rules) {
    if (web(r)) {
      add(
        "note",
        `Port ${r.from} open to the internet`,
        "Normal for a public load balancer, wrong for anything behind one.",
        "Check that this is the front door.",
      );
      continue;
    }
    const known = Object.entries(PORTS).filter(([p]) => r.from !== null && r.to !== null && Number(p) >= r.from && Number(p) <= r.to);
    add(
      "stop",
      everything(r)
        ? "Every port open to the internet"
        : `${known[0] ? known[0][1].replace(/^the |^an /, "") : `Port ${r.from}`} open to the internet`,
      `Anyone can reach ${everything(r) ? "every port" : r.from === r.to ? `port ${r.from}` : `ports ${r.from}–${r.to}`}. New addresses are scanned within minutes.`,
      "Allow a security group or your own range, or use Session Manager for shell access.",
    );
  }

  const now = (k: string) => a[k];
  const turned = (k: string, to: boolean) =>
    truthy(now(k)) === to && now(k) !== undefined && (c.action === "create" || c.action === "replace" || truthy(b[k]) !== to);
  if (turned("publicly_accessible", true))
    add(
      "stop",
      "Database gets a public address",
      "`publicly_accessible` puts it on the internet, with only its security group and password in the way.",
      "Keep it private and connect through your network.",
    );
  if (
    /^aws_s3_bucket_public_access_block$/.test(c.type) &&
    ["block_public_acls", "block_public_policy", "ignore_public_acls", "restrict_public_buckets"].some((k) => a[k] === false && b[k] !== false)
  )
    add(
      "stop",
      "Bucket's public-access guard comes off",
      "With this off, one wrong policy makes every object readable by anyone.",
      "Serve public files through CloudFront and leave all four settings on.",
    );
  if (typeof a.acl === "string" && /^public-read/.test(a.acl) && b.acl !== a.acl)
    add(
      "stop",
      "Bucket readable by anyone",
      `\`acl = "${a.acl}"\` lists and serves its objects to the internet.`,
      "Serve public files through CloudFront instead.",
    );
  if (c.type === "aws_eks_cluster") {
    const vpc = list(a.vpc_config).find(isObj);
    const was = list(b.vpc_config).find(isObj);
    const wide = (v?: Obj) =>
      Boolean(v) &&
      truthy(v!.endpoint_public_access) &&
      (!list(v!.public_access_cidrs).length || list(v!.public_access_cidrs).some((s) => WORLD.test(String(s))));
    if (wide(vpc) && (c.action !== "update" || !wide(was)))
      add(
        "look",
        "Cluster API reachable from anywhere",
        "The Kubernetes API answers the whole internet. It still asks for credentials, but it's one leaked key away.",
        "Set `public_access_cidrs`, or make the endpoint private.",
      );
  }

  const wasOpen = new Set(statements(b).map((s) => JSON.stringify(s)));
  for (const s of statements(a)) {
    if (!allows(s) || wasOpen.has(JSON.stringify(s))) continue;
    if (anyone(s) && !s.Condition)
      add(
        "stop",
        c.type === "aws_iam_role" ? "Anyone on AWS can become this role" : "Policy lets anyone in",
        'Its principal is `"*"` and there is no condition to narrow it.',
        "Name the accounts or services that need it.",
      );
    else if (list(s.Action).includes("*") && list(s.Resource).includes("*"))
      add(
        "stop",
        "Full admin in a policy",
        '`Action: "*"` on `Resource: "*"` is the whole account.',
        "List the actions it uses. IAM Access Analyzer can write that list from CloudTrail.",
      );
    else if (list(s.Action).some((x) => /^[a-z0-9-]+:\*$/i.test(String(x))) && list(s.Resource).includes("*"))
      add(
        "look",
        "Wide permissions",
        `${quote(
          list(s.Action)
            .map(String)
            .filter((x) => /:\*$/.test(x))
            .slice(0, 3),
        )} on every resource.`,
        "Narrow the actions or name the resources.",
      );
  }
  if (typeof a.policy_arn === "string" && /:policy\/AdministratorAccess$/.test(a.policy_arn) && b.policy_arn !== a.policy_arn)
    add("stop", "AdministratorAccess attached", "Whoever holds this role or user can do anything in the account.", "Attach only what the job needs.");

  for (const k of ["storage_encrypted", "encrypted", "at_rest_encryption_enabled", "enable_encryption_at_rest"])
    if (a[k] === false && (c.action !== "update" || b[k] !== false))
      add(
        "look",
        "Not encrypted at rest",
        `\`${k}\` is false. For most databases and disks, turning it on later means making a new one.`,
        "Turn it on now, while there is nothing to move.",
      );
  if (c.action === "update") {
    if (truthy(b.deletion_protection) && a.deletion_protection === false)
      add("look", "Deletion protection comes off", "This is usually step one of deleting it.", "Check the next plan, too.");
    const bumps = ["engine_version", "instance_class", "allocated_storage", "parameter_group_name", "node_type"].filter(
      (k) => a[k] !== undefined && b[k] !== undefined && a[k] !== b[k],
    );
    if (/^aws_(db_instance|rds_cluster|rds_cluster_instance|elasticache_\w+)$/.test(c.type) && bumps.some((k) => k !== "allocated_storage"))
      add(
        "look",
        truthy(a.apply_immediately) ? "Database restarts on apply" : "Database restarts in its window",
        `Changing ${quote(bumps)} means a restart or a failover${truthy(a.apply_immediately) ? ", and `apply_immediately` is on" : ", in the next maintenance window"}.`,
        "Pick a quiet hour and tell whoever is on call.",
      );
    if (typeof b.version === "string" && typeof a.version === "string" && b.version !== a.version && c.type === "aws_eks_cluster")
      add("look", "Kubernetes upgrade", `From ${b.version} to ${a.version}. It can't be undone.`, "Check removed APIs and add-on versions first.");
  }
  if (
    c.action === "create" &&
    /^aws_(nat_gateway|eks_cluster|msk_cluster|redshift_cluster|opensearch_domain|vpn_connection|fsx_\w+)$|^google_container_cluster$/.test(c.type)
  )
    add("note", "Costs money while idle", "It's billed by the hour from the moment it exists, used or not.", "Worth knowing in a test account.");
  return out;
}

/** A deleted resource whose code is gone, and a new one of the same type: most likely one thing, renamed. */
export function renames(changes: Change[]): { from: string; to: string }[] {
  const pairs: { from: string; to: string }[] = [];
  const news = changes.filter((c) => c.action === "create");
  for (const d of changes.filter((c) => c.action === "delete")) {
    const same = news.filter((n) => n.type === d.type && !pairs.some((p) => p.to === n.address));
    const twins = changes.filter((c) => c.action === "delete" && c.type === d.type);
    const label = (o: Obj) =>
      ["bucket", "identifier", "name", "cluster_identifier", "function_name"].map((k) => o[k]).find((v) => typeof v === "string");
    const match =
      same.find((n) => label(n.after) !== undefined && label(n.after) === label(d.before)) ??
      (same.length === 1 && twins.length === 1 ? same[0] : undefined);
    if (match) pairs.push({ from: d.address, to: match.address });
  }
  return pairs;
}

const RANK: Record<Level, number> = { stop: 0, look: 1, note: 2 };

export function review(plan: Plan): Review {
  const counts = { create: 0, update: 0, delete: 0, replace: 0 };
  for (const c of plan.changes) if (c.action in counts) counts[c.action as keyof typeof counts]++;
  const findings: Finding[] = [];
  for (const r of renames(plan.changes))
    findings.push({
      level: "look",
      title: "Looks like a rename, planned as a delete",
      address: r.from,
      why: `Terraform will delete \`${r.from}\` and make \`${r.to}\` from nothing, because the name in the code changed.`,
      check: "If they're the same thing, tell Terraform so and nothing is touched:",
      code: `moved {\n  from = ${r.from}\n  to   = ${r.to}\n}`,
    });
  findings.push(...plan.changes.flatMap(reviewChange));
  const gone = counts.delete + counts.replace;
  if (gone >= 10 && gone >= plan.changes.length / 3)
    findings.push({
      level: "stop",
      title: `${gone} resources go away`,
      address: "the whole plan",
      why: "A plan that removes this much is often the wrong workspace, a missing variable file or a module that didn't load.",
      check: "Check the workspace and the -var-file before anything else.",
      code: "terraform workspace show",
    });
  // many of the same finding (say, forty rules) read better together: keep order within a level
  const sorted = findings
    .map((f, n) => ({ f, n }))
    .sort((x, y) => RANK[x.f.level] - RANK[y.f.level] || x.n - y.n)
    .map((x) => x.f);
  return { findings: sorted, counts, verdict: sorted[0]?.level ?? "clear" };
}

export const VERDICT: Record<Review["verdict"], { title: string; says: string }> = {
  stop: { title: "Don't apply this yet.", says: "At least one change loses data or opens a door. Read the first ones closely." },
  look: { title: "Look twice.", says: "Nothing here loses data or opens a door, but something will restart, disappear or widen." },
  note: { title: "Looks fine.", says: "Only small things to know about." },
  clear: { title: "Nothing stands out.", says: "None of my checks found a problem. A person should still read it." },
};

/** For a pull request. No values from the plan, only names. */
export function toComment(r: Review, url: string): string {
  const n = r.counts;
  const label: Record<Level, string> = { stop: "Stop", look: "Look", note: "Note" };
  return [
    `### Terraform plan: ${VERDICT[r.verdict].title}`,
    "",
    `${n.create} to create, ${n.update} to change, ${n.replace} to replace, ${n.delete} to delete.`,
    "",
    ...r.findings.map((f) => `- [ ] **${label[f.level]}: ${f.title}** (\`${f.address}\`)\n  ${f.why} ${f.check.replace(/:$/, ".")}`),
    ...(r.findings.length ? [""] : []),
    `Checked with ${url}. It reads the plan only, so it can't see what depends on these outside Terraform.`,
  ].join("\n");
}

export const SAMPLE_PLAN = `Terraform used the selected providers to generate the following execution
plan. Resource actions are indicated with the following symbols:
  + create
  ~ update in-place
  - destroy
-/+ destroy and then create replacement

Terraform will perform the following actions:

  # aws_db_instance.orders must be replaced
-/+ resource "aws_db_instance" "orders" {
      ~ address             = "orders.c1x2y3.eu-west-1.rds.amazonaws.com" -> (known after apply)
        engine              = "postgres"
      ~ identifier          = "orders" -> "orders-prod" # forces replacement
        instance_class      = "db.r6g.large"
        skip_final_snapshot = true
        # (41 unchanged attributes hidden)
    }

  # aws_security_group.bastion will be updated in-place
  ~ resource "aws_security_group" "bastion" {
        id      = "sg-0a1b2c3d4e5f"
      ~ ingress = [
          + {
              + cidr_blocks      = [
                  + "0.0.0.0/0",
                ]
              + description      = "temporary, for debugging"
              + from_port        = 22
              + ipv6_cidr_blocks = []
              + protocol         = "tcp"
              + to_port          = 22
            },
        ]
        name    = "bastion"
        # (7 unchanged attributes hidden)
    }

  # aws_s3_bucket.invoices will be destroyed
  # (because aws_s3_bucket.invoices is not in configuration)
  - resource "aws_s3_bucket" "invoices" {
      - bucket        = "acme-invoices" -> null
      - force_destroy = false -> null
      - id            = "acme-invoices" -> null
    }

  # aws_s3_bucket.invoice_archive will be created
  + resource "aws_s3_bucket" "invoice_archive" {
      + bucket        = "acme-invoices"
      + force_destroy = false
      + id            = (known after apply)
    }

  # aws_iam_role_policy.deployer will be updated in-place
  ~ resource "aws_iam_role_policy" "deployer" {
        id     = "deployer:deploy"
        name   = "deploy"
      ~ policy = jsonencode(
          ~ {
              ~ Statement = [
                  ~ {
                      ~ Action   = "ecs:UpdateService" -> "*"
                        Effect   = "Allow"
                        Resource = "*"
                    },
                ]
                Version   = "2012-10-17"
            }
        )
    }

  # aws_ecs_service.api will be updated in-place
  ~ resource "aws_ecs_service" "api" {
      ~ desired_count = 3 -> 4
        name          = "api"
        # (15 unchanged attributes hidden)
    }

Plan: 2 to add, 3 to change, 2 to destroy.
`;
