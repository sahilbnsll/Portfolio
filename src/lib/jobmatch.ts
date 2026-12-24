import { AREAS, GAPS, type Area, type ToolSpec } from "@/lib/jobmatch-gaps";

/*
 * Reads a job description against what this portfolio can show. No model and no upload: a list of
 * what tech roles ask for, each with the proof I have, or an honest "not yet" and the closest thing
 * I do have. What I have is below; the rest of the industry is in jobmatch-gaps.ts.
 * jobmatch.test.ts keeps both lists true to the résumé data.
 */

export type Proof = { label: string; href: string };
export type Term = {
  id: string;
  area: Area;
  name: string;
  /** what it's called in job ads */
  find: Finder;
  /** a gap's tools, each found on its own: the ad's own words are what gets listed */
  tools?: { name: string; find: Finder }[];
  have?: { note: string; proof: Proof };
  /** for things I don't have: the closest thing I do */
  near?: string;
};

const MERCHANT = { label: "The merchant platform", href: "/projects/merchant-platform" };
const IAC = { label: "Moving to Terraform", href: "/projects/iac-migration" };
const CICD = { label: "Faster pipelines", href: "/projects/cicd-optimization" };
const OBS = { label: "The observability platform", href: "/projects/observability-platform" };
const DATA = { label: "The data pipeline", href: "/projects/data-pipeline" };
const AUTH = { label: "The Auth0 migration", href: "/projects/auth0-migration" };
const ZABE = { label: "The LinkedIn pipeline", href: "/projects/zabesync" };
const RESUME = { label: "The résumé", href: "/resume" };

const HAVE: Term[] = [
  {
    id: "aws",
    area: "cloud",
    name: "AWS",
    find: /\baws\b|amazon web services|\bec2\b/i,
    have: { note: "Four AWS environments at Buyogo, and a multi-account foundation at BNY Finserv.", proof: MERCHANT },
  },
  {
    id: "k8s",
    area: "cloud",
    name: "Kubernetes",
    find: /\bkubernetes\b|\bk8s\b|\beks\b/i,
    have: { note: "Ran multi-tenant EKS with Helm, Karpenter and the Cluster Autoscaler.", proof: MERCHANT },
  },
  {
    id: "ecs",
    area: "cloud",
    name: "Amazon ECS and Fargate",
    find: /\becs\b|\bfargate\b/i,
    have: { note: "Deploys BNYPay's services to ECS; Fargate Spot was part of a 40% cost cut.", proof: RESUME },
  },
  { id: "helm", area: "delivery", name: "Helm", find: /\bhelm\b/i, have: { note: "Helm releases across 20+ repositories.", proof: RESUME } },
  {
    id: "gitops",
    area: "delivery",
    name: "GitOps and ArgoCD",
    find: /\bargo ?cd\b|\bgitops\b/i,
    have: { note: "ArgoCD and Helm took deployments from 15 to 6 minutes.", proof: RESUME },
  },
  {
    id: "docker",
    area: "delivery",
    name: "Docker",
    find: /\bdocker\b|containeri[sz]ation|\bcontainers\b/i,
    have: {
      note: "Daily work, and a long guide from first container to multi-stage builds.",
      proof: { label: "The Docker essay", href: "/blog/everything-docker-from-basic-containers-to-multi-stage-builds" },
    },
  },
  {
    id: "terraform",
    area: "delivery",
    name: "Terraform",
    find: /\bterraform\b|\bopentofu\b/i,
    have: { note: "Moved a whole platform into it; environments came up 70% faster.", proof: IAC },
  },
  {
    id: "terragrunt",
    area: "delivery",
    name: "Terragrunt",
    find: /\bterragrunt\b/i,
    have: {
      note: "Wrote about where it helps and where it doesn't.",
      proof: { label: "The Terragrunt essay", href: "/blog/terragrunt-is-not-a-silver-bullet" },
    },
  },
  {
    id: "iac",
    area: "delivery",
    name: "Infrastructure as code",
    find: /infrastructure[- ]as[- ]code|\biac\b/i,
    have: { note: "Every change through a reviewed pull request with its plan.", proof: IAC },
  },
  {
    id: "cfn",
    area: "delivery",
    name: "CloudFormation",
    find: /\bcloudformation\b/i,
    have: { note: "Took over CloudFormation stacks and brought them under Terraform.", proof: IAC },
  },
  {
    id: "cicd",
    area: "delivery",
    name: "CI/CD",
    find: /\bci ?\/ ?cd\b|continuous (integration|delivery|deployment)|\bpipelines?\b/i,
    have: { note: "From weekly releases by hand to daily ones.", proof: CICD },
  },
  {
    id: "gha",
    area: "delivery",
    name: "GitHub Actions",
    find: /\bgithub actions\b/i,
    have: { note: "Parallel checks in under 8 minutes, down from more than 25.", proof: CICD },
  },
  {
    id: "jenkins",
    area: "delivery",
    name: "Jenkins",
    find: /\bjenkins\b/i,
    have: {
      note: "Set it up on a private EC2 instance and wrote down how.",
      proof: { label: "The Jenkins essay", href: "/blog/access-jenkins-running-on-ec2-with-only-private-ip-on-web" },
    },
  },
  {
    id: "prom",
    area: "observability",
    name: "Prometheus and Grafana",
    find: /\bprometheus\b|\bgrafana\b/i,
    have: { note: "Golden-signal dashboards for every service; problems found 60% sooner.", proof: OBS },
  },
  {
    id: "cloudwatch",
    area: "observability",
    name: "CloudWatch",
    find: /\bcloudwatch\b/i,
    have: { note: "AWS metrics and central logs, beside Prometheus.", proof: OBS },
  },
  {
    id: "obs",
    area: "observability",
    name: "Monitoring and observability",
    find: /\bobservability\b|\bmonitoring\b|\balerting\b/i,
    have: {
      note: "Alerts routed by severity, and tested before they're trusted.",
      proof: { label: "The observability essay", href: "/blog/observability-oncall-actually-uses" },
    },
  },
  {
    id: "oncall",
    area: "observability",
    name: "On-call and incidents",
    find: /\bon[- ]call\b|incident (response|management)|root[- ]cause|post-?mortems?/i,
    have: { note: "Led incident response, and published what went wrong.", proof: { label: "The incident reports", href: "/incidents" } },
  },
  {
    id: "sre",
    area: "observability",
    name: "SRE and SLOs",
    find: /\bsre\b|site reliability|\bsl[oi]s?\b|error budgets?/i,
    have: { note: "SLIs per service, and 99.99% availability for a multi-tenant platform.", proof: OBS },
  },
  {
    id: "cost",
    area: "cloud",
    name: "Cloud cost",
    find: /\bfinops\b|cost (optimi[sz]ation|management|reduction|efficien)|optimi[sz]\w+ (cloud |aws |infrastructure )?costs?/i,
    have: { note: "Cut an AWS bill by 40%, more than $40K a year.", proof: { label: "The savings estimator", href: "/aws-savings" } },
  },
  {
    id: "network",
    area: "systems",
    name: "Networking",
    find: /\bnetworking\b|\bvpcs?\b|\bload balanc\w+|\bdns\b/i,
    have: { note: "VPCs, private access and balancers for SFTP and HTTPS.", proof: MERCHANT },
  },
  {
    id: "linux",
    area: "systems",
    name: "Linux",
    find: /\blinux\b|\bunix\b/i,
    have: { note: "Servers, SSH and per-merchant isolation on them.", proof: MERCHANT },
  },
  {
    id: "iam",
    area: "security",
    name: "IAM and least privilege",
    find: /\biam\b|least[- ]privilege|access (control|management)/i,
    have: { note: "Account isolation, single sign-on and narrow roles.", proof: AUTH },
  },
  {
    id: "sso",
    area: "security",
    name: "Auth0 and single sign-on",
    find: /\bauth0\b|\bsso\b|single sign-on|\boidc\b|\bsaml\b/i,
    have: { note: "Moved 1,000+ users between tenants without a password reset.", proof: AUTH },
  },
  {
    id: "devsecops",
    area: "security",
    name: "Security in the pipeline",
    find: /\bdevsecops\b|\btrivy\b|vulnerability scan\w*|\bsast\b|\bdast\b/i,
    have: { note: "Security gates in the pipelines at Qapita.", proof: RESUME },
  },
  { id: "python", area: "languages", name: "Python", find: /\bpython\b/i, have: { note: "Automation and data pipelines.", proof: DATA } },
  {
    id: "bash",
    area: "languages",
    name: "Shell scripting",
    find: /\bbash\b|shell script\w*/i,
    have: { note: "The glue in most of the work here.", proof: RESUME },
  },
  {
    id: "sql",
    area: "databases",
    name: "PostgreSQL, MySQL and SQL",
    find: /\bpostgres(ql)?\b|\bmysql\b|\bsql\b|\brds\b/i,
    have: {
      note: "Ran them, moved data out of them, and wrote about how they fail.",
      proof: { label: "The connection essay", href: "/blog/the-hpa-connection-tax-why-horizontal-scaling-is-crashing-your-database" },
    },
  },
  { id: "mongo", area: "databases", name: "MongoDB", find: /\bmongo(db)?\b/i, have: { note: "A source for the ClickHouse warehouse.", proof: DATA } },
  {
    id: "data",
    area: "data",
    name: "Data pipelines",
    find: /\bdagster\b|\bdbt\b|\bclickhouse\b|\belt\b|\betl\b|data (engineering|pipelines?)/i,
    have: { note: "Dagster, dbt and ClickHouse: queries from minutes to under 100 ms.", proof: DATA },
  },
  {
    id: "multitenant",
    area: "cloud",
    name: "Multi-tenant SaaS",
    find: /multi[- ]tenan\w+/i,
    have: { note: "500+ merchants on one platform, each kept apart.", proof: MERCHANT },
  },
  {
    id: "jira",
    area: "product",
    name: "Jira",
    find: /\bjira\b|\batlassian\b/i,
    have: {
      note: "Set up Jira Service Management from nothing at BNY Finserv.",
      proof: { label: "The service desk", href: "/projects/bnypay-jira-service-desk" },
    },
  },
  {
    id: "frontend",
    area: "frontend",
    name: "TypeScript, React and Next.js",
    find: /\btypescript\b|\breact(\.?js)?\b|\bnext\.?js\b/i,
    have: { note: "This site, and several others.", proof: { label: "How this site is built", href: "/uses" } },
  },
  {
    id: "ai",
    area: "ml",
    name: "LLM and AI tooling",
    find: /\bllms?\b|generative ai|\bgen ?ai\b|ai agents?/i,
    have: { note: "Built a résumé tool and the assistant on this site.", proof: { label: "LumaCV", href: "/projects/lumacv" } },
  },
  {
    id: "serverless",
    area: "cloud",
    name: "Lambda and serverless",
    find: /\blambda\b|\bserverless\b/i,
    have: { note: "A Lambda router files every merchant's upload.", proof: MERCHANT },
  },
  {
    id: "s3",
    area: "cloud",
    name: "Amazon S3",
    find: /\bs3\b|object storage/i,
    have: { note: "Encrypted storage with a key and a prefix for each tenant.", proof: MERCHANT },
  },
  {
    id: "vercel",
    area: "cloud",
    name: "Vercel",
    find: /\bvercel\b|\bnetlify\b/i,
    have: { note: "This site deploys there on every merge.", proof: { label: "How this site is built", href: "/uses" } },
  },
  {
    id: "ha",
    area: "cloud",
    name: "High availability",
    find: /high[- ]availability|highly available|fault[- ]toleran\w+|zero[- ]downtime/i,
    have: { note: "99.99% for a platform that takes 1,000+ uploads a day.", proof: MERCHANT },
  },
  {
    id: "dr",
    area: "cloud",
    name: "Disaster recovery",
    find: /disaster recovery|\brto\b|\brpo\b/i,
    have: { note: "Environments that rebuild from code instead of from memory.", proof: IAC },
  },
  {
    id: "autoscaling",
    area: "cloud",
    name: "Autoscaling",
    find: /auto[- ]?scal\w+|\bkarpenter\b/i,
    have: {
      note: "Karpenter on EKS, and an essay on what scaling does to a database.",
      proof: { label: "The connection essay", href: "/blog/the-hpa-connection-tax-why-horizontal-scaling-is-crashing-your-database" },
    },
  },
  {
    id: "codebuild",
    area: "delivery",
    name: "AWS CodeBuild",
    find: /\bcode ?build\b/i,
    have: { note: "Trivy gates there stopped 95% of critical vulnerabilities.", proof: RESUME },
  },
  {
    id: "azdo",
    area: "delivery",
    name: "Azure DevOps",
    find: /\bazure (devops|pipelines|repos)\b/i,
    have: { note: "Built CI/CD in it as an intern at Xebia, in 2022.", proof: RESUME },
  },
  {
    id: "git",
    area: "delivery",
    name: "Git",
    find: /\bgit\b|\bgithub\b(?! (actions|copilot))|version control/i,
    have: { note: "Protected branches, reviews and controlled promotion at BNY Finserv.", proof: RESUME },
  },
  {
    id: "microservices",
    area: "backend",
    name: "Microservices",
    find: /micro-?services?/i,
    have: { note: "The same golden signals across 20+ services.", proof: OBS },
  },
  {
    id: "queues",
    area: "backend",
    name: "Message queues",
    find: /\bsqs\b|message (queues?|brokers?)/i,
    have: { note: "SQS in the Terraform modules every environment is built from.", proof: RESUME },
  },
  {
    id: "webhooks",
    area: "backend",
    name: "REST APIs and webhooks",
    find: /\brest(ful)?[ -]?apis?\b|\brestful\b|\bwebhooks?\b|api (integration|design|development)/i,
    have: { note: "Discord, Google Drive and LinkedIn joined into one pipeline.", proof: ZABE },
  },
  {
    id: "node",
    area: "backend",
    name: "Node.js",
    find: /\bnode(\.?js)?\b(?!s)/i,
    have: { note: "A command-line tool published on npm.", proof: { label: "Claude Superpack", href: "/projects/claude-superpack" } },
  },
  {
    id: "web",
    area: "frontend",
    name: "JavaScript, HTML and CSS",
    find: /\bjavascript\b|\bhtml5?\b|\bcss3?\b|\btailwind\b/i,
    have: { note: "Client sites and my own, designed and built.", proof: { label: "The Work page", href: "/projects" } },
  },
  {
    id: "a11y",
    area: "frontend",
    name: "Accessibility, speed and SEO",
    find: /\bwcag\b|\baccessibility\b|\bseo\b|core web vitals|web performance|\blighthouse\b/i,
    have: { note: "The festival site scores 100 for accessibility.", proof: { label: "IAAF 2026", href: "/projects/iaaf-2026" } },
  },
  {
    id: "pwa",
    area: "frontend",
    name: "Progressive web apps",
    find: /\bpwas?\b|progressive web|offline[- ]first/i,
    have: { note: "A fitness tracker that works with no connection.", proof: { label: "FitPal", href: "/projects/fitpal" } },
  },
  {
    id: "dynamo",
    area: "databases",
    name: "DynamoDB",
    find: /\bdynamo ?db\b/i,
    have: { note: "Holds the merchant platform's list of tenants.", proof: MERCHANT },
  },
  {
    id: "redis",
    area: "databases",
    name: "Redis",
    find: /\bredis\b|\belasticache\b/i,
    have: { note: "Rate limits for LumaCV's AI routes, on Upstash.", proof: { label: "LumaCV", href: "/projects/lumacv" } },
  },
  {
    id: "supabase",
    area: "databases",
    name: "Supabase",
    find: /\bsupabase\b/i,
    have: { note: "Keeps a publishing pipeline from posting twice.", proof: ZABE },
  },
  {
    id: "metabase",
    area: "analytics",
    name: "Metabase",
    find: /\bmetabase\b/i,
    have: { note: "Dashboards for business users over ClickHouse.", proof: DATA },
  },
  {
    id: "browser-tests",
    area: "testing",
    name: "Playwright and Selenium",
    find: /\bplaywright\b|\bselenium\b|(browser|end-to-end|e2e) (test|automation)\w*/i,
    have: { note: "Smoke tests in the pipeline, and a bot that runs every day.", proof: { label: "The Naukri bot", href: "/projects/naukri-bot" } },
  },
  {
    id: "unit-tests",
    area: "testing",
    name: "Automated testing",
    find: /\bjest\b|\bvitest\b|\bpytest\b|(unit|integration|automated|smoke) test\w*|test automation|\btdd\b/i,
    have: { note: "Unit and smoke tests in parallel on every pull request.", proof: CICD },
  },
  {
    id: "automation",
    area: "business",
    name: "Workflow automation",
    find: /\bn8n\b|(workflow|process) automation/i,
    have: { note: "An n8n pipeline that drafts, asks a person, then publishes.", proof: ZABE },
  },
  {
    id: "writing",
    area: "product",
    name: "Technical writing",
    find: /technical (writing|documentation)|\bdocumentation\b|\brunbooks?\b/i,
    have: { note: "Essays on what broke, what it cost and what fixed it.", proof: { label: "The essays", href: "/blog" } },
  },
  {
    id: "degree",
    area: "credentials",
    name: "A bachelor's degree",
    find: /bachelor|\bb\.?\s?tech\b|\bB\.?S\.? (in|degree)|(degree|graduate) in (computer|engineering|it\b|information)|(computer science|engineering) degree|\bundergraduate degree/i,
    have: { note: "B.Tech in Computer Science and Engineering, UPES, 2023.", proof: { label: "Education", href: "/about" } },
  },
];

type Finder = { test: (text: string) => boolean };
const escaped = (s: string) => s.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
function finder(spec: ToolSpec): { name: string; find: Finder } {
  if (typeof spec === "string") return { name: spec, find: new RegExp(`(?<![\\w.])${escaped(spec)}(?![\\w+#])`, "i") };
  const [name, ...patterns] = spec;
  return { name, find: { test: (t) => patterns.some((p) => p.test(t)) } };
}

export const TERMS: Term[] = [
  ...HAVE,
  ...GAPS.map(([id, area, near, specs]): Term => {
    const tools = specs.map(finder);
    return { id, area, name: tools.map((t) => t.name).join(", "), find: { test: (t) => tools.some((x) => x.find.test(t)) }, near, tools };
  }),
];
/** How many separate tools and practices the list knows. */
export const KNOWN = HAVE.length + GAPS.reduce((n, g) => n + g[3].length, 0);

/** What the ad is for, from its title words first and its tools second. */
const TITLES: [Area, RegExp][] = [
  ["ml", /\b(data scientist|(machine learning|ml|ai|deep learning|nlp|computer vision) (engineer|researcher|scientist|developer))/i],
  ["mobile", /\b(ios|android|mobile( app)?|flutter|react native) (engineer|developer)/i],
  ["frontend", /\bfront[- ]?end (engineer|developer)|\b(ui|react|angular|vue) (engineer|developer)/i],
  ["backend", /\bback[- ]?end (engineer|developer)|\b(java|python|php|\.net|node(\.js)?|golang|ruby) developer/i],
  ["data", /\bdata (engineer|architect)|\betl developer/i],
  ["analytics", /\b(data|business intelligence|bi|product|marketing) analyst|\banalytics engineer/i],
  ["databases", /\bdatabase administrator|\bdba\b/i],
  ["testing", /\b(qa|quality assurance|test( automation)?) (engineer|analyst|lead)|\bsdet\b/i],
  ["design", /\b(product|ux|ui|ui\/ux|graphic|visual|interaction) designer/i],
  ["product", /\b(product|project|program(me)?|delivery) manager|\bscrum master|\bproduct owner/i],
  ["security", /\b(security|soc) (engineer|analyst|architect)|\bpenetration tester|\bethical hacker/i],
  ["systems", /\bnetwork (engineer|administrator|architect)|\bsystems? administrator/i],
  ["business", /\b(salesforce|sap|servicenow|erp|crm) (developer|consultant|administrator|admin|architect)/i],
  ["support", /\b(it|desktop|technical) support|\bhelp ?desk/i],
  ["embedded", /\b(embedded|firmware|hardware|fpga|robotics|electronics) (software )?engineer/i],
  ["games", /\b(game|unity|unreal|gameplay|graphics) (developer|programmer|engineer|designer)/i],
  ["chain", /\b(blockchain|web3|smart contract|solidity) (engineer|developer)/i],
  ["delivery", /\b(devops|devsecops|platform|site reliability|infrastructure|release|build) engineer|\bsre\b/i],
  ["cloud", /\bcloud (engineer|architect|administrator)/i],
];
/** The fields I'd call my own. */
const MINE = new Set<Area>(["cloud", "delivery", "observability"]);
const NOT_A_FIELD = new Set<Area>(["languages", "credentials"]);

/** First DevOps job, June 2023. */
export const SINCE = Date.UTC(2023, 5, 1);
export const yearsSince = (now: number) => (now - SINCE) / (365.25 * 86_400_000);

/** The most years the ad asks for as a minimum. "3-5 years" asks for 3. */
export function yearsAsked(text: string): number | null {
  const found = [...text.matchAll(/(\d{1,2})\s*(?:\+|plus)?\s*(?:(?:-|–|—|to)\s*\d{1,2}\s*\+?\s*)?(?:years?|yrs?)\b(?!\s*(?:ago|old|in business))/gi)]
    .map((m) => Number(m[1]))
    .filter((n) => n > 0 && n <= 15);
  return found.length ? Math.max(...found) : null;
}

export type Match = {
  have: Term[];
  miss: Term[];
  years: { asked: number; mine: number; ok: boolean } | null;
  verdict: "strong" | "good" | "partial" | "weak" | "unclear";
  /** the field the ad is mostly about, when that isn't mine: "machine learning" */
  field: string | null;
};

function fieldOf(text: string, asked: Term[]): Area | null {
  const score = new Map<Area, number>();
  const add = (a: Area, n: number) => score.set(a, (score.get(a) ?? 0) + n);
  // an ad opens with its title; further down, other roles are only colleagues
  for (const [area, re] of TITLES) if (re.test(text.trim().slice(0, 200))) add(area, 4);
  for (const t of asked) if (!NOT_A_FIELD.has(t.area)) add(t.area, 1);
  const top = [...score].sort((a, b) => b[1] - a[1])[0];
  return top && top[1] >= 3 ? top[0] : null;
}

export function match(text: string, now: number): Match {
  const asked = TERMS.filter((t) => t.find.test(text));
  const have = asked.filter((t) => t.have);
  // a gap names the tools the ad named, not the whole family
  const miss = asked
    .filter((t) => !t.have)
    .map((t) => ({
      ...t,
      name:
        (t.tools ?? [])
          .filter((x) => x.find.test(text))
          .map((x) => x.name)
          .join(", ") || t.name,
    }));
  const field = fieldOf(text, asked);
  const want = yearsAsked(text);
  const mine = yearsSince(now);
  const years = want ? { asked: want, mine, ok: mine >= want } : null;
  const share = asked.length ? have.length / asked.length : 0;
  const verdict =
    // counted by tool: "Figma, Sketch and prototyping" is one kind of gap, but plainly a design ad
    have.length + miss.reduce((n, t) => n + t.name.split(", ").length, 0) < 3
      ? "unclear"
      : share >= 0.8
        ? years && mine < want! - 1
          ? "good"
          : "strong"
        : share >= 0.6
          ? "good"
          : share >= 0.35
            ? "partial"
            : "weak";
  return { have, miss, years, verdict, field: field && !MINE.has(field) && verdict !== "strong" ? AREAS[field] : null };
}

export const VERDICT: Record<Match["verdict"], { title: string; says: string }> = {
  strong: { title: "We should talk.", says: "Most of what this role asks for is work I've done and can show." },
  good: { title: "A good fit, with gaps.", says: "The core of the role is here. The gaps are listed too, so you can judge them." },
  partial: { title: "Half a fit.", says: "Some of this is my work and some isn't. Look at which half matters to you." },
  weak: { title: "Probably not me.", says: "Most of what this role asks for isn't what I do. I'd rather say so here than in an interview." },
  unclear: { title: "Not enough to go on.", says: "I found fewer than three requirements I recognise. Paste the whole ad, with its requirements." },
};

/** What DevOps, platform and cloud ads ask for most, to tick one by one on /recruiter. */
export const MUST_HAVES = [
  "AWS", "Kubernetes", "Terraform", "Docker", "CI/CD", "GitHub Actions", "Jenkins", "GitLab", "Helm", "ArgoCD", "Linux", "Networking",
  "Python", "Bash", "Go", "Java", "Prometheus", "Grafana", "Datadog", "On-call", "DevSecOps", "IAM", "FinOps", "PostgreSQL", "MongoDB",
  "Kafka", "Serverless", "Google Cloud", "Azure", "Ansible", "React", "Machine learning",
];

/** The comparison as plain text, for a hiring manager or a tracking system. */
export function toReport(m: Match, site: string): string {
  return [
    `Sahil Bansal: ${m.have.length} of ${m.have.length + m.miss.length} requirements matched`,
    m.years ? `Experience: asks for ${m.years.asked} years, has ${m.years.mine.toFixed(1)}` : "",
    "",
    "Matches:",
    ...m.have.map((t) => `- ${t.name}: ${t.have!.note} ${site}${t.have!.proof.href}`),
    ...(m.miss.length ? ["", "Gaps:", ...m.miss.map((t) => `- ${t.name}${t.near ? ` (closest: ${t.near})` : ""}`)] : []),
    "",
    `CV: ${site}/resume.pdf`,
  ]
    .join("\n")
    .replace(/\n{3,}/g, "\n\n");
}

/** The start of a letter, for the contact page. Names what matched; never the ad's text. */
export function toLetter(m: Match): string {
  return `Hi Sahil,\n\nWe have a role that asks for ${m.have
    .slice(0, 5)
    .map((t) => t.name)
    .join(", ")}.${
    m.miss.length
      ? ` It also asks for ${m.miss
          .slice(0, 3)
          .map((t) => t.name)
          .join(", ")}, which I'd like to talk about.`
      : ""
  }\n\n`;
}

export const SAMPLE_JOB = `Senior DevOps Engineer

We're looking for someone to own our cloud platform.

What you'll need
- 3+ years in a DevOps, SRE or platform role
- Strong AWS experience, including EKS, IAM and VPC networking
- Infrastructure as code with Terraform
- CI/CD with GitHub Actions or GitLab
- Monitoring with Prometheus, Grafana or Datadog
- Scripting in Python, Bash or Go
- Comfortable with on-call and incident response

Nice to have
- Kafka
- Experience cutting cloud costs (FinOps)`;
