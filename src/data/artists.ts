export type Artist = {
  name: string;
  role: string;
  based: string;
  image: string;
  bio: string;
  links: { label: string; href: string }[];
  /** Part of the core collective, as opposed to a guest booking. */
  signed?: boolean;
};

const social = (name: string) => [
  { label: "Instagram", href: "https://instagram.com" },
  { label: "YouTube", href: "https://youtube.com" },
  { label: "TikTok", href: `https://www.tiktok.com/search?q=${encodeURIComponent(name)}` },
];

export const artists: Artist[] = [
  {
    name: "Azimuth",
    role: "B-Boy / Breaking",
    based: "Lisbon, PT",
    image: "/media/artist-01.jpg",
    bio: "Builds rounds out of long, patient setups that resolve into power somewhere past the fortieth second. Trains anyone who turns up.",
    links: social("Azimuth"),
    signed: true,
  },
  {
    name: "Nyla Okonkwo",
    role: "Choreographer / Performer",
    based: "Lagos, NG",
    image: "/media/artist-04.jpg",
    bio: "Movement and field recordings, staged with the patience of someone who does not care what time it is. Works across dance, sound and space.",
    links: social("Nyla Okonkwo"),
    signed: true,
  },
  {
    name: "Velour Crash",
    role: "Light & A/V",
    based: "Berlin, DE",
    image: "/media/artist-02.jpg",
    bio: "A duo working in strobe and structure. Builds the room the rest of the night happens in — loud, precise, and over before you expect it.",
    links: social("Velour Crash"),
    signed: true,
  },
  {
    name: "Marius Belan",
    role: "DJ / Selector",
    based: "Tallinn, EE",
    image: "/media/artist-03.jpg",
    bio: "Twenty years of records, most of them bought secondhand, all of them played too quietly at first. Holds the floor together across disciplines.",
    links: social("Marius Belan"),
    signed: true,
  },
  {
    name: "Hlin Sor",
    role: "Calisthenics",
    based: "Reykjavik, IS",
    image: "/media/artist-05.jpg",
    bio: "Bodyweight sets built on a single bar and whatever the room, the weather and the crowd do to it.",
    links: social("Hlin Sor"),
  },
  {
    name: "Sana Toma",
    role: "Run Club / DJ",
    based: "Marrakech, MA",
    image: "/media/artist-06.jpg",
    bio: "Leads long, unhurried runs that treat the first two kilometres as an introduction, then plays the room until it is light out.",
    links: social("Sana Toma"),
  },
];

const byName = new Map(artists.map((a) => [a.name, a]));

/** Resolves a line-up of names to full artist records, skipping unknowns. */
export const resolveLineup = (names: string[]): Artist[] =>
  names.map((n) => byName.get(n)).filter((a): a is Artist => Boolean(a));

export const roster = artists.filter((a) => a.signed);
