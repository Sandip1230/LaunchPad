import api from '../api/axios.js';

export const photoUrl = (value) => {
  if (!value || !value.startsWith('/')) return value || '';
  return `${api.defaults.baseURL.replace(/\/api\/?$/, '')}${value}`;
};
