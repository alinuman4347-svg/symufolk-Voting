export const CRITERIA = [
  { title: "Work performance & dedication", body: "Consistently delivers high-quality work and goes the extra mile when it matters.", icon: "spark" },
  { title: "Teamwork & collaboration", body: "Lifts the people around them, shares knowledge and makes every team stronger.", icon: "team" },
  { title: "Professionalism & accountability", body: "Owns outcomes, keeps their word and handles challenges with integrity.", icon: "shield" },
  { title: "Initiative & innovation", body: "Spots opportunities, proposes better ways of working and turns ideas into results.", icon: "bulb" },
  { title: "Positive contribution to culture", body: "Brings energy, kindness and the Symufolk spirit to everyday work.", icon: "heart" },
] as const;

export type CriterionIcon = (typeof CRITERIA)[number]["icon"];
