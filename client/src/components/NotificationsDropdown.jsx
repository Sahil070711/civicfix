import { useState, useEffect, useRef } from 'react';
import { Bell } from 'lucide-react';
import io from 'socket.io-client';
import api from '../api/axios';

const NotificationsDropdown = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [error, setError] = useState(null);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const fetchNotifications = async () => {
      try {
        setError(null);
        const res = await api.get('/notifications');
        const list = res.data.data || [];
        setNotifications(list);
        setUnreadCount(list.filter((n) => !n.isRead).length);
      } catch (err) {
        setError(err.userMessage || 'Unable to load notifications.');
      }
    };

    fetchNotifications();

    const token = localStorage.getItem('token');
    if (!token) return;

    const socketUrl = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';
    const socket = io(socketUrl, {
      auth: { token },
    });

    socket.on('complaintStatusUpdated', fetchNotifications);
    socket.on('complaintAssigned', fetchNotifications);
    socket.on('complaintCreated', fetchNotifications);

    return () => socket.disconnect();
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const markAsRead = async () => {
    if (unreadCount === 0) return;
    try {
      await api.put('/notifications/read');
      setUnreadCount(0);
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch {
      // Keep unread badge if request fails
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        aria-label={unreadCount > 0 ? `Notifications (${unreadCount} unread)` : 'Notifications'}
        aria-expanded={isOpen}
        aria-haspopup="true"
        onClick={() => {
          const next = !isOpen;
          setIsOpen(next);
          if (next) markAsRead();
        }}
        className="relative p-2 text-slate-600 hover:text-primary-600 flex items-center rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
      >
        <Bell size={20} aria-hidden="true" />
        {unreadCount > 0 && (
          <span aria-hidden="true" className="absolute top-0 right-0 inline-flex items-center justify-center px-1.5 py-0.5 text-xs font-bold leading-none text-white transform translate-x-1/4 -translate-y-1/4 bg-red-600 rounded-full">
            {unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div role="region" aria-label="Notifications list" className="absolute right-0 mt-2 w-72 sm:w-80 bg-white rounded-md shadow-lg overflow-hidden z-50 border border-slate-200">
          <div className="py-2">
            <div className="px-4 py-2 border-b font-bold text-slate-700 text-sm">Notifications</div>
            <div className="max-h-64 overflow-y-auto">
              {error ? (
                <div role="alert" className="px-4 py-3 text-sm text-red-600">{error}</div>
              ) : notifications.length === 0 ? (
                <div className="px-4 py-3 text-sm text-slate-500">No notifications</div>
              ) : (
                notifications.map((notif) => (
                  <div key={notif._id} className={`px-4 py-3 border-b text-sm ${notif.isRead ? 'bg-white' : 'bg-blue-50'}`}>
                    <p className="text-slate-800">{notif.message}</p>
                    <span className="text-xs text-slate-500 mt-1 block">{new Date(notif.createdAt).toLocaleString()}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationsDropdown;
