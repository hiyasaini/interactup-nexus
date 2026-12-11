import { z } from "zod";

const text = (min: number, max: number, label: string) =>
  z.string().trim().min(min, `${label} needs at least ${min} characters`).max(max, `${label} must be under ${max} characters`);
const email = z.string().trim().email("Enter a valid email address").max(200);
const phone = z.string().trim().regex(/^[+0-9 ()-]{7,20}$/, "Enter a valid phone or WhatsApp number");

export const STAGES = ["Idea", "Validating", "Building MVP", "Launched", "Growing"] as const;

export const startupSchema = z.object({
  name: text(2, 80, "Your name"),
  email,
  projectName: text(2, 80, "Project name"),
  problem: text(20, 1200, "Problem"),
  solution: text(20, 1200, "Solution"),
  audience: text(3, 300, "Target audience"),
  stage: z.enum(STAGES, { message: "Choose a stage" }),
  skills: z.array(z.string().trim().min(1).max(40)).min(1, "Add at least one skill you need").max(12),
  collaborators: text(3, 400, "Desired collaborators"),
  pitch: text(20, 600, "Pitch"),
  consent: z.literal(true, { message: "Please confirm InteractUp may contact you about this submission" }),
});
export type StartupInput = z.infer<typeof startupSchema>;

export const institutionSchema = z.object({
  institution: text(2, 160, "University / college name"),
  coordinator: text(2, 120, "Faculty / coordinator"),
  email,
  phone,
  cohortSize: z.coerce.number().int().min(20, "Cohorts start at 20 students").max(5000),
  days: z.coerce.number().int().min(2, "Programmes run 2–7 days").max(7, "Programmes run 2–7 days"),
  preferredMonth: text(3, 40, "Preferred month"),
  notes: z.string().trim().max(1000).optional().or(z.literal("")),
  consent: z.literal(true, { message: "Please confirm InteractUp may contact you" }),
});
export type InstitutionInput = z.infer<typeof institutionSchema>;

export const AUDIENCES = ["Student", "College", "Company", "Community or entrepreneur"] as const;
export const partnerSchema = z.object({
  audience: z.enum(AUDIENCES),
  name: text(2, 120, "Name"),
  organisation: z.string().trim().max(160).optional().or(z.literal("")),
  email,
  interest: text(3, 120, "Area of interest"),
  message: text(20, 1500, "Message"),
  consent: z.literal(true, { message: "Please confirm InteractUp may contact you" }),
});
export type PartnerInput = z.infer<typeof partnerSchema>;

export const newsletterSchema = z.object({ email });

export const MAX_DECK_BYTES = 10 * 1024 * 1024;
export const DECK_TYPES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "application/vnd.ms-powerpoint",
];
