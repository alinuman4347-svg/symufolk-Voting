import type {
  Admin, AdminOverview, AuditEntry, ElectionStatus, Employee, EmployeeInput, Nominee,
  Participation, PublicSummary, ResultRow, Voter, Winner,
} from "@/lib/types";

export type Audience = "voter" | "admin";

export interface Backend {
  mode: "supabase" | "demo";

  // Public
  getPublicSummary(): Promise<PublicSummary>;
  getPublishedWinner(): Promise<Winner | null>;

  // Authentication (email + one-time code)
  requestCode(email: string, audience: Audience): Promise<{ demoCode?: string }>;
  verifyCode(email: string, code: string, audience: Audience): Promise<void>;
  /** Voter sign-in: pick your name from the roster, then enter your personal PIN. */
  listVoterNames(): Promise<{ id: string; fullName: string; department: string }[]>;
  signInByName(employeeId: string, pin: string): Promise<void>;
  /** Email-only voter sign-in (no PIN or code). */
  signInByEmail(email: string): Promise<void>;
  /** Admin sign-in with email + password. */
  signInAdmin(email: string, password: string): Promise<void>;
  signOut(): Promise<void>;
  getVoter(): Promise<Voter | null>;
  getAdmin(): Promise<Admin | null>;

  // Voting
  getBallotNominees(): Promise<Nominee[]>;
  castVote(nomineeId: string): Promise<void>;

  // Administration (every method re-checks admin rights)
  admin: {
    overview(): Promise<AdminOverview>;
    results(): Promise<ResultRow[]>;
    participation(): Promise<Participation>;
    listEmployees(): Promise<Employee[]>;
    createEmployee(input: EmployeeInput): Promise<Employee>;
    updateEmployee(id: string, input: EmployeeInput): Promise<void>;
    deleteEmployee(id: string): Promise<void>;
    uploadPhoto(id: string, file: File): Promise<string>;
    importEmployees(rows: EmployeeInput[]): Promise<{ created: number; updated: number }>;
    updateWindow(startsAt: string | null, endsAt: string | null): Promise<void>;
    setStatus(status: ElectionStatus): Promise<void>;
    publishWinner(employeeId: string): Promise<void>;
    unpublishWinner(): Promise<void>;
    audit(limit?: number): Promise<AuditEntry[]>;
    log(action: string, details?: Record<string, unknown>): Promise<void>;
  };
}
