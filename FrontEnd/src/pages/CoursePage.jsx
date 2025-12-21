import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import api from '../config/api';
import theme from '../styles/theme';
import Button from '../components/ui/Button';

const CoursePage = () => {
  const { id } = useParams();
  const [course, setCourse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [userQuery, setUserQuery] = useState('');
  const [chatHistory, setChatHistory] = useState([]);

  useEffect(() => {
    const fetchCourse = async () => {
      try {
        setLoading(true);
        const response = await api.get(`/courses/${id}`);
        setCourse(response.data.course);
      } catch (err) {
        setError('Failed to load course details.');
        console.error('Course fetch error:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchCourse();
  }, [id]);

  const handleChatSubmit = async (e) => {
    e.preventDefault();
    if (!userQuery) return;

    const newQuery = { user: 'You', text: userQuery };
    setChatHistory(prev => [...prev, newQuery]);

    try {
      const response = await api.post('/chatbot/course-answer', { courseId: id, userQuery });
      const newResponse = { user: 'Bot', text: response.data.answer };
      setChatHistory(prev => [...prev, newResponse]);
    } catch (err) {
      const errorResponse = { user: 'Bot', text: 'Sorry, I couldn\'t get an answer.' };
      setChatHistory(prev => [...prev, errorResponse]);
      console.error('Chatbot error:', err);
    }
    setUserQuery('');
  };

  if (loading) return <div>Loading course...</div>;
  if (error) return <div style={{ color: theme.colors.error }}>{error}</div>;
  if (!course) return <div>Course not found.</div>;

  const canAccessContent = course.accessLevel === 'full';

  return (
    <div style={{ padding: theme.spacing['2xl'], fontFamily: theme.typography.fontFamily.primary }}>
      <h1 style={{ 
        fontFamily: theme.typography.fontFamily.heading, 
        fontSize: theme.typography.fontSize['4xl'],
        color: theme.colors.gray[800],
        marginBottom: theme.spacing.lg
      }}>
        {course.title}
      </h1>
      <p>by {course.authorName}</p>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: theme.spacing.xl }}>
        {/* Course Content */}
        <div>
          <h2 style={{ fontSize: theme.typography.fontSize['2xl'], marginBottom: theme.spacing.lg }}>Course Content</h2>
          {canAccessContent ? (
            course.type === 'video' ? (
              <video src={course.storage_url} controls style={{ width: '100%' }} />
            ) : (
              <iframe src={course.storage_url} style={{ width: '100%', height: '80vh', border: 'none' }} title="Course PDF" />
            )
          ) : (
            <div>
              <h3>Purchase this course to access the full content.</h3>
              {/* Add blurred preview here if implemented */}
            </div>
          )}
        </div>

        {/* Chatbot */}
        <div>
          <h2 style={{ fontSize: theme.typography.fontSize['2xl'], marginBottom: theme.spacing.lg }}>Course Chatbot</h2>
          {canAccessContent ? (
            <div style={{ height: '80vh', display: 'flex', flexDirection: 'column' }}>
              <div style={{ flex: 1, overflowY: 'auto', border: `1px solid ${theme.colors.gray[200]}`, padding: theme.spacing.md }}>
                {chatHistory.map((chat, index) => (
                  <div key={index} style={{ marginBottom: theme.spacing.sm }}>
                    <strong>{chat.user}:</strong> {chat.text}
                  </div>
                ))}
              </div>
              <form onSubmit={handleChatSubmit} style={{ display: 'flex', marginTop: theme.spacing.md }}>
                <input 
                  type="text" 
                  value={userQuery} 
                  onChange={(e) => setUserQuery(e.target.value)} 
                  placeholder="Ask a question..." 
                  style={{ flex: 1, padding: theme.spacing.sm, border: `1px solid ${theme.colors.gray[300]}` }}
                />
                <Button type="submit">Send</Button>
              </form>
            </div>
          ) : (
            <p>Purchase the course to use the chatbot.</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default CoursePage;
