import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api.js';

export default function ServicePage() {
  const { id } = useParams();
  const [page, setPage] = useState(1);
  const [state, setState] = useState({ loading: true, error: '', data: null, pagination: null });
  useEffect(() => { let active = true; setState((old) => ({ ...old, loading: true, error: '' })); api.service(id, page).then((result) => active && setState({ loading: false, error: '', data: result.data, pagination: result.pagination })).catch((error) => active && setState({ loading: false, error: error.message, data: null, pagination: null })); return () => { active = false; }; }, [id, page]);
  return <main className="main-content"><header className="topbar"><div className="breadcrumb"><Link to="/changes">Changes</Link> <span>/</span> Service</div></header>
    {state.loading && <div className="state-card">Loading service…</div>}{state.error && <div className="state-card error-state" role="alert">{state.error}</div>}
    {state.data && <><section className="page-heading"><div><p className="eyebrow">SERVICE</p><h1>{state.data.name}</h1><p className="subheading">{state.data.environment} · Owner: {state.data.owner} · Spike threshold: {state.data.costSpikeThreshold}</p></div></section><section className="panel"><h2>Change history</h2>{state.data.changes.length === 0 ? <div className="empty-state">No changes recorded for this service.</div> : <div className="timeline-list">{state.data.changes.map((change) => <article className="timeline-row" key={change._id}><div className="timeline-marker"/><div className="timeline-main"><strong>{change.title}</strong><p>{change.summary}</p><small>{new Date(change.occurredAt).toLocaleString()} · {change.status}</small></div><span className="timeline-impact">{change.costDelta == null ? 'Unknown' : change.costDelta}</span></article>)}</div>}<div className="pagination"><span>{state.pagination.total} change(s) · page {page} of {Math.max(1, state.pagination.pages)}</span><div><button disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button><button disabled={page >= state.pagination.pages} onClick={() => setPage(page + 1)}>Next</button></div></div></section></>}
  </main>;
}
