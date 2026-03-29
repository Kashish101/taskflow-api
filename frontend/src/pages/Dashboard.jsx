import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import Layout from '../components/Layout';

const statColor = { todo: '#64748b', in_progress: '#f59e0b', done: '#22c55e', total: '#4f8ef7' };

export default function Dashboard() {
  const { user, isAdmin } = useAuth();
  const [stats, setStats]   = useState(null);
  const [tasks, setTasks]   = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get('/tasks/stats'),
      api.get('/tasks?limit=5&sort=created_at&order=desc'),
    ]).then(([statsRes, tasksRes]) => {
      setStats(statsRes.data.data.stats);
      setTasks(tasksRes.data.data);
    }).finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <Layout>
      <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem' }}>
        <span className="spinner spinner-lg" />
      </div>
    </Layout>
  );

  const statCards = [
    { key: 'total',       label: 'Total Tasks' },
    { key: 'todo',        label: 'To Do' },
    { key: 'in_progress', label: 'In Progress' },
    { key: 'done',        label: 'Done' },
  ];

  return (
    <Layout>
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
            Welcome back, <strong style={{ color: 'var(--text)' }}>{user?.name}</strong>
            {isAdmin && <span className="badge badge-admin" style={{ marginLeft: '0.5rem' }}>Admin</span>}
          </p>
        </div>
        <Link to="/tasks" className="btn btn-primary">+ New Task</Link>
      </div>

      {/* Stats */}
      <div className="stat-grid">
        {statCards.map(({ key, label }) => (
          <div className="stat-card" key={key} style={{ borderTop: `3px solid ${statColor[key]}` }}>
            <div className="stat-value" style={{ color: statColor[key] }}>{stats?.[key] ?? 0}</div>
            <div className="stat-label">{label}</div>
          </div>
        ))}
      </div>

      {/* Recent Tasks */}
      <div className="card">
        <div className="page-header" style={{ marginBottom: '1rem' }}>
          <h2 style={{ fontSize: '1rem', fontWeight: 700 }}>Recent Tasks</h2>
          <Link to="/tasks" style={{ fontSize: '0.85rem' }}>View all →</Link>
        </div>

        {tasks.length === 0 ? (
          <div className="empty-state">
            <p>No tasks yet. <Link to="/tasks">Create your first task</Link></p>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Status</th>
                  <th>Priority</th>
                  <th>Due Date</th>
                </tr>
              </thead>
              <tbody>
                {tasks.map((t) => (
                  <tr key={t.id}>
                    <td style={{ fontWeight: 500 }}>{t.title}</td>
                    <td><span className={`badge badge-${t.status}`}>{t.status.replace('_', ' ')}</span></td>
                    <td><span className={`badge badge-${t.priority}`}>{t.priority}</span></td>
                    <td style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                      {t.due_date ? new Date(t.due_date).toLocaleDateString() : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Layout>
  );
}
