import data from "@/data/projects.json";
import { projectSchema } from "@/lib/schemas";
import { toCardProject } from "@/lib/project-utils";

// Server-side project data: parsed once at build time. Client components receive
// CARD_PROJECTS (trimmed) as props instead of importing projects.json and zod.
export const PROJECTS = projectSchema.parse(data).projects;
export const CARD_PROJECTS = PROJECTS.map(toCardProject);
