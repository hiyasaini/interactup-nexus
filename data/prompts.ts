/** Official Speak Booth topics (app.js → genZTopics), grouped into categories by NEXUS. */
export const SPEAKING_TOPICS: { topic: string; category: TopicCategory }[] = [
  { topic: "Why pineapple on pizza is a masterclass in corporate casing strategy", category: "Fun" },
  { topic: "How to explain LinkedIn personal branding to your traditional grandmother", category: "Career" },
  { topic: "Should standard university degrees be replaced by startup casing chapter matches?", category: "Debate" },
  { topic: "Why making friends at a wellness lounge beats transactional professional networking", category: "Wellness" },
  { topic: "How impromptu public speaking conquered my stage fear in less than 3 days", category: "Speaking" },
  { topic: "The operations strategy behind running a viral virtual Gen-Z community hub", category: "Career" },
  { topic: "Why soft skills and emotional wellness are the ultimate modern hard skills", category: "Wellness" },
  { topic: "If you had to launch a startup with the peer sitting next to you, what would you co-create?", category: "Startup" },
  { topic: "Why CA/MBA students should swap card-swapping for authentic wellness circles", category: "Debate" },
  { topic: "How modern theatre and script-reading help builders overcome speaking anxiety", category: "Speaking" },
];

export type TopicCategory = "Fun" | "Career" | "Debate" | "Wellness" | "Speaking" | "Startup";
export const TOPIC_CATEGORIES: TopicCategory[] = ["Speaking", "Debate", "Career", "Wellness", "Startup", "Fun"];

/** Filler words and phrases, based on the list used by the official booth. */
export const FILLERS = [
  "um", "uh", "uhm", "er", "like", "you know", "actually", "basically", "literally",
  "sort of", "kind of", "i mean", "you see",
];

export type ChallengeCategory = "Pitch" | "Defend" | "Solve" | "Explain" | "Create" | "Impromptu";

export interface Challenge {
  id: string;
  category: ChallengeCategory;
  prompt: string;
  seconds: number;
  checklist: string[];
}

/** Challenge Engine prompts — original to NEXUS, written in InteractUp's themes. */
export const CHALLENGES: Challenge[] = [
  { id: "p1", category: "Pitch", prompt: "Pitch a startup that helps first-year students make one real friend in their first month.", seconds: 60, checklist: ["Named a specific user", "Stated the problem in one line", "Gave a concrete solution", "Said why now / why you"] },
  { id: "p2", category: "Pitch", prompt: "Pitch a product that turns a college canteen queue into something useful.", seconds: 60, checklist: ["Named a specific user", "Stated the problem in one line", "Gave a concrete solution", "Mentioned how it makes money"] },
  { id: "p3", category: "Pitch", prompt: "Pitch a service for small shopkeepers in a busy street market.", seconds: 60, checklist: ["Named a specific user", "Stated the problem in one line", "Gave a concrete solution", "Mentioned how it makes money"] },
  { id: "d1", category: "Defend", prompt: "Defend this opinion: group projects teach more than exams do.", seconds: 60, checklist: ["Took a clear side", "Gave two reasons", "Used an example", "Answered the obvious objection"] },
  { id: "d2", category: "Defend", prompt: "Defend this opinion: everyone should fail at something publicly once a year.", seconds: 60, checklist: ["Took a clear side", "Gave two reasons", "Used an example", "Answered the obvious objection"] },
  { id: "d3", category: "Defend", prompt: "Defend the side you disagree with: phones should be allowed in exams.", seconds: 60, checklist: ["Took a clear side", "Gave two reasons", "Used an example", "Answered the obvious objection"] },
  { id: "s1", category: "Solve", prompt: "A college fest sold 40% fewer tickets than last year. Give three hypotheses and how you'd test each.", seconds: 120, checklist: ["Three distinct hypotheses", "A test for each", "Prioritised one", "Named a metric"] },
  { id: "s2", category: "Solve", prompt: "A chai stall wants to raise profit 20% without raising prices. What do you try first?", seconds: 120, checklist: ["Split revenue vs cost", "At least two levers", "Picked one with reasoning", "Named a quick experiment"] },
  { id: "e1", category: "Explain", prompt: "Explain compound interest to a 10-year-old.", seconds: 60, checklist: ["No jargon", "Used an everyday example", "Checked understanding", "Under 100 words"] },
  { id: "e2", category: "Explain", prompt: "Explain what a startup valuation is, in plain language.", seconds: 60, checklist: ["No jargon", "Used an everyday example", "Said what it is not", "Under 100 words"] },
  { id: "c1", category: "Create", prompt: "List as many uses as you can for a single unused classroom on weekends.", seconds: 60, checklist: ["At least 8 ideas", "At least one surprising idea", "Ideas for different people", "Picked a favourite"] },
  { id: "c2", category: "Create", prompt: "Invent a ritual that would make a WhatsApp community feel like a family.", seconds: 60, checklist: ["Concrete and repeatable", "Cheap to run", "Includes newcomers", "Has a name"] },
  { id: "i1", category: "Impromptu", prompt: "Talk about the most underrated skill nobody teaches in college.", seconds: 30, checklist: ["Clear opening line", "One story or example", "Clear closing line", "Stayed on topic"] },
  { id: "i2", category: "Impromptu", prompt: "What would you say to yourself on your first day of college?", seconds: 30, checklist: ["Clear opening line", "One story or example", "Clear closing line", "Stayed on topic"] },
];

export const STARTUP_CHALLENGES = [
  "Design a way for students in different cities to co-build a project without meeting in person.",
  "Help a small coaching centre fill its empty afternoon batches.",
  "Reduce food waste in a college hostel mess by 30%.",
  "Make finding a co-founder with complementary skills take one week instead of one year.",
  "Help first-generation college students find internships.",
  "Turn a weekend speaking club into something sponsors would pay to support.",
  "Help local artisans in a craft market sell to people outside their city.",
  "Make mental-health support feel normal to ask for in a college WhatsApp group.",
];
