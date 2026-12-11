import { useState, useEffect } from 'react';
import { eventsAPI } from '../api/client';
import { useAuth } from '../context/AuthContext';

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

export function Events() {
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchName, setSearchName] = useState('');
  const [searchCategory, setSearchCategory] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [bookingId, setBookingId] = useState<number | null>(null);
  const [bookingTickets, setBookingTickets] = useState(1);
  const [bookingError, setBookingError] = useState('');
  const { user } = useAuth();

  useEffect(() => {
    loadEvents();
  }, []);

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

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const params: Record<string, any> = {};
      if (searchName) params.name = searchName;
      if (searchCategory) params.category = searchCategory;
      if (minPrice) params.min_price = minPrice;
      if (maxPrice) params.max_price = maxPrice;

      const response = await eventsAPI.search(params);
      setEvents(response.data);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Search failed');
    } finally {
      setLoading(false);
    }
  };

  const handleBook = async (eventId: number) => {
    setBookingError('');
    try {
      await eventsAPI.book(eventId, bookingTickets);
      setBookingId(null);
      setBookingTickets(1);
      loadEvents();
    } catch (err: any) {
      setBookingError(err.response?.data?.error || 'Booking failed');
    }
  };

  const isEventPast = (eventDate: string) => new Date(eventDate) <= new Date();
  const isSoldOut = (seats: number) => seats === 0;

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4">
        <h1 className="text-4xl font-bold mb-8 text-gray-800">Upcoming Events</h1>

        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-6">
            {error}
          </div>
        )}

        <form onSubmit={handleSearch} className="bg-white rounded-lg shadow p-6 mb-8">
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            <input
              type="text"
              placeholder="Search by name..."
              value={searchName}
              onChange={(e) => setSearchName(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <select
              value={searchCategory}
              onChange={(e) => setSearchCategory(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Categories</option>
              <option value="concert">Concert</option>
              <option value="conference">Conference</option>
              <option value="sports">Sports</option>
              <option value="theatre">Theatre</option>
            </select>
            <input
              type="number"
              placeholder="Min Price"
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <input
              type="number"
              placeholder="Max Price"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              type="submit"
              className="bg-blue-600 text-white font-semibold py-2 rounded-lg hover:bg-blue-700 transition"
            >
              Search
            </button>
          </div>
        </form>

        {loading ? (
          <div className="text-center py-12">
            <p className="text-gray-600 text-lg">Loading events...</p>
          </div>
        ) : events.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-600 text-lg">No events found</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {events.map((event) => (
              <div key={event.id} className="bg-white rounded-lg shadow-lg overflow-hidden hover:shadow-xl transition">
                <div className="bg-gradient-to-r from-blue-500 to-blue-600 p-4 text-white">
                  <h3 className="text-xl font-bold">{event.name}</h3>
                  <p className="text-sm opacity-90">{event.event_code}</p>
                </div>

                <div className="p-4 space-y-2">
                  <p className="text-gray-700">
                    <span className="font-semibold">Venue:</span> {event.venue}
                  </p>
                  <p className="text-gray-700">
                    <span className="font-semibold">Category:</span> {event.category}
                  </p>
                  <p className="text-gray-700">
                    <span className="font-semibold">Date:</span>{' '}
                    {new Date(event.event_date).toLocaleString()}
                  </p>
                  <p className="text-lg font-bold text-blue-600">
                    ${parseFloat(event.ticket_price).toFixed(2)}
                  </p>
                  <p className={`font-semibold ${isSoldOut(event.seats_available) ? 'text-red-600' : 'text-green-600'}`}>
                    {isSoldOut(event.seats_available) ? 'Sold Out' : `${event.seats_available} seats available`}
                  </p>
                </div>

                <div className="p-4 border-t">
                  {bookingId === event.id ? (
                    <div className="space-y-2">
                      {bookingError && (
                        <p className="text-red-600 text-sm">{bookingError}</p>
                      )}
                      <div className="flex gap-2">
                        <input
                          type="number"
                          min="1"
                          max={event.seats_available}
                          value={bookingTickets}
                          onChange={(e) => setBookingTickets(Math.max(1, parseInt(e.target.value) || 1))}
                          className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                        <button
                          onClick={() => handleBook(event.id)}
                          className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition"
                        >
                          Confirm
                        </button>
                        <button
                          onClick={() => setBookingId(null)}
                          className="bg-gray-400 text-white px-4 py-2 rounded-lg hover:bg-gray-500 transition"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      onClick={() => {
                        setBookingId(event.id);
                        setBookingTickets(1);
                        setBookingError('');
                      }}
                      disabled={!user || isEventPast(event.event_date) || isSoldOut(event.seats_available)}
                      className="w-full bg-blue-600 text-white font-semibold py-2 rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition"
                    >
                      {!user ? 'Login to Book' : isEventPast(event.event_date) ? 'Event Started' : isSoldOut(event.seats_available) ? 'Sold Out' : 'Book Now'}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
