import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const client = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

client.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const authAPI = {
  register: (name: string, email: string, password: string) =>
    client.post('/auth/register', { name, email, password }),
  login: (email: string, password: string) =>
    client.post('/auth/login', { email, password }),
};

export const eventsAPI = {
  getAll: () => client.get('/events'),
  search: (params: Record<string, any>) => client.get('/events/search', { params }),
  create: (data: any) => client.post('/events', data),
  update: (id: number, data: any) => client.put(`/events/${id}`, data),
  delete: (id: number) => client.delete(`/events/${id}`),
  addSeats: (id: number, seats: number) => client.post(`/events/${id}/add-seats`, { seats }),
  book: (id: number, tickets: number) => client.post(`/events/${id}/book`, { tickets }),
};

export const bookingsAPI = {
  getMyBookings: () => client.get('/bookings/me'),
  cancel: (id: number) => client.post(`/bookings/${id}/cancel`),
};

export default client;
