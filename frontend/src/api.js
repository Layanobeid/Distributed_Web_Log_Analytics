import axios from 'axios';

export const api = axios.create({ baseURL: '/api' });

// helper: y2ra el akher analysis done
export const getLastAnalysis = () =>
  api.get('/analyses').then(r => r.data.find(a => a.status === 'done'));

// 5 endpoints el jdad — kolhom y2ra mn el analysis el akhira
export const getOverview = async () => {
  const last = await getLastAnalysis();
  if (!last) throw new Error('No completed analysis');
  return api.get(`/analyses/${last.id}/overview`).then(r => r.data);
};
export const getTraffic = async () => {
  const last = await getLastAnalysis();
  if (!last) throw new Error('No completed analysis');
  return api.get(`/analyses/${last.id}/traffic`).then(r => r.data);
};
export const getSecurity = async () => {
  const last = await getLastAnalysis();
  if (!last) throw new Error('No completed analysis');
  return api.get(`/analyses/${last.id}/security`).then(r => r.data);
};
export const getPerformance = async () => {
  const last = await getLastAnalysis();
  if (!last) throw new Error('No completed analysis');
  return api.get(`/analyses/${last.id}/performance`).then(r => r.data);
};
export const getOptimization = async () => {
  const last = await getLastAnalysis();
  if (!last) throw new Error('No completed analysis');
  const comb = await api.get(`/analyses/${last.id}/combiner`).then(r => r.data);
  // comb = [{metric, no_combiner, with_combiner, improvement_pct}, ...]
  const map = {};
  comb.forEach(r => { map[r.metric] = r; });
  return {
    no_combiner: {
      reduce_shuffle_bytes: map.reduce_shuffle_bytes?.no_combiner || 0,
      map_output_materialized: map.map_output_materialized?.no_combiner || 0,
      reduce_input_records: map.reduce_input_records?.no_combiner || 0,
      spilled_records: map.spilled_records?.no_combiner || 0,
      reduce_output_records: map.reduce_output_records?.no_combiner || 0,
      map_output_records: map.map_output_records?.no_combiner || 0,
      map_output_bytes: map.map_output_bytes?.no_combiner || 0,
    },
    with_combiner: {
      reduce_shuffle_bytes: map.reduce_shuffle_bytes?.with_combiner || 0,
      map_output_materialized: map.map_output_materialized?.with_combiner || 0,
      reduce_input_records: map.reduce_input_records?.with_combiner || 0,
      spilled_records: map.spilled_records?.with_combiner || 0,
      reduce_output_records: map.reduce_output_records?.with_combiner || 0,
      map_output_records: map.map_output_records?.with_combiner || 0,
      map_output_bytes: map.map_output_bytes?.with_combiner || 0,
      combine_output_records: map.combine_output_records?.with_combiner || 0,
    },
    improvements: {
      shuffle_reduction_pct: map.reduce_shuffle_bytes?.improvement_pct || 0,
      reduce_input_reduction_pct: map.reduce_input_records?.improvement_pct || 0,
      spilled_reduction_pct: map.spilled_records?.improvement_pct || 0,
      output_identical: true,
    }
  };
};