import { useState } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import { 
  ClockIcon, 
  UserIcon, 
  TagIcon, 
  TrashIcon, 
  PlusIcon,
  FunnelIcon,
  CalendarIcon
} from '@heroicons/react/24/outline';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';

const API_URL = 'http://localhost:3000/api';

// Fetch activities with pagination
const fetchActivities = async ({ pageParam = 0, queryKey }) => {
  const [, filters] = queryKey;
  const token = localStorage.getItem('token');
  
  console.log('Fetching activities with token:', token ? 'Present' : 'Missing');
  console.log('Page param:', pageParam);
  console.log('Filters:', filters);
  
  const params = new URLSearchParams({
    page: pageParam,
    limit: 20,
    ...filters
  });

  console.log('API URL:', `${API_URL}/activities?${params}`);

  const response = await fetch(`${API_URL}/activities?${params}`, {
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
  });
  
  console.log('Activities response status:', response.status);
  
  if (!response.ok) {
    const errorText = await response.text();
    console.error('Activities error:', errorText);
    throw new Error('Failed to fetch activities');
  }
  
  const data = await response.json();
  console.log('Activities data:', data);
  return data;
};

// Activity type configurations
const activityConfigs = {
  contact_created: {
    icon: PlusIcon,
    color: 'text-green-600',
    bgColor: 'bg-green-50',
    label: 'Contact Created'
  },
  contact_updated: {
    icon: UserIcon,
    color: 'text-blue-600',
    bgColor: 'bg-blue-50',
    label: 'Contact Updated'
  },
  contact_deleted: {
    icon: TrashIcon,
    color: 'text-red-600',
    bgColor: 'bg-red-50',
    label: 'Contact Deleted'
  },
  bulk_import: {
    icon: PlusIcon,
    color: 'text-purple-600',
    bgColor: 'bg-purple-50',
    label: 'Bulk Import'
  },
  bulk_delete: {
    icon: TrashIcon,
    color: 'text-red-600',
    bgColor: 'bg-red-50',
    label: 'Bulk Delete'
  },
  user_login: {
    icon: UserIcon,
    color: 'text-gray-600',
    bgColor: 'bg-gray-50',
    label: 'User Login'
  },
  tag_created: {
    icon: TagIcon,
    color: 'text-indigo-600',
    bgColor: 'bg-indigo-50',
    label: 'Tag Created'
  },
  tag_updated: {
    icon: TagIcon,
    color: 'text-indigo-600',
    bgColor: 'bg-indigo-50',
    label: 'Tag Updated'
  },
  tag_deleted: {
    icon: TrashIcon,
    color: 'text-red-600',
    bgColor: 'bg-red-50',
    label: 'Tag Deleted'
  }
};

// Format date for display
const formatDate = (dateString) => {
  const date = new Date(dateString);
  const now = new Date();
  const diffInHours = Math.floor((now - date) / (1000 * 60 * 60));
  const diffInDays = Math.floor(diffInHours / 24);

  if (diffInHours < 1) {
    return 'Just now';
  } else if (diffInHours < 24) {
    return `${diffInHours} hour${diffInHours !== 1 ? 's' : ''} ago`;
  } else if (diffInDays < 7) {
    return `${diffInDays} day${diffInDays !== 1 ? 's' : ''} ago`;
  } else {
    return date.toLocaleDateString();
  }
};

// Activity item component
const ActivityItem = ({ activity }) => {
  const config = activityConfigs[activity.action] || {
    icon: ClockIcon,
    color: 'text-gray-600',
    bgColor: 'bg-gray-50',
    label: 'Activity'
  };

  const IconComponent = config.icon;

  return (
    <div className="flex items-start space-x-3">
      <div className={`flex-shrink-0 w-8 h-8 rounded-full ${config.bgColor} flex items-center justify-center`}>
        <IconComponent className={`h-4 w-4 ${config.color}`} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center space-x-2">
          <span className="text-sm font-medium text-gray-900">{config.label}</span>
          {activity.entityName && (
            <span className="text-sm text-gray-600">• {activity.entityName}</span>
          )}
        </div>
        {activity.metadata && Object.keys(activity.metadata).length > 0 && (
          <div className="mt-1 text-sm text-gray-500">
            {activity.metadata.email && <span>Email: {activity.metadata.email}</span>}
            {activity.metadata.company && <span> • Company: {activity.metadata.company}</span>}
            {activity.metadata.tagsCount && <span> • Tags: {activity.metadata.tagsCount}</span>}
            {activity.metadata.color && <span> • Color: {activity.metadata.color}</span>}
          </div>
        )}
        <div className="mt-1 text-xs text-gray-400">
          {formatDate(activity.timestamp)}
        </div>
      </div>
    </div>
  );
};

const ActivitiesPage = () => {
  const [filters, setFilters] = useState({
    action: '',
    entityType: '',
    startDate: '',
    endDate: ''
  });

  // Infinite query for activities
  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
    error
  } = useInfiniteQuery({
    queryKey: ['activities', filters],
    queryFn: fetchActivities,
    getNextPageParam: (lastPage) => lastPage.pagination?.nextCursor,
    initialPageParam: 0
  });

  const activities = data?.pages.flatMap(page => page.activities) || [];

  console.log('All activities:', activities);
  console.log('Activities count:', activities.length);
  console.log('Activities with contact_updated action:', activities.filter(a => a.action === 'contact_updated'));

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const clearFilters = () => {
    setFilters({
      action: '',
      entityType: '',
      startDate: '',
      endDate: ''
    });
  };

  if (error) {
    return (
      <div className="text-center py-8">
        <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <ClockIcon className="h-8 w-8 text-red-600" />
        </div>
        <h3 className="text-lg font-medium text-gray-900 mb-2">Error Loading Activities</h3>
        <p className="text-red-600 mb-4">Failed to fetch activities: {error.message}</p>
        <p className="text-sm text-gray-500">Please check your connection and try again.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Activity Timeline</h1>
          <p className="text-gray-600">Track all your CRM activities and changes</p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-lg border border-gray-200">
        <div className="flex items-center space-x-2 mb-4">
          <FunnelIcon className="h-5 w-5 text-gray-400" />
          <h3 className="text-sm font-medium text-gray-900">Filters</h3>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Action Type
            </label>
            <select
              value={filters.action}
              onChange={(e) => handleFilterChange('action', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Actions</option>
              <option value="contact_created">Contact Created</option>
              <option value="contact_updated">Contact Updated</option>
              <option value="contact_deleted">Contact Deleted</option>
              <option value="bulk_import">Bulk Import</option>
              <option value="bulk_delete">Bulk Delete</option>
              <option value="tag_created">Tag Created</option>
              <option value="tag_updated">Tag Updated</option>
              <option value="tag_deleted">Tag Deleted</option>
              <option value="user_login">User Login</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Entity Type
            </label>
            <select
              value={filters.entityType}
              onChange={(e) => handleFilterChange('entityType', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Entities</option>
              <option value="contact">Contact</option>
              <option value="tag">Tag</option>
              <option value="user">User</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Start Date
            </label>
            <Input
              type="date"
              value={filters.startDate}
              onChange={(e) => handleFilterChange('startDate', e.target.value)}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              End Date
            </label>
            <Input
              type="date"
              value={filters.endDate}
              onChange={(e) => handleFilterChange('endDate', e.target.value)}
            />
          </div>
        </div>

        <div className="mt-4 flex justify-end">
          <Button
            onClick={clearFilters}
            variant="outline"
            className="mr-2"
          >
            Clear Filters
          </Button>
        </div>
      </div>

      {/* Activities Timeline */}
      <div className="bg-white rounded-lg border border-gray-200">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-lg font-medium text-gray-900">Recent Activities</h2>
        </div>

        <div className="p-6">
          {isLoading ? (
            <div className="space-y-4">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="flex items-start space-x-3 animate-pulse">
                  <div className="w-8 h-8 bg-gray-200 rounded-full"></div>
                  <div className="flex-1">
                    <div className="h-4 bg-gray-200 rounded w-1/3 mb-2"></div>
                    <div className="h-3 bg-gray-200 rounded w-1/4"></div>
                  </div>
                </div>
              ))}
            </div>
          ) : activities.length === 0 ? (
            <div className="text-center py-12">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <ClockIcon className="h-8 w-8 text-gray-400" />
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">No activities yet</h3>
              <p className="text-gray-500">
                Your activities will appear here as you use the CRM
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {activities.map((activity) => (
                <ActivityItem key={activity._id} activity={activity} />
              ))}
              
              {hasNextPage && (
                <div className="text-center pt-4">
                  <Button
                    onClick={() => fetchNextPage()}
                    disabled={isFetchingNextPage}
                    variant="outline"
                  >
                    {isFetchingNextPage ? 'Loading...' : 'Load More'}
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ActivitiesPage;
