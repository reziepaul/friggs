import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';

const eventTypes = ['pr_merged', 'deploy', 'bugfix', 'infra', 'alert_resolved'];
const sources = ['manual', 'github', 'docker', 'ci-cd', 'aws', 'shankh'];

function localDateTimeValue(date) {
  const localTime = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return localTime.toISOString().slice(0, 16);
}

export default function SimulatorPage() {
  const [form, setForm] = useState({ source: 'manual', externalEventId: '', serviceName: 'demo-api', environment: 'dev', eventType: 'deploy', title: '', summary: '', author: 'Demo user', occurredAt: localDateTimeValue(new Date()), simulated: true });
  const [savedEvent, setSavedEvent] = useState(null);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const update = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));
  async function send(event, replay = false) {
    event?.preventDefault(); setError(''); setBusy(true);
    const payload = replay ? savedEvent : { ...form, externalEventId: form.externalEventId.trim() || `demo-${crypto.randomUUID()}`, occurredAt: new Date(form.occurredAt).toISOString() };
    try { const response = await api.ingest(payload); setSavedEvent(payload); setResult(response); if (!replay) setForm((current) => ({ ...current, externalEventId: payload.externalEventId })); }
    catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }
  return <main className="main-content"><header className="topbar"><div className="breadcrumb">Workspace <span>/</span> Simulate event</div></header><section className="page-heading"><div><p className="eyebrow">DEMO WORKFLOW</p><h1>Simulate an event</h1><p className="subheading">This sends a simulated event through the same ingestion API used by the application.</p></div></section>
    <form className="panel review-form" onSubmit={(e) => send(e)}><div className="form-grid"><label>Source <select value={form.source} onChange={update('source')}>{sources.map((value) => <option key={value}>{value}</option>)}</select></label><label>External event ID <input value={form.externalEventId} onChange={update('externalEventId')} placeholder="Generated when blank"/></label><label>Service slug <input required value={form.serviceName} onChange={update('serviceName')}/></label><label>Environment <select value={form.environment} onChange={update('environment')}><option>dev</option><option>staging</option><option>prod</option></select></label><label>Event type <select value={form.eventType} onChange={update('eventType')}>{eventTypes.map((value) => <option key={value}>{value}</option>)}</select></label><label>Author <input required value={form.author} onChange={update('author')}/></label><label>Occurred at <input type="datetime-local" required value={form.occurredAt} onChange={update('occurredAt')}/></label></div><label>Title <input required value={form.title} onChange={update('title')}/></label><label>Summary <textarea required rows="3" value={form.summary} onChange={update('summary')}/></label>{error && <div className="error-state" role="alert">{error}</div>}<div className="form-actions"><button className="primary-button" disabled={busy}>{busy ? 'Sending…' : 'Ingest simulated event'}</button>{savedEvent && <button type="button" className="secondary-button" disabled={busy} onClick={() => send(null, true)}>Replay same event</button>}</div></form>
    {result && <section className="panel result-panel"><h2>{result.result === 'created' ? 'Event recorded' : 'Replay ignored'}</h2><p>{result.result === 'created' ? 'A new change is ready for review.' : 'The existing change was returned unchanged.'}</p><div className="form-actions"><Link className="text-link" to={`/changes/${result.data._id}/review`}>Review cost impact →</Link><Link className="text-link" to="/changes">Open timeline →</Link></div></section>}
  </main>;
}
