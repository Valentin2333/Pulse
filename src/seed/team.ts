import type { MemberRole, Region, TeamMember } from "@/lib/types";
import type { Rng } from "./prng";

export type MemberKey = "maya" | "daniel" | "priya" | "tomas" | "grace" | "sofia";
/** Account managers who own partners (the lead owns none). */
export type OwnerKey = Exclude<MemberKey, "sofia">;

interface MemberSpec {
  key: MemberKey;
  name: string;
  role: MemberRole;
  region: Region;
  title: string;
}

/** Fictional team. Maya Lindqvist is the default persona (see src/lib/session.ts). */
export const memberSpecs: MemberSpec[] = [
  {
    key: "maya",
    name: "Maya Lindqvist",
    role: "am",
    region: "UK",
    title: "Senior Account Manager, UK & Europe",
  },
  {
    key: "daniel",
    name: "Daniel Okafor",
    role: "am",
    region: "EU",
    title: "Senior Account Manager, Europe",
  },
  {
    key: "priya",
    name: "Priya Raman",
    role: "am",
    region: "US",
    title: "Senior Account Manager, North America",
  },
  {
    key: "tomas",
    name: "Tomás Ibarra",
    role: "am",
    region: "LATAM",
    title: "Account Manager, Latin America",
  },
  {
    key: "grace",
    name: "Grace Tan",
    role: "am",
    region: "APAC",
    title: "Account Manager, Asia Pacific",
  },
  {
    key: "sofia",
    name: "Sofia Brandt",
    role: "lead",
    region: "EU",
    title: "Head of Account Management",
  },
];

function emailOf(name: string): string {
  const ascii = name.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  return `${ascii.replace(/[^a-z]+/g, ".").replace(/^\.|\.$/g, "")}@pulse.example`;
}

export interface Team {
  members: TeamMember[];
  idOf: (key: MemberKey) => string;
}

export function buildTeam(rng: Rng): Team {
  const ids = new Map<MemberKey, string>();
  const members = memberSpecs.map((m): TeamMember => {
    const id = rng.uuid();
    ids.set(m.key, id);
    return {
      id,
      name: m.name,
      email: emailOf(m.name),
      role: m.role,
      region: m.region,
      title: m.title,
    };
  });
  return {
    members,
    idOf: (key) => {
      const id = ids.get(key);
      if (id === undefined) throw new Error(`Unknown team member ${key}`);
      return id;
    },
  };
}
