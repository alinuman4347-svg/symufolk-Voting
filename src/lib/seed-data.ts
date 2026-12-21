/**
 * Initial roster used by `npm run seed` (Supabase) and by the demo backend.
 *
 * Names, designations, departments and photographs of the nominees come from
 * the Symufolk orientation site (welcome.symufolkspace.com). Everything marked
 * PLACEHOLDER (emails, joining dates, the extra team members) is demo data and
 * should be replaced from the admin dashboard or a CSV import before voting opens.
 */

export type SeedEmployee = {
  full_name: string;
  email: string;
  designation: string;
  department: string;
  joining_date: string; // YYYY-MM-DD
  photo: string | null; // path under /public
  is_nominee: boolean;
};

const email = (name: string) =>
  `${name.toLowerCase().replace(/[^a-z\s]/g, "").trim().split(/\s+/).join(".")}@symufolk.com`;

const n = (
  full_name: string,
  designation: string,
  department: string,
  joining_date: string,
  photo: string | null,
): SeedEmployee => ({ full_name, email: email(full_name), designation, department, joining_date, photo, is_nominee: true });

const m = (
  full_name: string,
  designation: string,
  department: string,
  joining_date: string,
): SeedEmployee => ({ full_name, email: email(full_name), designation, department, joining_date, photo: null, is_nominee: false });

/** Official Employee of the Year 2026 nominees. Joining dates are PLACEHOLDERS. */
export const NOMINEES: SeedEmployee[] = [
  n("Husnain Bashir", "Multimedia Designer", "Marketing", "2022-03-14", "/employees/husnain-bashir.webp"),
  n("Muneeb Ilyas", "Project Manager", "Project Management", "2021-08-02", "/employees/muneeb-ilyas.webp"),
  n("Nazim Hanif", "Office Assistant", "Administration", "2020-11-09", "/employees/nazim-hanif.webp"),
  { ...n("Numan Ashraf", "Graphic Designer", "Marketing", "2023-05-22", "/employees/numan-ali.webp"), email: "numan.ali@symufolk.com" },
  n("MahNoor Shahid", "Senior Data Engineer", "Data Engineering", "2022-01-17", "/employees/mahnoor-shahid.webp"),
  n("Zaryab Shafiq", "Senior Data Engineer", "Data Engineering", "2022-06-06", "/employees/zaryab-shafiq.webp"),
  n("Iqra Ali", "BD Executive", "Business Development", "2023-02-13", "/employees/iqra-ali.webp"),
  n("Rehman Ali", "Admin Executive", "Administration", "2021-04-19", "/employees/rehman-ali.webp"),
  n("Taha Ahmad", "Associate AI Engineer", "AI & ML / Development", "2024-07-01", "/employees/taha-ahmad.webp"),
  // Not listed on the orientation site: designation, department and photo are PLACEHOLDERS.
  n("Usman Asif", "Software Engineer", "AI & ML / Development", "2023-09-04", "/employees/usman-asif.jpg"),
  n("Arslan Azeem", "HR Manager", "HR & Accounts", "2021-10-11", "/employees/arslan-azeem.webp"),
  n("Marwa Rizwan", "BD Associate", "Business Development", "2024-03-18", "/employees/marwa-rizwan.webp"),
];

/** Other team members (voters only). Joining dates are PLACEHOLDERS. */
export const TEAM: SeedEmployee[] = [
  m("Waqas Ahmad", "CEO", "Leadership", "2019-01-07"),
  m("Farman Ali", "COO", "Leadership", "2019-01-07"),
  m("Abdur Rehman Azeem", "Project Coordinator", "Project Management", "2025-02-03"),
  m("Iqra Tahir", "Talent Acquisition Specialist", "HR & Accounts", "2025-04-14"),
  m("Kamran Abdullah", "Accountant", "HR & Accounts", "2023-11-06"),
  m("Laiba Abdullah", "Senior Data Engineer", "Data Engineering", "2025-03-10"),
  m("Abdul Manan", "Senior Data Engineer", "Data Engineering", "2025-05-05"),
  m("Amina Izhar", "Data Engineer Intern", "Data Engineering", "2026-07-01"),
  m("Alisha Ayyaz", "Data Engineer Intern", "Data Engineering", "2026-07-01"),
  m("Usman Haider", "Data Engineer Intern", "Data Engineering", "2026-08-04"),
  m("Hafsa Zahid", "Senior BD Specialist", "Business Development", "2025-06-02"),
  m("Javeria Naseem", "BD Associate", "Business Development", "2026-01-12"),
  m("Musharraf Ali", "BD Associate", "Business Development", "2026-02-09"),
  m("Sami Asghar", "BD Associate", "Business Development", "2026-03-16"),
  m("Muhammad Usman", "Associate AI Engineer", "AI & ML / Development", "2025-08-18"),
  m("Haider Ali", "Full Stack Developer", "AI & ML / Development", "2025-01-20"),
  m("Muneeb Shafiq", "Associate AI Engineer", "AI & ML / Development", "2026-04-06"),
  m("Bilal Qaisar", "Junior AI Associate", "AI & ML / Development", "2026-06-15"),
  m("Muhammad Waqas", "App Developer", "App Development", "2025-09-01"),
  m("Ammad Hassan", "QA Tester", "App Development", "2026-05-11"),
  m("Maham Rida", "Front Desk Officer", "Administration", "2025-10-06"),
  m("Ahmad", "Office Assistant", "Administration", "2026-02-02"),
  // PLACEHOLDER team members to reach the 45-person roster. Replace via CSV import.
  m("Sana Mehmood", "Data Analyst", "Data Engineering", "2026-01-05"),
  m("Hamza Tariq", "DevOps Engineer", "AI & ML / Development", "2025-11-03"),
  m("Ayesha Kamal", "UI/UX Designer", "Marketing", "2026-03-02"),
  m("Faisal Raza", "Backend Developer", "AI & ML / Development", "2025-12-01"),
  m("Hira Saleem", "HR Executive", "HR & Accounts", "2026-04-13"),
  m("Omar Farooq", "Cloud Engineer", "Data Engineering", "2026-02-16"),
  m("Zainab Akhtar", "Content Writer", "Marketing", "2026-05-04"),
  m("Ali Hassan", "Flutter Developer", "App Development", "2026-06-01"),
  m("Rabia Naveed", "BD Associate", "Business Development", "2026-07-13"),
  m("Saad Qureshi", "Machine Learning Intern", "AI & ML / Development", "2026-08-17"),
  m("Noor Fatima", "Data Engineer Intern", "Data Engineering", "2026-09-07"),
];

export const ROSTER: SeedEmployee[] = [...NOMINEES, ...TEAM];
