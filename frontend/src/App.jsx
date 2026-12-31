import { useState } from 'react';
import Overview from './components/Overview.jsx';
import Traffic from './components/Traffic.jsx';
import Security from './components/Security.jsx';
import Performance from './components/Performance.jsx';
import Optimization from './components/Optimization.jsx';

const TABS = [
  { id: 'overview', label: '📊 Overview', comp: Overview },
  { id: 'traffic', label: '🚦 Traffic', comp: Traffic },
  { id: 'security', label: '🛡️ Security', comp: Security },
  { id: 'performance', label: '⚡ Performance', comp: Performance },
  { id: 'optimization', label: '⚙️ Optimization', comp: Optimization },
];

export default function App() {
  const [tab, setTab] = useState('overview');
  const Active = TABS.find(t => t.id === tab).comp;

  return (
    <div className="app">
      <aside className="sidebar">
        <h1>WebGuard</h1>
        <div className="sub">Hadoop Log Analytics</div>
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
}