import { OFFICIAL } from "./links";

export type AnnouncementStatus = "current" | "archived";

export interface Announcement {
  id: string;
  kind: "Fluency chapter" | "Meetup" | "Milestone" | "Application" | "Workshop" | "Update";
  title: string;
  body: string;
  published: string; // ISO month or date
  /** Only "current" if verified as still valid. Static fallback content is archived. */
  status: AnnouncementStatus;
  link?: { label: string; href: string };
}

/**
 * Static fallback for the NEXUS Live Feed — the three announcements published on the
 * official site in May 2026. They are time-sensitive and could not be verified as still
 * valid in December 2026, so they are marked archived. In production the feed reads the
 * `announcements` table, which only admins can write to.
 */
export const STATIC_ANNOUNCEMENTS: Announcement[] = [
  {
    id: "ann-fluency-may26",
    kind: "Fluency chapter",
    title: "Mrs. Shukla's fluency chapters opened Mon/Wed slots",
    body: "Two slots were announced for the intensive impromptu-speaking coaching batches, capped at 4 people per batch.",
    published: "2026-05",
    status: "archived",
    link: { label: "Fluency coaching form", href: OFFICIAL.fluencyForm },
  },
  {
    id: "ann-blr-may26",
    kind: "Meetup",
    title: "Connect Circle: Bangalore city chapter meetup",
    body: "An offline Bangalore mixer for CA, MBA and tech builders was announced for the following weekend.",
    published: "2026-05",
    status: "archived",
    link: { label: "Official WhatsApp community", href: OFFICIAL.whatsappCommunity },
  },
  {
    id: "ann-5000-may26",
    kind: "Milestone",
    title: "InteractUp crosses 5,000 members",
    body: "InteractUp reported 5,000 members, over 400 business casing outlines solved and 300+ students helped with stage anxiety.",
    published: "2026-05",
    status: "archived",
  },
];
