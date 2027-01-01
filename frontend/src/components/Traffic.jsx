import { useEffect, useState } from 'react';
import { BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import axios from 'axios';

const COLORS = ['#3b82f6', '#22c55e', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#ec4899', '#84cc16'];

export default function Traffic({ analysisId }) {
  const [d, setD] = useState(null);
  useEffect(() => {
    if (!analysisId) return;
    axios.get(`/api/analyses/${analysisId}/traffic`).then(r => setD(r.data));
  }, [analysisId]);
  if (!d) return <div className="loading">Loading…</div>;
  
  return (
    <>
      <h2>Traffic Analysis</h2>
      <div className="chart-box">
        <h3>Top 10 URLs</h3>
        <ResponsiveContainer width="100%" height={320}>
          <BarChart data={d.top_paths.slice(0, 10)} margin={{ left: 20 }}>
            <XAxis dataKey="path" tick={{ fontSize: 10 }} interval={0} angle={-15} height={70}
                   tickFormatter={v => v.length > 20 ? v.slice(0, 20) + '…' : v} />
            <YAxis />
            <Tooltip />
            <Bar dataKey="count" fill="#3b82f6" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="chart-box">
        <h3>Status Codes</h3>
        <ResponsiveContainer width="100%" height={320}>
          <PieChart>
            <Pie data={d.status_distribution} dataKey="count" nameKey="status"
                 cx="50%" cy="50%" outerRadius={100} label={({ status, count }) => `${status}: ${count.toLocaleString()}`}>
              {d.status_distribution.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
            </Pie>
            <Tooltip />
            <Legend />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </>
  );
}