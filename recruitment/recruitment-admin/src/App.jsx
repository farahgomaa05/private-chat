import { useEffect, useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import "./App.css";
import ProductsPage from "./ProductsPage";
import MarketingPage from "./MarketingPage";
import {
  inferRoleLevel,
  getTasksForRole,
  getGroupedTasksForRole,
  parseCompletedTaskIds,
  serialiseCompletedTaskIds,
} from "./onboardingChecklist";

const API_URL = import.meta.env.VITE_API_URL || "";

const mockCandidates = [
  {
    id: "REC-1001",
    fullName: "Sara Ahmed",
    email: "sara@example.com",
    phone: "+966500000001",
    job: "HR Specialist",
    experience: 5,
    skills: "Recruitment, Excel, Communication, English",
    cv: "https://example.com/cv.pdf",
    aiScore: 86,
    recommendation: "Shortlisted",
    status: "Shortlisted",
    summary:
      "Strong recruitment experience with relevant communication and administrative skills.",
    appliedAt: "2026-07-27T10:30:00Z",
  },
  {
    id: "REC-1002",
    fullName: "Omar Ali",
    email: "omar@example.com",
    phone: "+966500000002",
    job: "IT Support Technician",
    experience: 2,
    skills: "Hardware, Troubleshooting, Windows",
    cv: "https://example.com/cv.pdf",
    aiScore: 64,
    recommendation: "Manual Review",
    status: "Manual Review",
    summary:
      "Some relevant technical experience, but additional review is recommended.",
    appliedAt: "2026-07-27T11:15:00Z",
  },
  {
    id: "REC-1003",
    fullName: "Noura Hassan",
    email: "noura@example.com",
    phone: "+966500000003",
    job: "Business Analyst",
    experience: 1,
    skills: "Reporting, Power BI",
    cv: "https://example.com/cv.pdf",
    aiScore: 43,
    recommendation: "Rejected",
    status: "Rejected",
    summary:
      "The application currently does not meet the experience requirements.",
    appliedAt: "2026-07-27T12:00:00Z",
  },
];

const statuses = [
  "New",
  "Shortlisted",
  "Manual Review",
  "Interview Invite Sent",
  "Interview Scheduled",
  "Offer Stage",
  "Hired",
  "Rejected",
];

const STATUS_COLORS = {
  New: "#6ea37c",
  Shortlisted: "#25593a",
  "Manual Review": "#e3a008",
  "Interview Invite Sent": "#3f7d57",
  "Interview Scheduled": "#1a7a6b",
  "Offer Stage": "#49745b",
  Hired: "#14632f",
  Rejected: "#b23a3a",
};

const SCORE_BUCKET_COLORS = ["#b23a3a", "#e3a008", "#14632f"];

function buildStatusChartData(candidates) {
  return statuses.map((status) => ({
    status,
    count: candidates.filter(
      (candidate) => (candidate.status || "New") === status
    ).length,
  }));
}

function buildScoreDistribution(candidates) {
  const buckets = [
    { label: "0-49", min: 0, max: 49 },
    { label: "50-74", min: 50, max: 74 },
    { label: "75-100", min: 75, max: 100 },
  ];

  return buckets.map((bucket) => ({
    label: bucket.label,
    count: candidates.filter((candidate) => {
      const score = Number(candidate.aiScore) || 0;
      return score >= bucket.min && score <= bucket.max;
    }).length,
  }));
}

function buildApplicationsOverTime(candidates) {
  const counts = new Map();

  for (const candidate of candidates) {
    if (!candidate.appliedAt) continue;

    const date = new Date(candidate.appliedAt);
    if (Number.isNaN(date.getTime())) continue;

    const key = date.toLocaleDateString(undefined, {
      month: "short",
      year: "numeric",
    });

    counts.set(key, (counts.get(key) || 0) + 1);
  }

  return Array.from(counts.entries())
    .map(([month, count]) => ({
      month,
      count,
      sortKey: new Date(month).getTime(),
    }))
    .sort((a, b) => a.sortKey - b.sortKey)
    .slice(-6);
}

function getScoreClass(score) {
  const numericScore = Number(score) || 0;

  if (numericScore >= 75) return "score score-high";
  if (numericScore >= 50) return "score score-medium";
  return "score score-low";
}

function getStatusClass(status = "New") {
  const safeStatus = String(status || "New")
    .trim()
    .toLowerCase()
    .replaceAll(" ", "-");

  return `status status-${safeStatus}`;
}

function formatDate(value) {
  if (!value) return "Not recorded";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return String(value);
  }

  return date.toLocaleDateString();
}

function normaliseCandidate(row, index) {
  const recommendation =
    row?.recommendation ||
    row?.Recommendation ||
    row?.["AI Recommendation"] ||
    "Manual Review";

  const status =
    row?.status ||
    row?.Status ||
    recommendation ||
    "New";

  return {
    id:
      row?.id ||
      row?.ID ||
      row?.["Candidate ID"] ||
      `REC-${String(index + 1).padStart(4, "0")}`,

    fullName:
      row?.fullName ||
      row?.["Full Name"] ||
      row?.Name ||
      "Unknown Candidate",

    email:
      row?.email ||
      row?.Email ||
      "",

    phone:
      row?.phone ||
      row?.Phone ||
      row?.["Phone Number"] ||
      "",

    job:
      row?.job ||
      row?.["Job Applied For"] ||
      row?.["Job Role"] ||
      row?.Position ||
      "",

    nationality:
      row?.nationality ||
      row?.Nationality ||
      "",

    experience: Number(
      row?.experience ??
        row?.["Years of Experience"] ??
        row?.Experience ??
        0
    ),

    skills:
      row?.skills ||
      row?.Skills ||
      "",

    cv:
      row?.cv ||
      row?.CV ||
      row?.["CV Link"] ||
      "",

    aiScore: Number(
      row?.aiScore ??
        row?.["AI Score"] ??
        row?.Score ??
        0
    ),

    recommendation,

    status,

    summary:
      row?.summary ||
      row?.["AI Summary"] ||
      row?.Summary ||
      "No AI summary is available for this candidate.",

    appliedAt:
      row?.appliedAt ||
      row?.["Applied At"] ||
      row?.["Submitted At"] ||
      row?.["Date Applied"] ||
      "",

    onboardingToken:
      row?.onboardingToken || row?.["Onboarding Token"] || "",

    onboardingStartDate:
      row?.onboardingStartDate || row?.["Onboarding Start Date"] || "",

    orientationDate:
      row?.orientationDate || row?.["Orientation Date"] || "",

    onboardingChecklist: parseCompletedTaskIds(
      row?.onboardingChecklist ?? row?.["Onboarding Checklist"]
    ),

    interviewDate: row?.interviewDate || row?.["Interview Date"] || "",

    interviewer: row?.interviewer || row?.Interviewer || "",

    meetLink: row?.meetLink || row?.["Interview Meet Link"] || "",

    interviewScore: Number(
      row?.interviewScore ?? row?.["Interview Score"] ?? 0
    ),

    interviewSummary:
      row?.interviewSummary || row?.["Interview Summary"] || "",
  };
}


function generateOnboardingToken() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }

  return `tok_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

const defaultSettings = {
  companyName: "Altarouti",
  notificationEmail: "hr@altarouti.com",
  shortlistThreshold: 75,
  notifyOnStatusChange: true,
  weeklyDigest: true,
};

function loadStoredSettings() {
  try {
    const stored = window.localStorage.getItem("recruitmentAdminSettings");
    return stored ? { ...defaultSettings, ...JSON.parse(stored) } : defaultSettings;
  } catch {
    return defaultSettings;
  }
}

export default function App() {
  const [section, setSection] = useState(null);
  const [activePage, setActivePage] = useState("dashboard");
  const [candidates, setCandidates] = useState([]);
  const [selectedCandidate, setSelectedCandidate] = useState(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [interviewSchedules, setInterviewSchedules] = useState({});
  const [offerDetails, setOfferDetails] = useState({});
  const [settings, setSettings] = useState(loadStoredSettings);
  const [settingsSaved, setSettingsSaved] = useState(false);
  const [isAddCandidateOpen, setIsAddCandidateOpen] = useState(false);

  useEffect(() => {
    loadCandidates();
  }, []);

  function updateInterviewSchedule(candidateId, updates) {
    setInterviewSchedules((current) => ({
      ...current,
      [candidateId]: {
        ...current[candidateId],
        ...updates,
      },
    }));
  }

  function updateOfferDetails(candidateId, updates) {
    setOfferDetails((current) => ({
      ...current,
      [candidateId]: {
        ...current[candidateId],
        ...updates,
      },
    }));
  }

  function saveSettings(newSettings) {
    setSettings(newSettings);

    try {
      window.localStorage.setItem(
        "recruitmentAdminSettings",
        JSON.stringify(newSettings)
      );
    } catch {
      // localStorage may be unavailable; settings still apply for this session
    }

    setSettingsSaved(true);
    setTimeout(() => setSettingsSaved(false), 2500);
  }

  async function loadCandidates() {
    setLoading(true);
    setError("");

    try {
      if (!API_URL) {
        setCandidates(mockCandidates);
        return;
      }

      const response = await fetch(`${API_URL}/candidates`);

      if (!response.ok) {
        throw new Error(
          `Could not load candidates. Server returned ${response.status}.`
        );
      }

      const data = await response.json();

      const rows = Array.isArray(data)
        ? data
        : Array.isArray(data?.candidates)
        ? data.candidates
        : Array.isArray(data?.data)
        ? data.data
        : [];

      setCandidates(rows.map(normaliseCandidate));
    } catch (requestError) {
      console.error("Candidate loading error:", requestError);

      setError(
        "Could not load live candidate data. Demo information is being shown."
      );

      setCandidates(mockCandidates);
    } finally {
      setLoading(false);
    }
  }

  async function patchCandidateFields(candidate, updates) {
    const candidateEmail = candidate.email;

    const merged = {
      status: candidate.status,
      aiScore: candidate.aiScore ?? "",
      onboardingToken: candidate.onboardingToken || "",
      onboardingStartDate: candidate.onboardingStartDate || "",
      orientationDate: candidate.orientationDate || "",
      onboardingChecklist: candidate.onboardingChecklist || [],
      interviewDate: candidate.interviewDate || "",
      interviewer: candidate.interviewer || "",
      meetLink: candidate.meetLink || "",
      interviewScore: candidate.interviewScore ?? "",
      interviewSummary: candidate.interviewSummary || "",
      ...updates,
    };

    setSaving(true);
    setError("");

    try {
      if (API_URL) {
        const response = await fetch(`${API_URL}/candidates/update`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            Email: candidateEmail,
            "Full Name": candidate.fullName,
            "AI Score": merged.aiScore,
            Recommendation: merged.status,
            "Onboarding Token": merged.onboardingToken,
            "Onboarding Start Date": merged.onboardingStartDate,
            "Orientation Date": merged.orientationDate,
            "Onboarding Checklist": serialiseCompletedTaskIds(
              merged.onboardingChecklist
            ),
            "Interview Date": merged.interviewDate,
            Interviewer: merged.interviewer,
            "Interview Meet Link": merged.meetLink,
            "Interview Score": merged.interviewScore,
            "Interview Summary": merged.interviewSummary,
          }),
        });

        if (!response.ok) {
          throw new Error(
            `Could not update candidate. Server returned ${response.status}.`
          );
        }
      }

      setCandidates((currentCandidates) =>
        currentCandidates.map((existingCandidate) =>
          existingCandidate.email === candidateEmail
            ? { ...existingCandidate, ...merged }
            : existingCandidate
        )
      );

      setSelectedCandidate((currentCandidate) =>
        currentCandidate?.email === candidateEmail
          ? { ...currentCandidate, ...merged }
          : currentCandidate
      );
    } catch (requestError) {
      console.error("Candidate update error:", requestError);

      setError(
        "The candidate could not be updated. The PATCH workflow may not be configured yet."
      );
    } finally {
      setSaving(false);
    }
  }

  async function addCandidate(newCandidate) {
    setSaving(true);
    setError("");

    try {
      if (API_URL) {
        const response = await fetch(`${API_URL}/candidates/add`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            "Full Name": newCandidate.fullName,
            Email: newCandidate.email,
            Phone: newCandidate.phone,
            Nationality: newCandidate.nationality,
            "Job Applied For": newCandidate.job,
            "Years of Experience": newCandidate.experience,
            Salary: newCandidate.salary,
            "CV Link": newCandidate.cv,
          }),
        });

        if (!response.ok) {
          throw new Error(
            `Could not add candidate. Server returned ${response.status}.`
          );
        }

        await loadCandidates();
      } else {
        setCandidates((currentCandidates) => [
          ...currentCandidates,
          normaliseCandidate(
            {
              "Full Name": newCandidate.fullName,
              Email: newCandidate.email,
              Phone: newCandidate.phone,
              Nationality: newCandidate.nationality,
              "Job Applied For": newCandidate.job,
              "Years of Experience": newCandidate.experience,
              Salary: newCandidate.salary,
              "CV Link": newCandidate.cv,
            },
            currentCandidates.length
          ),
        ]);
      }

      setIsAddCandidateOpen(false);
    } catch (requestError) {
      console.error("Add candidate error:", requestError);

      setError(
        "The candidate could not be added. The intake workflow may not be configured yet."
      );
    } finally {
      setSaving(false);
    }
  }

  function updateCandidateStatus(candidate, newStatus) {
    const onboardingToken =
      candidate.onboardingToken ||
      (newStatus === "Hired" ? generateOnboardingToken() : "");

    return patchCandidateFields(candidate, {
      status: newStatus,
      onboardingToken,
    });
  }

  function updateCandidateScore(candidate, newScore) {
    return patchCandidateFields(candidate, {
      aiScore: newScore,
    });
  }

  function updateInterviewFeedback(candidate, feedback) {
    return patchCandidateFields(candidate, feedback);
  }

  async function scheduleInterview(candidate, schedule) {
    setSaving(true);
    setError("");

    try {
      if (API_URL) {
        const response = await fetch(`${API_URL}/interviews/schedule`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            Email: candidate.email,
            "Full Name": candidate.fullName,
            "Job Applied For": candidate.job,
            datetime: schedule.datetime,
            interviewer: schedule.interviewer,
          }),
        });

        if (!response.ok) {
          throw new Error(
            `Could not schedule interview. Server returned ${response.status}.`
          );
        }

        const data = await response.json();

        await patchCandidateFields(candidate, {
          status: "Interview Scheduled",
          interviewDate: schedule.datetime,
          interviewer: schedule.interviewer,
          meetLink: data?.meetLink || data?.hangoutLink || "",
        });
      } else {
        await updateCandidateStatus(candidate, "Interview Scheduled");
      }
    } catch (requestError) {
      console.error("Interview scheduling error:", requestError);

      setError(
        "The interview could not be scheduled. The Google Meet workflow may not be configured yet."
      );
    } finally {
      setSaving(false);
    }
  }

  const filteredCandidates = useMemo(() => {
    const searchValue = search.trim().toLowerCase();

    return candidates.filter((candidate) => {
      const fullName = String(candidate.fullName || "").toLowerCase();
      const email = String(candidate.email || "").toLowerCase();
      const job = String(candidate.job || "").toLowerCase();
      const status = String(candidate.status || "New");

      const matchesSearch =
        !searchValue ||
        fullName.includes(searchValue) ||
        email.includes(searchValue) ||
        job.includes(searchValue);

      const matchesStatus =
        statusFilter === "All" || status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [candidates, search, statusFilter]);

  const statistics = useMemo(() => {
    return {
      total: candidates.length,
      shortlisted: candidates.filter(
        (candidate) => candidate.status === "Shortlisted"
      ).length,
      review: candidates.filter(
        (candidate) => candidate.status === "Manual Review"
      ).length,
      rejected: candidates.filter(
        (candidate) => candidate.status === "Rejected"
      ).length,
    };
  }, [candidates]);

  function enterSection(target, defaultPage) {
    setSection(target);
    setActivePage(defaultPage);
  }

  if (!section) {
    return <HomePage onSelectSection={enterSection} />;
  }

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">A</div>

          <div>
            <strong>Altarouti</strong>
            <span>
              {section === "marketing" ? "Marketing Admin" : "Recruitment Admin"}
            </span>
          </div>
        </div>

        <button
          type="button"
          className="switch-admin-button"
          onClick={() => setSection(null)}
        >
          ← Switch admin
        </button>

        <nav>
          {section === "hr" && (
            <>
              <button
                type="button"
                className={`nav-item ${
                  activePage === "dashboard" ? "active" : ""
                }`}
                onClick={() => setActivePage("dashboard")}
              >
                Dashboard
              </button>

              <button
                type="button"
                className={`nav-item ${
                  activePage === "candidates" ? "active" : ""
                }`}
                onClick={() => setActivePage("candidates")}
              >
                Candidates
              </button>

              <button
                type="button"
                className={`nav-item ${
                  activePage === "interviews" ? "active" : ""
                }`}
                onClick={() => setActivePage("interviews")}
              >
                Interviews
              </button>

              <button
                type="button"
                className={`nav-item ${
                  activePage === "offers" ? "active" : ""
                }`}
                onClick={() => setActivePage("offers")}
              >
                Job Offers
              </button>

              <button
                type="button"
                className={`nav-item ${
                  activePage === "onboarding" ? "active" : ""
                }`}
                onClick={() => setActivePage("onboarding")}
              >
                Onboarding
              </button>
            </>
          )}

          {section === "marketing" && (
            <>
              <button
                type="button"
                className={`nav-item ${
                  activePage === "products" ? "active" : ""
                }`}
                onClick={() => setActivePage("products")}
              >
                Products
              </button>

              <button
                type="button"
                className={`nav-item ${
                  activePage === "marketing" ? "active" : ""
                }`}
                onClick={() => setActivePage("marketing")}
              >
                Marketing
              </button>
            </>
          )}

          <button
            type="button"
            className={`nav-item ${
              activePage === "settings" ? "active" : ""
            }`}
            onClick={() => setActivePage("settings")}
          >
            Settings
          </button>
        </nav>
      </aside>

      <main className="main-content">
        {error && <div className="alert">{error}</div>}

        {activePage === "dashboard" && (
          <DashboardPage
            candidates={candidates}
            filteredCandidates={filteredCandidates}
            statistics={statistics}
            search={search}
            setSearch={setSearch}
            statusFilter={statusFilter}
            setStatusFilter={setStatusFilter}
            loading={loading}
            loadCandidates={loadCandidates}
            onSelectCandidate={setSelectedCandidate}
          />
        )}

        {activePage === "candidates" && (
          <CandidatesPage
            candidates={candidates}
            filteredCandidates={filteredCandidates}
            search={search}
            setSearch={setSearch}
            statusFilter={statusFilter}
            setStatusFilter={setStatusFilter}
            loading={loading}
            loadCandidates={loadCandidates}
            onSelectCandidate={setSelectedCandidate}
            onAddCandidate={() => setIsAddCandidateOpen(true)}
          />
        )}

        {activePage === "interviews" && (
          <InterviewsPage
            candidates={candidates}
            loading={loading}
            interviewSchedules={interviewSchedules}
            onScheduleChange={updateInterviewSchedule}
            onStatusChange={updateCandidateStatus}
            onScheduleInterview={scheduleInterview}
            onSelectCandidate={setSelectedCandidate}
          />
        )}

        {activePage === "offers" && (
          <OffersPage
            candidates={candidates}
            loading={loading}
            offerDetails={offerDetails}
            onOfferChange={updateOfferDetails}
            onStatusChange={updateCandidateStatus}
            onSelectCandidate={setSelectedCandidate}
          />
        )}

        {activePage === "onboarding" && (
          <OnboardingPage
            candidates={candidates}
            loading={loading}
            onFieldChange={patchCandidateFields}
            onSelectCandidate={setSelectedCandidate}
          />
        )}

        {activePage === "products" && <ProductsPage />}

        {activePage === "marketing" && <MarketingPage />}

        {activePage === "settings" && (
          <SettingsPage
            settings={settings}
            settingsSaved={settingsSaved}
            onSave={saveSettings}
          />
        )}
      </main>

      {selectedCandidate && (
        <CandidateDrawer
          candidate={selectedCandidate}
          saving={saving}
          onClose={() => setSelectedCandidate(null)}
          onStatusChange={updateCandidateStatus}
          onScoreChange={updateCandidateScore}
          onInterviewFeedbackChange={updateInterviewFeedback}
        />
      )}

      {isAddCandidateOpen && (
        <AddCandidateModal
          saving={saving}
          onClose={() => setIsAddCandidateOpen(false)}
          onSubmit={addCandidate}
        />
      )}
    </div>
  );
}

function HomePage({ onSelectSection }) {
  return (
    <div className="home-chooser">
      <div className="home-chooser-brand">
        <div className="brand-mark">A</div>
        <strong>Altarouti</strong>
      </div>

      <h1>What do you want to work on?</h1>
      <p className="subtitle">Choose a side of the admin to continue.</p>

      <div className="home-chooser-options">
        <button
          type="button"
          className="home-chooser-card"
          onClick={() => onSelectSection("hr", "dashboard")}
        >
          <span className="home-chooser-icon" aria-hidden="true">
            👥
          </span>
          <h2>HR / Recruitment</h2>
          <p>
            Candidates, interviews, job offers, and onboarding.
          </p>
        </button>

        <button
          type="button"
          className="home-chooser-card"
          onClick={() => onSelectSection("marketing", "marketing")}
        >
          <span className="home-chooser-icon" aria-hidden="true">
            📣
          </span>
          <h2>Marketing</h2>
          <p>Products catalogue, ad campaigns, and content calendar.</p>
        </button>
      </div>
    </div>
  );
}

function DashboardPage({
  candidates,
  filteredCandidates,
  statistics,
  search,
  setSearch,
  statusFilter,
  setStatusFilter,
  loading,
  loadCandidates,
  onSelectCandidate,
}) {
  const statusChartData = useMemo(
    () => buildStatusChartData(candidates),
    [candidates]
  );

  const scoreDistributionData = useMemo(
    () => buildScoreDistribution(candidates),
    [candidates]
  );

  const applicationsOverTimeData = useMemo(
    () => buildApplicationsOverTime(candidates),
    [candidates]
  );

  return (
    <>
      <header className="page-header">
        <div>
          <p className="eyebrow">Talent acquisition</p>
          <h1>Recruitment dashboard</h1>
          <p className="subtitle">
            Review applicants, AI screening results and hiring progress.
          </p>
        </div>

        <button
          className="refresh-button"
          type="button"
          onClick={loadCandidates}
          disabled={loading}
        >
          {loading ? "Refreshing..." : "Refresh data"}
        </button>
      </header>

      <section className="stats-grid">
        <StatCard
          label="Total applicants"
          value={statistics.total}
        />

        <StatCard
          label="Shortlisted"
          value={statistics.shortlisted}
        />

        <StatCard
          label="Manual review"
          value={statistics.review}
        />

        <StatCard
          label="Rejected"
          value={statistics.rejected}
        />
      </section>

      <section className="charts-grid">
        <article className="panel chart-panel">
          <div className="toolbar">
            <div>
              <h2>Pipeline by status</h2>
              <p>Where every applicant currently sits.</p>
            </div>
          </div>

          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={statusChartData}>
              <CartesianGrid vertical={false} stroke="#e3e9e4" />
              <XAxis
                dataKey="status"
                tick={{ fontSize: 11 }}
                interval={0}
                angle={-25}
                textAnchor="end"
                height={70}
              />
              <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                {statusChartData.map((entry) => (
                  <Cell
                    key={entry.status}
                    fill={STATUS_COLORS[entry.status] || "#25593a"}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </article>

        <article className="panel chart-panel">
          <div className="toolbar">
            <div>
              <h2>AI score distribution</h2>
              <p>How candidates score once screened.</p>
            </div>
          </div>

          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={scoreDistributionData}>
              <CartesianGrid vertical={false} stroke="#e3e9e4" />
              <XAxis dataKey="label" tick={{ fontSize: 12 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                {scoreDistributionData.map((entry, index) => (
                  <Cell
                    key={entry.label}
                    fill={SCORE_BUCKET_COLORS[index]}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </article>

        <article className="panel chart-panel chart-panel-wide">
          <div className="toolbar">
            <div>
              <h2>Applications over time</h2>
              <p>Volume of applicants by month received.</p>
            </div>
          </div>

          {applicationsOverTimeData.length === 0 ? (
            <div className="empty-state">
              Not enough dated applications yet to chart a trend.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={applicationsOverTimeData}>
                <CartesianGrid vertical={false} stroke="#e3e9e4" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="count"
                  stroke="#25593a"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: "#25593a" }}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </article>
      </section>

      <section className="panel">
        <div className="toolbar">
          <div>
            <h2>Applicants</h2>
            <p>
              {filteredCandidates.length} candidate
              {filteredCandidates.length === 1 ? "" : "s"} shown
            </p>
          </div>

          <div className="filters">
            <input
              type="search"
              placeholder="Search candidates..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />

            <select
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.target.value)
              }
            >
              <option value="All">All statuses</option>

              {statuses.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>
        </div>

        <CandidateTable
          candidates={filteredCandidates}
          loading={loading}
          onSelectCandidate={onSelectCandidate}
        />
      </section>
    </>
  );
}

function CandidatesPage({
  candidates,
  filteredCandidates,
  search,
  setSearch,
  statusFilter,
  setStatusFilter,
  loading,
  loadCandidates,
  onSelectCandidate,
  onAddCandidate,
}) {
  const [scoreFilter, setScoreFilter] = useState("All");
  const [nationalityFilter, setNationalityFilter] = useState("All");
  const [positionFilter, setPositionFilter] = useState("All");
  const [experienceFilter, setExperienceFilter] = useState("All");

  const nationalityOptions = useMemo(() => {
    const values = new Set(
      candidates
        .map((candidate) => candidate.nationality)
        .filter(Boolean)
    );

    return Array.from(values).sort();
  }, [candidates]);

  const positionOptions = useMemo(() => {
    const values = new Set(
      candidates.map((candidate) => candidate.job).filter(Boolean)
    );

    return Array.from(values).sort();
  }, [candidates]);

  const visibleCandidates = useMemo(() => {
    return filteredCandidates.filter((candidate) => {
      const score = Number(candidate.aiScore) || 0;
      const experience = Number(candidate.experience) || 0;

      if (scoreFilter === "High" && !(score >= 75)) return false;
      if (scoreFilter === "Medium" && !(score >= 50 && score < 75))
        return false;
      if (scoreFilter === "Low" && !(score < 50)) return false;

      if (
        nationalityFilter !== "All" &&
        candidate.nationality !== nationalityFilter
      ) {
        return false;
      }

      if (
        positionFilter !== "All" &&
        candidate.job !== positionFilter
      ) {
        return false;
      }

      if (experienceFilter !== "All") {
        const minExperience = Number(experienceFilter);

        if (experience < minExperience) return false;
      }

      return true;
    });
  }, [
    filteredCandidates,
    scoreFilter,
    nationalityFilter,
    positionFilter,
    experienceFilter,
  ]);

  const averageScore = candidates.length
    ? Math.round(
        candidates.reduce(
          (total, candidate) =>
            total + (Number(candidate.aiScore) || 0),
          0
        ) / candidates.length
      )
    : 0;

  const highScoreCandidates = candidates.filter(
    (candidate) => Number(candidate.aiScore) >= 75
  ).length;

  return (
    <>
      <header className="page-header">
        <div>
          <p className="eyebrow">Applicant management</p>
          <h1>Candidates</h1>
          <p className="subtitle">
            Search, filter and review every candidate application.
          </p>
        </div>

        <div className="page-header-actions">
          <button
            type="button"
            className="refresh-button"
            onClick={onAddCandidate}
          >
            + Add candidate
          </button>

          <button
            type="button"
            className="refresh-button"
            onClick={loadCandidates}
            disabled={loading}
          >
            {loading ? "Refreshing..." : "Refresh candidates"}
          </button>
        </div>
      </header>

      <section className="candidate-summary-strip">
        <div>
          <span>Total candidates</span>
          <strong>{candidates.length}</strong>
        </div>

        <div>
          <span>Average AI score</span>
          <strong>{averageScore}</strong>
        </div>

        <div>
          <span>High-score candidates</span>
          <strong>{highScoreCandidates}</strong>
        </div>
      </section>

      <section className="panel">
        <div className="toolbar candidates-toolbar">
          <div>
            <h2>Candidate directory</h2>

            <p>
              {visibleCandidates.length} candidate
              {visibleCandidates.length === 1 ? "" : "s"} shown
            </p>
          </div>

          <div className="filters candidates-filters">
            <input
              type="search"
              placeholder="Search by name, email or role..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />

            <select
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.target.value)
              }
            >
              <option value="All">All statuses</option>

              {statuses.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>

            <select
              value={scoreFilter}
              onChange={(event) =>
                setScoreFilter(event.target.value)
              }
            >
              <option value="All">All scores</option>
              <option value="High">75–100</option>
              <option value="Medium">50–74</option>
              <option value="Low">Below 50</option>
            </select>

            <select
              value={nationalityFilter}
              onChange={(event) =>
                setNationalityFilter(event.target.value)
              }
            >
              <option value="All">All nationalities</option>

              {nationalityOptions.map((nationality) => (
                <option key={nationality} value={nationality}>
                  {nationality}
                </option>
              ))}
            </select>

            <select
              value={positionFilter}
              onChange={(event) =>
                setPositionFilter(event.target.value)
              }
            >
              <option value="All">All positions</option>

              {positionOptions.map((position) => (
                <option key={position} value={position}>
                  {position}
                </option>
              ))}
            </select>

            <select
              value={experienceFilter}
              onChange={(event) =>
                setExperienceFilter(event.target.value)
              }
            >
              <option value="All">Any experience</option>
              <option value="1">1+ years</option>
              <option value="3">3+ years</option>
              <option value="5">5+ years</option>
              <option value="10">10+ years</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="empty-state">
            Loading candidates...
          </div>
        ) : visibleCandidates.length === 0 ? (
          <div className="empty-state">
            No candidates match the selected filters.
          </div>
        ) : (
          <div className="candidate-grid">
            {visibleCandidates.map((candidate) => (
              <article
                className="candidate-card"
                key={candidate.id}
              >
                <div className="candidate-card-header">
                  <div className="avatar candidate-card-avatar">
                    {candidate.fullName
                      ?.charAt(0)
                      ?.toUpperCase() || "?"}
                  </div>

                  <div>
                    <h3>{candidate.fullName}</h3>

                    <p>
                      {candidate.job ||
                        "Role not specified"}
                    </p>
                  </div>
                </div>

                <div className="candidate-card-meta">
                  <div>
                    <span>Email</span>

                    <strong>
                      {candidate.email ||
                        "Not provided"}
                    </strong>
                  </div>

                  <div>
                    <span>Experience</span>

                    <strong>
                      {candidate.experience || 0} years
                    </strong>
                  </div>

                  <div>
                    <span>AI score</span>

                    <strong>
                      <span
                        className={getScoreClass(
                          candidate.aiScore
                        )}
                      >
                        {candidate.aiScore || 0}
                      </span>
                    </strong>
                  </div>

                  <div>
                    <span>Status</span>

                    <strong>
                      <span
                        className={getStatusClass(
                          candidate.status
                        )}
                      >
                        {candidate.status || "New"}
                      </span>
                    </strong>
                  </div>
                </div>

                <p className="candidate-card-summary">
                  {candidate.summary ||
                    "No AI summary available."}
                </p>

                <div className="candidate-card-actions">
                  <button
                    type="button"
                    className="view-button"
                    onClick={() =>
                      onSelectCandidate(candidate)
                    }
                  >
                    View details
                  </button>

                  {candidate.cv && (
                    <a
                      className="secondary-button"
                      href={candidate.cv}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Open CV
                    </a>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </>
  );
}

function CandidateTable({
  candidates,
  loading,
  onSelectCandidate,
}) {
  if (loading) {
    return (
      <div className="empty-state">
        Loading applicants...
      </div>
    );
  }

  if (candidates.length === 0) {
    return (
      <div className="empty-state">
        No candidates found.
      </div>
    );
  }

  return (
    <div className="table-wrapper">
      <table>
        <thead>
          <tr>
            <th>Candidate</th>
            <th>Role</th>
            <th>Experience</th>
            <th>AI score</th>
            <th>Status</th>
            <th>Applied</th>
            <th aria-label="Actions" />
          </tr>
        </thead>

        <tbody>
          {candidates.map((candidate) => (
            <tr key={candidate.id}>
              <td>
                <div className="candidate-cell">
                  <div className="avatar">
                    {candidate.fullName
                      ?.charAt(0)
                      ?.toUpperCase() || "?"}
                  </div>

                  <div>
                    <strong>
                      {candidate.fullName}
                    </strong>

                    <span>
                      {candidate.email ||
                        "No email provided"}
                    </span>
                  </div>
                </div>
              </td>

              <td>
                {candidate.job || "Not specified"}
              </td>

              <td>
                {candidate.experience || 0} years
              </td>

              <td>
                <span
                  className={getScoreClass(
                    candidate.aiScore
                  )}
                >
                  {candidate.aiScore || 0}
                </span>
              </td>

              <td>
                <span
                  className={getStatusClass(
                    candidate.status
                  )}
                >
                  {candidate.status || "New"}
                </span>
              </td>

              <td>
                {formatDate(candidate.appliedAt)}
              </td>

              <td>
                <button
                  className="view-button"
                  type="button"
                  onClick={() =>
                    onSelectCandidate(candidate)
                  }
                >
                  View
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const interviewPipelineStatuses = [
  "Shortlisted",
  "Interview Invite Sent",
  "Interview Scheduled",
  "Offer Stage",
  "Hired",
];

function InterviewsPage({
  candidates,
  loading,
  interviewSchedules,
  onScheduleChange,
  onStatusChange,
  onScheduleInterview,
  onSelectCandidate,
}) {
  const pipelineCandidates = useMemo(() => {
    return candidates.filter((candidate) =>
      interviewPipelineStatuses.includes(candidate.status || "New")
    );
  }, [candidates]);

  const inviteSent = candidates.filter(
    (candidate) => candidate.status === "Interview Invite Sent"
  ).length;

  const scheduled = candidates.filter(
    (candidate) => candidate.status === "Interview Scheduled"
  ).length;

  const completed = candidates.filter((candidate) =>
    ["Offer Stage", "Hired"].includes(candidate.status)
  ).length;

  return (
    <>
      <header className="page-header">
        <div>
          <p className="eyebrow">Talent acquisition</p>
          <h1>Interviews</h1>
          <p className="subtitle">
            Schedule interviews and move shortlisted candidates through the
            pipeline.
          </p>
        </div>
      </header>

      <section className="stats-grid">
        <StatCard label="Invites sent" value={inviteSent} />
        <StatCard label="Interviews scheduled" value={scheduled} />
        <StatCard label="Completed interview stage" value={completed} />
      </section>

      <section className="panel">
        <div className="toolbar">
          <div>
            <h2>Interview pipeline</h2>
            <p>
              {pipelineCandidates.length} candidate
              {pipelineCandidates.length === 1 ? "" : "s"} in the interview
              pipeline
            </p>
          </div>
        </div>

        {loading ? (
          <div className="empty-state">Loading candidates...</div>
        ) : pipelineCandidates.length === 0 ? (
          <div className="empty-state">
            No candidates are in the interview pipeline yet. Shortlist
            candidates from the Candidates page to schedule interviews here.
          </div>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Candidate</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Interview date</th>
                  <th>Interviewer</th>
                  <th>Meet link</th>
                  <th aria-label="Actions" />
                </tr>
              </thead>

              <tbody>
                {pipelineCandidates.map((candidate) => {
                  const draft = interviewSchedules[candidate.id] || {};
                  const schedule = {
                    datetime: draft.datetime ?? candidate.interviewDate,
                    interviewer: draft.interviewer ?? candidate.interviewer,
                    meetLink: candidate.meetLink,
                  };

                  return (
                    <tr key={candidate.id}>
                      <td>
                        <div className="candidate-cell">
                          <div className="avatar">
                            {candidate.fullName?.charAt(0)?.toUpperCase() ||
                              "?"}
                          </div>

                          <div>
                            <strong>{candidate.fullName}</strong>
                            <span>
                              {candidate.email || "No email provided"}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td>{candidate.job || "Not specified"}</td>

                      <td>
                        <select
                          className={`status-select ${getStatusClass(
                            candidate.status
                          )}`}
                          value={candidate.status || "New"}
                          onChange={(event) =>
                            onStatusChange(candidate, event.target.value)
                          }
                        >
                          {statuses.map((status) => (
                            <option key={status} value={status}>
                              {status}
                            </option>
                          ))}
                        </select>
                      </td>

                      <td>
                        <input
                          type="datetime-local"
                          className="table-input"
                          value={schedule.datetime || ""}
                          onChange={(event) =>
                            onScheduleChange(candidate.id, {
                              datetime: event.target.value,
                            })
                          }
                        />
                      </td>

                      <td>
                        <input
                          type="text"
                          className="table-input"
                          placeholder="Interviewer name"
                          value={schedule.interviewer || ""}
                          onChange={(event) =>
                            onScheduleChange(candidate.id, {
                              interviewer: event.target.value,
                            })
                          }
                        />
                      </td>

                      <td>
                        {schedule.meetLink ? (
                          <a
                            href={schedule.meetLink}
                            target="_blank"
                            rel="noreferrer"
                            className="secondary-button"
                          >
                            Join Meet
                          </a>
                        ) : (
                          <span className="empty-state" style={{ padding: 0 }}>
                            Not scheduled
                          </span>
                        )}
                      </td>

                      <td>
                        <div className="row-actions">
                          <button
                            type="button"
                            className="secondary-button"
                            onClick={() =>
                              onStatusChange(
                                candidate,
                                "Interview Invite Sent"
                              )
                            }
                          >
                            Send invite
                          </button>

                          <button
                            type="button"
                            className="view-button"
                            disabled={!schedule.datetime}
                            onClick={() =>
                              onScheduleInterview(candidate, schedule)
                            }
                          >
                            Confirm
                          </button>

                          <button
                            type="button"
                            className="secondary-button"
                            onClick={() => onSelectCandidate(candidate)}
                          >
                            View
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}

const offerPipelineStatuses = ["Offer Stage", "Hired"];

function OffersPage({
  candidates,
  loading,
  offerDetails,
  onOfferChange,
  onStatusChange,
  onSelectCandidate,
}) {
  const offerCandidates = useMemo(() => {
    return candidates.filter((candidate) =>
      offerPipelineStatuses.includes(candidate.status || "New")
    );
  }, [candidates]);

  const extended = candidates.filter(
    (candidate) => candidate.status === "Offer Stage"
  ).length;

  const accepted = candidates.filter(
    (candidate) => candidate.status === "Hired"
  ).length;

  return (
    <>
      <header className="page-header">
        <div>
          <p className="eyebrow">Talent acquisition</p>
          <h1>Job offers</h1>
          <p className="subtitle">
            Create, send and track offers for candidates in the final hiring
            stage.
          </p>
        </div>
      </header>

      <section className="stats-grid">
        <StatCard label="Offers extended" value={extended} />
        <StatCard label="Offers accepted" value={accepted} />
        <StatCard label="Total in offer stage" value={offerCandidates.length} />
      </section>

      <section className="panel">
        <div className="toolbar">
          <div>
            <h2>Offer tracker</h2>
            <p>
              {offerCandidates.length} candidate
              {offerCandidates.length === 1 ? "" : "s"} ready for an offer
            </p>
          </div>
        </div>

        {loading ? (
          <div className="empty-state">Loading candidates...</div>
        ) : offerCandidates.length === 0 ? (
          <div className="empty-state">
            No candidates are in the offer stage yet. Move a candidate to
            "Offer Stage" from the Candidates page to create an offer here.
          </div>
        ) : (
          <div className="candidate-grid">
            {offerCandidates.map((candidate) => {
              const offer = offerDetails[candidate.id] || {};

              return (
                <article className="candidate-card" key={candidate.id}>
                  <div className="candidate-card-header">
                    <div className="avatar candidate-card-avatar">
                      {candidate.fullName?.charAt(0)?.toUpperCase() || "?"}
                    </div>

                    <div>
                      <h3>{candidate.fullName}</h3>
                      <p>{candidate.job || "Role not specified"}</p>
                    </div>
                  </div>

                  <span className={getStatusClass(candidate.status)}>
                    {candidate.status}
                  </span>

                  <div className="form-grid">
                    <label className="form-field">
                      <span>Salary offered</span>
                      <input
                        type="text"
                        placeholder="e.g. 12,000 SAR/month"
                        value={offer.salary || ""}
                        onChange={(event) =>
                          onOfferChange(candidate.id, {
                            salary: event.target.value,
                          })
                        }
                      />
                    </label>

                    <label className="form-field">
                      <span>Proposed start date</span>
                      <input
                        type="date"
                        value={offer.startDate || ""}
                        onChange={(event) =>
                          onOfferChange(candidate.id, {
                            startDate: event.target.value,
                          })
                        }
                      />
                    </label>
                  </div>

                  <div className="candidate-card-actions">
                    <button
                      type="button"
                      className="view-button"
                      onClick={() =>
                        onStatusChange(candidate, "Hired")
                      }
                    >
                      Mark accepted
                    </button>

                    <button
                      type="button"
                      className="secondary-button"
                      onClick={() =>
                        onStatusChange(candidate, "Rejected")
                      }
                    >
                      Mark declined
                    </button>

                    <button
                      type="button"
                      className="secondary-button"
                      onClick={() => onSelectCandidate(candidate)}
                    >
                      View
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </>
  );
}

function getOnboardingProgress(candidate) {
  const roleLevel = inferRoleLevel(candidate.job);
  const total = getTasksForRole(roleLevel).length;
  const applicableIds = new Set(getTasksForRole(roleLevel).map((t) => t.id));

  const completedCount = (candidate.onboardingChecklist || []).filter((id) =>
    applicableIds.has(id)
  ).length;

  return { completedCount, total, roleLevel };
}

function OnboardingPage({ candidates, loading, onFieldChange, onSelectCandidate }) {
  const [copiedId, setCopiedId] = useState("");
  const [expandedId, setExpandedId] = useState("");

  const hiredCandidates = useMemo(() => {
    return candidates.filter((candidate) => candidate.status === "Hired");
  }, [candidates]);

  const completedCount = hiredCandidates.filter((candidate) => {
    const progress = getOnboardingProgress(candidate);
    return progress.completedCount === progress.total;
  }).length;

  const inProgressCount = hiredCandidates.length - completedCount;

  function copyPortalLink(candidate) {
    const link = `${window.location.origin}/onboarding/${candidate.onboardingToken}`;

    navigator.clipboard?.writeText(link);
    setCopiedId(candidate.id);
    setTimeout(() => setCopiedId(""), 2000);
  }

  function toggleTask(candidate, taskId) {
    const current = candidate.onboardingChecklist || [];
    const nextChecklist = current.includes(taskId)
      ? current.filter((id) => id !== taskId)
      : [...current, taskId];

    onFieldChange(candidate, { onboardingChecklist: nextChecklist });
  }

  return (
    <>
      <header className="page-header">
        <div>
          <p className="eyebrow">Talent acquisition</p>
          <h1>Onboarding</h1>
          <p className="subtitle">
            Track onboarding progress for candidates who accepted an offer.
            Steps candidates complete on their own onboarding link show up
            here automatically.
          </p>
        </div>
      </header>

      <section className="stats-grid">
        <StatCard label="Hired candidates" value={hiredCandidates.length} />
        <StatCard label="Onboarding in progress" value={inProgressCount} />
        <StatCard label="Onboarding complete" value={completedCount} />
      </section>

      <section className="panel">
        <div className="toolbar">
          <div>
            <h2>Onboarding checklist</h2>
            <p>
              {hiredCandidates.length} candidate
              {hiredCandidates.length === 1 ? "" : "s"} onboarding
            </p>
          </div>
        </div>

        {loading ? (
          <div className="empty-state">Loading candidates...</div>
        ) : hiredCandidates.length === 0 ? (
          <div className="empty-state">
            No one is onboarding yet. Once a candidate's offer is marked
            "Hired", they will show up here.
          </div>
        ) : (
          <div className="candidate-grid">
            {hiredCandidates.map((candidate) => {
              const { completedCount: itemsDone, total } =
                getOnboardingProgress(candidate);
              const isComplete = itemsDone === total;

              return (
                <article className="candidate-card" key={candidate.id}>
                  <div className="candidate-card-header">
                    <div className="avatar candidate-card-avatar">
                      {candidate.fullName?.charAt(0)?.toUpperCase() || "?"}
                    </div>

                    <div>
                      <h3>{candidate.fullName}</h3>
                      <p>{candidate.job || "Role not specified"}</p>
                    </div>
                  </div>

                  <span
                    className={
                      isComplete
                        ? "status status-hired"
                        : "status status-manual-review"
                    }
                  >
                    {isComplete
                      ? "Onboarding complete"
                      : `${itemsDone}/${total} steps done`}
                  </span>

                  <div className="form-grid">
                    <label className="form-field">
                      <span>Start date</span>
                      <input
                        type="date"
                        value={candidate.onboardingStartDate || ""}
                        onChange={(event) =>
                          onFieldChange(candidate, {
                            onboardingStartDate: event.target.value,
                          })
                        }
                      />
                    </label>

                    <label className="form-field">
                      <span>Orientation date</span>
                      <input
                        type="date"
                        value={candidate.orientationDate || ""}
                        onChange={(event) =>
                          onFieldChange(candidate, {
                            orientationDate: event.target.value,
                          })
                        }
                      />
                    </label>
                  </div>

                  <div className="candidate-card-actions">
                    <button
                      type="button"
                      className="secondary-button"
                      onClick={() =>
                        setExpandedId(
                          expandedId === candidate.id ? "" : candidate.id
                        )
                      }
                    >
                      {expandedId === candidate.id
                        ? "Hide checklist"
                        : "Show full checklist"}
                    </button>

                    {candidate.onboardingToken ? (
                      <button
                        type="button"
                        className="view-button"
                        onClick={() => copyPortalLink(candidate)}
                      >
                        {copiedId === candidate.id
                          ? "Link copied!"
                          : "Copy onboarding link"}
                      </button>
                    ) : (
                      <span className="empty-state" style={{ padding: 0 }}>
                        No onboarding link yet
                      </span>
                    )}

                    <button
                      type="button"
                      className="secondary-button"
                      onClick={() => onSelectCandidate(candidate)}
                    >
                      View
                    </button>
                  </div>

                  {expandedId === candidate.id && (
                    <div className="onboarding-full-checklist">
                      <p className="onboarding-role-note">
                        Checklist for role level:{" "}
                        <strong>{inferRoleLevel(candidate.job)}</strong>
                      </p>

                      {getGroupedTasksForRole(
                        inferRoleLevel(candidate.job)
                      ).map((group) => (
                        <div
                          className="onboarding-checklist-group"
                          key={`${group.when}-${group.classification}`}
                        >
                          <p className="onboarding-checklist-group-title">
                            {group.classification}
                            <span> · {group.when}</span>
                          </p>

                          <div className="toggle-list checklist-list">
                            {group.tasks.map((task) => (
                              <label
                                className="toggle-row checklist-row"
                                key={task.id}
                              >
                                <input
                                  type="checkbox"
                                  checked={(
                                    candidate.onboardingChecklist || []
                                  ).includes(task.id)}
                                  onChange={() =>
                                    toggleTask(candidate, task.id)
                                  }
                                />
                                <div>
                                  <strong>{task.item}</strong>
                                  <span>{task.responsible}</span>
                                </div>
                              </label>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </>
  );
}

function SettingsPage({ settings, settingsSaved, onSave }) {
  const [formState, setFormState] = useState(settings);

  function handleFieldChange(field, value) {
    setFormState((current) => ({
      ...current,
      [field]: value,
    }));
  }

  function handleSubmit(event) {
    event.preventDefault();
    onSave(formState);
  }

  return (
    <>
      <header className="page-header">
        <div>
          <p className="eyebrow">Recruitment administration</p>
          <h1>Settings</h1>
          <p className="subtitle">
            Manage recruitment workflows and notification preferences.
          </p>
        </div>
      </header>

      <section className="panel">
        <form className="toolbar-column" onSubmit={handleSubmit}>
          <div className="toolbar">
            <div>
              <h2>Workflow settings</h2>
              <p>These preferences are saved on this device.</p>
            </div>

            <button type="submit" className="refresh-button">
              Save settings
            </button>
          </div>

          <div className="settings-body">
            {settingsSaved && (
              <div className="alert alert-success">
                Settings saved successfully.
              </div>
            )}

            <div className="form-grid">
              <label className="form-field">
                <span>Company name</span>
                <input
                  type="text"
                  value={formState.companyName}
                  onChange={(event) =>
                    handleFieldChange("companyName", event.target.value)
                  }
                />
              </label>

              <label className="form-field">
                <span>Notification email</span>
                <input
                  type="email"
                  value={formState.notificationEmail}
                  onChange={(event) =>
                    handleFieldChange(
                      "notificationEmail",
                      event.target.value
                    )
                  }
                />
              </label>

              <label className="form-field">
                <span>Auto-shortlist AI score threshold</span>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={formState.shortlistThreshold}
                  onChange={(event) =>
                    handleFieldChange(
                      "shortlistThreshold",
                      Number(event.target.value)
                    )
                  }
                />
              </label>

              <label className="form-field">
                <span>Data source</span>
                <input
                  type="text"
                  readOnly
                  value={API_URL || "Demo mode (mock data)"}
                />
              </label>
            </div>

            <div className="toggle-list">
              <label className="toggle-row">
                <input
                  type="checkbox"
                  checked={formState.notifyOnStatusChange}
                  onChange={(event) =>
                    handleFieldChange(
                      "notifyOnStatusChange",
                      event.target.checked
                    )
                  }
                />
                <div>
                  <strong>Email on status change</strong>
                  <span>
                    Notify the recruitment team whenever a candidate's status
                    is updated.
                  </span>
                </div>
              </label>

              <label className="toggle-row">
                <input
                  type="checkbox"
                  checked={formState.weeklyDigest}
                  onChange={(event) =>
                    handleFieldChange("weeklyDigest", event.target.checked)
                  }
                />
                <div>
                  <strong>Weekly summary email</strong>
                  <span>
                    Send a weekly digest of new applicants and pipeline
                    progress.
                  </span>
                </div>
              </label>
            </div>
          </div>
        </form>
      </section>
    </>
  );
}

function StatCard({ label, value }) {
  return (
    <article className="stat-card">
      <span>{label}</span>
      <strong>{value}</strong>
    </article>
  );
}

function AddCandidateModal({ saving, onClose, onSubmit }) {
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    nationality: "",
    job: "",
    experience: "",
    salary: "",
    cv: "",
  });

  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function handleSubmit(event) {
    event.preventDefault();

    if (!form.fullName.trim() || !form.email.trim()) {
      return;
    }

    onSubmit(form);
  }

  return (
    <div
      className="drawer-overlay"
      onClick={onClose}
      role="presentation"
    >
      <aside
        className="drawer"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="drawer-header">
          <div>
            <p className="eyebrow">New candidate</p>
            <h2>Add candidate manually</h2>
          </div>

          <button
            className="close-button"
            type="button"
            aria-label="Close add candidate form"
            onClick={onClose}
          >
            ×
          </button>
        </div>

        <form className="drawer-content" onSubmit={handleSubmit}>
          <section className="detail-section">
            <label className="form-field">
              <span>Full name *</span>
              <input
                type="text"
                required
                value={form.fullName}
                onChange={(event) =>
                  updateField("fullName", event.target.value)
                }
              />
            </label>

            <label className="form-field">
              <span>Email *</span>
              <input
                type="email"
                required
                value={form.email}
                onChange={(event) =>
                  updateField("email", event.target.value)
                }
              />
            </label>

            <label className="form-field">
              <span>Phone</span>
              <input
                type="text"
                value={form.phone}
                onChange={(event) =>
                  updateField("phone", event.target.value)
                }
              />
            </label>

            <label className="form-field">
              <span>Nationality</span>
              <input
                type="text"
                value={form.nationality}
                onChange={(event) =>
                  updateField("nationality", event.target.value)
                }
              />
            </label>

            <label className="form-field">
              <span>Position applied for</span>
              <input
                type="text"
                value={form.job}
                onChange={(event) =>
                  updateField("job", event.target.value)
                }
              />
            </label>

            <label className="form-field">
              <span>Years of experience</span>
              <input
                type="text"
                value={form.experience}
                onChange={(event) =>
                  updateField("experience", event.target.value)
                }
              />
            </label>

            <label className="form-field">
              <span>Current/expected salary</span>
              <input
                type="text"
                value={form.salary}
                onChange={(event) =>
                  updateField("salary", event.target.value)
                }
              />
            </label>

            <label className="form-field">
              <span>CV link (optional)</span>
              <input
                type="text"
                placeholder="Google Drive / other file link"
                value={form.cv}
                onChange={(event) =>
                  updateField("cv", event.target.value)
                }
              />
            </label>
          </section>

          <button
            type="submit"
            className="refresh-button"
            disabled={saving}
          >
            {saving ? "Adding..." : "Add candidate"}
          </button>
        </form>
      </aside>
    </div>
  );
}

function CandidateDrawer({
  candidate,
  saving,
  onClose,
  onStatusChange,
  onScoreChange,
  onInterviewFeedbackChange,
}) {
  const [scoreDraft, setScoreDraft] = useState(
    candidate.aiScore ?? 0
  );
  const [interviewScoreDraft, setInterviewScoreDraft] = useState(
    candidate.interviewScore ?? 0
  );
  const [interviewSummaryDraft, setInterviewSummaryDraft] = useState(
    candidate.interviewSummary ?? ""
  );

  useEffect(() => {
    setScoreDraft(candidate.aiScore ?? 0);
    setInterviewScoreDraft(candidate.interviewScore ?? 0);
    setInterviewSummaryDraft(candidate.interviewSummary ?? "");
  }, [
    candidate.id,
    candidate.aiScore,
    candidate.interviewScore,
    candidate.interviewSummary,
  ]);

  function handleScoreSave() {
    const clamped = Math.min(
      100,
      Math.max(0, Number(scoreDraft) || 0)
    );

    onScoreChange(candidate, clamped);
  }

  function handleInterviewFeedbackSave() {
    const clamped = Math.min(
      100,
      Math.max(0, Number(interviewScoreDraft) || 0)
    );

    onInterviewFeedbackChange(candidate, {
      interviewScore: clamped,
      interviewSummary: interviewSummaryDraft,
    });
  }

  const interviewFeedbackChanged =
    Number(interviewScoreDraft) !==
      Number(candidate.interviewScore || 0) ||
    interviewSummaryDraft !== (candidate.interviewSummary || "");

  return (
    <div
      className="drawer-overlay"
      onClick={onClose}
      role="presentation"
    >
      <aside
        className="drawer"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="drawer-header">
          <div>
            <p className="eyebrow">
              {candidate.id}
            </p>

            <h2>{candidate.fullName}</h2>

            <p>
              {candidate.job ||
                "Role not specified"}
            </p>
          </div>

          <button
            className="close-button"
            type="button"
            aria-label="Close candidate details"
            onClick={onClose}
          >
            ×
          </button>
        </div>

        <div className="drawer-content">
          <section className="detail-section">
            <h3>Contact information</h3>

            <Detail
              label="Email"
              value={candidate.email}
            />

            <Detail
              label="Phone"
              value={candidate.phone}
            />

            <Detail
              label="Experience"
              value={`${candidate.experience || 0} years`}
            />

            <Detail
              label="Skills"
              value={candidate.skills}
            />
          </section>

          <section className="detail-section">
            <h3>AI assessment</h3>

            <div className="assessment-heading">
              <span
                className={getScoreClass(
                  candidate.aiScore
                )}
              >
                {candidate.aiScore || 0}
              </span>

              <span
                className={getStatusClass(
                  candidate.recommendation
                )}
              >
                {candidate.recommendation ||
                  "Manual Review"}
              </span>
            </div>

            <p className="summary">
              {candidate.summary ||
                "No AI summary is available."}
            </p>

            <label className="form-field">
              <span>Override AI score (0-100)</span>
              <div className="score-editor">
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={scoreDraft}
                  disabled={saving}
                  onChange={(event) =>
                    setScoreDraft(event.target.value)
                  }
                />

                <button
                  type="button"
                  className="refresh-button"
                  disabled={
                    saving ||
                    Number(scoreDraft) ===
                      Number(candidate.aiScore || 0)
                  }
                  onClick={handleScoreSave}
                >
                  {saving ? "Saving..." : "Save score"}
                </button>
              </div>
            </label>
          </section>

          <section className="detail-section">
            <h3>Application status</h3>

            <select
              className="status-select"
              value={candidate.status || "New"}
              disabled={saving}
              onChange={(event) =>
                onStatusChange(
                  candidate,
                  event.target.value
                )
              }
            >
              {statuses.map((status) => (
                <option
                  key={status}
                  value={status}
                >
                  {status}
                </option>
              ))}
            </select>

            {saving && (
              <p className="summary">
                Saving status...
              </p>
            )}
          </section>

          <section className="detail-section">
            <h3>Interview feedback</h3>

            <label className="form-field">
              <span>Interview score (0-100)</span>
              <input
                type="number"
                min="0"
                max="100"
                value={interviewScoreDraft}
                disabled={saving}
                onChange={(event) =>
                  setInterviewScoreDraft(event.target.value)
                }
              />
            </label>

            <label className="form-field">
              <span>Interview summary</span>
              <textarea
                className="interview-summary-input"
                rows={4}
                placeholder="Notes on how the interview went..."
                value={interviewSummaryDraft}
                disabled={saving}
                onChange={(event) =>
                  setInterviewSummaryDraft(event.target.value)
                }
              />
            </label>

            <button
              type="button"
              className="refresh-button"
              disabled={saving || !interviewFeedbackChanged}
              onClick={handleInterviewFeedbackSave}
            >
              {saving ? "Saving..." : "Save interview feedback"}
            </button>
          </section>

          {candidate.cv ? (
            <a
              className="cv-button"
              href={candidate.cv}
              target="_blank"
              rel="noreferrer"
            >
              Open candidate CV
            </a>
          ) : (
            <button
              className="cv-button"
              type="button"
              disabled
            >
              No CV provided
            </button>
          )}
        </div>
      </aside>
    </div>
  );
}

function Detail({ label, value }) {
  return (
    <div className="detail-row">
      <span>{label}</span>

      <strong>
        {value || "Not provided"}
      </strong>
    </div>
  );
}