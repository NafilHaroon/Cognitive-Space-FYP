import React, { useState, useEffect } from 'react';
import api from '../config/api';
import theme from '../styles/theme';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import { useAuth } from '../contexts/AuthContext';

const ProfessionalDashboard = () => {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showUploadForm, setShowUploadForm] = useState(false);
  const [newCourse, setNewCourse] = useState({ title: '', description: '', price: '', type: 'pdf', file: null });
  const { currentUser } = useAuth();

  const fetchCourses = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/courses?author=${currentUser.uid}`);
      setCourses(response.data.courses);
    } catch (err) {
      setError('Failed to load your courses.');
      console.error('Courses fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (currentUser) {
      fetchCourses();
    }
  }, [currentUser]);

  const handleUpload = async (e) => {
    e.preventDefault();
    const formData = new FormData();
    formData.append('title', newCourse.title);
    formData.append('description', newCourse.description);
    formData.append('price', newCourse.price);
    formData.append('type', newCourse.type);
    formData.append('file', newCourse.file);

    try {
      await api.post('/courses/upload', formData);
      alert('Course uploaded successfully! It will be reviewed by an admin.');
      setShowUploadForm(false);
      // Refresh courses instead of page reload
      fetchCourses();
    } catch (err) {
      alert('Failed to upload course.');
      console.error('Upload error:', err);
    }
  };

  if (loading) return <div>Loading dashboard...</div>;
  if (error) return <div style={{ color: theme.colors.error }}>{error}</div>;

  return (
    <div style={{ padding: theme.spacing['2xl'] }}>
      <h1>Professional Dashboard</h1>
      <Button onClick={() => setShowUploadForm(!showUploadForm)}>
        {showUploadForm ? 'Cancel Upload' : 'Upload New Course'}
      </Button>

      {showUploadForm && (
        <Card padding="lg" style={{ marginTop: theme.spacing.lg }}>
          <form onSubmit={handleUpload}>
            <input type="text" placeholder="Title" onChange={(e) => setNewCourse({ ...newCourse, title: e.target.value })} required />
            <textarea placeholder="Description" onChange={(e) => setNewCourse({ ...newCourse, description: e.target.value })} required />
            <input type="number" placeholder="Price" onChange={(e) => setNewCourse({ ...newCourse, price: e.target.value })} required />
            <select onChange={(e) => setNewCourse({ ...newCourse, type: e.target.value })} value={newCourse.type}>
              <option value="pdf">PDF</option>
              <option value="video">Video</option>
            </select>
            <input type="file" onChange={(e) => setNewCourse({ ...newCourse, file: e.target.files[0] })} required />
            <Button type="submit">Upload</Button>
          </form>
        </Card>
      )}

      <h2 style={{ marginTop: theme.spacing.xl }}>Your Courses</h2>
      <div>
        {courses.map(course => (
          <Card key={course.id} style={{ marginBottom: theme.spacing.md }}>
            <h3>{course.title}</h3>
            <p>Status: {course.status}</p>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default ProfessionalDashboard;
