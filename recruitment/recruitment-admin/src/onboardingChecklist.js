// Static onboarding checklist template, sourced from the company's HR
// onboarding checklist spreadsheet. Task completion (which task IDs are
// done) is tracked per-candidate as a JSON array in the "Onboarding
// Checklist" sheet column, so this template itself never needs to be
// synced to the backend.
//
// `roles` reflects which role levels (from the spreadsheet's
// Director/Manager/Staff/Technician columns) each task applies to.

export const onboardingTasks = [
  // Pre-Hiring — documents for recruitment
  { id: "visa", when: "Pre-Hiring", classification: "Documents for Recruitment", item: "Visa", responsible: "Admin Manager", timingDays: -40, roles: ["Director", "Manager", "Staff", "Technician"] },
  { id: "exams", when: "Pre-Hiring", classification: "Documents for Recruitment", item: "Examinations and tests", responsible: "Agent", timingDays: -40, roles: ["Director", "Manager", "Staff", "Technician"] },
  { id: "embassy-docs", when: "Pre-Hiring", classification: "Documents for Recruitment", item: "Embassy documents", responsible: "Agent", timingDays: -40, roles: ["Director", "Manager", "Staff", "Technician"] },
  { id: "flight-ticket", when: "Pre-Hiring", classification: "Documents for Recruitment", item: "Flight ticket", responsible: "Admin Manager", timingDays: -40, roles: ["Director", "Manager", "Staff", "Technician"] },

  // Pre-Hiring — Environment
  { id: "work-location", when: "Pre-Hiring", classification: "Environment", item: "Work location", responsible: "Dept. Manager", timingDays: -75, roles: ["Director", "Manager", "Staff", "Technician"] },
  { id: "transportation", when: "Pre-Hiring", classification: "Environment", item: "Transportation", responsible: "Admin Manager", timingDays: -75, roles: ["Staff", "Technician"] },

  // Pre-Hiring — Furniture
  { id: "desk", when: "Pre-Hiring", classification: "Furniture", item: "Desk", responsible: "Admin Manager", timingDays: -75, roles: ["Director", "Manager", "Staff"] },
  { id: "file-cabinet", when: "Pre-Hiring", classification: "Furniture", item: "File Cabinet", responsible: "Admin Manager", timingDays: -75, roles: ["Director", "Manager", "Staff"] },
  { id: "locker", when: "Pre-Hiring", classification: "Furniture", item: "Locker", responsible: "Admin Manager", timingDays: -45, roles: ["Technician"] },

  // Pre-Hiring — Equipment
  { id: "computer", when: "Pre-Hiring", classification: "Equipment", item: "Computer", responsible: "IT Manager", timingDays: -60, roles: ["Staff"] },
  { id: "laptop", when: "Pre-Hiring", classification: "Equipment", item: "Laptop", responsible: "IT Manager", timingDays: -60, roles: ["Director", "Manager"] },
  { id: "printer", when: "Pre-Hiring", classification: "Equipment", item: "Printer", responsible: "IT Manager", timingDays: -60, roles: ["Director", "Manager"] },

  // Pre-Hiring — Communication
  { id: "network-email", when: "Pre-Hiring", classification: "Communication", item: "Network & E-mail", responsible: "IT Manager", timingDays: -60, roles: ["Director", "Manager", "Staff"] },
  { id: "internet-access", when: "Pre-Hiring", classification: "Communication", item: "Internet Access", responsible: "IT Manager", timingDays: -60, roles: ["Director", "Manager", "Staff"] },
  { id: "telephone-set", when: "Pre-Hiring", classification: "Communication", item: "Telephone set", responsible: "Admin Manager", timingDays: -60, roles: ["Director", "Manager", "Staff"] },
  { id: "external-line", when: "Pre-Hiring", classification: "Communication", item: "External Telephone line", responsible: "Maintenance Manager", timingDays: -60, roles: ["Director"] },

  // Pre-Hiring — Safety
  { id: "uniform", when: "Pre-Hiring", classification: "Safety", item: "Uniform", responsible: "Safety Manager", timingDays: -45, roles: ["Technician"] },
  { id: "safety-shoe", when: "Pre-Hiring", classification: "Safety", item: "Safety Shoe", responsible: "Safety Manager", timingDays: -45, roles: ["Technician"] },
  { id: "ppe", when: "Pre-Hiring", classification: "Safety", item: "Personal Protective Equipment (PPE)", responsible: "Safety Manager", timingDays: -45, roles: ["Technician"] },

  // Post-Hiring — reception
  { id: "airport-reception", when: "Post-Hiring", classification: "Reception", item: "Airport reception", responsible: "Drivers", timingDays: 1, roles: ["Director", "Manager", "Staff", "Technician"] },
  { id: "dinner", when: "Post-Hiring", classification: "Reception", item: "Dinner", responsible: "Drivers", timingDays: 1, roles: ["Director", "Manager", "Staff", "Technician"] },
  { id: "housing", when: "Post-Hiring", classification: "Reception", item: "Housing", responsible: "Housing Supervisor", timingDays: 1, roles: ["Director", "Manager", "Staff", "Technician"] },
  { id: "loans", when: "Post-Hiring", classification: "Reception", item: "Loans", responsible: "Admin Manager", timingDays: 1, roles: ["Director", "Manager", "Staff", "Technician"] },

  // Post-Hiring — Procedures
  { id: "work-contract", when: "Post-Hiring", classification: "Procedures", item: "Signing Work Contract", responsible: "HR Director", timingDays: 1, roles: ["Director", "Manager", "Staff", "Technician"] },
  { id: "code-of-conduct", when: "Post-Hiring", classification: "Procedures", item: "Code Of Conduct", responsible: "HR Director", timingDays: 7, roles: ["Director", "Manager", "Staff", "Technician"] },
  { id: "org-chart", when: "Post-Hiring", classification: "Procedures", item: "Org. Chart", responsible: "HR Director", timingDays: 1, roles: ["Director", "Manager", "Staff"] },
  { id: "setting-objectives", when: "Post-Hiring", classification: "Procedures", item: "Setting Objectives", responsible: "Department Manager", timingDays: 3, roles: ["Director", "Manager", "Staff", "Technician"] },
  { id: "telephone-list", when: "Post-Hiring", classification: "Procedures", item: "Telephone List", responsible: "Talent Acquisition Manager", timingDays: 1, roles: ["Director", "Manager", "Staff"] },
  { id: "business-card", when: "Post-Hiring", classification: "Procedures", item: "Business Card", responsible: "Marketing", timingDays: 15, roles: ["Director", "Manager"] },
  { id: "id-holder", when: "Post-Hiring", classification: "Procedures", item: "ID Holder", responsible: "HRIS", timingDays: 2, roles: ["Director", "Manager", "Staff", "Technician"] },
  { id: "fingerprint", when: "Post-Hiring", classification: "Procedures", item: "Finger print", responsible: "HRIS", timingDays: 2, roles: ["Staff", "Technician"] },
  { id: "hrmis-selfservice", when: "Post-Hiring", classification: "Procedures", item: "Awareness of Self-Service in HRMIS", responsible: "HR Director", timingDays: 4, roles: ["Director", "Manager", "Staff"] },
  { id: "announcement", when: "Post-Hiring", classification: "Procedures", item: "Announcement", responsible: "Talent Acquisition Manager", timingDays: 1, roles: ["Director", "Manager", "Staff", "Technician"] },

  // Post-Hiring — Services
  { id: "medical-care", when: "Post-Hiring", classification: "Services", item: "Medical Care", responsible: "OD & CR S.H.", timingDays: 1, roles: ["Director", "Manager", "Staff", "Technician"] },

  // Post-Hiring — Orientation
  { id: "classroom-induction", when: "Post-Hiring", classification: "Orientation", item: "Class Room Induction", responsible: "HR Director", timingDays: 1, roles: ["Director", "Manager", "Staff", "Technician"] },
  { id: "company-tour", when: "Post-Hiring", classification: "Orientation", item: "Company Tour", responsible: "Talent Acquisition Manager", timingDays: 1, roles: ["Director", "Manager", "Staff", "Technician"] },
  { id: "orientation-schedule", when: "Post-Hiring", classification: "Orientation", item: "Orientation Schedule with Head of Depts.", responsible: "Talent Acquisition", timingDays: 3, roles: ["Director", "Manager", "Staff", "Technician"] },
  { id: "safety-orientation", when: "Post-Hiring", classification: "Orientation", item: "Safety Orientation", responsible: "Safety Dept.", timingDays: 1, roles: ["Director", "Manager", "Staff", "Technician"] },
  { id: "ams-orientation", when: "Post-Hiring", classification: "Orientation", item: "AMS Orientation (Operations positions)", responsible: "AMS Manager", timingDays: 3, roles: ["Director", "Manager", "Staff", "Technician"] },
  { id: "ojt", when: "Post-Hiring", classification: "Orientation", item: "On Job Training (OJT)", responsible: "Dept. Manager", timingDays: 7, roles: ["Director", "Manager", "Staff", "Technician"] },
  { id: "orientation-evaluation", when: "Post-Hiring", classification: "Orientation", item: "Orientation Evaluation", responsible: "Talent Acquisition", timingDays: 4, roles: ["Director", "Manager", "Staff", "Technician"] },
  { id: "id-quarter-meeting", when: "Post-Hiring", classification: "Orientation", item: "I&D Quarter Meeting", responsible: "HR Director", timingDays: null, roles: ["Director", "Manager", "Staff"] },

  // Post-Hiring — Follow up
  { id: "1st-month-followup", when: "Post-Hiring", classification: "Follow up", item: "1st Month Follow Up", responsible: "Talent Acquisition Manager", timingDays: 30, roles: ["Director", "Manager", "Staff", "Technician"] },
  { id: "2nd-month-followup", when: "Post-Hiring", classification: "Follow up", item: "2nd Month Follow Up", responsible: "Talent Acquisition Manager", timingDays: 60, roles: ["Director", "Manager", "Staff", "Technician"] },

  // Post-Hiring — Appraisal
  { id: "probation-appraisal", when: "Post-Hiring", classification: "Appraisal", item: "Probation Period Appraisal", responsible: "Talent Development S.H.", timingDays: null, roles: ["Director", "Manager", "Staff", "Technician"] },
  { id: "annual-appraisal", when: "Post-Hiring", classification: "Appraisal", item: "Annual Appraisal", responsible: "Talent Development S.H.", timingDays: null, roles: ["Director", "Manager", "Staff", "Technician"] },

  // Post-Hiring — Contract Renewal
  { id: "contract-renewal", when: "Post-Hiring", classification: "Contract Renewal", item: "Contract Renewal", responsible: "HRIS & Talent Acquisition", timingDays: null, roles: ["Director", "Manager", "Staff", "Technician"] },
];

// Heuristic: infer a candidate's role level from their job title text.
export function inferRoleLevel(jobTitle) {
  const title = String(jobTitle || "").toLowerCase();

  if (/\bdirector\b|\bvp\b|\bvice president\b|\bchief\b/.test(title)) {
    return "Director";
  }

  if (/\bmanager\b|\bhead\b|\blead\b|\bsupervisor\b/.test(title)) {
    return "Manager";
  }

  if (
    /\btechnician\b|\boperator\b|\bmechanic\b|\bdriver\b|\belectrician\b|\bmaintenance\b/.test(
      title
    )
  ) {
    return "Technician";
  }

  return "Staff";
}

export function getTasksForRole(roleLevel) {
  return onboardingTasks.filter((task) => task.roles.includes(roleLevel));
}

export function groupTasksByClassification(tasks) {
  const groups = [];
  const groupIndex = new Map();

  for (const task of tasks) {
    const key = `${task.when}::${task.classification}`;

    if (!groupIndex.has(key)) {
      const group = { when: task.when, classification: task.classification, tasks: [] };
      groupIndex.set(key, group);
      groups.push(group);
    }

    groupIndex.get(key).tasks.push(task);
  }

  return groups;
}

export function getGroupedTasksForRole(roleLevel) {
  return groupTasksByClassification(getTasksForRole(roleLevel));
}

export function parseCompletedTaskIds(value) {
  if (!value) return [];

  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function serialiseCompletedTaskIds(taskIds) {
  return JSON.stringify(taskIds);
}
