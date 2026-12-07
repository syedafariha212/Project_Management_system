export const INTEREST_OPTIONS = [
  "Technology",
  "AI",
  "Science",
  "Space",
  "Psychology",
  "Design",
  "Art",
  "Photography",
  "Fashion",
  "Travel",
  "Nature",
  "Business",
  "Movies",
  "Entertainment",
  "Music",
  "Gaming",
  "Languages",
  "Culture",
  "Lifestyle",
  "Creativity",
] as const;

export type Interest = typeof INTEREST_OPTIONS[number];
