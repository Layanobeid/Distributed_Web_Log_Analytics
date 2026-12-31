import { useEffect, useState } from 'react';
import { getSecurity } from '../api.js';

export default function Security() {
  const [d, setD] = useState(null);
  useEffect(() => { getSecurity().then(setD); }, []);
  if (!d) return <div className="loading">Loading…</div>;

  return (
    <>
      <h2>Security Detection</h2>
      <div className="cards">
        <div className="card">
          <div className="label">Total IPs</div>
          <div className="value">{d.total_ips.toLocaleString()}</div>
        </div>
        <div className="card">
          <div className="label">Suspicious (Top 50)</div>
          <div className="value red">{d.top_suspicious.length}</div>
        </div>
      </div>
      <div className="chart-box">
        <h3>Top Suspicious IPs</h3>
        <table>
          <thead>
            <tr><th>IP</th><th>Hostname</th><th>Provider</th><th>Requests</th><th>Failed</th><th>Severity</th></tr>
          </thead>
          <tbody>
            {d.top_suspicious.map(r => (
              <tr key={r.ip}>
                <td style={{fontFamily:'monospace'}}>{r.ip}</td>
                <td style={{fontSize:11,color:'#7d8ba6'}}>{r.hostname}</td>
                <td>{r.provider}</td>
                <td>{r.requests.toLocaleString()}</td>
                <td>{r.failed}</td>
                <td><span className={`badge ${r.severity}`}>{r.severity}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}