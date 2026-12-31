import { useEffect, useState } from 'react';
import { getPerformance } from '../api.js';

export default function Performance() {
  const [d, setD] = useState(null);
  useEffect(() => { getPerformance().then(setD); }, []);
  if (!d) return <div className="loading">Loading…</div>;

  return (
    <>
      <h2>Performance</h2>
      <div className="chart-box">
        <h3>Top Endpoints by Traffic</h3>
        <table>
          <thead><tr><th>Path</th><th>Total</th><th>Errors</th><th>Error Rate</th></tr></thead>
          <tbody>
            {d.top_endpoints.slice(0, 15).map(r => (
              <tr key={r.path}>
                <td style={{fontFamily:'monospace',fontSize:11}}>{r.path.length > 60 ? r.path.slice(0,60)+'…' : r.path}</td>
                <td>{r.total.toLocaleString()}</td>
                <td>{r.errors.toLocaleString()}</td>
                <td className={parseFloat(r.error_rate) > 50 ? 'red' : ''}>{r.error_rate}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}