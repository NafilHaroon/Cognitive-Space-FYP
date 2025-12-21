import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../config/api';
import theme from '../styles/theme';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import { useAuth } from '../contexts/AuthContext';

const StudentDashboard = () => {
  const [purchasedCourses, setPurchasedCourses] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { currentUser, userData } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [coursesRes, bookingsRes] = await Promise.all([
          api.get(`/courses/purchased/${currentUser.uid}`),
          api.get(`/bookings/student/${currentUser.uid}`)
        ]);
        setPurchasedCourses(coursesRes.data.courses);
        setBookings(bookingsRes.data.bookings);
      } catch (err) {
        setError('Failed to load dashboard data.');
        console.error('Dashboard fetch error:', err);
      } finally {
        setLoading(false);
      }
    };

    if (currentUser) {
      fetchData();
    }
  }, [currentUser]);

  if (loading) return <div>Loading dashboard...</div>;
  if (error) return <div style={{ color: theme.colors.error }}>{error}</div>;

  return (
    <div style={{ padding: theme.spacing['2xl'], fontFamily: theme.typography.fontFamily.primary }}>
      <h1 style={{ 
        fontFamily: theme.typography.fontFamily.heading, 
        fontSize: theme.typography.fontSize['4xl'],
        color: theme.colors.gray[800],
        marginBottom: theme.spacing.xl
      }}>
        Welcome back, {userData?.firstName || userData?.name}!
      </h1>

      {/* Quick Actions */}
      <section style={{ marginBottom: theme.spacing['2xl'] }}>
        <div style={{ display: 'flex', gap: theme.spacing.md, flexWrap: 'wrap' }}>
          <Button onClick={() => navigate('/courses')}>Browse Courses</Button>
          <Button variant="secondary" onClick={() => navigate('/professionals')}>Find Professionals</Button>
        </div>
      </section>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: theme.spacing.xl }}>
        {/* Purchased Courses */}
        <section>
          <h2 style={{ fontSize: theme.typography.fontSize['2xl'], marginBottom: theme.spacing.lg }}>My Courses ({purchasedCourses.length})</h2>
          <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
            {purchasedCourses.length > 0 ? (
              purchasedCourses.map(course => (
                <Card key={course.id} hover padding="md" style={{ marginBottom: theme.spacing.md }}>
                  <h3 style={{ fontSize: theme.typography.fontSize.lg, marginBottom: theme.spacing.sm }}>{course.title}</h3>
                  <p style={{ color: theme.colors.gray[600], fontSize: theme.typography.fontSize.sm }}>by {course.authorName}</p>
                  <div style={{ marginTop: theme.spacing.sm }}>
                    <Button size="sm" onClick={() => navigate(`/course/${course.id}`)}>Continue Learning</Button>
                  </div>
                </Card>
              ))
            ) : (
              <p style={{ color: theme.colors.gray[600] }}>No courses purchased yet. <a href="/courses">Browse courses</a></p>
            )}
          </div>
        </section>

        {/* Upcoming Appointments */}
        <section>
          <h2 style={{ fontSize: theme.typography.fontSize['2xl'], marginBottom: theme.spacing.lg }}>My Appointments ({bookings.length})</h2>
          <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
            {bookings.length > 0 ? (
              bookings.map(booking => (
                <Card key={booking.id} padding="md" style={{ marginBottom: theme.spacing.md }}>
                  <h3 style={{ fontSize: theme.typography.fontSize.lg, marginBottom: theme.spacing.sm }}>{booking.courseTitle}</h3>
                  <p style={{ color: theme.colors.gray[600], fontSize: theme.typography.fontSize.sm }}>with {booking.professionalName}</p>
                  <p style={{ fontSize: theme.typography.fontSize.sm }}>Date: {new Date(booking.date).toLocaleDateString()}</p>
                  <p style={{ fontSize: theme.typography.fontSize.sm }}>Status: {booking.status}</p>
                  {booking.meetLink && (
                    <div style={{ marginTop: theme.spacing.sm }}>
                      <Button size="sm" onClick={() => window.open(booking.meetLink, '_blank')}>Join Meeting</Button>
                    </div>
                  )}
                </Card>
              ))
            ) : (
              <p style={{ color: theme.colors.gray[600] }}>No appointments scheduled.</p>
            )}
          </div>
        </section>
      </div>

      {/* Global Mental Health Assistant */}
      <section style={{ marginTop: theme.spacing['2xl'] }}>
        <Card padding="lg">
          <h2 style={{ fontSize: theme.typography.fontSize['2xl'], marginBottom: theme.spacing.lg }}>Need Support?</h2>
          <p style={{ marginBottom: theme.spacing.md }}>Chat with our AI mental health assistant anytime for support and guidance.</p>
          <Button onClick={() => {/* Implement global chatbot */}}>Start Chat</Button>
        </Card>
      </section>
    </div>
  );
};

export default StudentDashboard;
