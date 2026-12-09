import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Bell, Check, ExternalLink, Mail, XCircle } from 'lucide-react';
import Modal from './Modal';
import {
  fetchInvitations,
  fetchOutboxNotifications,
  respondToInvitation
} from '../../store/slices/eventSlice';
import { openViewModal, showToast } from '../../store/slices/uiSlice';
import { formatTime } from '../../utils/dateUtils';

function NotificationBell() {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const { events, invitations, outboxNotifications } = useSelector((state) => state.events);
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('upcoming');
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [browserPermission, setBrowserPermission] = useState(() =>
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  );
  const notifiedIdsRef = useRef(new Set());

  useEffect(() => {
    const interval = setInterval(() => {
      setNowMs(Date.now());
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  const upcomingAlerts = useMemo(() => {
    const horizonMs = nowMs + 24 * 60 * 60 * 1000;
    return events
      .filter((evt) => {
        if (evt.type === 'task' && evt.status === 'completed') {
          return false;
        }
        const startMs = new Date(evt.startDate).getTime();
        return startMs >= nowMs - 15 * 60 * 1000 && startMs <= horizonMs;
      })
      .sort((a, b) => new Date(a.startDate) - new Date(b.startDate));
  }, [events, nowMs]);

  const userEmail = String(user?.email || '').trim().toLowerCase();
  const pendingInvitationsCount = useMemo(
    () => invitations.filter((evt) =>
      (evt.attendees || []).some((att) => att.email === userEmail && att.status === 'invited')
    ).length,
    [invitations, userEmail]
  );

  useEffect(() => {
    for (const evt of upcomingAlerts) {
      const startMs = new Date(evt.startDate).getTime();
      const leadMs = (evt.remindMinutesBefore ?? 15) * 60 * 1000;
      const triggerAt = startMs - leadMs;
      if (nowMs >= triggerAt && nowMs <= startMs + 60000 && !notifiedIdsRef.current.has(evt._id)) {
        notifiedIdsRef.current.add(evt._id);
        dispatch(
          showToast({
            type: 'success',
            message: `Reminder: ${evt.title} at ${formatTime(evt.startDate)}`
          })
        );
        if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
          new Notification('Plan It Reminder', {
            body: `${evt.title} starts at ${formatTime(evt.startDate)}`
          });
        }
      }
    }
  }, [upcomingAlerts, nowMs, dispatch]);

  const handleOpenModal = () => {
    setNowMs(Date.now());
    dispatch(fetchInvitations());
    dispatch(fetchOutboxNotifications());
    setIsOpen(true);
  };

  const handleEnablePush = async () => {
    if (typeof Notification === 'undefined') {
      return;
    }
    const result = await Notification.requestPermission();
    setBrowserPermission(result);
  };

  const handleRespond = async (eventId, status) => {
    const res = await dispatch(respondToInvitation({ id: eventId, status }));
    if (respondToInvitation.fulfilled.match(res)) {
      dispatch(showToast({ type: 'success', message: `Invitation ${status}` }));
    } else {
      dispatch(showToast({ type: 'error', message: res.payload || 'Failed to respond' }));
    }
  };

  const totalBadgeCount = upcomingAlerts.length + pendingInvitationsCount;

  return (
    <>
      <button
        type="button"
        className="btn btn-ghost btn-sm"
        onClick={handleOpenModal}
        aria-label="Notifications"
        title="Notifications, Invitations & Email Previews"
        style={{ position: 'relative' }}
      >
        <Bell size={18} />
        {totalBadgeCount > 0 ? (
          <span
            style={{
              position: 'absolute',
              top: 2,
              right: 2,
              minWidth: 16,
              height: 16,
              borderRadius: '999px',
              backgroundColor: 'var(--danger)',
              color: '#ffffff',
              fontSize: 10,
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '0 4px'
            }}
          >
            {totalBadgeCount}
          </span>
        ) : null}
      </button>

      <Modal
        isOpen={isOpen}
        title="Notifications & Invitations"
        onClose={() => setIsOpen(false)}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
          <div className="view-switcher">
            <button
              type="button"
              className={`view-switcher-btn ${activeTab === 'upcoming' ? 'active' : ''}`}
              onClick={() => setActiveTab('upcoming')}
            >
              Upcoming ({upcomingAlerts.length})
            </button>
            <button
              type="button"
              className={`view-switcher-btn ${activeTab === 'invitations' ? 'active' : ''}`}
              onClick={() => setActiveTab('invitations')}
            >
              Invitations ({invitations.length})
            </button>
            <button
              type="button"
              className={`view-switcher-btn ${activeTab === 'emails' ? 'active' : ''}`}
              onClick={() => setActiveTab('emails')}
            >
              Emails ({outboxNotifications.length})
            </button>
          </div>

          {browserPermission === 'default' ? (
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleEnablePush}>
              Enable Browser Alerts
            </button>
          ) : null}
        </div>

        {activeTab === 'upcoming' ? (
          upcomingAlerts.length > 0 ? (
            <div className="sidebar-list">
              {upcomingAlerts.map((evt) => (
                <button
                  key={evt._id}
                  type="button"
                  className="sidebar-item"
                  style={{
                    border: '1px solid var(--border-color)',
                    background: 'var(--bg-surface)',
                    textAlign: 'left',
                    cursor: 'pointer'
                  }}
                  onClick={() => {
                    setIsOpen(false);
                    dispatch(openViewModal(evt));
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span className="color-dot" style={{ backgroundColor: evt.color || '#2563eb' }} />
                    <div>
                      <div style={{ fontWeight: 600 }}>{evt.title}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                        {new Date(evt.startDate).toLocaleDateString()} · {formatTime(evt.startDate)} · {evt.type}
                      </div>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <p style={{ color: 'var(--text-muted)', margin: 0 }}>
              No upcoming arrangements, reminders, or pending tasks in the next 24 hours.
            </p>
          )
        ) : null}

        {activeTab === 'invitations' ? (
          invitations.length > 0 ? (
            <div className="sidebar-list">
              {invitations.map((evt) => {
                const myEntry = (evt.attendees || []).find((item) => item.email === userEmail);
                const myStatus = myEntry?.status || 'invited';
                return (
                  <div
                    key={evt._id}
                    className="sidebar-item"
                    style={{
                      border: '1px solid var(--border-color)',
                      background: 'var(--bg-surface)',
                      flexDirection: 'column',
                      alignItems: 'stretch',
                      gap: 8
                    }}
                  >
                    <div
                      style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }}
                      onClick={() => {
                        setIsOpen(false);
                        dispatch(openViewModal(evt));
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 600 }}>{evt.title}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                          {new Date(evt.startDate).toLocaleDateString()} · {formatTime(evt.startDate)} · From {evt.creatorId?.name || evt.creatorId?.email || 'Organizer'}
                        </div>
                      </div>
                      <span className="badge-subtle" style={{ textTransform: 'capitalize' }}>
                        {myStatus}
                      </span>
                    </div>

                    <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                      {myStatus !== 'accepted' ? (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => handleRespond(evt._id, 'accepted')}
                        >
                          <Check size={14} />
                          Accept
                        </button>
                      ) : null}
                      {myStatus !== 'declined' ? (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleRespond(evt._id, 'declined')}
                        >
                          <XCircle size={14} />
                          Decline
                        </button>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p style={{ color: 'var(--text-muted)', margin: 0 }}>
              You have no shared event invitations.
            </p>
          )
        ) : null}

        {activeTab === 'emails' ? (
          outboxNotifications.length > 0 ? (
            <div className="sidebar-list">
              {outboxNotifications.map((item, idx) => (
                <div
                  key={`${item.sentAt}-${idx}`}
                  className="sidebar-item"
                  style={{ border: '1px solid var(--border-color)', alignItems: 'flex-start' }}
                >
                  <div style={{ display: 'flex', gap: 10 }}>
                    <Mail size={16} color="var(--accent-primary)" style={{ marginTop: 2, flexShrink: 0 }} />
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 13 }}>{item.subject}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                        To: {item.to} · From: {item.from}
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                        {new Date(item.sentAt).toLocaleString()} · {item.delivered ? 'Sent via email' : 'Local preview'}
                      </div>
                      {item.previewUrl ? (
                        <a
                          href={item.previewUrl}
                          target="_blank"
                          rel="noreferrer"
                          style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12, marginTop: 4 }}
                        >
                          Open Email Preview <ExternalLink size={12} />
                        </a>
                      ) : null}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p style={{ color: 'var(--text-muted)', margin: 0 }}>
              No invitation, share, or reminder emails dispatched yet.
            </p>
          )
        ) : null}
      </Modal>
    </>
  );
}

export default NotificationBell;
