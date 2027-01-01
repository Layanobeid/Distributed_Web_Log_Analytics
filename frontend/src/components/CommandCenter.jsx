import { useEffect, useState, useRef } from 'react';
import axios from 'axios';
import Overview from './Overview.jsx';
import Traffic from './Traffic.jsx';
import Security from './Security.jsx';
import Performance from './Performance.jsx';
import Optimization from './Optimization.jsx';
import PipelineOverview from './PipelineOverview.jsx';


export default function CommandCenter() {
  const [datasets, setDatasets] = useState([]);
  const [analyses, setAnalyses] = useState([]);
  const [selectedDs, setSelectedDs] = useState('');
  const [activeAnalysis, setActiveAnalysis] = useState(null);
  const [logs, setLogs] = useState([]);
  const [view, setView] = useState('pipeline'); // pipeline | console | traffic | security | performance | optimization
  const [uploadName, setUploadName] = useState('');
  const [logFile, setLogFile] = useState(null);
  const [hostFile, setHostFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const consoleRef = useRef(null);

  // load datasets + analyses
  const loadAll = async () => {
    const [d, a] = await Promise.all([
      axios.get('/api/datasets').then(r => r.data),
      axios.get('/api/analyses').then(r => r.data)
    ]);
    setDatasets(d);
    setAnalyses(a);
  };

  useEffect(() => { loadAll(); }, []);

  // poll logs for active analysis
  useEffect(() => {
    if (!activeAnalysis) return;
    const t = setInterval(async () => {
      const r = await axios.get(`/api/analyses/${activeAnalysis.id}/logs`);
      setLogs(r.data.logs);
    }, 1500);
    return () => clearInterval(t);
  }, [activeAnalysis]);

  // auto-scroll console
  useEffect(() => {
    if (consoleRef.current) consoleRef.current.scrollTop = consoleRef.current.scrollHeight;
  }, [logs]);

  // upload dataset
  const uploadDataset = async (e) => {
    e.preventDefault();
    if (!logFile) return;
    const fd = new FormData();
    fd.append('name', uploadName || 'Untitled');
    fd.append('log_file', logFile);
    if (hostFile) fd.append('hostname_file', hostFile);
    setUploading(true);
    try {
      await axios.post('/api/datasets', fd);
      setUploadName(''); setLogFile(null); setHostFile(null);
      await loadAll();
    } finally { setUploading(false); }
  };

  // run analysis
  const runAnalysis = async () => {
    if (!selectedDs) return;
    const r = await axios.post('/api/analyses', { dataset_id: selectedDs });
    const an = await axios.get(`/api/analyses/${r.data.analysis_id}`).then(r => r.data);
    setActiveAnalysis(an);
    setView('console');
    await loadAll();
  };

  // select analysis from history
  const pickAnalysis = (an) => {
    setActiveAnalysis(an);
    setView('console');
  };

  return (
    <div className="cmd-root">
      {/* ============ LEFT: Upload + Datasets + Analyses ============ */}
      <aside className="cmd-sidebar">
        <div className="cmd-logo">
          <span className="cmd-logo-icon">▶</span>
          <div>
            <div className="cmd-logo-title">WebGuard</div>
            <div className="cmd-logo-sub">Command Center v1.0</div>
          </div>
        </div>

        <section className="cmd-section">
          <h4>📁 Upload Dataset</h4>
          <form onSubmit={uploadDataset} className="cmd-form">
            <input placeholder="Dataset name" value={uploadName}
                   onChange={e => setUploadName(e.target.value)} />
            <label className="cmd-file">
              <span>Log (.log)</span>
              <input type="file" accept=".log,.txt"
                     onChange={e => setLogFile(e.target.files[0])} />
              <b>{logFile ? logFile.name : 'choose…'}</b>
            </label>
            <label className="cmd-file">
              <span>Hostname (.csv)</span>
              <input type="file" accept=".csv"
                     onChange={e => setHostFile(e.target.files[0])} />
              <b>{hostFile ? hostFile.name : 'choose…'}</b>
            </label>
            <button disabled={uploading || !logFile}>
              {uploading ? 'Uploading…' : '↑ Upload'}
            </button>
          </form>
        </section>

        <section className="cmd-section">
          <h4>🗂 Datasets ({datasets.length})</h4>
          <div className="cmd-list">
            {datasets.map(d => (
              <div key={d.id} className="cmd-list-item"
                   onClick={() => setSelectedDs(d.id)}>
                <span className={selectedDs === d.id ? 'dot active' : 'dot'} />
                <div>
                  <div className="cmd-item-title">{d.name}</div>
                  <div className="cmd-item-sub">{d.id} · {(d.size_bytes/1e6).toFixed(1)} MB</div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <button className="cmd-run-btn" onClick={runAnalysis}
                disabled={!selectedDs}>
          ▶ Run Analysis
        </button>

        <section className="cmd-section">
          <h4>🕘 History ({analyses.length})</h4>
          <div className="cmd-list">
            {analyses.slice(0, 10).map(a => (
              <div key={a.id} className="cmd-list-item"
                   onClick={() => pickAnalysis(a)}>
                <span className={`badge ${a.status === 'done' ? 'LOW' : a.status === 'failed' ? 'HIGH' : 'MEDIUM'}`}>
                  {a.status}
                </span>
                <div>
                  <div className="cmd-item-title">{a.id}</div>
                  <div className="cmd-item-sub">{a.dataset_name}</div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </aside>

      {/* ============ RIGHT: Console + Results ============ */}
   <main className="cmd-main">
  {!activeAnalysis && (
    <div className="cmd-empty">
      <div className="cmd-empty-icon">▶</div>
      <h2>Welcome to WebGuard Command Center</h2>
      <p>Upload a dataset, select it, then click <b>Run Analysis</b>.</p>
      <p className="cmd-empty-hint">Or pick an analysis from history to replay.</p>
    </div>
  )}

  {activeAnalysis && (
    <>
      <div className="cmd-tabs">
        {[
          ['pipeline', '📊 Overview'],
          ['console', '⌘ Console'],
          ['traffic', '🚦 Traffic'],
          ['security', '🛡 Security'],
          ['performance', '⚡ Performance'],
          ['optimization', '⚙ Optimization']
        ].map(([id, label]) => (
          <div key={id}
               className={`cmd-tab ${view === id ? 'active' : ''}`}
               onClick={() => setView(id)}>{label}</div>
        ))}
      </div>

      {/* 🆕 Scrollable content area */}
      <div className="cmd-content">
        {view === 'pipeline' && (
          <PipelineOverview analysisId={activeAnalysis.id} />
        )}

      {view === 'console' && (
  <div className="cmd-console" style={{ margin: 0 }}>
    <div className="cmd-console-header">
      <span>webguard@hadoop:~$ analysis {activeAnalysis.id}</span>
      <span className={`badge ${activeAnalysis.status === 'done' ? 'LOW' :
                              activeAnalysis.status === 'failed' ? 'HIGH' : 'MEDIUM'}`}>
        {activeAnalysis.status}
      </span>
    </div>

    <div className="cmd-console-body" ref={consoleRef}>
      {/* Analysis info */}
      <div className="cmd-log-line info">
        <span className="cmd-log-ts">[info]</span>
        <span className="cmd-log-msg">
          Dataset: <b style={{ color: '#58a6ff' }}>{activeAnalysis.dataset_name || '—'}</b>
        </span>
      </div>
      <div className="cmd-log-line info">
        <span className="cmd-log-ts">[info]</span>
        <span className="cmd-log-msg">
          Started: <b style={{ color: '#58a6ff' }}>{activeAnalysis.started_at?.slice(0, 19)}</b>
        </span>
      </div>
      {activeAnalysis.finished_at && (
        <div className="cmd-log-line success">
          <span className="cmd-log-ts">[done]</span>
          <span className="cmd-log-msg">
            Finished: <b style={{ color: '#22c55e' }}>{activeAnalysis.finished_at.slice(0, 19)}</b>
          </span>
        </div>
      )}
      <div className="cmd-log-line info">—</div>

      {/* Show live logs if any (for running/pending) */}
      {logs.length > 0 ? (
        logs.map((l, i) => (
          <div key={i} className={`cmd-log-line ${l.level}`}>
            <span className="cmd-log-ts">[{l.ts}]</span>
            <span className="cmd-log-msg">{l.msg}</span>
          </div>
        ))
      ) : activeAnalysis.status === 'running' || activeAnalysis.status === 'pending' ? (
        <>
          <div className="cmd-log-line info">
            <span className="cmd-log-ts">[info]</span>
            <span className="cmd-log-msg">Pipeline is running… (logs will appear below)</span>
          </div>
          <div className="cmd-log-line info">
            <span className="cmd-log-ts">[info]</span>
            <span className="cmd-log-msg">This may take 5-15 minutes for a 3.5 GB dataset</span>
          </div>
        </>
      ) : activeAnalysis.status === 'done' ? (
        <>
          <div className="cmd-log-line success">
            <span className="cmd-log-ts">[done]</span>
            <span className="cmd-log-msg">✅ Analysis completed successfully</span>
          </div>
          <div className="cmd-log-line info">
            <span className="cmd-log-ts">[info]</span>
            <span className="cmd-log-msg">
              Stage results available in <b style={{ color: '#58a6ff' }}>📊 Overview</b>,
              <b style={{ color: '#58a6ff' }}> 🚦 Traffic</b>,
              <b style={{ color: '#58a6ff' }}> 🛡 Security</b>,
              <b style={{ color: '#58a6ff' }}> ⚡ Performance</b>,
              <b style={{ color: '#58a6ff' }}> ⚙ Optimization</b>
            </span>
          </div>
          <div className="cmd-log-line info">
            <span className="cmd-log-ts">[info]</span>
            <span className="cmd-log-msg">
              ⚠️ Live logs are not available for completed analyses (in-memory store reset).
              Click <b>📊 Overview</b> to see the full Pipeline results.
            </span>
          </div>
        </>
      ) : activeAnalysis.status === 'failed' ? (
        <>
          <div className="cmd-log-line error">
            <span className="cmd-log-ts">[error]</span>
            <span className="cmd-log-msg">
              ❌ Analysis failed: {activeAnalysis.error || 'Unknown error'}
            </span>
          </div>
          <div className="cmd-log-line info">
            <span className="cmd-log-ts">[info]</span>
            <span className="cmd-log-msg">
              Re-run the analysis from <b style={{ color: '#58a6ff' }}>▶ Run Analysis</b>
            </span>
          </div>
        </>
      ) : null}
    </div>
  </div>
)}
        {view === 'traffic' && <Traffic analysisId={activeAnalysis.id} />}
        {view === 'security' && <Security analysisId={activeAnalysis.id} />}
        {view === 'performance' && <Performance analysisId={activeAnalysis.id} />}
        {view === 'optimization' && <Optimization analysisId={activeAnalysis.id} />}
      </div>
    </>
  )}
</main>
    </div>
  );
}