import { useEffect, useMemo, useState } from "react";

const API_URL = import.meta.env.VITE_API_URL || "";

const PLATFORMS = ["Instagram", "Facebook", "Snapchat", "TikTok"];
const EVENT_TYPES = ["Event", "Ad", "Campaign"];

function defaultTodos() {
  return [
    { id: "plan", label: "Plan content & copy", done: false },
    { id: "design", label: "Design creative", done: false },
    { id: "approve", label: "Get copyright & content approved", done: false },
    { id: "poster", label: "Make poster", done: false },
    { id: "publish", label: "Publish from dashboard", done: false },
  ];
}

function parseTodos(value) {
  try {
    const parsed = typeof value === "string" ? JSON.parse(value) : value;
    return Array.isArray(parsed) && parsed.length ? parsed : defaultTodos();
  } catch {
    return defaultTodos();
  }
}

function isTrue(value) {
  return String(value).trim().toLowerCase() === "true";
}

function generateId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `evt_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function formatMonthLabel(dateValue) {
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return "Undated";
  return date.toLocaleDateString(undefined, { month: "long", year: "numeric" });
}

function formatDate(dateValue) {
  if (!dateValue) return "No date set";
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return dateValue;
  return date.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function normaliseEvent(row) {
  return {
    id: row?.["Event ID"] || row?.id || generateId(),
    title: row?.Title || row?.title || "Untitled",
    type: row?.Type || row?.type || "Campaign",
    date: row?.Date || row?.date || "",
    platforms: String(row?.Platforms || row?.platforms || "")
      .split(",")
      .map((platform) => platform.trim())
      .filter(Boolean),
    todos: parseTodos(row?.Todos ?? row?.todos),
    design: {
      notes: row?.["Design Notes"] || "",
      designApproved: isTrue(row?.["Design Approved"]),
    },
    copyright: {
      notes: row?.["Copyright Notes"] || "",
      copyrightApproved: isTrue(row?.["Copyright Approved"]),
    },
    content: {
      notes: row?.["Content Notes"] || "",
      contentApproved: isTrue(row?.["Content Approved"]),
    },
    status: row?.Status || row?.status || "Planning",
    publishedAt: row?.["Published At"] || "",
  };
}

function eventToFields(event) {
  return {
    "Event ID": event.id,
    Title: event.title,
    Type: event.type,
    Date: event.date,
    Platforms: event.platforms.join(", "),
    Status: event.status,
    "Published At": event.publishedAt,
    Todos: JSON.stringify(event.todos),
    "Design Notes": event.design.notes,
    "Design Approved": event.design.designApproved,
    "Copyright Notes": event.copyright.notes,
    "Copyright Approved": event.copyright.copyrightApproved,
    "Content Notes": event.content.notes,
    "Content Approved": event.content.contentApproved,
  };
}

function buildEventFromPlan(item) {
  const rawType = String(item?.type || "Campaign").trim();
  const type =
    EVENT_TYPES.find((option) => option.toLowerCase() === rawType.toLowerCase()) ||
    "Campaign";

  const platforms = Array.isArray(item?.platforms)
    ? item.platforms.filter((platform) => PLATFORMS.includes(platform))
    : [];

  return {
    id: generateId(),
    title: String(item?.title || "Untitled").trim(),
    type,
    date: item?.date || "",
    platforms,
    todos: defaultTodos(),
    design: { notes: "", designApproved: false },
    copyright: { notes: "", copyrightApproved: false },
    content: { notes: item?.notes || "", contentApproved: false },
    status: "Planning",
    publishedAt: "",
  };
}

const emptyDraft = {
  title: "",
  type: "Event",
  date: "",
  platforms: [],
};

export default function MarketingCalendar() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [showAddForm, setShowAddForm] = useState(false);
  const [draft, setDraft] = useState(emptyDraft);
  const [selectedEventId, setSelectedEventId] = useState("");
  const [aiPrompt, setAiPrompt] = useState("");
  const [generatingPlan, setGeneratingPlan] = useState(false);
  const [aiError, setAiError] = useState("");
  const [aiSuccess, setAiSuccess] = useState("");

  useEffect(() => {
    loadEvents();
  }, []);

  async function loadEvents() {
    setLoading(true);
    setError("");

    try {
      if (!API_URL) {
        setEvents([]);
        return;
      }

      const response = await fetch(`${API_URL}/marketing/calendar`);

      if (!response.ok) {
        throw new Error(`Server returned ${response.status}.`);
      }

      const data = await response.json();
      const rows = Array.isArray(data)
        ? data
        : Array.isArray(data?.events)
        ? data.events
        : [];

      setEvents(
        rows
          .map(normaliseEvent)
          .filter((event) => event.status !== "Deleted")
      );
    } catch (requestError) {
      console.error("Calendar loading error:", requestError);
      setError(
        "Could not load the shared calendar. The calendar workflow may not be configured yet."
      );
      setEvents([]);
    } finally {
      setLoading(false);
    }
  }

  async function createEvent(event) {
    setSaving(true);
    setError("");

    try {
      if (API_URL) {
        const response = await fetch(`${API_URL}/marketing/calendar/add`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(eventToFields(event)),
        });

        if (!response.ok) {
          throw new Error(`Server returned ${response.status}.`);
        }
      }

      setEvents((current) => [...current, event]);
    } catch (requestError) {
      console.error("Calendar add error:", requestError);
      setError(
        "The event could not be saved to the shared calendar. The add workflow may not be configured yet."
      );
    } finally {
      setSaving(false);
    }
  }

  async function patchEvent(id, updates) {
    const current = events.find((event) => event.id === id);
    if (!current) return;

    const merged = { ...current, ...updates };

    setSaving(true);
    setError("");

    try {
      if (API_URL) {
        const response = await fetch(`${API_URL}/marketing/calendar/update`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(eventToFields(merged)),
        });

        if (!response.ok) {
          throw new Error(`Server returned ${response.status}.`);
        }
      }

      setEvents((currentEvents) =>
        currentEvents.map((event) => (event.id === id ? merged : event))
      );
    } catch (requestError) {
      console.error("Calendar update error:", requestError);
      setError(
        "The change could not be saved to the shared calendar. The update workflow may not be configured yet."
      );
    } finally {
      setSaving(false);
    }
  }

  async function deleteEvent(id) {
    setSaving(true);
    setError("");

    try {
      if (API_URL) {
        const response = await fetch(`${API_URL}/marketing/calendar/delete`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ "Event ID": id }),
        });

        if (!response.ok) {
          throw new Error(`Server returned ${response.status}.`);
        }
      }

      setEvents((current) => current.filter((event) => event.id !== id));
      if (selectedEventId === id) setSelectedEventId("");
    } catch (requestError) {
      console.error("Calendar delete error:", requestError);
      setError(
        "The event could not be deleted from the shared calendar. The delete workflow may not be configured yet."
      );
    } finally {
      setSaving(false);
    }
  }

  function addEvent() {
    if (!draft.title.trim()) return;

    createEvent({
      id: generateId(),
      title: draft.title.trim(),
      type: draft.type,
      date: draft.date,
      platforms: draft.platforms,
      todos: defaultTodos(),
      design: { notes: "", designApproved: false },
      copyright: { notes: "", copyrightApproved: false },
      content: { notes: "", contentApproved: false },
      status: "Planning",
      publishedAt: "",
    });

    setDraft(emptyDraft);
    setShowAddForm(false);
  }

  function toggleTodo(event, todoId) {
    const todos = event.todos.map((todo) =>
      todo.id === todoId ? { ...todo, done: !todo.done } : todo
    );
    patchEvent(event.id, { todos });
  }

  function updateCreative(event, section, updates) {
    patchEvent(event.id, { [section]: { ...event[section], ...updates } });
  }

  function publishEvent(event) {
    patchEvent(event.id, {
      status: "Published",
      publishedAt: new Date().toISOString(),
      todos: event.todos.map((todo) => ({ ...todo, done: true })),
    });
  }

  async function generateCampaignPlan() {
    if (!aiPrompt.trim()) return;

    setGeneratingPlan(true);
    setAiError("");
    setAiSuccess("");

    try {
      if (!API_URL) {
        throw new Error("No API URL configured.");
      }

      const response = await fetch(`${API_URL}/marketing/generate-calendar`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: aiPrompt,
          today: new Date().toISOString().slice(0, 10),
        }),
      });

      if (!response.ok) {
        throw new Error(`Server returned ${response.status}.`);
      }

      const data = await response.json();
      const rawItems = Array.isArray(data)
        ? data
        : Array.isArray(data?.events)
        ? data.events
        : [];

      if (!rawItems.length) {
        throw new Error("The AI did not return any events.");
      }

      await loadEvents();
      setAiSuccess(
        `Added ${rawItems.length} item${
          rawItems.length === 1 ? "" : "s"
        } to the shared calendar.`
      );
      setAiPrompt("");
    } catch (requestError) {
      console.error("Campaign plan generation error:", requestError);
      setAiError(
        "Could not generate a campaign plan. The AI calendar workflow may not be configured yet."
      );
    } finally {
      setGeneratingPlan(false);
    }
  }

  const selectedEvent = events.find((event) => event.id === selectedEventId);

  const groupedEvents = useMemo(() => {
    const sorted = [...events].sort((a, b) => {
      if (!a.date) return 1;
      if (!b.date) return -1;
      return new Date(a.date) - new Date(b.date);
    });

    const groups = new Map();
    for (const event of sorted) {
      const key = event.date ? formatMonthLabel(event.date) : "Undated";
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(event);
    }
    return Array.from(groups.entries());
  }, [events]);

  const stats = useMemo(() => {
    const now = new Date();
    return {
      total: events.length,
      published: events.filter((event) => event.status === "Published")
        .length,
      pending: events.filter((event) => event.status !== "Published").length,
      thisMonth: events.filter((event) => {
        if (!event.date) return false;
        const date = new Date(event.date);
        return (
          date.getMonth() === now.getMonth() &&
          date.getFullYear() === now.getFullYear()
        );
      }).length,
    };
  }, [events]);

  const platformCounts = useMemo(() => {
    const counts = Object.fromEntries(PLATFORMS.map((p) => [p, 0]));
    for (const event of events) {
      for (const platform of event.platforms || []) {
        if (counts[platform] !== undefined) counts[platform] += 1;
      }
    }
    return counts;
  }, [events]);

  function togglePlatform(platform) {
    setDraft((current) => ({
      ...current,
      platforms: current.platforms.includes(platform)
        ? current.platforms.filter((p) => p !== platform)
        : [...current.platforms, platform],
    }));
  }

  return (
    <>
      <header className="page-header">
        <div>
          <p className="eyebrow">Yearly plan · shared with the team</p>
          <h1>Content calendar</h1>
          <p className="subtitle">
            Select events for the year, plan them across platforms and track
            each one through design approval to publish.
          </p>
        </div>

        <div className="page-header-actions">
          <button
            type="button"
            className="refresh-button"
            onClick={loadEvents}
            disabled={loading}
          >
            {loading ? "Refreshing..." : "Refresh calendar"}
          </button>

          <button
            type="button"
            className="refresh-button"
            onClick={() => setShowAddForm((current) => !current)}
          >
            {showAddForm ? "Cancel" : "Add event"}
          </button>
        </div>
      </header>

      {error && <div className="alert">{error}</div>}

      <section className="stats-grid">
        <StatCard label="Planned for the year" value={stats.total} />
        <StatCard label="This month" value={stats.thisMonth} />
        <StatCard label="Pending" value={stats.pending} />
        <StatCard label="Published" value={stats.published} />
      </section>

      <section className="panel" style={{ marginBottom: 24 }}>
        <div className="toolbar">
          <div>
            <h2>Generate a campaign plan with AI</h2>
            <p>
              Describe what you want (e.g. "Ramadan campaign plan with 4
              posts across March") and let AI draft the calendar items for
              the whole team.
            </p>
          </div>
        </div>

        {aiError && <div className="alert">{aiError}</div>}
        {aiSuccess && <div className="alert alert-success">{aiSuccess}</div>}

        <div className="marketing-form">
          <label className="form-field">
            <span>Prompt</span>
            <textarea
              className="form-textarea"
              rows={3}
              placeholder="e.g. Plan a back-to-school campaign across Instagram and TikTok for September, with a teaser, launch post, and closing offer."
              value={aiPrompt}
              onChange={(event) => setAiPrompt(event.target.value)}
            />
          </label>

          <button
            type="button"
            className="refresh-button"
            style={{ marginTop: 16 }}
            onClick={generateCampaignPlan}
            disabled={generatingPlan || !aiPrompt.trim()}
          >
            {generatingPlan ? "Generating..." : "Generate plan with AI"}
          </button>
        </div>
      </section>

      <section className="panel" style={{ marginBottom: 24 }}>
        <div className="toolbar">
          <div>
            <h2>Platform dashboard</h2>
            <p>Same dashboard drives publishing, ad deals and analytics.</p>
          </div>
        </div>

        <div className="candidate-summary-strip" style={{ padding: 21 }}>
          {PLATFORMS.map((platform) => (
            <div key={platform}>
              <span>{platform}</span>
              <strong>{platformCounts[platform]}</strong>
            </div>
          ))}
        </div>
      </section>

      {showAddForm && (
        <section className="panel" style={{ marginBottom: 24 }}>
          <div className="marketing-form">
            <div className="detail-section">
              <h3>New event</h3>

              <div className="form-grid">
                <label className="form-field">
                  <span>Title</span>
                  <input
                    type="text"
                    value={draft.title}
                    onChange={(event) =>
                      setDraft({ ...draft, title: event.target.value })
                    }
                    placeholder="e.g. Ramadan campaign"
                  />
                </label>

                <label className="form-field">
                  <span>Type</span>
                  <select
                    value={draft.type}
                    onChange={(event) =>
                      setDraft({ ...draft, type: event.target.value })
                    }
                  >
                    {EVENT_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="form-field">
                  <span>Date</span>
                  <input
                    type="date"
                    value={draft.date}
                    onChange={(event) =>
                      setDraft({ ...draft, date: event.target.value })
                    }
                  />
                </label>
              </div>

              <label className="form-field" style={{ marginTop: 15 }}>
                <span>Platforms</span>
              </label>

              <div className="toggle-list checklist-list">
                {PLATFORMS.map((platform) => (
                  <label className="toggle-row checklist-row" key={platform}>
                    <input
                      type="checkbox"
                      checked={draft.platforms.includes(platform)}
                      onChange={() => togglePlatform(platform)}
                    />
                    <strong>{platform}</strong>
                  </label>
                ))}
              </div>

              <button
                type="button"
                className="refresh-button"
                style={{ marginTop: 16 }}
                onClick={addEvent}
                disabled={!draft.title.trim() || saving}
              >
                {saving ? "Adding..." : "Add to calendar"}
              </button>
            </div>
          </div>
        </section>
      )}

      <section className="panel">
        <div className="toolbar">
          <div>
            <h2>Yearly plan</h2>
            <p>
              {events.length} item{events.length === 1 ? "" : "s"} planned
            </p>
          </div>
        </div>

        {loading ? (
          <div className="empty-state">Loading calendar...</div>
        ) : events.length === 0 ? (
          <div className="empty-state">
            No events planned yet. Add the first event, ad or campaign for
            the year.
          </div>
        ) : (
          <div style={{ padding: 21 }}>
            {groupedEvents.map(([month, monthEvents]) => (
              <div key={month} style={{ marginBottom: 24 }}>
                <p className="onboarding-checklist-group-title">{month}</p>

                <div className="candidate-grid">
                  {monthEvents.map((event) => (
                    <EventCard
                      key={event.id}
                      event={event}
                      onOpen={() => setSelectedEventId(event.id)}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {selectedEvent && (
        <EventDrawer
          event={selectedEvent}
          saving={saving}
          onClose={() => setSelectedEventId("")}
          onToggleTodo={(todoId) => toggleTodo(selectedEvent, todoId)}
          onUpdateCreative={(section, updates) =>
            updateCreative(selectedEvent, section, updates)
          }
          onPublish={() => publishEvent(selectedEvent)}
          onDelete={() => deleteEvent(selectedEvent.id)}
        />
      )}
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

function EventCard({ event, onOpen }) {
  const doneCount = event.todos.filter((todo) => todo.done).length;

  return (
    <article className="candidate-card">
      <div className="candidate-card-header">
        <div>
          <h3>{event.title}</h3>
          <p>{event.type}</p>
        </div>
      </div>

      <div className="candidate-card-meta">
        <div>
          <span>Date</span>
          <strong>{formatDate(event.date)}</strong>
        </div>

        <div>
          <span>Platforms</span>
          <strong>
            {event.platforms.length ? event.platforms.join(", ") : "None set"}
          </strong>
        </div>

        <div>
          <span>To-do</span>
          <strong>
            {doneCount}/{event.todos.length} done
          </strong>
        </div>

        <div>
          <span>Status</span>
          <strong>
            <span
              className={
                event.status === "Published"
                  ? "status status-hired"
                  : "status status-manual-review"
              }
            >
              {event.status}
            </span>
          </strong>
        </div>
      </div>

      <div className="candidate-card-actions">
        <button type="button" className="view-button" onClick={onOpen}>
          Open
        </button>
      </div>
    </article>
  );
}

function EventDrawer({
  event,
  saving,
  onClose,
  onToggleTodo,
  onUpdateCreative,
  onPublish,
  onDelete,
}) {
  const allTodosDone = event.todos.every((todo) => todo.done);
  const allApproved =
    event.design.designApproved &&
    event.copyright.copyrightApproved &&
    event.content.contentApproved;
  const canPublish =
    event.status !== "Published" && allTodosDone && allApproved;

  return (
    <div className="drawer-overlay" onClick={onClose} role="presentation">
      <aside className="drawer" onClick={(evt) => evt.stopPropagation()}>
        <div className="drawer-header">
          <div>
            <p className="eyebrow">{event.type}</p>
            <h2>{event.title}</h2>
            <p>{formatDate(event.date)}</p>
          </div>

          <button
            className="close-button"
            type="button"
            aria-label="Close event details"
            onClick={onClose}
          >
            ×
          </button>
        </div>

        <div className="drawer-content">
          <section className="detail-section">
            <h3>To-do list</h3>

            <div className="toggle-list checklist-list">
              {event.todos.map((todo) => (
                <label className="toggle-row checklist-row" key={todo.id}>
                  <input
                    type="checkbox"
                    checked={todo.done}
                    disabled={saving}
                    onChange={() => onToggleTodo(todo.id)}
                  />
                  <strong>{todo.label}</strong>
                </label>
              ))}
            </div>
          </section>

          <CreativeSection
            title="Design"
            notes={event.design.notes}
            approved={event.design.designApproved}
            saving={saving}
            onChange={(updates) => onUpdateCreative("design", updates)}
            approvedField="designApproved"
          />

          <CreativeSection
            title="Copyright"
            notes={event.copyright.notes}
            approved={event.copyright.copyrightApproved}
            saving={saving}
            onChange={(updates) => onUpdateCreative("copyright", updates)}
            approvedField="copyrightApproved"
          />

          <CreativeSection
            title="Content"
            notes={event.content.notes}
            approved={event.content.contentApproved}
            saving={saving}
            onChange={(updates) => onUpdateCreative("content", updates)}
            approvedField="contentApproved"
          />

          <section className="detail-section">
            <h3>Platforms</h3>
            <p className="summary">
              {event.platforms.length
                ? event.platforms.join(", ")
                : "No platforms selected."}
            </p>
          </section>

          {event.status === "Published" ? (
            <div className="alert alert-success">
              Published from the dashboard on{" "}
              {formatDate(event.publishedAt)}.
            </div>
          ) : (
            <button
              type="button"
              className="refresh-button marketing-publish-button"
              disabled={!canPublish || saving}
              onClick={onPublish}
              title={
                canPublish
                  ? ""
                  : "Finish the to-do list and get design, copyright and content approved first."
              }
            >
              Publish from dashboard
            </button>
          )}

          <button
            type="button"
            className="secondary-button"
            disabled={saving}
            onClick={onDelete}
          >
            Delete event
          </button>
        </div>
      </aside>
    </div>
  );
}

function CreativeSection({
  title,
  notes,
  approved,
  saving,
  onChange,
  approvedField,
}) {
  const [notesDraft, setNotesDraft] = useState(notes);

  useEffect(() => {
    setNotesDraft(notes);
  }, [notes]);

  return (
    <section className="detail-section">
      <h3>{title}</h3>

      <label className="form-field">
        <span>Notes</span>
        <textarea
          className="form-textarea"
          rows={3}
          disabled={saving}
          value={notesDraft}
          onChange={(event) => setNotesDraft(event.target.value)}
          onBlur={() => {
            if (notesDraft !== notes) onChange({ notes: notesDraft });
          }}
        />
      </label>

      <label className="toggle-row" style={{ marginTop: 12 }}>
        <input
          type="checkbox"
          checked={approved}
          disabled={saving}
          onChange={(event) =>
            onChange({ [approvedField]: event.target.checked })
          }
        />
        <strong>Approved</strong>
      </label>
    </section>
  );
}
