import { useEffect, useState } from 'react';
import axios from 'axios';

export default function Overview({ analysisId }) {
  const [d, setD] = useState(null);
  useEffect(() => {
    if (!analysisId) return;
    axios.get(`/api/analyses/${analysisId}/overview`).then(r => setD(r.data));
  }, [analysisId]);
  if (!d) return <div className="loading">Loading…</div>;
  return (
    <>
      <h2>Overview</h2>
      <div className="cards">
        <div className="card">
          <div className="label">Total Requests</div>
          <div className="value">{d.total_requests.toLocaleString()}</div>
          <div className="sub">from 3.3 GB access.log</div>
        </div>
        <div className="card">
          <div className="label">Success Rate</div>
          <div className="value green">{d.success_rate}%</div>
          <div className="sub">HTTP 200</div>
        </div>
        <div className="card">
          <div className="label">Error Rate</div>
          <div className="value red">{d.error_rate}%</div>
          <div className="sub">4xx + 5xx</div>
        </div>
        <div className="card">
          <div className="label">Suspicious IPs</div>
          <div className="value">{d.suspicious_ips.toLocaleString()}</div>
          <div className="sub">HIGH + MEDIUM</div>
        </div>
        <div className="card">
          <div className="label">Shuffle Reduction</div>
          <div className="value green">-97%</div>
          <div className="sub">via Combiner</div>
        </div>
      </div>
      <div className="chart-box">
        <h3>Severity Breakdown</h3>
        <table>
          <thead><tr><th>Severity</th><th>Count</th></tr></thead>
          <tbody>
            <tr><td><span className="badge HIGH">HIGH</span></td><td>{d.high}</td></tr>
            <tr><td><span className="badge MEDIUM">MEDIUM</span></td><td>{d.medium}</td></tr>
            <tr><td><span className="badge LOW">LOW</span></td><td>{d.low}</td></tr>
          </tbody>
        </table>
      </div>
    </>
  );
}