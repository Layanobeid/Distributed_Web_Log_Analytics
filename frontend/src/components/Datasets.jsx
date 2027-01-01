import { useEffect, useState } from 'react';
import axios from 'axios';

export default function Datasets() {
  const [datasets, setDatasets] = useState([]);
  const [name, setName] = useState('');
  const [logFile, setLogFile] = useState(null);
  const [hostFile, setHostFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [msg, setMsg] = useState('');

  const load = () => axios.get('/api/datasets').then(r => setDatasets(r.data));
  useEffect(() => { load(); }, []);

  const submit = async (e) => {
    e.preventDefault();
    if (!logFile) { setMsg('Choose a .log file'); return; }
    const fd = new FormData();
    fd.append('name', name || 'Untitled');
    fd.append('log_file', logFile);
    if (hostFile) fd.append('hostname_file', hostFile);
    setUploading(true); setMsg('');
    try {
      await axios.post('/api/datasets', fd);
      setMsg('✅ Uploaded!');
      setName(''); setLogFile(null); setHostFile(null);
      load();
    } catch (err) {
      setMsg('❌ ' + (err.response?.data?.error || err.message));
    } finally { setUploading(false); }
  };

  return (
    <>
      <h2>📁 Datasets</h2>
      <form onSubmit={submit} className="chart-box" style={{marginBottom: 24}}>
        <h3>Upload New Dataset</h3>
        <input placeholder="Dataset name (e.g., zanbil-2019)"
               value={name} onChange={e => setName(e.target.value)}
               style={{marginBottom: 8, padding: 8, width: '100%'}} />
        <div style={{marginBottom: 8}}>
          <label>Log file (.log): </label>
          <input type="file" accept=".log,.txt"
                 onChange={e => setLogFile(e.target.files[0])} />
        </div>
        <div style={{marginBottom: 8}}>
          <label>Hostname file (.csv, optional): </label>
          <input type="file" accept=".csv"
                 onChange={e => setHostFile(e.target.files[0])} />
        </div>
        <button type="submit" disabled={uploading || !logFile}>
          {uploading ? 'Uploading…' : 'Upload Dataset'}
        </button>
        {msg && <div style={{marginTop: 8}}>{msg}</div>}
      </form>

      <div className="chart-box">
        <h3>All Datasets ({datasets.length})</h3>
        <table>
          <thead>
            <tr><th>ID</th><th>Name</th><th>Size</th><th>Status</th><th>Created</th></tr>
          </thead>
          <tbody>
            {datasets.map(d => (
              <tr key={d.id}>
                <td style={{fontFamily:'monospace'}}>{d.id}</td>
                <td>{d.name}</td>
                <td>{(d.size_bytes/1e6).toFixed(1)} MB</td>
                <td><span className={`badge ${d.status === 'done' ? 'LOW' : d.status === 'processing' ? 'MEDIUM' : 'LOW'}`}>{d.status}</span></td>
                <td>{d.created_at?.slice(0,19)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}