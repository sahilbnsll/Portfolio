import { JSM_VISUALS } from "@/components/projects/jsm-visuals";
import { AUTOMATION_VISUALS } from "@/components/projects/automation-visuals";
import { PLATFORM_VISUALS } from "@/components/projects/platform-visuals";
import { OPS_VISUALS } from "@/components/projects/ops-visuals";
import { WEB_VISUALS } from "@/components/projects/web-visuals";

/**
 * Every picture a "What I built" card can show, by id. A project names its pictures in
 * `projects.json` (`detail.features[].visual`); `src/lib/project-visuals.test.ts` checks that each
 * id exists here and that each picture belongs to exactly one project.
 */
export const PROJECT_VISUALS: Record<string, () => JSX.Element> = {
  ...JSM_VISUALS,
  ...AUTOMATION_VISUALS,
  ...PLATFORM_VISUALS,
  ...OPS_VISUALS,
  ...WEB_VISUALS,
};
