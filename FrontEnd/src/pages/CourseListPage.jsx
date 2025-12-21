import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../config/api';
import theme from '../styles/theme';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import { useAuth } from '../contexts/AuthContext';

const CourseListPage = () => {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState({ type: 'all', status: 'approved' });
  const { userData } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const fetchCourses = async () => {
      try {
        setLoading(true);
        const params = new URLSearchParams();
        if (filter.status) params.append('status', filter.status);
        if (filter.type !== 'all') params.append('type', filter.type);
        
        const response = await api.get(`/courses?${params.toString()}`);
        setCourses(response.data.courses);
      } catch (err) {
        setError('Failed to load courses. Please try again later.');
        console.error('Courses fetch error:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchCourses();
  }, [filter]);

  const handlePurchase = async (courseId) => {
    try {
      const response = await api.post('/payments/course-checkout', { courseId });
      // Redirect to Stripe checkout
      window.location.href = response.data.url;
    } catch (err) {
      alert('Failed to initiate purchase. Please try again.');
      console.error('Purchase error:', err);
    }
  };

  const isPurchased = (courseId) => {
    return userData?.purchased_courses?.includes(courseId);
  };

  if (loading) return <div>Loading courses...</div>;
  if (error) return <div style={{ color: theme.colors.error }}>{error}</div>;

  return (
    <div style={{ padding: theme.spacing['2xl'], fontFamily: theme.typography.fontFamily.primary }}>
      <h1 style={{ 
        fontFamily: theme.typography.fontFamily.heading, 
        fontSize: theme.typography.fontSize['4xl'],
        color: theme.colors.gray[800],
        marginBottom: theme.spacing.xl
      }}>
        Browse Courses
      </h1>

      {/* Filters */}
      <div style={{ marginBottom: theme.spacing.xl, display: 'flex', gap: theme.spacing.md, alignItems: 'center' }}>
        <label>Filter by type:</label>
        <select 
          value={filter.type} 
          onChange={(e) => setFilter({ ...filter, type: e.target.value })}
          style={{
            padding: theme.spacing.sm,
            borderRadius: theme.borderRadius.md,
            border: `1px solid ${theme.colors.gray[300]}`
          }}
        >
          <option value="all">All Types</option>
          <option value="pdf">PDF Courses</option>
          <option value="video">Video Courses</option>
        </select>
      </div>

      {/* Course Grid */}
      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))', 
        gap: theme.spacing.xl 
      }}>
        {courses.map(course => (
          <Card key={course.id} variant="elevated" hover padding="lg">
            <div style={{ marginBottom: theme.spacing.md }}>
              <span style={{
                backgroundColor: course.type === 'pdf' ? theme.colors.primary[100] : theme.colors.secondary[100],
                color: course.type === 'pdf' ? theme.colors.primary[700] : theme.colors.secondary[700],
                padding: `${theme.spacing.xs} ${theme.spacing.sm}`,
                borderRadius: theme.borderRadius.md,
                fontSize: theme.typography.fontSize.sm,
                fontWeight: theme.typography.fontWeight.medium
              }}>
                {course.type.toUpperCase()}
              </span>
            </div>
            
            <h3 style={{
              fontSize: theme.typography.fontSize.xl,
              fontWeight: theme.typography.fontWeight.semibold,
              color: theme.colors.gray[900],
              marginBottom: theme.spacing.sm,
              fontFamily: theme.typography.fontFamily.heading
            }}>
              {course.title}
            </h3>
            
            <p style={{
              color: theme.colors.gray[600],
              marginBottom: theme.spacing.md,
              lineHeight: '1.5'
            }}>
              {course.description}
            </p>
            
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: theme.spacing.md
            }}>
              <span style={{
                fontSize: theme.typography.fontSize.lg,
                fontWeight: theme.typography.fontWeight.bold,
                color: theme.colors.gray[900]
              }}>
                ${course.price}
              </span>
              <span style={{
                fontSize: theme.typography.fontSize.sm,
                color: theme.colors.gray[500]
              }}>
                by {course.authorName}
              </span>
            </div>
            
            <div style={{ display: 'flex', gap: theme.spacing.sm }}>
              {isPurchased(course.id) ? (
                <>
                  <Button 
                    variant="secondary" 
                    onClick={() => navigate(`/course/${course.id}`)}
                    style={{ flex: 1 }}
                  >
                    View Course
                  </Button>
                  <span style={{
                    color: theme.colors.success,
                    fontSize: theme.typography.fontSize.sm,
                    alignSelf: 'center',
                    fontWeight: theme.typography.fontWeight.medium
                  }}>
                    ✓ Purchased
                  </span>
                </>
              ) : (
                <>
                  <Button 
                    variant="outline" 
                    onClick={() => navigate(`/course/${course.id}`)}
                    style={{ flex: 1 }}
                  >
                    Preview
                  </Button>
                  <Button 
                    onClick={() => handlePurchase(course.id)}
                    style={{ flex: 1 }}
                  >
                    Buy Now
                  </Button>
                </>
              )}
            </div>
          </Card>
        ))}
      </div>

      {courses.length === 0 && (
        <div style={{ textAlign: 'center', padding: theme.spacing['4xl'] }}>
          <p style={{ fontSize: theme.typography.fontSize.lg, color: theme.colors.gray[600] }}>
            No courses available at the moment.
          </p>
        </div>
      )}
    </div>
  );
};

export default CourseListPage;
