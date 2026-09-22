import { useState, useEffect } from 'react';
import { Bell } from 'lucide-react';
import io from 'socket.io-client';
import api from '../api/axios';

const NotificationsDropdown = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    const fetchNotifications = async () => {
      try {
        const res = await api.get('/notifications');
        setNotifications(res.data.data);
        setUnreadCount(res.data.data.filter(n => !n.isRead).length);
      } catch (err) {
        console.error('Failed to fetch notifications', err);
      }
    };
    
    fetchNotifications();

    // Socket.io integration
    const token = localStorage.getItem('token');
    if (!token) return;

    const socket = io('http://localhost:5000', {
      auth: { token }
    });
    
    socket.on('complaintStatusUpdated', () => {
      fetchNotifications();
    });
    
    socket.on('complaintAssigned', () => {
      fetchNotifications();
    });

    socket.on('complaintCreated', () => {
      fetchNotifications();
    });

    return () => socket.disconnect();
  }, []);

  const markAsRead = async () => {
    if (unreadCount === 0) return;
    try {
      await api.put('/notifications/read');
      setUnreadCount(0);
      setNotifications(notifications.map(n => ({ ...n, isRead: true })));
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="relative">
      <button 
        onClick={() => {
          setIsOpen(!isOpen);
          if (!isOpen) markAsRead();
        }} 
        className="relative p-2 text-slate-600 hover:text-primary-600 flex items-center"
      >
        <Bell size={20} />
        {unreadCount > 0 && (
          <span className="absolute top-0 right-0 inline-flex items-center justify-center px-1.5 py-0.5 text-xs font-bold leading-none text-white transform translate-x-1/4 -translate-y-1/4 bg-red-600 rounded-full">
            {unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 bg-white rounded-md shadow-lg overflow-hidden z-50 border border-slate-200">
          <div className="py-2">
            <div className="px-4 py-2 border-b font-bold text-slate-700">Notifications</div>
            <div className="max-h-64 overflow-y-auto">
              {notifications.length === 0 ? (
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
