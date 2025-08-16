import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { UserGroupIcon, ClockIcon, TagIcon } from '@heroicons/react/24/outline';
import { Link } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from 'recharts';

// Helper function to format date
const formatDate = (dateString) => {
  const date = new Date(dateString);
  const now = new Date();
  const diffTime = Math.abs(now - date);
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  
  if (diffDays === 1) return 'Today';
  if (diffDays === 2) return 'Yesterday';
  if (diffDays <= 7) return `${diffDays - 1} days ago`;
  if (diffDays <= 30) return `${Math.floor(diffDays / 7)} weeks ago`;
  if (diffDays <= 365) return `${Math.floor(diffDays / 30)} months ago`;
  return date.toLocaleDateString();
};

// Summary Card Component
const SummaryCard = ({ title, value, icon: Icon, trend }) => (
  <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100">
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm text-gray-500 font-medium">{title}</p>
        <p className="text-2xl font-semibold mt-2">{value}</p>
        {trend && (
          <p className={`text-sm mt-2 ${trend > 0 ? 'text-green-600' : 'text-red-600'}`}>
            {trend > 0 ? '↑' : '↓'} {Math.abs(trend)}% from last week
          </p>
        )}
      </div>
      <div className="bg-blue-50 p-3 rounded-full">
        <Icon className="h-6 w-6 text-blue-600" />
      </div>
    </div>
  </div>
);

// API functions
const fetchDashboardStats = async () => {
  const token = localStorage.getItem('token');
  console.log('Fetching dashboard stats with token:', token ? 'Present' : 'Missing');
  const response = await fetch('http://localhost:3000/api/dashboard/stats', {
    headers: {
      'Authorization': `Bearer ${token}`
    }
  });
  console.log('Dashboard stats response status:', response.status);
  if (!response.ok) {
    const errorText = await response.text();
    console.error('Dashboard stats error:', errorText);
    throw new Error('Failed to fetch dashboard stats');
  }
  const data = await response.json();
  console.log('Dashboard stats data:', data);
  return data;
};

const fetchRecentContacts = async () => {
  const token = localStorage.getItem('token');
  console.log('Fetching recent contacts with token:', token ? 'Present' : 'Missing');
  const response = await fetch('http://localhost:3000/api/dashboard/recent-contacts?limit=5', {
    headers: {
      'Authorization': `Bearer ${token}`
    }
  });
  console.log('Recent contacts response status:', response.status);
  if (!response.ok) {
    const errorText = await response.text();
    console.error('Recent contacts error:', errorText);
    throw new Error('Failed to fetch recent contacts');
  }
  const data = await response.json();
  console.log('Recent contacts data:', data);
  return data.contacts || [];
};

const fetchRecentActivities = async () => {
  const token = localStorage.getItem('token');
  console.log('Fetching recent activities with token:', token ? 'Present' : 'Missing');
  const response = await fetch('http://localhost:3000/api/dashboard/recent-activities?limit=5', {
    headers: {
      'Authorization': `Bearer ${token}`
    }
  });
  console.log('Recent activities response status:', response.status);
  if (!response.ok) {
    const errorText = await response.text();
    console.error('Recent activities error:', errorText);
    throw new Error('Failed to fetch recent activities');
  }
  const data = await response.json();
  console.log('Recent activities data:', data);
  return data.activities || [];
};

const fetchContactsByCompany = async () => {
  const token = localStorage.getItem('token');
  console.log('Fetching contacts by company with token:', token ? 'Present' : 'Missing');
  const response = await fetch('http://localhost:3000/api/dashboard/contacts-by-company', {
    headers: {
      'Authorization': `Bearer ${token}`
    }
  });
  console.log('Contacts by company response status:', response.status);
  if (!response.ok) {
    const errorText = await response.text();
    console.error('Contacts by company error:', errorText);
    throw new Error('Failed to fetch contacts by company');
  }
  const data = await response.json();
  console.log('Contacts by company data:', data);
  return data.contactsByCompany || [];
};

const fetchActivitiesTimeline = async () => {
  const token = localStorage.getItem('token');
  console.log('Fetching activities timeline with token:', token ? 'Present' : 'Missing');
  const response = await fetch('http://localhost:3000/api/dashboard/activities-timeline', {
    headers: {
      'Authorization': `Bearer ${token}`
    }
  });
  console.log('Activities timeline response status:', response.status);
  if (!response.ok) {
    const errorText = await response.text();
    console.error('Activities timeline error:', errorText);
    throw new Error('Failed to fetch activities timeline');
  }
  const data = await response.json();
  console.log('Activities timeline data:', data);
  return data.activitiesTimeline || [];
};

const fetchTagDistribution = async () => {
  const token = localStorage.getItem('token');
  console.log('Fetching tag distribution with token:', token ? 'Present' : 'Missing');
  const response = await fetch('http://localhost:3000/api/dashboard/tag-distribution', {
    headers: {
      'Authorization': `Bearer ${token}`
    }
  });
  console.log('Tag distribution response status:', response.status);
  if (!response.ok) {
    const errorText = await response.text();
    console.error('Tag distribution error:', errorText);
    throw new Error('Failed to fetch tag distribution');
  }
  const data = await response.json();
  console.log('Tag distribution data:', data);
  return data.tagDistribution || [];
};

// Chart colors
const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8', '#82CA9D'];

const DashboardScreen = () => {
  // Fetch dashboard stats
  const { data: stats = {
    totalContacts: 0,
    newContactsThisWeek: 0,
    totalActivities: 0,
    totalTags: 0
  }, isLoading: statsLoading } = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: fetchDashboardStats,
    refetchInterval: 30000, // Refetch every 30 seconds
  });

  // Fetch recent contacts
  const { data: recentContacts = [], isLoading: contactsLoading } = useQuery({
    queryKey: ['recent-contacts'],
    queryFn: fetchRecentContacts,
    refetchInterval: 30000, // Refetch every 30 seconds
  });

  // Fetch recent activities
  const { data: recentActivities = [], isLoading: activitiesLoading } = useQuery({
    queryKey: ['recent-activities'],
    queryFn: fetchRecentActivities,
    refetchInterval: 30000, // Refetch every 30 seconds
  });

  // Fetch chart data
  const { data: contactsByCompany = [], isLoading: companyChartLoading, error: companyChartError } = useQuery({
    queryKey: ['contacts-by-company'],
    queryFn: fetchContactsByCompany,
    refetchInterval: 30000,
  });

  const { data: activitiesTimeline = [], isLoading: timelineLoading, error: timelineError } = useQuery({
    queryKey: ['activities-timeline'],
    queryFn: fetchActivitiesTimeline,
    refetchInterval: 30000,
  });

  const { data: tagDistribution = [], isLoading: tagChartLoading, error: tagChartError } = useQuery({
    queryKey: ['tag-distribution'],
    queryFn: fetchTagDistribution,
    refetchInterval: 30000,
  });

  const isLoading = statsLoading || contactsLoading || activitiesLoading || 
                   companyChartLoading || timelineLoading || tagChartLoading;

  // Check for errors
  const hasErrors = companyChartError || timelineError || tagChartError;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Dashboard</h1>
        <p className="mt-1 text-sm text-gray-600">
          Overview of your CRM activities and statistics
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <SummaryCard
          title="Total Contacts"
          value={stats.totalContacts}
          icon={UserGroupIcon}
        />
        <SummaryCard
          title="New Contacts"
          value={stats.newContactsThisWeek}
          icon={UserGroupIcon}
          trend={12}
        />
        <SummaryCard
          title="Activities"
          value={stats.totalActivities}
          icon={ClockIcon}
        />
        <SummaryCard
          title="Active Tags"
          value={stats.totalTags}
          icon={TagIcon}
        />
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Contacts by Company - Horizontal Bar Chart */}
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100">
          <h2 className="text-lg font-medium text-gray-900 mb-4">Contacts by Company</h2>
          <div className="h-64">
            {companyChartLoading ? (
              <div className="flex items-center justify-center h-full text-gray-500">
                Loading chart...
              </div>
            ) : companyChartError ? (
              <div className="flex items-center justify-center h-full text-red-500">
                Error loading chart: {companyChartError.message}
              </div>
            ) : contactsByCompany.length === 0 ? (
              <div className="flex items-center justify-center h-full text-gray-500">
                No company data available
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={contactsByCompany}
                  layout="horizontal"
                  margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" />
                  <YAxis dataKey="company" type="category" width={80} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#3B82F6" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Activities Timeline - Line Chart */}
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100">
          <h2 className="text-lg font-medium text-gray-900 mb-4">Activities Timeline (Last 30 Days)</h2>
          <div className="h-64">
            {timelineLoading ? (
              <div className="flex items-center justify-center h-full text-gray-500">
                Loading chart...
              </div>
            ) : timelineError ? (
              <div className="flex items-center justify-center h-full text-red-500">
                Error loading chart: {timelineError.message}
              </div>
            ) : activitiesTimeline.length === 0 ? (
              <div className="flex items-center justify-center h-full text-gray-500">
                No activity data available
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={activitiesTimeline}
                  margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Line type="monotone" dataKey="totalCount" stroke="#3B82F6" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Tag Distribution - Pie Chart */}
      <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100">
        <h2 className="text-lg font-medium text-gray-900 mb-4">Tag Distribution</h2>
        <div className="h-64">
          {tagChartLoading ? (
            <div className="flex items-center justify-center h-full text-gray-500">
              Loading chart...
            </div>
          ) : tagChartError ? (
            <div className="flex items-center justify-center h-full text-red-500">
              Error loading chart: {tagChartError.message}
            </div>
          ) : tagDistribution.length === 0 ? (
            <div className="flex items-center justify-center h-full text-gray-500">
              No tag data available
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={tagDistribution}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="count"
                >
                  {tagDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Recent Activities */}
      <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100">
        <h2 className="text-lg font-medium text-gray-900">Recent Activities</h2>
        <div className="mt-4 space-y-4">
          {activitiesLoading ? (
            <div className="text-center py-8">
              <div className="text-gray-500">Loading activities...</div>
            </div>
          ) : recentActivities.length === 0 ? (
            <div className="text-center py-8">
              <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-3">
                <ClockIcon className="h-6 w-6 text-gray-400" />
              </div>
              <p className="text-gray-500">No recent activities</p>
            </div>
          ) : (
            recentActivities.map((activity) => (
              <div key={activity._id} className="border-l-2 border-blue-500 pl-4">
                <p className="text-sm text-gray-600">
                  {activity.action === 'contact_created' && 'Contact Created'}
                  {activity.action === 'contact_updated' && 'Contact Updated'}
                  {activity.action === 'contact_deleted' && 'Contact Deleted'}
                  {activity.action === 'tag_created' && 'Tag Created'}
                  {activity.action === 'tag_updated' && 'Tag Updated'}
                  {activity.action === 'tag_deleted' && 'Tag Deleted'}
                  {activity.action === 'user_login' && 'User Login'}
                </p>
                <p className="text-sm font-medium">{activity.entityName}</p>
                <p className="text-xs text-gray-500 mt-1">
                  {formatDate(activity.timestamp)}
                </p>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Recent Contacts */}
      <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-medium text-gray-900">Recent Contacts</h2>
          <Link to="/contacts" className="text-sm text-blue-600 hover:text-blue-700">View all</Link>
        </div>
        <div className="overflow-x-auto">
          {contactsLoading ? (
            <div className="flex items-center justify-center py-8">
              <div className="text-gray-500">Loading contacts...</div>
            </div>
          ) : recentContacts.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                <UserGroupIcon className="h-8 w-8 text-gray-400" />
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">No contacts yet</h3>
              <p className="text-gray-500 mb-4">Get started by adding your first contact</p>
              <Link 
                to="/contacts" 
                className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 shadow-lg hover:shadow-xl transition-all duration-200"
              >
                Add Contact
              </Link>
            </div>
          ) : (
            <table className="min-w-full divide-y divide-gray-200">
              <thead>
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Name
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Company
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Added
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {recentContacts.map((contact) => (
                  <tr key={contact._id}>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="h-8 w-8 rounded-full bg-blue-500 flex items-center justify-center text-white font-medium">
                          {contact.name ? contact.name.charAt(0).toUpperCase() : '?'}
                        </div>
                        <div className="ml-4">
                          <div className="text-sm font-medium text-gray-900">{contact.name}</div>
                          <div className="text-sm text-gray-500">{contact.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {contact.company || '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {formatDate(contact.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};

export default DashboardScreen;
