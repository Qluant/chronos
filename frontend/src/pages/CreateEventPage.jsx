import React from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/common/Navbar';

function CreateEventPage() {
  const navigate = useNavigate();

  return (
    <div className="app-shell">
      <Navbar />
      <main className="main-content">
        <div style={{ maxWidth: 680, margin: '0 auto', width: '100%' }}>
          <h2>Create New Event</h2>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => navigate('/')}
          >
            Back to Calendar
          </button>
        </div>
      </main>
    </div>
  );
}

export default CreateEventPage;
