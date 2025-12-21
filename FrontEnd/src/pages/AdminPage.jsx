import React, { useState, useEffect } from 'react';
import api from '../config/api';
import theme from '../styles/theme';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';

const AdminPage = () => {
  const [verificationQueue, setVerificationQueue] = useState([]);
  const [courseModerationQueue, setCourseModerationQueue] = useState([]);
  const [users, setUsers] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [verificationRes, coursesRes, usersRes, analyticsRes] = await Promise.all([
        api.get('/admin/verify-queue'),
        api.get('/admin/course-moderation'),
        api.get('/admin/users'),
        api.get('/admin/revenue')
      ]);
      setVerificationQueue(verificationRes.data.verificationQueue);
      setCourseModerationQueue(coursesRes.data.moderationQueue);
      setUsers(usersRes.data.users);
      setAnalytics(analyticsRes.data);
    } catch (err) {
      setError('Failed to load admin data. Please try again later.');
      console.error('Admin data fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleApproval = async (type, id, action, reason = '') => {
    try {
      const url = `/admin/${action}-${type}/${id}`;
      await api.post(url, { reason });
      alert(`${type} ${action}d successfully!`);
      // Refresh data instead of page reload
      fetchData();
    } catch (err) {
      alert(`Failed to ${action} ${type}.`);
      console.error(`Admin action error (${type} ${action}):`, err);
    }
  };

  if (loading) return <div>Loading admin dashboard...</div>;
  if (error) return <div style={{ color: theme.colors.error }}>{error}</div>;

  return (
    <div style={{ padding: theme.spacing['2xl'], fontFamily: theme.typography.fontFamily.primary }}>
      <h1 style={{ 
        fontFamily: theme.typography.fontFamily.heading, 
        fontSize: theme.typography.fontSize['4xl'],
        color: theme.colors.gray[800],
        marginBottom: theme.spacing.xl
      }}>
        Admin Dashboard
      </h1>

      {/* Analytics Section */}
      <section style={{ marginBottom: theme.spacing['2xl'] }}>
        <h2 style={{ fontSize: theme.typography.fontSize['2xl'], marginBottom: theme.spacing.lg }}>Platform Analytics</h2>
        {analytics && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: theme.spacing.lg }}>
            <Card padding="lg">
              <div style={{ fontSize: theme.typography.fontSize['3xl'], fontWeight: 'bold' }}>${analytics.revenue.total.toFixed(2)}</div>
              <div>Total Revenue</div>
            </Card>
            <Card padding="lg">
              <div style={{ fontSize: theme.typography.fontSize['3xl'], fontWeight: 'bold' }}>{analytics.statistics.users.total}</div>
              <div>Total Users</div>
            </Card>
            <Card padding="lg">
              <div style={{ fontSize: theme.typography.fontSize['3xl'], fontWeight: 'bold' }}>{analytics.statistics.courses}</div>
              <div>Total Courses</div>
            </Card>
             <Card padding="lg">
              <div style={{ fontSize: theme.typography.fontSize['3xl'], fontWeight: 'bold' }}>{analytics.statistics.bookings}</div>
              <div>Total Bookings</div>
            </Card>
          </div>
        )}
      </section>

      {/* Professional Verification Queue */}
      <section style={{ marginBottom: theme.spacing['2xl'] }}>
        <h2 style={{ fontSize: theme.typography.fontSize['2xl'], marginBottom: theme.spacing.lg }}>Professional Verification Queue ({verificationQueue.length})</h2>
        <Card padding="lg">
          {verificationQueue.length > 0 ? (
            verificationQueue.map(prof => (
              <div key={prof.uid} style={{ borderBottom: `1px solid ${theme.colors.gray[200]}`, padding: `${theme.spacing.md} 0` }}>
                <h4>{prof.name} ({prof.email})</h4>
                <p>Bio: {prof.bio}</p>
                <a href={prof.certification_url} target="_blank" rel="noopener noreferrer">View Certification</a>
                <div>
                  <Button size="sm" onClick={() => handleApproval('professional', prof.uid, 'approve')}>Approve</Button>
                  <Button size="sm" variant="secondary" onClick={() => {
                    const reason = prompt('Reason for rejection:');
                    if (reason) handleApproval('professional', prof.uid, 'reject', reason);
                  }}>Reject</Button>
                </div>
              </div>
            ))
          ) : <p>No professionals awaiting verification.</p>}
        </Card>
      </section>

      {/* Course Moderation Queue */}
      <section style={{ marginBottom: theme.spacing['2xl'] }}>
        <h2 style={{ fontSize: theme.typography.fontSize['2xl'], marginBottom: theme.spacing.lg }}>Course Moderation Queue ({courseModerationQueue.length})</h2>
        <Card padding="lg">
          {courseModerationQueue.length > 0 ? (
            courseModerationQueue.map(course => (
              <div key={course.id} style={{ borderBottom: `1px solid ${theme.colors.gray[200]}`, padding: `${theme.spacing.md} 0` }}>
                <h4>{course.title} by {course.authorName}</h4>
                <p>{course.description}</p>
                <div>
                  <Button size="sm" onClick={() => handleApproval('course', course.id, 'approve')}>Approve</Button>
                  <Button size="sm" variant="secondary" onClick={() => {
                    const reason = prompt('Reason for rejection:');
                    if (reason) handleApproval('course', course.id, 'reject', reason);
                  }}>Reject</Button>
                </div>
              </div>
            ))
          ) : <p>No courses awaiting moderation.</p>}
        </Card>
      </section>

      {/* User Management */}
      <section>
        <h2 style={{ fontSize: theme.typography.fontSize['2xl'], marginBottom: theme.spacing.lg }}>User Management ({users.length})</h2>
        <Card padding="lg">
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  <th style={{...tableHeaderStyles}}>Name</th>
                  <th style={{...tableHeaderStyles}}>Email</th>
                  <th style={{...tableHeaderStyles}}>Role</th>
                  <th style={{...tableHeaderStyles}}>UID</th>
                </tr>
              </thead>
              <tbody>
                {users.map(user => (
                  <tr key={user.uid}>
                    <td style={{...tableCellStyles}}>{user.name}</td>
                    <td style={{...tableCellStyles}}>{user.email}</td>
                    <td style={{...tableCellStyles}}>{user.role}</td>
                    <td style={{...tableCellStyles, fontFamily: 'monospace' }}>{user.uid}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </section>
    </div>
  );
};

const tableHeaderStyles = {
  textAlign: 'left',
  padding: theme.spacing.md,
  borderBottom: `2px solid ${theme.colors.gray[300]}`,
  background: theme.colors.gray[50]
};

const tableCellStyles = {
  padding: theme.spacing.md,
  borderBottom: `1px solid ${theme.colors.gray[200]}`,
};

export default AdminPage;
