import { useEffect, useState } from 'react';
import axios from 'axios';
import {
  BarChart, Bar, PieChart, Pie, Cell, LineChart, Line,
  XAxis, YAxis, Tooltip, ResponsiveContainer, Legend, CartesianGrid
} from 'recharts';

const COLORS = ['#3b82f6', '#22c55e', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#ec4899', '#84cc16'];

export default function PipelineOverview({ analysisId }) {
  const [overview, setOverview] = useState(null);
  const [traffic, setTraffic] = useState(null);
  const [security, setSecurity] = useState(null);
  const [combiner, setCombiner] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!analysisId) return;
    setLoading(true);

    Promise.all([
      axios.get(`/api/analyses/${analysisId}`).then(r => r.data).catch(() => null),
      axios.get(`/api/analyses/${analysisId}/overview`).then(r => r.data).catch(() => null),
      axios.get(`/api/analyses/${analysisId}/traffic`).then(r => r.data).catch(() => null),
      axios.get(`/api/analyses/${analysisId}/security`).then(r => r.data).catch(() => null),
      axios.get(`/api/analyses/${analysisId}/combiner`).then(r => r.data).catch(() => null),
    ]).then(([a, o, t, s, c]) => {
      setAnalysis(a);
      setOverview(o);
      setTraffic(t);
      setSecurity(s);
      setCombiner(c);
      setLoading(false);
    });
  }, [analysisId]);

  // ⏳ Analysis is running / pending
  if (analysis && (analysis.status === 'running' || analysis.status === 'pending')) {
    return (
      <div className="pipeline-overview">
        <div className="pipeline-stage">
          <div className="stage-header">
            <span className="stage-num">⏳</span>
            <span className="stage-title">Analysis in progress…</span>
          </div>
          <div className="stage-body" style={{ padding: 24, textAlign: 'center' }}>
            <p style={{ color: '#7d8ba6', marginBottom: 12, fontSize: 14 }}>
              Analysis <b style={{ color: '#58a6ff' }}>{analysisId}</b> is currently running.
            </p>
            <p style={{ color: '#7d8ba6', fontSize: 13, marginBottom: 16 }}>
              Pipeline stages: Upload → Traffic → Security → Performance → Combiner
            </p>
            <p style={{ color: '#7d8ba6', fontSize: 12 }}>
              Switch to the <b style={{ color: '#58a6ff' }}>⌘ Console</b> tab to watch live progress.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // ❌ Analysis failed
  if (analysis && analysis.status === 'failed') {
    return (
      <div className="pipeline-overview">
        <div className="pipeline-stage">
          <div className="stage-header">
            <span className="stage-num">❌</span>
            <span className="stage-title">Analysis failed</span>
          </div>
          <div className="stage-body" style={{ padding: 24 }}>
            <p style={{ color: '#f87171', fontFamily: 'monospace', fontSize: 13, whiteSpace: 'pre-wrap' }}>
              {analysis.error || 'Unknown error'}
            </p>
          </div>
        </div>
      </div>
    );
  }

  // ⏳ Loading initial data
  if (loading || !overview) {
    return (
      <div className="pipeline-overview">
        <div className="pipeline-stage">
          <div className="stage-header">
            <span className="stage-num">⏳</span>
            <span className="stage-title">Loading analysis results…</span>
          </div>
          <div className="stage-body" style={{ padding: 24, textAlign: 'center', color: '#7d8ba6', fontSize: 13 }}>
            Fetching analysis data from HDFS. This may take 30-60 seconds on first load.
          </div>
        </div>
      </div>
    );
  }

  // Parse combiner into a map
  const combMap = {};
  (combiner || []).forEach(r => { combMap[r.metric] = r; });
  const shufflePct = combMap.reduce_shuffle_bytes?.improvement_pct || 0;

  return (
    <div className="pipeline-overview">

      {/* ============ STAGE 1: INPUT ============ */}
      <div className="pipeline-stage">
        <div className="stage-header">
          <span className="stage-num">1</span>
          <span className="stage-title">📥 INPUT — Dataset</span>
        </div>
        <div className="stage-body stage-input">
          <div className="stage-item">
            <div className="stage-label">Analysis ID</div>
            <div className="stage-value mono">{analysisId}</div>
          </div>
          <div className="stage-item">
            <div className="stage-label">Dataset</div>
            <div className="stage-value">{analysis?.dataset_name || '—'}</div>
          </div>
          <div className="stage-item">
            <div className="stage-label">Total Requests</div>
            <div className="stage-value">{overview.total_requests.toLocaleString()}</div>
          </div>
          <div className="stage-item">
            <div className="stage-label">Completed</div>
            <div className="stage-value">
              {analysis?.finished_at?.slice(0, 19) || '—'}
            </div>
          </div>
        </div>
      </div>

      <div className="stage-arrow">▼</div>

      {/* ============ STAGE 2: PROCESSING ============ */}
      <div className="pipeline-stage">
        <div className="stage-header">
          <span className="stage-num">2</span>
          <span className="stage-title">⚙️ PROCESSING — Hadoop MapReduce</span>
        </div>
        <div className="stage-body stage-processing">
          <div className="job-card">
            <div className="job-name">Traffic Analysis</div>
            <div className="job-status done">✓ Completed</div>
            <div className="job-meta">{traffic?.top_paths?.length || 0} top URLs analyzed</div>
          </div>
          <div className="job-card">
            <div className="job-name">Security (no combiner)</div>
            <div className="job-status done">✓ Completed</div>
            <div className="job-meta">{security?.total_ips?.toLocaleString() || '—'} IPs scanned</div>
          </div>
          <div className="job-card">
            <div className="job-name">Security (with combiner)</div>
            <div className="job-status done">✓ Completed</div>
            <div className="job-meta">{shufflePct}% shuffle reduction</div>
          </div>
          <div className="job-card">
            <div className="job-name">Performance Analysis</div>
            <div className="job-status done">✓ Completed</div>
            <div className="job-meta">endpoint metrics</div>
          </div>
        </div>
      </div>

      <div className="stage-arrow">▼</div>

      {/* ============ STAGE 3: RESULTS ============ */}
      <div className="pipeline-stage">
        <div className="stage-header">
          <span className="stage-num">3</span>
          <span className="stage-title">📊 RESULTS — Analysis Insights</span>
        </div>
        <div className="stage-body">
          {/* KPI Cards */}
          <div className="cards">
            <div className="card">
              <div className="label">Total Requests</div>
              <div className="value">{overview.total_requests.toLocaleString()}</div>
              <div className="sub">HTTP requests parsed</div>
            </div>
            <div className="card">
              <div className="label">Success Rate</div>
              <div className="value green">{overview.success_rate}%</div>
              <div className="sub">2xx + 3xx</div>
            </div>
            <div className="card">
              <div className="label">Error Rate</div>
              <div className="value red">{overview.error_rate}%</div>
              <div className="sub">4xx + 5xx</div>
            </div>
            <div className="card">
              <div className="label">Unique IPs</div>
              <div className="value">{security?.total_ips?.toLocaleString() || '—'}</div>
              <div className="sub">from security analysis</div>
            </div>
            <div className="card">
              <div className="label">Suspicious IPs</div>
              <div className="value red">{overview.suspicious_ips.toLocaleString()}</div>
              <div className="sub">HIGH + MEDIUM</div>
            </div>
            <div className="card">
              <div className="label">Shuffle Reduction</div>
              <div className="value green">{shufflePct}%</div>
              <div className="sub">via Combiner</div>
            </div>
          </div>

          {/* Traffic Over Time */}
          {traffic?.hourly?.length > 0 && (
            <div className="chart-box">
              <h3>📈 Traffic Over Time</h3>
              <ResponsiveContainer width="100%" height={280}>
                <LineChart data={traffic.hourly.slice(0, 48)}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e2a44" />
                  <XAxis dataKey="hour" tick={{ fontSize: 10, fill: '#7d8ba6' }} />
                  <YAxis tick={{ fontSize: 10, fill: '#7d8ba6' }} />
                  <Tooltip contentStyle={{ background: '#0f1a2e', border: '1px solid #1e2a44' }} />
                  <Line type="monotone" dataKey="count" stroke="#3b82f6" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Top URLs + Status Codes */}
          <div className="charts-row">
            {traffic?.top_paths?.length > 0 && (
              <div className="chart-box">
                <h3>🔗 Top 10 URLs</h3>
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={traffic.top_paths.slice(0, 10)} margin={{ left: 10, bottom: 40 }}>
                    <XAxis dataKey="path" tick={{ fontSize: 9, fill: '#7d8ba6' }}
                           interval={0} angle={-25} height={60}
                           tickFormatter={v => v.length > 18 ? v.slice(0, 18) + '…' : v} />
                    <YAxis tick={{ fontSize: 10, fill: '#7d8ba6' }} />
                    <Tooltip contentStyle={{ background: '#0f1a2e', border: '1px solid #1e2a44' }} />
                    <Bar dataKey="count" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}

            {traffic?.status_distribution?.length > 0 && (
              <div className="chart-box">
                <h3>🔢 HTTP Status Distribution</h3>
                <ResponsiveContainer width="100%" height={280}>
                  <PieChart>
                    <Pie data={traffic.status_distribution} dataKey="count" nameKey="status"
                         cx="50%" cy="50%" outerRadius={90}
                         label={({ status, count }) => `${status}: ${(count/1000).toFixed(0)}K`}>
                      {traffic.status_distribution.map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ background: '#0f1a2e', border: '1px solid #1e2a44' }} />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* Security Insights Table */}
          {security?.top_suspicious?.length > 0 && (
            <div className="chart-box">
              <h3>🛡️ Security Insights — Suspicious IPs</h3>
              <table>
                <thead>
                  <tr>
                    <th>IP Address</th>
                    <th>Hostname</th>
                    <th>Provider</th>
                    <th>Requests</th>
                    <th>Failed</th>
                    <th>Severity</th>
                  </tr>
                </thead>
                <tbody>
                  {security.top_suspicious.slice(0, 10).map(r => (
                    <tr key={r.ip}>
                      <td style={{ fontFamily: 'monospace' }}>{r.ip}</td>
                      <td style={{ fontSize: 11, color: '#7d8ba6' }}>{r.hostname || '—'}</td>
                      <td>{r.provider}</td>
                      <td>{r.requests.toLocaleString()}</td>
                      <td className={r.failed > 10 ? 'red' : ''}>{r.failed}</td>
                      <td><span className={`badge ${r.severity}`}>{r.severity}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}