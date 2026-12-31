import { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { getOptimization } from '../api.js';

export default function Optimization() {
  const [d, setD] = useState(null);
  useEffect(() => { getOptimization().then(setD); }, []);
  if (!d) return <div className="loading">Loading…</div>;

  const chart = [
    { name: 'Shuffle Bytes (MB)', noCombiner: +(d.no_combiner.reduce_shuffle_bytes/1e6).toFixed(1),
      withCombiner: +(d.with_combiner.reduce_shuffle_bytes/1e6).toFixed(1) },
    { name: 'Map Materialized (MB)', noCombiner: +(d.no_combiner.map_output_materialized/1e6).toFixed(1),
      withCombiner: +(d.with_combiner.map_output_materialized/1e6).toFixed(1) },
    { name: 'Reduce Input (M rec)', noCombiner: +(d.no_combiner.reduce_input_records/1e6).toFixed(2),
      withCombiner: +(d.with_combiner.reduce_input_records/1e6).toFixed(2) },
    { name: 'Spilled (M rec)', noCombiner: +(d.no_combiner.spilled_records/1e6).toFixed(2),
      withCombiner: +(d.with_combiner.spilled_records/1e6).toFixed(2) },
  ];

  return (
    <>
      <h2>Combiner Optimization</h2>
      <div className="cards">
        <div className="card">
          <div className="label">Shuffle Reduction</div>
          <div className="value green">{d.improvements.shuffle_reduction_pct}%</div>
          <div className="sub">316 MB → 9.6 MB</div>
        </div>
        <div className="card">
          <div className="label">Reduce Input Reduction</div>
          <div className="value green">{d.improvements.reduce_input_reduction_pct}%</div>
          <div className="sub">10.37M → 315K records</div>
        </div>
        <div className="card">
          <div className="label">Spilled Reduction</div>
          <div className="value green">{d.improvements.spilled_reduction_pct}%</div>
          <div className="sub">20.7M → 631K records</div>
        </div>
        <div className="card">
          <div className="label">Output Correctness</div>
          <div className="value green">✓ Identical</div>
          <div className="sub">258,600 lines both</div>
        </div>
      </div>

      <div className="chart-box">
        <h3>No Combiner vs With Combiner</h3>
        <ResponsiveContainer width="100%" height={360}>
          <BarChart data={chart} margin={{ left: 20 }}>
            <XAxis dataKey="name" tick={{ fontSize: 11 }} />
            <YAxis />
            <Tooltip />
            <Legend />
            <Bar dataKey="noCombiner" fill="#ef4444" name="No Combiner" />
            <Bar dataKey="withCombiner" fill="#22c55e" name="With Combiner" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="chart-box">
        <h3>Detailed Counters</h3>
        <table>
          <thead><tr><th>Metric</th><th>No Combiner</th><th>With Combiner</th><th>Improvement</th></tr></thead>
          <tbody>
            <tr>
              <td>Map output records</td>
              <td>{d.no_combiner.map_output_records.toLocaleString()}</td>
              <td>{d.with_combiner.map_output_records.toLocaleString()}</td>
              <td>same</td>
            </tr>
            <tr>
              <td>Map output bytes</td>
              <td>{(d.no_combiner.map_output_bytes/1e6).toFixed(1)} MB</td>
              <td>{(d.with_combiner.map_output_bytes/1e6).toFixed(1)} MB</td>
              <td>same</td>
            </tr>
            <tr>
              <td>Map output materialized</td>
              <td>{(d.no_combiner.map_output_materialized/1e6).toFixed(1)} MB</td>
              <td>{(d.with_combiner.map_output_materialized/1e6).toFixed(1)} MB</td>
              <td className="green">-97%</td>
            </tr>
            <tr>
              <td>Combine output records</td>
              <td>0</td>
              <td>{d.with_combiner.combine_output_records.toLocaleString()}</td>
              <td>—</td>
            </tr>
            <tr>
              <td>Reduce input records</td>
              <td>{d.no_combiner.reduce_input_records.toLocaleString()}</td>
              <td>{d.with_combiner.reduce_input_records.toLocaleString()}</td>
              <td className="green">-97%</td>
            </tr>
            <tr>
              <td>Reduce shuffle bytes</td>
              <td>{(d.no_combiner.reduce_shuffle_bytes/1e6).toFixed(1)} MB</td>
              <td>{(d.with_combiner.reduce_shuffle_bytes/1e6).toFixed(1)} MB</td>
              <td className="green">-97%</td>
            </tr>
            <tr>
              <td>Reduce output records</td>
              <td>{d.no_combiner.reduce_output_records.toLocaleString()}</td>
              <td>{d.with_combiner.reduce_output_records.toLocaleString()}</td>
              <td className="green">identical ✓</td>
            </tr>
          </tbody>
        </table>
      </div>
    </>
  );
}