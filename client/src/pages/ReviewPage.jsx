import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api.js';

export default function ReviewPage() {
  const { id } = useParams();
  const [change, setChange] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [type, setType] = useState('estimated');
  const [costDelta, setCostDelta] = useState('');
  const [notes, setNotes] = useState('');
  const [evidenceUrl, setEvidenceUrl] = useState('');
  const [observedFrom, setObservedFrom] = useState('');
  const [observedTo, setObservedTo] = useState('');
  const [saving, setSaving] = useState(false);
  const [replayMessage, setReplayMessage] = useState('');

  useEffect(() => { api.change(id).then(({ data }) => { setChange(data); setLoading(false); }).catch((e) => { setError(e.message); setLoading(false); }); }, [id]);

  async function submit(event) {
    event.preventDefault(); setError(''); setSaving(true);
    const value = costDelta.trim() === '' ? null : Number(costDelta);
    const costEvidence = value === null ? null : {
      type, notes, ...(evidenceUrl && { evidenceUrl }),
      ...(observedFrom && { observedFrom: new Date(observedFrom).toISOString() }),
      ...(observedTo && { observedTo: new Date(observedTo).toISOString() }),
    };
    try { const result = await api.review(id, { version: change.version, costDelta: value, costEvidence }); setChange(result.data); }
    catch (e) { setError(e.message); setSaving(false); }
    finally { setSaving(false); }
  }

  async function replay() {
    setError(''); setReplayMessage(''); setSaving(true);
    try {
      await api.ingest({ source: change.source, externalEventId: change.externalEventId, serviceName: change.serviceId.name, environment: change.serviceId.environment, eventType: change.eventType, title: change.title, summary: change.summary, author: change.author, occurredAt: change.occurredAt, simulated: change.simulated });
      setReplayMessage('Replay ignored: the reviewed record and its cost evidence remain unchanged.');
    } catch (e) { setError(e.message); }
    finally { setSaving(false); }
  }

  if (loading) return <main className="main-content"><div className="state-card">Loading change…</div></main>;
  if (error && !change) return <main className="main-content"><div className="state-card error-state">{error}</div></main>;
  if (!change) return null;
  if (change.status !== 'needs_review') return <main className="main-content"><section className="panel"><h1>Review saved</h1><p>This change is {change.status}. {change.costDelta == null ? 'Impact remains unknown.' : `Recorded impact: ${change.costDelta}.`}</p>{error && <div className="error-state" role="alert">{error}</div>}{replayMessage && <div className="success-state" role="status">{replayMessage}</div>}<div className="form-actions"><button className="secondary-button" disabled={saving} onClick={replay}>Replay same event</button><Link className="text-link" to="/changes">Back to changes</Link></div></section></main>;

  return <main className="main-content"><header className="topbar"><div className="breadcrumb">Workspace <span>/</span> Changes <span>/</span> Review</div></header><section className="page-heading"><div><p className="eyebrow">REVIEW RECORDED IMPACT</p><h1>{change.title}</h1><p className="subheading">{change.serviceId?.name} · {change.serviceId?.environment} · {change.source}</p></div></section>
    <form className="panel review-form" onSubmit={submit}><p className="subheading">An estimate or measurement records engineer-supplied information; it does not establish causation.</p>
      <label>Monthly cost delta <input type="number" step="any" value={costDelta} onChange={(e) => setCostDelta(e.target.value)} placeholder="Leave blank if unknown"/></label>
      {costDelta.trim() !== '' && <><label>Evidence basis <select value={type} onChange={(e) => setType(e.target.value)}><option value="estimated">Estimated</option><option value="measured">Measured</option></select></label><label>Notes <textarea required value={notes} onChange={(e) => setNotes(e.target.value)} rows="3"/></label>{type === 'measured' && <><label>Evidence URL <input required type="url" value={evidenceUrl} onChange={(e) => setEvidenceUrl(e.target.value)}/></label><div className="form-grid"><label>Observed from <input required type="date" value={observedFrom} onChange={(e) => setObservedFrom(e.target.value)}/></label><label>Observed to <input required type="date" value={observedTo} onChange={(e) => setObservedTo(e.target.value)}/></label></div></>}</>}
      {error && <div className="error-state" role="alert">{error}</div>}<div className="form-actions"><button className="primary-button" disabled={saving}>{saving ? 'Saving…' : 'Save review'}</button><Link className="text-link" to="/changes">Cancel</Link></div>
    </form>
  </main>;
}
