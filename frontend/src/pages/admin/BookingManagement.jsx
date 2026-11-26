import React, { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchAllBookings } from "../../redux/adminSlice";

import { Link } from "react-router-dom";
export default function BookingManagement() {
  const dispatch = useDispatch();
  const bookings = useSelector((state) => state.admin.bookings);

  useEffect(() => {
    dispatch(fetchAllBookings());
  }, [dispatch]);

  return (
    <div className="min-h-screen bg-app-page text-app-ink p-6">
      <h1 className="text-3xl font-bold mb-4">📅 Booking Management</h1>
      <table className="w-full bg-white text-blue-900 rounded shadow-md">
        <thead className="bg-blue-50">
          <tr>
            <th className="p-3">User</th>
            <th className="p-3">Mentor</th>
            <th className="p-3">Service</th>
            <th className="p-3">DateTime</th>
            <th className="p-3">Status</th>
          </tr>
        </thead>
        <tbody>
          {bookings.map((b) => (
            <tr key={b.$id} className="text-center">
              <td className="p-2 border-b border-app-border">{b.userId}</td>
              <td className="p-2 border-b border-app-border">{b.mentorId}</td>
              <td className="p-2 border-b border-app-border">{b.serviceName}</td>
              <td className="p-2 border-b border-app-border">{new Date(b.dateTime).toLocaleString()}</td>
              <td className="p-2 border-b border-app-border">{b.status}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <Link
        to={'/admin-login'}
        className="inline-flex items-center gap-2 px-6 py-2 rounded-full bg-blue-600 text-white hover:bg-blue-700 hover:shadow-lg transition duration-300"
      >
        
        Back to Dashboard
      </Link>
    </div>
  );
}
