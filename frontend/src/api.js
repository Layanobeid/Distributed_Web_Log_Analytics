import axios from 'axios';

export const api = axios.create({ baseURL: '/api' });

export const getOverview = () => api.get('/overview').then(r => r.data);
export const getTraffic = () => api.get('/traffic').then(r => r.data);
export const getSecurity = () => api.get('/security').then(r => r.data);
export const getPerformance = () => api.get('/performance').then(r => r.data);
export const getOptimization = () => api.get('/optimization').then(r => r.data);