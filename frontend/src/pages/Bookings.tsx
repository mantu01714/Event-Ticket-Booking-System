import { useState, useEffect } from 'react';
import { bookingsAPI } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

interface Booking {
  id: number;
  event_id: number;
  tickets: number;
  total_price: string;
  booked_at: string;
  status: 'confirmed' | 'cancelled';
  event_name: string;
  venue: string;
  event_date: string;
  category: string;
}

export function Bookings() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancelError, setCancelError] = useState('');
  const [cancelingId, setCancelingId] = useState<number | null>(null);
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    loadBookings();
  }, [user, navigate]);

  const loadBookings = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await bookingsAPI.getMyBookings();
      setBookings(response.data);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load bookings');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = async (bookingId: number) => {
    setCancelError('');
    setCancelingId(bookingId);
    try {
      await bookingsAPI.cancel(bookingId);
      loadBookings();
    } catch (err: any) {
      setCancelError(err.response?.data?.error || 'Cancellation failed');
    } finally {
      setCancelingId(null);
    }
  };

  const canCancel = (booking: Booking) => {
    if (booking.status === 'cancelled') return false;
    return new Date(booking.event_date) > new Date();
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4">
        <h1 className="text-4xl font-bold mb-8 text-gray-800">My Bookings</h1>

        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-6">
            {error}
          </div>
        )}

        {cancelError && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-6">
            {cancelError}
          </div>
        )}

        {loading ? (
          <div className="text-center py-12">
            <p className="text-gray-600 text-lg">Loading bookings...</p>
          </div>
        ) : bookings.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-600 text-lg">No bookings yet</p>
          </div>
        ) : (
          <div className="space-y-4">
            {bookings.map((booking) => (
              <div
                key={booking.id}
                className={`bg-white rounded-lg shadow-lg p-6 border-l-4 ${
                  booking.status === 'cancelled' ? 'border-red-500 opacity-75' : 'border-green-500'
                }`}
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <h3 className="text-2xl font-bold text-gray-800">{booking.event_name}</h3>
                    <p className="text-gray-600 mt-1">
                      <span className="font-semibold">Venue:</span> {booking.venue}
                    </p>
                    <p className="text-gray-600">
                      <span className="font-semibold">Category:</span> {booking.category}
                    </p>
                    <p className="text-gray-600">
                      <span className="font-semibold">Event Date:</span>{' '}
                      {new Date(booking.event_date).toLocaleString()}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="text-3xl font-bold text-blue-600">
                      ${parseFloat(booking.total_price).toFixed(2)}
                    </p>
                    <p className="text-gray-600 mt-2">
                      <span className="font-semibold">{booking.tickets}</span> ticket(s)
                    </p>
                    <p className="text-gray-600">
                      <span className="font-semibold">Booked:</span>{' '}
                      {new Date(booking.booked_at).toLocaleString()}
                    </p>
                    <p className={`mt-2 font-semibold ${booking.status === 'cancelled' ? 'text-red-600' : 'text-green-600'}`}>
                      {booking.status === 'cancelled' ? 'CANCELLED' : 'CONFIRMED'}
                    </p>
                  </div>
                </div>

                {canCancel(booking) && (
                  <div className="mt-4 pt-4 border-t">
                    <button
                      onClick={() => handleCancel(booking.id)}
                      disabled={cancelingId === booking.id}
                      className="bg-red-600 text-white font-semibold px-6 py-2 rounded-lg hover:bg-red-700 disabled:bg-gray-400 transition"
                    >
                      {cancelingId === booking.id ? 'Cancelling...' : 'Cancel Booking'}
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
