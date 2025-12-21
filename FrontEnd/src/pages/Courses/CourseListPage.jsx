import React, { useState, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { 
  MagnifyingGlassIcon, 
  FunnelIcon,
  BookOpenIcon,
  PlayIcon,
  EyeIcon,
  StarIcon,
  UserIcon,
  AcademicCapIcon
} from '@heroicons/react/24/outline';
import { fetchAllCourses, setFilters, clearFilters } from '../../store/slices/courseSlice';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import toast from 'react-hot-toast';

const CourseListPage = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { allCourses, loading, error, filters } = useSelector(state => state.courses);
  
  const [activeCategory, setActiveCategory] = useState('all');
  const [activeType, setActiveType] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('sold_count');
  const [sortOrder, setSortOrder] = useState('desc');

  // Debounce search term
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
    }, 500);

    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Fetch courses when filters change
  useEffect(() => {
    const fetchFilters = {
      status: 'approved', // Only show approved courses
      ...(activeCategory !== 'all' && { category: activeCategory }),
      ...(activeType !== 'all' && { type: activeType }),
      ...(debouncedSearchTerm && { search: debouncedSearchTerm }),
      sortBy: sortBy,
      sortOrder: sortOrder
    };
    
    dispatch(fetchAllCourses(fetchFilters));
  }, [dispatch, activeCategory, activeType, debouncedSearchTerm, sortBy, sortOrder]);

  const categories = [
    { id: 'all', name: 'All Courses', icon: BookOpenIcon },
    { id: 'psychology', name: 'Psychology', icon: AcademicCapIcon },
    { id: 'psychiatry', name: 'Psychiatry', icon: UserIcon }
  ];

  const types = [
    { id: 'all', name: 'All Types', icon: BookOpenIcon },
    { id: 'pdf', name: 'PDF Courses', icon: BookOpenIcon },
    { id: 'video', name: 'Video Courses', icon: PlayIcon }
  ];

  const sortOptions = [
    { id: 'sold_count', name: 'Most Sold', icon: '🔥' },
    { id: 'price', name: 'Price', icon: '💰' },
    { id: 'createdAt', name: 'Newest', icon: '🆕' },
    { id: 'title', name: 'Title', icon: '📝' }
  ];

  const handleCategoryChange = (categoryId) => {
    setActiveCategory(categoryId);
  };

  const handleTypeChange = (typeId) => {
    setActiveType(typeId);
  };

  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
  };

  const handleSortChange = (newSortBy) => {
    if (sortBy === newSortBy) {
      // Toggle sort order if same field
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      // Set new sort field with default order
      setSortBy(newSortBy);
      setSortOrder('desc');
    }
  };

  const handleCourseClick = (courseId) => {
    navigate(`/courses/${courseId}`);
  };

  const getCategoryDisplayName = (category) => {
    return category.charAt(0).toUpperCase() + category.slice(1);
  };

  const getTypeIcon = (type) => {
    return type === 'pdf' ? BookOpenIcon : PlayIcon;
  };

  const getTypeDisplayName = (type) => {
    return type.toUpperCase();
  };

  const getTypeColor = (type) => {
    return type === 'pdf' ? 'bg-blue-100 text-blue-800' : 'bg-green-100 text-green-800';
  };

  const formatPrice = (price) => {
    return `$${price.toFixed(2)}`;
  };

  if (loading) {
    return (
      <div className="container mx-auto px-6 py-8">
        <LoadingSpinner />
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto px-6 py-8">
        <div className="text-center">
          <p className="text-red-600 mb-4">{error}</p>
          <Button onClick={() => dispatch(fetchAllCourses())}>
            Try Again
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-6 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Browse Courses</h1>
        <p className="text-gray-600">
          Discover comprehensive mental health courses from verified professionals
        </p>
      </div>

      {/* Search and Filters */}
      <div className="mb-8">
        {/* Search Bar */}
        <div className="relative mb-6">
          <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search courses by title, description, or author..."
            value={searchTerm}
            onChange={handleSearchChange}
            className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
          />
        </div>

        {/* Category Tabs */}
        <div className="flex flex-wrap gap-2 mb-4">
          {categories.map((category) => (
            <button
              key={category.id}
              onClick={() => handleCategoryChange(category.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg border transition-colors ${
                activeCategory === category.id
                  ? 'bg-primary-500 text-white border-primary-500'
                  : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
              }`}
            >
              <category.icon className="w-4 h-4" />
              {category.name}
            </button>
          ))}
        </div>

        {/* Type Tabs */}
        <div className="flex flex-wrap gap-2 mb-4">
          {types.map((type) => (
            <button
              key={type.id}
              onClick={() => handleTypeChange(type.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg border transition-colors ${
                activeType === type.id
                  ? 'bg-primary-500 text-white border-primary-500'
                  : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
              }`}
            >
              <type.icon className="w-4 h-4" />
              {type.name}
            </button>
          ))}
        </div>

        {/* Sort Options */}
        <div className="flex flex-wrap gap-2 mb-6">
          <span className="text-sm text-gray-600 flex items-center">Sort by:</span>
          {sortOptions.map((option) => (
            <button
              key={option.id}
              onClick={() => handleSortChange(option.id)}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-sm transition-colors ${
                sortBy === option.id
                  ? 'bg-primary-500 text-white border-primary-500'
                  : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
              }`}
            >
              <span>{option.icon}</span>
              {option.name}
              {sortBy === option.id && (
                <span className="text-xs">
                  {sortOrder === 'asc' ? '↑' : '↓'}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Course Grid */}
      {allCourses.length === 0 ? (
        <div className="text-center py-12">
          <BookOpenIcon className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No courses found</h3>
          <p className="text-gray-600">
            {searchTerm || activeCategory !== 'all' 
              ? 'Try adjusting your search or filters'
              : 'No courses are available at the moment'
            }
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {allCourses.map((course) => (
            <Card key={course.id} className="hover:shadow-lg transition-shadow cursor-pointer">
              <div onClick={() => handleCourseClick(course.id)}>
                {/* Course Thumbnail */}
                {course.thumbnail_url && (
                  <div className="mb-3">
                    <img
                      src={course.thumbnail_url}
                      alt={course.title}
                      className="w-full h-40 object-contain rounded-lg bg-gray-100"
                    />
                  </div>
                )}

                {/* Course Header */}
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <div className={`px-2 py-1 rounded text-xs font-medium ${getTypeColor(course.type)}`}>
                      {getTypeDisplayName(course.type)}
                    </div>
                    <div className="px-2 py-1 rounded text-xs font-medium bg-purple-100 text-purple-800">
                      {getCategoryDisplayName(course.category)}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 text-green-600">
                    <span className="text-sm font-medium">🔥 {course.sold_count || 0} sold</span>
                  </div>
                </div>

                {/* Course Title */}
                <h3 className="text-lg font-semibold text-gray-900 mb-2 line-clamp-2">
                  {course.title}
                </h3>

                {/* Course Description */}
                <p className="text-gray-600 text-sm mb-4 line-clamp-3">
                  {course.description}
                </p>

                {/* Course Meta */}
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2 text-sm text-gray-500">
                    <UserIcon className="w-4 h-4" />
                    <span>{course.authorName}</span>
                  </div>
                  <div className="text-lg font-bold text-primary-600">
                    {formatPrice(course.price)}
                  </div>
                </div>

                {/* Course Actions */}
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/courses/${course.id}`);
                    }}
                  >
                    <EyeIcon className="w-4 h-4 mr-1" />
                    View Details
                  </Button>
                  <Button
                    size="sm"
                    className="flex-1"
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/courses/${course.id}`);
                    }}
                  >
                    Purchase
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Results Count */}
      {allCourses.length > 0 && (
        <div className="mt-8 text-center text-sm text-gray-500">
          Showing {allCourses.length} course{allCourses.length !== 1 ? 's' : ''}
          {searchTerm && ` for "${searchTerm}"`}
          {activeCategory !== 'all' && ` in ${categories.find(c => c.id === activeCategory)?.name}`}
          {activeType !== 'all' && ` of type ${types.find(t => t.id === activeType)?.name}`}
        </div>
      )}
    </div>
  );
};

export default CourseListPage; 