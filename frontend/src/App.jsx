import { useEffect, useMemo, useState } from 'react';

const apiBaseUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const emptyForm = {
  title: '',
  description: '',
};

function formatDate(dateValue) {
  return new Intl.DateTimeFormat('en', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(dateValue));
}

export default function App() {
  const [tasks, setTasks] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingTaskId, setEditingTaskId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const completedCount = useMemo(
    () => tasks.filter((task) => task.completed).length,
    [tasks]
  );

  async function loadTasks() {
    try {
      setError('');
      setLoading(true);
      const response = await fetch(`${apiBaseUrl}/tasks`);
      if (!response.ok) {
        throw new Error('Unable to load tasks');
      }
      const data = await response.json();
      setTasks(data);
    } catch (loadError) {
      setError(loadError.message || 'Unable to load tasks');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadTasks();
  }, []);

  function resetForm() {
    setForm(emptyForm);
    setEditingTaskId(null);
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (!form.title.trim()) {
      setError('Task title is required');
      return;
    }

    try {
      setSaving(true);
      setError('');

      const method = editingTaskId ? 'PUT' : 'POST';
      const url = editingTaskId
        ? `${apiBaseUrl}/tasks/${editingTaskId}`
        : `${apiBaseUrl}/tasks`;

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: form.title,
          description: form.description,
        }),
      });

      if (!response.ok) {
        const responseData = await response.json().catch(() => null);
        throw new Error(responseData?.message || 'Unable to save task');
      }

      await loadTasks();
      resetForm();
    } catch (submitError) {
      setError(submitError.message || 'Unable to save task');
    } finally {
      setSaving(false);
    }
  }

  function handleEdit(task) {
    setEditingTaskId(task._id);
    setForm({
      title: task.title,
      description: task.description || '',
    });
  }

  async function handleToggle(task) {
    try {
      setError('');
      const response = await fetch(`${apiBaseUrl}/tasks/${task._id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ completed: !task.completed }),
      });

      if (!response.ok) {
        throw new Error('Unable to update task');
      }

      await loadTasks();
    } catch (toggleError) {
      setError(toggleError.message || 'Unable to update task');
    }
  }

  async function handleDelete(taskId) {
    const isConfirmed = window.confirm('Delete this task?');
    if (!isConfirmed) {
      return;
    }

    try {
      setError('');
      const response = await fetch(`${apiBaseUrl}/tasks/${taskId}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        throw new Error('Unable to delete task');
      }

      setTasks((currentTasks) => currentTasks.filter((task) => task._id !== taskId));
      if (editingTaskId === taskId) {
        resetForm();
      }
    } catch (deleteError) {
      setError(deleteError.message || 'Unable to delete task');
    }
  }

  return (
    <main className="app-shell">
      <section className="hero-card">
        <div className="hero-copy">
          <p className="eyebrow">TaskFlow</p>
          <h1>Plan work without losing the thread.</h1>
          <p className="hero-text">
            Create, update, and clear tasks from a single workspace backed by
            Node, Express, and MongoDB Atlas.
          </p>
          <div className="stats-row">
            <div>
              <strong>{tasks.length}</strong>
              <span>Total tasks</span>
            </div>
            <div>
              <strong>{completedCount}</strong>
              <span>Completed</span>
            </div>
          </div>
        </div>

        <form className="task-form" onSubmit={handleSubmit}>
          <div className="field-group">
            <label htmlFor="title">Task title</label>
            <input
              id="title"
              value={form.title}
              onChange={(event) => setForm({ ...form, title: event.target.value })}
              placeholder="Write sprint brief"
            />
          </div>

          <div className="field-group">
            <label htmlFor="description">Description</label>
            <textarea
              id="description"
              value={form.description}
              onChange={(event) => setForm({ ...form, description: event.target.value })}
              placeholder="Add context, notes, or acceptance criteria"
              rows="4"
            />
          </div>

          {error ? <p className="error-banner">{error}</p> : null}

          <div className="form-actions">
            <button type="submit" disabled={saving}>
              {saving ? 'Saving...' : editingTaskId ? 'Update task' : 'Create task'}
            </button>
            {editingTaskId ? (
              <button type="button" className="secondary" onClick={resetForm}>
                Cancel edit
              </button>
            ) : null}
          </div>
        </form>
      </section>

      <section className="task-board">
        <div className="section-heading">
          <h2>Task list</h2>
          <span>{loading ? 'Refreshing...' : `${tasks.length} items`}</span>
        </div>

        {loading ? (
          <div className="empty-state">Loading tasks...</div>
        ) : tasks.length === 0 ? (
          <div className="empty-state">No tasks yet. Create the first one.</div>
        ) : (
          <div className="task-grid">
            {tasks.map((task) => (
              <article key={task._id} className={`task-card ${task.completed ? 'done' : ''}`}>
                <div className="task-header">
                  <label className="completion-toggle">
                    <input
                      type="checkbox"
                      checked={task.completed}
                      onChange={() => handleToggle(task)}
                    />
                    <span>{task.completed ? 'Done' : 'Open'}</span>
                  </label>
                  <span className="task-date">{formatDate(task.createdAt)}</span>
                </div>

                <h3>{task.title}</h3>
                <p>{task.description || 'No description provided.'}</p>

                <div className="task-actions">
                  <button type="button" className="secondary" onClick={() => handleEdit(task)}>
                    Edit
                  </button>
                  <button type="button" className="danger" onClick={() => handleDelete(task._id)}>
                    Delete
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
