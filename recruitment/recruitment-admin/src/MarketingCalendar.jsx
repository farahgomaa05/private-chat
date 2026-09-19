import { useMemo, useState } from "react";

const PLATFORMS = ["Instagram", "Facebook", "Snapchat", "TikTok"];
const EVENT_TYPES = ["Event", "Ad", "Campaign"];
const STORAGE_KEY = "marketingCalendarEvents";

function defaultTodos() {
  return [
    { id: "plan", label: "Plan content & copy", done: false },
    { id: "design", label: "Design creative", done: false },
    { id: "approve", label: "Get copyright & content approved", done: false },
    { id: "poster", label: "Make poster", done: false },
    { id: "publish", label: "Publish from dashboard", done: false },
  ];
}

function loadEvents() {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

function saveEvents(events) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(events));
  } catch {
    // localStorage may be unavailable; events still apply for this session
  }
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

const emptyDraft = {
  title: "",
  type: "Event",
  date: "",
  platforms: [],
};

export default function MarketingCalendar() {
  const [events, setEvents] = useState(loadEvents);
  const [showAddForm, setShowAddForm] = useState(false);
  const [draft, setDraft] = useState(emptyDraft);
  const [selectedEventId, setSelectedEventId] = useState("");

  function persist(nextEvents) {
    setEvents(nextEvents);
    saveEvents(nextEvents);
  }

  function addEvent() {
    if (!draft.title.trim()) return;

    const event = {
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
    };

    persist([...events, event]);
    setDraft(emptyDraft);
    setShowAddForm(false);
  }

  function deleteEvent(id) {
    persist(events.filter((event) => event.id !== id));
    if (selectedEventId === id) setSelectedEventId("");
  }

  function updateEvent(id, updates) {
    persist(
      events.map((event) =>
        event.id === id ? { ...event, ...updates } : event
      )
    );
  }

  function toggleTodo(event, todoId) {
    const todos = event.todos.map((todo) =>
      todo.id === todoId ? { ...todo, done: !todo.done } : todo
    );
    updateEvent(event.id, { todos });
  }

  function updateCreative(event, section, updates) {
    updateEvent(event.id, { [section]: { ...event[section], ...updates } });
  }

  function publishEvent(event) {
    updateEvent(event.id, {
      status: "Published",
      publishedAt: new Date().toISOString(),
      todos: event.todos.map((todo) => ({ ...todo, done: true })),
    });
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
          <p className="eyebrow">Yearly plan</p>
          <h1>Content calendar</h1>
          <p className="subtitle">
            Select events for the year, plan them across platforms and track
            each one through design approval to publish.
          </p>
        </div>

        <button
          type="button"
          className="refresh-button"
          onClick={() => setShowAddForm((current) => !current)}
        >
          {showAddForm ? "Cancel" : "Add event"}
        </button>
      </header>

      <section className="stats-grid">
        <StatCard label="Planned for the year" value={stats.total} />
        <StatCard label="This month" value={stats.thisMonth} />
        <StatCard label="Pending" value={stats.pending} />
        <StatCard label="Published" value={stats.published} />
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
                disabled={!draft.title.trim()}
              >
                Add to calendar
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

        {events.length === 0 ? (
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
            onChange={(updates) => onUpdateCreative("design", updates)}
            approvedField="designApproved"
          />

          <CreativeSection
            title="Copyright"
            notes={event.copyright.notes}
            approved={event.copyright.copyrightApproved}
            onChange={(updates) => onUpdateCreative("copyright", updates)}
            approvedField="copyrightApproved"
          />

          <CreativeSection
            title="Content"
            notes={event.content.notes}
            approved={event.content.contentApproved}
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
              disabled={!canPublish}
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
            onClick={onDelete}
          >
            Delete event
          </button>
        </div>
      </aside>
    </div>
  );
}

function CreativeSection({ title, notes, approved, onChange, approvedField }) {
  return (
    <section className="detail-section">
      <h3>{title}</h3>

      <label className="form-field">
        <span>Notes</span>
        <textarea
          className="form-textarea"
          rows={3}
          value={notes}
          onChange={(event) => onChange({ notes: event.target.value })}
        />
      </label>

      <label className="toggle-row" style={{ marginTop: 12 }}>
        <input
          type="checkbox"
          checked={approved}
          onChange={(event) =>
            onChange({ [approvedField]: event.target.checked })
          }
        />
        <strong>Approved</strong>
      </label>
    </section>
  );
}
