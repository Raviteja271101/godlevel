/**
 * Levels — everything the /levels page shows lives here.
 *
 * THE RULE IS PENDING. All we know is "points decide the level". The
 * thresholds below are PLACEHOLDERS, and so is how points are earned (the
 * info panel says so). When the real rule is decided, change `levels` and
 * `levelFor` — nothing else reads the thresholds.
 */

export type Level = {
  id: number;
  label: string;
  /** Points needed to reach this level. */
  minPoints: number;
};

// PLACEHOLDER thresholds — replace with the real ones.
export const levels: Level[] = [
  { id: 1, label: "Level 01", minPoints: 0 },
  { id: 2, label: "Level 02", minPoints: 100 },
  { id: 3, label: "Level 03", minPoints: 300 },
  { id: 4, label: "Level 04", minPoints: 600 },
  { id: 5, label: "Level 05", minPoints: 1000 },
];

/** The highest level whose threshold the points reach. */
export const levelFor = (points: number): Level => {
  let current = levels[0];
  for (const level of levels) if (points >= level.minPoints) current = level;
  return current;
};

export type Member = {
  name: string;
  city: string;
  points: number;
};

/**
 * DEMO MEMBERS — invented, like the rest of the site's sample data. Replace
 * with real registrations once they are stored somewhere. Real members should
 * only appear here if they ticked "show my name on the board".
 */
export const members: Member[] = [
  { name: "Riya M.", city: "Mumbai", points: 1420 },
  { name: "Kabir S.", city: "Pune", points: 1105 },
  { name: "Ishaan D.", city: "Delhi", points: 840 },
  { name: "Meera N.", city: "Bengaluru", points: 715 },
  { name: "Zoya A.", city: "Mumbai", points: 640 },
  { name: "Arjun P.", city: "Mumbai", points: 520 },
  { name: "Tara B.", city: "Goa", points: 455 },
  { name: "Dev R.", city: "Ahmedabad", points: 380 },
  { name: "Naina V.", city: "Hyderabad", points: 310 },
  { name: "Rohan T.", city: "Pune", points: 240 },
  { name: "Anika G.", city: "Mumbai", points: 175 },
  { name: "Vihaan C.", city: "Jaipur", points: 130 },
  { name: "Sara H.", city: "Mumbai", points: 85 },
  { name: "Yash L.", city: "Thane", points: 40 },
  { name: "Mira K.", city: "Kolkata", points: 15 },
];

/**
 * The registration fee. The server charges THIS amount — what the browser
 * sends is never used for it.
 */
export const registration = {
  // PLACEHOLDER fee in rupees, GST included — replace with the real amount.
  fee: 499,
} as const;

/** The copy of the "How levels work" panel. */
export const howItWorks = {
  title: "How levels work",
  steps: [
    {
      title: "Register",
      body: "Join the board in three short steps: your details, your address, then the registration payment.",
    },
    {
      title: "Earn points",
      body: "Every member has a points total that grows as you take part with Godlevel. How points are earned is being finalised and will be published here.",
    },
    {
      title: "Move up",
      body: "Your points decide your level. Reach the next threshold and you move up. The board shows where everyone stands.",
    },
  ],
} as const;
