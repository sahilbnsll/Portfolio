import { dbReady, logDb, rpc } from "@/lib/db";
import { answer } from "@/lib/request";

/** How many players of the on-call game ended on each rank, so a result can say where it stands. */
export const dynamic = "force-dynamic";
let kept: { at: number; totals: unknown } | null = null;

export async function GET() {
  if (!dbReady()) return answer(200, {});
  if (!kept || Date.now() - kept.at > 60_000) {
    try {
      kept = { at: Date.now(), totals: await rpc("totals", { prefix: "oncall-rank-" }) };
    } catch (e) {
      logDb("ranks", e);
      return answer(200, {});
    }
  }
  return answer(200, kept.totals);
}
