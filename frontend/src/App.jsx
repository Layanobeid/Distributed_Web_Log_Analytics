import { useState } from 'react';
import Datasets from './components/Datasets.jsx';
import Analyses from './components/Analyses.jsx';
import Overview from './components/Overview.jsx';
import Traffic from './components/Traffic.jsx';
import Security from './components/Security.jsx';
import Performance from './components/Performance.jsx';
import Optimization from './components/Optimization.jsx';
import CommandCenter from './components/CommandCenter.jsx';


const TABS = [
  { id: 'datasets',   label: '📁 Datasets',    comp: Datasets },
  { id: 'analyses',   label: '🔄 Analyses',    comp: Analyses },
  { id: 'overview',   label: '📊 Overview',    comp: Overview },
  { id: 'traffic',    label: '🚦 Traffic',     comp: Traffic },
  { id: 'security',   label: '🛡️ Security',   comp: Security },
  { id: 'performance',label: '⚡ Performance', comp: Performance },
  { id: 'optimization',label:'⚙️ Optimization',comp: Optimization },
];
export default function App() {
  return <CommandCenter />;
/*
  const [tab, setTab] = useState('datasets');
  const Active = TABS.find(t => t.id === tab).comp;
  return (
    <div className="app">
      <aside className="sidebar">
        <h1>WebGuard</h1>
        <div className="sub">Hadoop Log Analytics Platform</div>
        {TABS.map(t => (
          <div key={t.id}
               className={'nav-item' + (tab === t.id ? ' active' : '')}
               onClick={() => setTab(t.id)}>
            {t.label}
          </div>
        ))}
      </aside>
      <main className="main"><Active /></main>
    </div>
  );
  */
}