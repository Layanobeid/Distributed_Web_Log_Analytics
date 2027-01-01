import { useEffect, useState } from 'react';
import axios from 'axios';

export default function Analyses() {
  const [datasets, setDatasets] = useState([]);
  const [analyses, setAnalyses] = useState([]);
  const [selected, setSelected] = useState('');
  const [running, setRunning] = useState(false);

  const load = async () => {
    const [d, a] = await Promise.all([
      axios.get('/api/datasets'),
      axios.get('/api/analyses')
    ]);
    setDatasets(d.data);
    setAnalyses(a.data);
  };

  useEffect(() => {
    load();
    const t = setInterval(load, 4000);
    return () => clearInterval(t);
  }, []);

  const run = async () => {
    if (!selected) return;
    setRunning(true);
    try {
      await axios.post('/api/analyses', { dataset_id: selected });
      load();
    } finally { setRunning(false); }
  };

  return (
    <>
      <h2>🔄 Analyses</h2>
      <div className="chart-box" style={{marginBottom: 24}}>
        <h3>Run New Analysis</h3>
        <select value={selected} onChange={e => setSelected(e.target.value)}
                style={{marginRight: 8, padding: 8, minWidth: 300}}>
          <option value="">— choose dataset —</option>
          {datasets.map(d => <option key={d.id} value={d.id}>{d.id} — {d.name}</option>)}
        </select>
        <button onClick={run} disabled={!selected || running}>
          {running ? 'Starting…' : '▶ Run Analysis'}
        </button>
      </div>

      <div className="chart-box">
        <h3>History ({analyses.length})</h3>
        <table>
          <thead>
            <tr><th>Analysis</th><th>Dataset</th><th>Status</th><th>Started</th><th>Finished</th></tr>
          </thead>
          <tbody>
            {analyses.map(a => (
              <tr key={a.id}>
                <td style={{fontFamily:'monospace'}}>{a.id}</td>
                <td>{a.dataset_name}</td>
                <td>
                  <span className={`badge ${a.status === 'done' ? 'LOW' : a.status === 'failed' ? 'HIGH' : 'MEDIUM'}`}>
                    {a.status}
                  </span>
                </td>
                <td>{a.started_at?.slice(0,19)}</td>
                <td>{a.finished_at?.slice(0,19) || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}