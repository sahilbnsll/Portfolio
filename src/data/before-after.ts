/** Two drawings of the same system, for the slider on its case study. Drawn in a 400 by 380 box. */
export type Box = { x: number; y: number; w: number; h?: number; text: string[]; tone?: "ink" | "flood" | "bad" | "plain" };
export type Drawing = {
  boxes: Box[];
  lines: [number, number, number, number][];
  notes?: { x: number; y: number; text: string; big?: boolean }[];
  says: string;
};

export const BEFORE_AFTER: Record<string, { before: Drawing; after: Drawing }> = {
  "cicd-optimization": {
    before: {
      says: "Before: lint, tests and build ran one after another, then a person released by hand. Each pull request took more than 25 minutes.",
      boxes: [
        { x: 40, y: 20, w: 150, text: ["Lint"] },
        { x: 40, y: 92, w: 150, text: ["Tests"] },
        { x: 40, y: 164, w: 150, text: ["Build"] },
        { x: 40, y: 236, w: 150, text: ["Weekly release,", "by hand"], h: 62, tone: "bad" },
      ],
      lines: [
        [115, 66, 115, 90],
        [115, 138, 115, 162],
        [115, 210, 115, 234],
      ],
      notes: [
        { x: 225, y: 150, text: "25+ min", big: true },
        { x: 225, y: 178, text: "one at a time" },
      ],
    },
    after: {
      says: "After: lint, tests and build run at the same time, every check must pass, and releases go out daily. A pull request takes under 8 minutes.",
      boxes: [
        { x: 20, y: 20, w: 112, text: ["Lint"] },
        { x: 144, y: 20, w: 112, text: ["Tests"] },
        { x: 268, y: 20, w: 112, text: ["Build"] },
        { x: 110, y: 112, w: 180, text: ["All must pass"], tone: "flood" },
        { x: 110, y: 204, w: 180, text: ["Daily release"], tone: "ink" },
      ],
      lines: [
        [76, 66, 150, 110],
        [200, 66, 200, 110],
        [324, 66, 250, 110],
        [200, 158, 200, 202],
      ],
      notes: [{ x: 200, y: 312, text: "under 8 min", big: true }],
    },
  },
  "data-pipeline": {
    before: {
      says: "Before: hand-run cron scripts and spreadsheets joined MySQL and MongoDB, and dashboards queried production PostgreSQL for 5 to 10 minutes.",
      boxes: [
        { x: 20, y: 20, w: 112, text: ["MySQL"] },
        { x: 144, y: 20, w: 112, text: ["MongoDB"] },
        { x: 268, y: 20, w: 112, text: ["PostgreSQL"] },
        { x: 30, y: 116, w: 210, text: ["Cron scripts,", "spreadsheets"], h: 62, tone: "bad" },
        { x: 110, y: 230, w: 180, text: ["Dashboards"] },
      ],
      lines: [
        [76, 66, 100, 114],
        [200, 66, 175, 114],
        [324, 66, 265, 228],
        [135, 178, 165, 228],
      ],
      notes: [{ x: 200, y: 330, text: "5–10 min a query", big: true }],
    },
    after: {
      says: "After: Dagster runs the loads on schedule with retries, dbt models the data in ClickHouse, and dashboards answer in under 100 milliseconds.",
      boxes: [
        { x: 20, y: 20, w: 112, text: ["MySQL"] },
        { x: 144, y: 20, w: 112, text: ["MongoDB"] },
        { x: 268, y: 20, w: 112, text: ["PostgreSQL"] },
        { x: 110, y: 100, w: 180, text: ["Dagster"], tone: "flood" },
        { x: 85, y: 176, w: 230, text: ["ClickHouse + dbt"], tone: "ink" },
        { x: 110, y: 252, w: 180, text: ["Dashboards"] },
      ],
      lines: [
        [76, 66, 140, 98],
        [200, 66, 200, 98],
        [324, 66, 260, 98],
        [200, 146, 200, 174],
        [200, 222, 200, 250],
      ],
      notes: [{ x: 200, y: 342, text: "under 0.1 s", big: true }],
    },
  },
  "auth0-migration": {
    before: {
      says: "Before: sign-ins passed through an AWS Cognito layer costing 15,000 dollars a year on the way to the old Auth0 tenant, while Rivafy accounts sat in a separate system.",
      boxes: [
        { x: 110, y: 20, w: 180, text: ["1,000+ users"] },
        { x: 24, y: 112, w: 168, text: ["AWS Cognito,", "$15k a year"], h: 62, tone: "bad" },
        { x: 24, y: 232, w: 168, text: ["Auth0 (Lynks)"] },
        { x: 226, y: 172, w: 154, text: ["Rivafy", "accounts"], h: 62 },
      ],
      lines: [
        [165, 66, 120, 110],
        [108, 174, 108, 230],
        [245, 66, 295, 170],
      ],
      notes: [{ x: 200, y: 336, text: "two of everything", big: true }],
    },
    after: {
      says: "After: every user signs in to one Auth0 tenant directly, without a password reset, and staff use AWS single sign-on.",
      boxes: [
        { x: 110, y: 20, w: 180, text: ["1,000+ users"] },
        { x: 95, y: 126, w: 210, text: ["One Auth0", "tenant (Rivafy)"], h: 66, tone: "ink" },
        { x: 110, y: 246, w: 180, text: ["AWS SSO"], tone: "flood" },
      ],
      lines: [
        [200, 66, 200, 124],
        [200, 192, 200, 244],
      ],
      notes: [{ x: 200, y: 344, text: "no password resets", big: true }],
    },
  },
  "merchant-platform": {
    before: {
      says: "Before: every merchant went through one FTP server into a shared storage bucket.",
      boxes: [
        { x: 110, y: 20, w: 180, text: ["Merchants"] },
        { x: 110, y: 120, w: 180, text: ["One FTP server"], tone: "bad" },
        { x: 95, y: 220, w: 210, text: ["One shared bucket"] },
      ],
      lines: [
        [200, 66, 200, 118],
        [200, 166, 200, 218],
      ],
      notes: [{ x: 200, y: 326, text: "one thing to break", big: true }],
    },
    after: {
      says: "After: more than 500 merchants use a fleet of SFTP servers, and each has its own locked prefix and encryption key.",
      boxes: [
        { x: 100, y: 20, w: 200, text: ["500+ merchants"] },
        { x: 20, y: 114, w: 112, text: ["SFTP"], tone: "flood" },
        { x: 144, y: 114, w: 112, text: ["SFTP"], tone: "flood" },
        { x: 268, y: 114, w: 112, text: ["SFTP"], tone: "flood" },
        { x: 20, y: 210, w: 112, text: ["Merchant A,", "own key"], h: 62, tone: "ink" },
        { x: 144, y: 210, w: 112, text: ["Merchant B,", "own key"], h: 62, tone: "ink" },
        { x: 268, y: 210, w: 112, text: ["Merchant C,", "own key"], h: 62, tone: "ink" },
      ],
      lines: [
        [150, 66, 90, 112],
        [200, 66, 200, 112],
        [250, 66, 310, 112],
        [76, 160, 76, 208],
        [200, 160, 200, 208],
        [324, 160, 324, 208],
      ],
      notes: [{ x: 200, y: 336, text: "nobody shares", big: true }],
    },
  },
};
