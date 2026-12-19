import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, NavLink, Route, Routes } from 'react-router-dom';
import { Activity, ChevronDown, FileText, FolderKanban, LayoutDashboard, Plus } from 'lucide-react';
import OverviewPage from './pages/OverviewPage.jsx';
import ChangesPage from './pages/ChangesPage.jsx';
import ReviewPage from './pages/ReviewPage.jsx';
import ServicePage from './pages/ServicePage.jsx';
import SimulatorPage from './pages/SimulatorPage.jsx';
import DigestPage from './pages/DigestPage.jsx';
import './styles.css';

function Placeholder({ title }) {
  return <main className="main-content"><header className="topbar"><div className="breadcrumb">Workspace <span>/</span> {title}</div></header><section className="page-heading"><div><p className="eyebrow">COSTLOG</p><h1>{title}</h1><p className="subheading">This view is outside the current review-to-report workflow.</p></div></section><section className="panel"><p className="subheading">Use the overview, changes, simulator, service history, and digest for this demo.</p></section></main>;
}

function App() {
  return <BrowserRouter><div className="app-shell min-h-screen antialiased"><aside className="sidebar">
    <NavLink className="brand" to="/"><span className="brand-mark">C</span><span>costlog</span></NavLink><span className="nav-label">WORKSPACE</span>
    <NavLink end className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`} to="/"><LayoutDashboard size={16}/>Overview</NavLink>
    <NavLink className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`} to="/changes"><Activity size={16}/>Changes</NavLink>
    <NavLink className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`} to="/projects"><FolderKanban size={16}/>Projects</NavLink>
    <NavLink className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`} to="/digest"><FileText size={16}/>Digest</NavLink>
    <NavLink className="nav-item" to="/simulate"><Plus size={16}/>Simulate event</NavLink>
    <div className="sidebar-bottom"><div className="avatar">RP</div><div><strong>Workspace</strong><small>Engineering</small></div><ChevronDown className="chevron" size={15}/></div>
  </aside><Routes><Route path="/" element={<OverviewPage/>}/><Route path="/changes" element={<ChangesPage/>}/><Route path="/changes/:id/review" element={<ReviewPage/>}/><Route path="/services/:id" element={<ServicePage/>}/><Route path="/projects" element={<Placeholder title="Projects"/>}/><Route path="/digest" element={<DigestPage/>}/><Route path="/simulate" element={<SimulatorPage/>}/><Route path="*" element={<Placeholder title="Not found"/>}/></Routes></div></BrowserRouter>;
}

createRoot(document.getElementById('root')).render(<React.StrictMode><App/></React.StrictMode>);
