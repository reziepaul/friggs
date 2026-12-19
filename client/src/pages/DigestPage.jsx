import React, { useEffect, useState } from 'react';
import { api } from '../api.js';

export default function DigestPage() {
  const [state, setState] = useState({ loading: true, error: '', markdown: '' });
  useEffect(() => { let active = true; api.digest().then((markdown) => active && setState({ loading: false, error: '', markdown })).catch((error) => active && setState({ loading: false, error: error.message, markdown: '' })); return () => { active = false; }; }, []);
  function download() { const blob = new Blob([state.markdown], { type: 'text/markdown;charset=utf-8' }); const url = URL.createObjectURL(blob); const anchor = document.createElement('a'); anchor.href = url; anchor.download = 'costlog-seven-day-digest.md'; anchor.click(); URL.revokeObjectURL(url); }
  return <main className="main-content"><header className="topbar"><div className="breadcrumb">Workspace <span>/</span> Digest</div></header><section className="page-heading"><div><p className="eyebrow">LAST SEVEN DAYS</p><h1>Recorded-impact digest</h1><p className="subheading">Engineer-supplied estimates and measurements; not cloud bills or proof of causation.</p></div>{state.markdown && <button className="primary-button" onClick={download}>Download Markdown</button>}</section><section className="panel digest-panel">{state.loading && <div className="state-card">Loading digest…</div>}{state.error && <div className="state-card error-state" role="alert">{state.error}</div>}{!state.loading && !state.error && (state.markdown ? <pre>{state.markdown}</pre> : <div className="empty-state">No changes were recorded in the last seven days.</div>)}</section></main>;
}
