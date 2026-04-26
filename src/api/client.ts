import axios from 'axios';

const BASE_URL = 'https://moria.umcs.lublin.pl/api';

export const apiClient = axios.create({
  baseURL: BASE_URL,
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' },
});
