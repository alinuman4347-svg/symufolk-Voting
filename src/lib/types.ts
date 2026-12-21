export type ElectionStatus = "draft" | "open" | "closed";
export type AdminRole = "admin" | "super_admin";

export type PublicSummary = {
  totalEmployees: number;
  totalNominees: number;
  status: ElectionStatus;
  votingStartsAt: string | null;
  votingEndsAt: string | null;
  votingOpen: boolean;
  winnerPublished: boolean;
};

export type Nominee = {
  id: string;
  fullName: string;
  designation: string;
  department: string;
  joiningDate: string;
  photoUrl: string | null;
};

export type Winner = {
  id: string;
  fullName: string;
  designation: string;
  department: string;
  photoUrl: string | null;
  publishedAt: string;
};

export type Voter = { employeeId: string; fullName: string; hasVoted: boolean };
export type Admin = { userId: string; email: string; role: AdminRole };

export type Employee = {
  id: string;
  fullName: string;
  email: string;
  designation: string;
  department: string;
  joiningDate: string;
  photoUrl: string | null;
  isNominee: boolean;
  isActive: boolean;
};

export type EmployeeInput = Omit<Employee, "id" | "photoUrl"> & { photoUrl?: string | null };

export type AdminOverview = {
  totalEmployees: number;
  totalNominees: number;
  totalVotes: number;
  status: ElectionStatus;
  votingStartsAt: string | null;
  votingEndsAt: string | null;
  votingOpen: boolean;
  winnerEmployeeId: string | null;
  winnerPublishedAt: string | null;
  resultsVisible: boolean;
};

export type ResultRow = {
  nomineeId: string;
  fullName: string;
  designation: string;
  department: string;
  photoUrl: string | null;
  votes: number;
};

export type Participation = {
  byDay: { day: string; voted: number }[];
  byDepartment: { department: string; voted: number; total: number }[];
};

export type AuditEntry = {
  id: string;
  actorEmail: string | null;
  action: string;
  details: Record<string, unknown>;
  createdAt: string;
};

/** Machine-readable error codes raised by the backend (and the SQL functions). */
export const ERROR_MESSAGES: Record<string, string> = {
  NOT_REGISTERED: "This email isn't on the Symufolk voter roll. Please contact HR if you think this is a mistake.",
  NOT_ADMIN: "This account doesn't have admin access.",
  INVALID_DOMAIN: "Please use your Symufolk company email address.",
  INVALID_CODE: "That code is incorrect or has expired. Please try again or request a new one.",
  RATE_LIMITED: "Too many attempts. Please wait a minute and try again.",
  MICROSOFT_FAILED: "Microsoft sign-in didn't complete. Please try again, or use an email code instead.",
  BAD_PIN: "That PIN doesn't match. Check the PIN HR gave you and try again.",
  PIN_LOCKED: "Too many wrong PINs for this name. Please wait 15 minutes and try again.",
  PIN_MISSING: "No PIN has been set for you yet. Please contact HR.",
  BAD_LOGIN: "That email and password don't match an admin account.",
  EMAIL_LIMIT: "We've hit the hourly limit for sending codes. Please try again in a few minutes, or contact HR if it keeps happening.",
  VOTING_CLOSED: "Voting is not open right now.",
  SELF_VOTE: "You can't vote for yourself.",
  INVALID_NOMINEE: "That nominee isn't eligible.",
  ALREADY_VOTED: "You have already voted. Each employee can vote once.",
  FORBIDDEN: "You don't have permission to do that.",
  RESULTS_SEALED: "Results stay sealed until voting closes.",
  ROSTER_LOCKED: "Employees can only be changed before voting opens.",
  VOTES_ALREADY_CAST: "Votes have been cast, so the election can't return to draft.",
  WINNER_ALREADY_PUBLISHED: "The winner has already been published.",
  VOTING_NOT_CLOSED: "Close voting before publishing the winner.",
  NO_NOMINEES: "Add at least one eligible nominee before opening voting.",
  INVALID_WINDOW: "The voting end date must be after the start date.",
  DUPLICATE_EMAIL: "Another employee already uses this email.",
  INVALID_INPUT: "Some fields are missing or invalid.",
  UNKNOWN: "Something went wrong. Please try again.",
};

export class AppError extends Error {
  constructor(public code: keyof typeof ERROR_MESSAGES | string, message?: string) {
    super(message ?? ERROR_MESSAGES[code] ?? ERROR_MESSAGES.UNKNOWN);
  }
}

export type ActionResult<T = undefined> =
  | { ok: true; data?: T; message?: string }
  | { ok: false; code: string; error: string };
