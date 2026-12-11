import { useState, useEffect } from 'react';
import { eventsAPI } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

interface Event {
  id: number;
  event_code: string;
  name: string;
  venue: string;
  category: string;
  event_date: string;
  ticket_price: string;
  seats_available: number;
}

export function Admin() {
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [addingSeatsId, setAddingSeatsId] = useState<number | null>(null);
  const [formData, setFormData] = useState({
    event_code: '',
    name: '',
    venue: '',
    category: 'concert',
    event_date: '',
    ticket_price: '',
    seats_available: '',
  });
  const [seatsToAdd, setSeatsToAdd] = useState('');
  const { isAdmin } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isAdmin()) {
      navigate('/');
      return;
    }
    loadEvents();
  }, [isAdmin, navigate]);

  const loadEvents = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await eventsAPI.getAll();
      setEvents(response.data);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load events');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    try {
      if (editingId) {
        await eventsAPI.update(editingId, formData);
      } else {
        await eventsAPI.create({
          ...formData,
          ticket_price: parseFloat(formData.ticket_price),
          seats_available: parseInt(formData.seats_available),
        });
      }
      loadEvents();
      setShowForm(false);
      setEditingId(null);
      setFormData({
        event_code: '',
        name: '',
        venue: '',
        category: 'concert',
        event_date: '',
        ticket_price: '',
        seats_available: '',
      });
    } catch (err: any) {
      setError(err.response?.data?.error || 'Operation failed');
    }
  };

  const handleEdit = (event: Event) => {
    setFormData({
      event_code: event.event_code,
      name: event.name,
      venue: event.venue,
      category: event.category,
      event_date: event.event_date.slice(0, 16),
      ticket_price: event.ticket_price,
      seats_available: event.seats_available.toString(),
    });
    setEditingId(event.id);
    setShowForm(true);
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Are you sure you want to delete this event?')) return;
    setError('');
    try {
      await eventsAPI.delete(id);
      loadEvents();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Delete failed');
    }
  };

  const handleAddSeats = async (id: number) => {
    setError('');
    try {
      await eventsAPI.addSeats(id, parseInt(seatsToAdd));
      loadEvents();
      setAddingSeatsId(null);
      setSeatsToAdd('');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Add seats failed');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-4xl font-bold text-gray-800">Admin Panel</h1>
          <button
            onClick={() => {
              setShowForm(!showForm);
              setEditingId(null);
              setFormData({
                event_code: '',
                name: '',
                venue: '',
                category: 'concert',
                event_date: '',
                ticket_price: '',
                seats_available: '',
              });
            }}
            className="bg-blue-600 text-white font-semibold px-6 py-2 rounded-lg hover:bg-blue-700 transition"
          >
            {showForm ? 'Cancel' : 'Create Event'}
          </button>
        </div>

        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-6">
            {error}
          </div>
        )}

        {showForm && (
          <div className="bg-white rounded-lg shadow-lg p-6 mb-8">
            <h2 className="text-2xl font-bold mb-4">
              {editingId ? 'Edit Event' : 'Create New Event'}
            </h2>
            <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input
                type="text"
                placeholder="Event Code"
                value={formData.event_code}
                onChange={(e) => setFormData({ ...formData, event_code: e.target.value })}
                required
                className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <input
                type="text"
                placeholder="Event Name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
                className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <input
                type="text"
                placeholder="Venue"
                value={formData.venue}
                onChange={(e) => setFormData({ ...formData, venue: e.target.value })}
                required
                className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="concert">Concert</option>
                <option value="conference">Conference</option>
                <option value="sports">Sports</option>
                <option value="theatre">Theatre</option>
              </select>
              <input
                type="datetime-local"
                value={formData.event_date}
                onChange={(e) => setFormData({ ...formData, event_date: e.target.value })}
                required
                className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <input
                type="number"
                placeholder="Ticket Price"
                step="0.01"
                value={formData.ticket_price}
                onChange={(e) => setFormData({ ...formData, ticket_price: e.target.value })}
                required
                className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <input
                type="number"
                placeholder="Seats Available"
                value={formData.seats_available}
                onChange={(e) => setFormData({ ...formData, seats_available: e.target.value })}
                required
                className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button
                type="submit"
                className="md:col-span-2 bg-green-600 text-white font-semibold py-2 rounded-lg hover:bg-green-700 transition"
              >
                {editingId ? 'Update Event' : 'Create Event'}
              </button>
            </form>
          </div>
        )}

        {loading ? (
          <div className="text-center py-12">
            <p className="text-gray-600 text-lg">Loading events...</p>
          </div>
        ) : events.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-600 text-lg">No events yet</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {events.map((event) => (
              <div key={event.id} className="bg-white rounded-lg shadow-lg p-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
                  <div>
                    <h3 className="text-xl font-bold text-gray-800">{event.name}</h3>
                    <p className="text-gray-600">{event.event_code}</p>
                    <p className="text-gray-600">{event.venue}</p>
                    <p className="text-gray-600">{event.category}</p>
                  </div>

                  <div>
                    <p className="text-gray-600">
                      <span className="font-semibold">Date:</span>{' '}
                      {new Date(event.event_date).toLocaleString()}
                    </p>
                    <p className="text-gray-600">
                      <span className="font-semibold">Price:</span> ${parseFloat(event.ticket_price).toFixed(2)}
                    </p>
                    <p className="text-gray-600">
                      <span className="font-semibold">Seats:</span> {event.seats_available}
                    </p>
                  </div>

                  <div className="flex flex-col gap-2">
                    <button
                      onClick={() => handleEdit(event)}
                      className="bg-blue-600 text-white font-semibold px-4 py-2 rounded-lg hover:bg-blue-700 transition"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => setAddingSeatsId(event.id)}
                      className="bg-green-600 text-white font-semibold px-4 py-2 rounded-lg hover:bg-green-700 transition"
                    >
                      Add Seats
                    </button>
                    <button
                      onClick={() => handleDelete(event.id)}
                      className="bg-red-600 text-white font-semibold px-4 py-2 rounded-lg hover:bg-red-700 transition"
                    >
                      Delete
                    </button>
                  </div>
                </div>

                {addingSeatsId === event.id && (
                  <div className="mt-4 pt-4 border-t flex gap-2">
                    <input
                      type="number"
                      placeholder="Seats to add"
                      value={seatsToAdd}
                      onChange={(e) => setSeatsToAdd(e.target.value)}
                      className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <button
                      onClick={() => handleAddSeats(event.id)}
                      className="bg-green-600 text-white font-semibold px-4 py-2 rounded-lg hover:bg-green-700 transition"
                    >
                      Add
                    </button>
                    <button
                      onClick={() => setAddingSeatsId(null)}
                      className="bg-gray-400 text-white font-semibold px-4 py-2 rounded-lg hover:bg-gray-500 transition"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
