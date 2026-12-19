import React, { useEffect, useState } from 'react';
import { ArrowDownRight, ArrowUpRight, CircleHelp, Plus, MoreHorizontal } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';

function formatAmount(amount) {
  return new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(amount);
}

export default function OverviewPage() {
  const [state, setState] = useState({ loading: true, error: '', data: null });
  useEffect(() => {
    let active = true;
    api.overview().then(({ data }) => active && setState({ loading: false, error: '', data }))
      .catch((error) => active && setState({ loading: false, error: error.message, data: null }));
    return () => { active = false; };
  }, []);

  const data = state.data;
  const metrics = [
    { label: 'RECORDED NET IMPACT', value: data ? formatAmount(data.recordedNet) : '—', note: `${data?.knownCount ?? 0} known entries`, tone: data?.recordedNet < 0 ? 'green' : '' },
    { label: 'RECORDED INCREASES', value: data ? formatAmount(data.increases) : '—', note: 'Engineer-reported increases' },
    { label: 'RECORDED SAVINGS', value: data ? formatAmount(data.savings) : '—', note: 'Engineer-reported savings', tone: 'green' },
    { label: 'CHANGES RECORDED', value: data ? String(data.changeCount) : '—', note: `${data?.unknownCount ?? 0} with impact unknown` },
  ];

  return <main className="main-content">
    <header className="topbar"><div className="breadcrumb">Workspace <span>/</span> Overview</div><span className="period">Last 30 days</span></header>
    <section className="page-heading"><div><p className="eyebrow">COST INTELLIGENCE</p><h1>Engineering overview</h1><p className="subheading">Recorded engineer estimates and measurements. These figures are not cloud bills or proof of causation.</p></div><Link className="primary-button" to="/simulate"><Plus size={15}/><span>Log a change</span></Link></section>
    {state.error && <div className="state-card error-state" role="alert">Could not load overview: {state.error}</div>}
    {state.loading && <div className="state-card" role="status">Loading overview…</div>}
    {!state.loading && !state.error && data && <>
      {data.changeCount === 0 && <div className="empty-state">No changes have been recorded in this period yet.</div>}
      <section className="metric-grid" aria-label="Recorded impact summary">{metrics.map((metric) => <article className="metric-card" key={metric.label}><div className="metric-heading">{metric.label} <CircleHelp size={12}/></div><div className={`metric-value ${metric.tone}`}>{metric.value}</div><div className="metric-foot muted">{metric.note}</div></article>)}</section>
      <section className="content-grid">
        <article className="panel impact-panel"><div className="panel-header"><div><h2>Cost impact overview</h2><p>Recorded changes in the selected period</p></div><MoreHorizontal size={18}/></div><div className="impact-summary"><div><span>Increases</span><strong>{formatAmount(data.increases)}</strong></div><div><span>Savings</span><strong className="green">{formatAmount(data.savings)}</strong></div><div><span>Net</span><strong>{formatAmount(data.recordedNet)}</strong></div></div><p className="subheading">Unknown impact remains uncounted: {data.unknownCount} change(s).</p></article>
        <article className="panel breakdown-panel"><div className="panel-header"><div><h2>Cost spikes</h2><p>Recorded increases meeting each service threshold</p></div></div>{data.spikes.length ? <ul className="spike-list">{data.spikes.map((spike) => <li key={spike._id}><strong>{spike.service?.name}</strong><span>{spike.title}</span><b>+{formatAmount(spike.costDelta)}</b><small>Threshold {formatAmount(spike.service?.costSpikeThreshold ?? 0)}</small></li>)}</ul> : <div className="empty-state">No recorded increases crossed a service threshold in this period.</div>}</article>
      </section>
      <p className="data-basis">{data.basis}</p>
    </>}
  </main>;
}
