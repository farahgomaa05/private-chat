import { useEffect, useState } from "react";
import "./App.css";
import {
  inferRoleLevel,
  getTasksForRole,
  getGroupedTasksForRole,
  parseCompletedTaskIds,
} from "./onboardingChecklist";

const API_URL = import.meta.env.VITE_API_URL || "";

function normaliseOnboardingRecord(row) {
  return {
    fullName: row?.["Full Name"] || row?.fullName || "there",
    job: row?.["Job Applied For"] || row?.job || "",
    onboardingStartDate:
      row?.["Onboarding Start Date"] || row?.onboardingStartDate || "",
    orientationDate: row?.["Orientation Date"] || row?.orientationDate || "",
    completedTaskIds: parseCompletedTaskIds(
      row?.["Onboarding Checklist"] ?? row?.onboardingChecklist
    ),
  };
}

export default function OnboardingPortal({ token }) {
  const [record, setRecord] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    loadRecord();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  async function loadRecord() {
    setLoading(true);
    setError("");

    try {
      if (!API_URL) {
        throw new Error("No API configured.");
      }

      const response = await fetch(
        `${API_URL}/onboarding/lookup?token=${encodeURIComponent(token)}`
      );

      if (!response.ok) {
        throw new Error(`Server returned ${response.status}.`);
      }

      const data = await response.json();
      const row = Array.isArray(data) ? data[0] : data;

      if (!row || !Object.keys(row).length) {
        throw new Error("No onboarding record found for this link.");
      }

      setRecord(normaliseOnboardingRecord(row));
    } catch (requestError) {
      console.error("Onboarding lookup error:", requestError);
      setError(
        "We couldn't find an onboarding checklist for this link. Please check the URL or contact your recruiter."
      );
      setRecord(null);
    } finally {
      setLoading(false);
    }
  }

  async function toggleTask(taskId) {
    if (!record) return;

    const nextTaskIds = record.completedTaskIds.includes(taskId)
      ? record.completedTaskIds.filter((id) => id !== taskId)
      : [...record.completedTaskIds, taskId];

    const previous = record.completedTaskIds;

    setRecord({ ...record, completedTaskIds: nextTaskIds });
    setSaving(true);

    try {
      const response = await fetch(`${API_URL}/onboarding/update`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          token,
          "Onboarding Checklist": JSON.stringify(nextTaskIds),
        }),
      });

      if (!response.ok) {
        throw new Error(`Server returned ${response.status}.`);
      }
    } catch (requestError) {
      console.error("Onboarding update error:", requestError);
      setError("That step couldn't be saved. Please try again.");
      setRecord({ ...record, completedTaskIds: previous });
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="onboarding-portal">
        <div className="onboarding-portal-card empty-state">Loading...</div>
      </div>
    );
  }

  if (error && !record) {
    return (
      <div className="onboarding-portal">
        <div className="onboarding-portal-card empty-state">{error}</div>
      </div>
    );
  }

  const roleLevel = inferRoleLevel(record.job);
  const applicableTasks = getTasksForRole(roleLevel);
  const applicableIds = new Set(applicableTasks.map((task) => task.id));
  const completedCount = record.completedTaskIds.filter((id) =>
    applicableIds.has(id)
  ).length;
  const isComplete = completedCount === applicableTasks.length;
  const groupedTasks = getGroupedTasksForRole(roleLevel);

  return (
    <div className="onboarding-portal">
      <div className="onboarding-portal-card panel">
        <header className="page-header onboarding-portal-header">
          <div>
            <p className="eyebrow">Welcome to the team</p>
            <h1>Hi {record.fullName.split(" ")[0]}</h1>
            <p className="subtitle">
              {record.job
                ? `Here's what's left before you start as ${record.job}.`
                : "Here's what's left before you start."}
            </p>
          </div>
        </header>

        {error && <div className="alert">{error}</div>}

        <div className="candidate-summary-strip onboarding-portal-strip">
          <div>
            <span>Steps complete</span>
            <strong>
              {completedCount}/{applicableTasks.length}
            </strong>
          </div>

          {record.onboardingStartDate && (
            <div>
              <span>Start date</span>
              <strong>{record.onboardingStartDate}</strong>
            </div>
          )}

          {record.orientationDate && (
            <div>
              <span>Orientation date</span>
              <strong>{record.orientationDate}</strong>
            </div>
          )}
        </div>

        <div className="onboarding-full-checklist">
          {groupedTasks.map((group) => (
            <div
              className="onboarding-checklist-group"
              key={`${group.when}-${group.classification}`}
            >
              <p className="onboarding-checklist-group-title">
                {group.classification}
                <span> · {group.when}</span>
              </p>

              <div className="toggle-list onboarding-checklist">
                {group.tasks.map((task) => (
                  <label className="toggle-row" key={task.id}>
                    <input
                      type="checkbox"
                      checked={record.completedTaskIds.includes(task.id)}
                      disabled={saving}
                      onChange={() => toggleTask(task.id)}
                    />
                    <div>
                      <strong>{task.item}</strong>
                      <span>Responsible: {task.responsible}</span>
                    </div>
                  </label>
                ))}
              </div>
            </div>
          ))}
        </div>

        {isComplete && (
          <div className="alert alert-success onboarding-complete-banner">
            You're all set. We'll see you soon!
          </div>
        )}
      </div>
    </div>
  );
}
