import React, { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';

function money(value) {
  if (value == null) return 'Impact unknown';
  const formatted = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(Math.abs(value));
  return `${value > 0 ? '+' : value < 0 ? '−' : ''}${formatted}`;
}

export default function ChangesPage() {
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [state, setState] = useState({ loading: true, error: '', data: [], pagination: null });
  useEffect(() => {
    let active = true;
    setState((current) => ({ ...current, loading: true, error: '' }));
    api.changes({ q: query, page }).then((result) => active && setState({ loading: false, error: '', data: result.data, pagination: result.pagination }))
      .catch((error) => active && setState({ loading: false, error: error.message, data: [], pagination: null }));
    return () => { active = false; };
  }, [query, page]);

  return <main className="main-content">
    <header className="topbar"><div className="breadcrumb">Workspace <span>/</span> Changes</div></header>
    <section className="page-heading"><div><p className="eyebrow">ACTIVITY</p><h1>Changes</h1><p className="subheading">Search recorded engineering events and their documented impact.</p></div></section>
    <section className="panel timeline-panel"><label className="search-box"><Search size={16}/><input value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder="Search title, summary, author…" aria-label="Search changes"/></label>
      {state.error && <div className="state-card error-state" role="alert">Could not load changes: {state.error}</div>}
      {state.loading && <div className="state-card" role="status">Loading changes…</div>}
      {!state.loading && !state.error && state.data.length === 0 && <div className="empty-state">No changes match this search yet.</div>}
      {!state.loading && !state.error && state.data.length > 0 && <><div className="timeline-list">{state.data.map((change) => <article className="timeline-row" key={change._id}><div className="timeline-marker"/><div className="timeline-main"><div className="timeline-title"><strong>{change.title}</strong><span className={`status-pill ${change.status}`}>{change.status.replace('_', ' ')}</span></div><p>{change.summary}</p><small><Link to={`/services/${change.serviceId?._id}`}>{change.serviceId?.name ?? 'Service'} · {change.serviceId?.environment ?? ''}</Link> · {change.source} · {new Date(change.occurredAt).toLocaleString()}</small></div><div className={`timeline-impact ${change.costDelta < 0 ? 'green' : ''}`}>{money(change.costDelta)}{change.status === 'needs_review' && <Link className="inline-action" to={`/changes/${change._id}/review`}>Review</Link>}</div></article>)}</div><div className="pagination"><span>{state.pagination.total} change(s) · page {state.pagination.page} of {Math.max(1, state.pagination.pages)}</span><div><button disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>Previous</button><button disabled={page >= state.pagination.pages} onClick={() => setPage((value) => value + 1)}>Next</button></div></div></>}
    </section>
  </main>;
}
