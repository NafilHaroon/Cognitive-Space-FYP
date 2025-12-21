import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import api from '../config/api';
import Button from '../components/ui/Button';

const ProfilePage = () => {
  const { currentUser } = useAuth();
  const [profileData, setProfileData] = useState(null);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');
  const [bio, setBio] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const response = await api.get('/auth/profile');
        setProfileData(response.data.user);
        setName(response.data.user.name || '');
        setBio(response.data.user.professional?.bio || '');
      } catch (err) {
        setError('Failed to load profile');
        console.error('Profile fetch error:', err);
      } finally {
        setLoading(false);
      }
    };

    if (currentUser) {
      fetchProfile();
    }
  }, [currentUser]);

  const handleSave = async () => {
    try {
      await api.put('/auth/profile', { name, bio });
      setSuccess('Profile updated successfully!');
      setEditing(false);
      // Refresh profile data
      const response = await api.get('/auth/profile');
      setProfileData(response.data.user);
    } catch (err) {
      setError('Failed to update profile');
      console.error('Profile update error:', err);
    }
  };

  if (loading) return <div>Loading profile...</div>;

  return (
    <div style={{ padding: '2rem' }}>
      <h1 style={{ color: '#2c3e50' }}>Profile</h1>
      {error && <p style={{ color: 'red' }}>{error}</p>}
      {success && <p style={{ color: 'green' }}>{success}</p>}
      
      <div style={{ 
        backgroundColor: 'white', 
        padding: '2rem', 
        borderRadius: '8px', 
        boxShadow: '0 2px 4px rgba(0,0,0,0.1)' 
      }}>
        {!editing ? (
          <>
            <p><strong>Name:</strong> {profileData?.name}</p>
            <p><strong>Email:</strong> {profileData?.email}</p>
            <p><strong>Role:</strong> {profileData?.role}</p>
            {profileData?.role === 'professional' && (
              <p><strong>Bio:</strong> {profileData?.professional?.bio || 'Not provided'}</p>
            )}
            <Button onClick={() => setEditing(true)}>Edit Profile</Button>
          </>
        ) : (
          <>
            <div style={{ marginBottom: '1rem' }}>
              <label>Name:</label>
              <input 
                type="text" 
                value={name} 
                onChange={(e) => setName(e.target.value)}
                style={{ width: '100%', padding: '0.5rem', marginTop: '0.5rem' }}
              />
            </div>
            {profileData?.role === 'professional' && (
              <div style={{ marginBottom: '1rem' }}>
                <label>Bio:</label>
                <textarea 
                  value={bio} 
                  onChange={(e) => setBio(e.target.value)}
                  style={{ width: '100%', padding: '0.5rem', marginTop: '0.5rem', minHeight: '100px' }}
                />
              </div>
            )}
            <div style={{ display: 'flex', gap: '1rem' }}>
              <Button onClick={handleSave}>Save</Button>
              <Button variant="outline" onClick={() => setEditing(false)}>Cancel</Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default ProfilePage;
