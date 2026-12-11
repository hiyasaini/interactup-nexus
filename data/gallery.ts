import { OFFICIAL } from "./links";

export type GalleryCategory = "talks" | "battles" | "videos" | "workshops";

export interface GalleryItem {
  id: string;
  type: "image" | "video";
  src: string;
  category: GalleryCategory;
  tag: string;
  title: string;
  desc: string;
}

export const GALLERY_CATEGORIES: { id: GalleryCategory | "all"; label: string }[] = [
  { id: "all", label: "All" },
  { id: "talks", label: "Leader Talks" },
  { id: "battles", label: "Debates & Battles" },
  { id: "videos", label: "Reels & Clips" },
  { id: "workshops", label: "Workshops & Meetups" },
];

const g = (file: string) => `${OFFICIAL.galleryBase}${file}`;

/**
 * The 19 archive items of the official Event Gallery (app.js → galleryItems).
 * Media is loaded from InteractUp's own host and is not re-hosted here.
 */
export const GALLERY: GalleryItem[] = [
  { id: "mock_press_samay", type: "video", src: g("mock_press_samay.mp4"), category: "videos", tag: "Reels & Clips", title: "Mock Press: Samay Raina Simulation", desc: "A mock press session demonstrating confident humour, body language and spontaneous speech." },
  { id: "mock_press_rahul", type: "video", src: g("mock_press_rahul.mp4"), category: "videos", tag: "Reels & Clips", title: "Mock Press: Rahul Gandhi Simulation", desc: "Student builders role-play a press conference under cross-examination." },
  { id: "jam_reel_1", type: "video", src: g("jam_reel_1.mp4"), category: "videos", tag: "Reels & Clips", title: "Reel: JAM 2.0 Speaking Clash", desc: "Recap of students working through stage anxiety in 60-second impromptu games." },
  { id: "jam_reel_2", type: "video", src: g("jam_reel_2.mp4"), category: "videos", tag: "Reels & Clips", title: "Reel 2: JAM 2.0 Speaking Clash", desc: "Fast-paced Just A Minute (JAM) rounds on stage presence." },
  { id: "inspire_agam", type: "image", src: g("inspire_agam.png"), category: "talks", tag: "Leader Talks", title: "Inspire Talk: Agam Agarwal", desc: "Tech lead Agam Agarwal on scaling operations and software frameworks." },
  { id: "inspire_rajeev", type: "image", src: g("inspire_rajeev.png"), category: "talks", tag: "Leader Talks", title: "Inspire Talk: Rajeev Tiwari", desc: "Strategic insights on leading teams and driving execution." },
  { id: "cfa_talk", type: "image", src: g("cfa_talk.png"), category: "talks", tag: "Leader Talks", title: "Leader Talk: CA & CFA", desc: "A session for CA and CFA aspirants on corporate casework." },
  { id: "volvo_talk", type: "image", src: g("volvo_talk.png"), category: "talks", tag: "Leader Talks", title: "Leader Talk: HR Lead, Volvo India", desc: "Recruitment psychology, resume reviews and corporate communication." },
  { id: "paytm_talk", type: "image", src: g("paytm_talk.png"), category: "talks", tag: "Leader Talks", title: "Leader Talk: VP, Paytm", desc: "Tech operations, scaling customer products and starting up early." },
  { id: "darpan_talk", type: "image", src: g("darpan_talk.png"), category: "talks", tag: "Leader Talks", title: "Leader Talk: Darpan Vashishtha", desc: "Corporate career blueprints, imposter syndrome and personal branding." },
  { id: "bain_talk", type: "image", src: g("bain_talk.png"), category: "talks", tag: "Leader Talks", title: "Leader Talk: VP, Bain & Company", desc: "Case interview frameworks and operations from a consulting leader." },
  { id: "speaking_battle_intense", type: "image", src: g("speaking_battle_intense.png"), category: "battles", tag: "Debates & Battles", title: "Intense Speaking Battle", desc: "An impromptu debating tournament designed to help students beat speaking anxiety." },
  { id: "speaking_battle", type: "image", src: g("speaking_battle.png"), category: "battles", tag: "Debates & Battles", title: "Weekly Speaking Battle", desc: "Weekend showcases where builders practise impromptu debates under Mrs. Shweta Shukla's coaching." },
  { id: "orators_arena", type: "image", src: g("orators_arena.png"), category: "battles", tag: "Debates & Battles", title: "The Orator's Arena Tournament", desc: "Speaking battles with dynamic topics and peer-evaluated scoring." },
  { id: "turncoat", type: "image", src: g("turncoat.png"), category: "battles", tag: "Debates & Battles", title: "Turncoat Debate Challenge", desc: "Turncoat rounds — argue both sides — to build mental agility." },
  { id: "hustle_market", type: "image", src: g("hustle_market.png"), category: "workshops", tag: "Workshops & Meetups", title: "Hustle & Market Masterclass", desc: "Marketing strategies, brand cases and startup ideation." },
  { id: "cv_review", type: "image", src: g("cv_review.png"), category: "workshops", tag: "Workshops & Meetups", title: "CV Review & Mock Interviews", desc: "One-on-one resume feedback and interview practice." },
  { id: "meetup_bangalore", type: "image", src: g("meetup_bangalore.png"), category: "workshops", tag: "Workshops & Meetups", title: "Professional Meetup Bangalore", desc: "An offline city mixer bringing CA, MBA and tech builders together in Bangalore." },
  { id: "startup_scaleup", type: "image", src: g("startup_scaleup.png"), category: "workshops", tag: "Workshops & Meetups", title: "StartUp to ScaleUp: Satya Mehta", desc: "Founding operations checklists, MVPs and pitch frameworks for early-stage builders." },
];
