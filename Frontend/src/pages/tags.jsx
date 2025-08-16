import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { PlusIcon, PencilIcon, TrashIcon } from '@heroicons/react/24/outline';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import Modal from '../components/ui/modal';
import { useToast } from '../hooks/useToast';

const API_URL = 'http://localhost:3000/api';

// Fetch tags
const fetchTags = async () => {
  const token = localStorage.getItem('token');
  const response = await fetch(`${API_URL}/tags`, {
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
  });
  if (!response.ok) throw new Error('Failed to fetch tags');
  return response.json();
};

// Create tag
const createTag = async (tagData) => {
  const token = localStorage.getItem('token');
  const response = await fetch(`${API_URL}/tags`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(tagData)
  });
  if (!response.ok) throw new Error('Failed to create tag');
  return response.json();
};

// Update tag
const updateTag = async ({ id, ...tagData }) => {
  const token = localStorage.getItem('token');
  const response = await fetch(`${API_URL}/tags/${id}`, {
    method: 'PUT',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(tagData)
  });
  if (!response.ok) throw new Error('Failed to update tag');
  return response.json();
};

// Delete tag
const deleteTag = async (id) => {
  const token = localStorage.getItem('token');
  const response = await fetch(`${API_URL}/tags/${id}`, {
    method: 'DELETE',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
  });
  if (!response.ok) throw new Error('Failed to delete tag');
  return response.json();
};

const TagForm = ({ tag = null, onSubmit, onCancel, isLoading }) => {
  const [formData, setFormData] = useState({
    name: tag?.name || '',
    color: tag?.color || '#6B7280'
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.name.trim()) return;
    onSubmit(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Tag Name
        </label>
        <Input
          type="text"
          value={formData.name}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          placeholder="Enter tag name"
          required
        />
      </div>
      
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Color
        </label>
        <div className="flex items-center space-x-3">
          <input
            type="color"
            value={formData.color}
            onChange={(e) => setFormData({ ...formData, color: e.target.value })}
            className="w-12 h-10 rounded border border-gray-300 cursor-pointer"
          />
          <Input
            type="text"
            value={formData.color}
            onChange={(e) => setFormData({ ...formData, color: e.target.value })}
            placeholder="#6B7280"
            className="flex-1"
          />
        </div>
      </div>

      <div className="flex justify-end space-x-3 pt-4">
        <Button type="button" variant="outline" onClick={onCancel} disabled={isLoading}>
          Cancel
        </Button>
        <Button type="submit" disabled={isLoading} className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white shadow-lg hover:shadow-xl transition-all duration-200">
          {isLoading ? 'Saving...' : (tag ? 'Update Tag' : 'Create Tag')}
        </Button>
      </div>
    </form>
  );
};

const TagsPage = () => {
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingTag, setEditingTag] = useState(null);
  const [deletingTag, setDeletingTag] = useState(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Queries
  const { data: tags = [], isLoading, error } = useQuery({
    queryKey: ['tags'],
    queryFn: fetchTags
  });

  // Mutations
  const createMutation = useMutation({
    mutationFn: createTag,
    onSuccess: () => {
      queryClient.invalidateQueries(['tags']);
      setIsAddModalOpen(false);
      toast({
        title: 'Success',
        description: 'Tag created successfully',
        type: 'success'
      });
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: error.message,
        type: 'error'
      });
    }
  });

  const updateMutation = useMutation({
    mutationFn: updateTag,
    onSuccess: () => {
      queryClient.invalidateQueries(['tags']);
      setEditingTag(null);
      toast({
        title: 'Success',
        description: 'Tag updated successfully',
        type: 'success'
      });
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: error.message,
        type: 'error'
      });
    }
  });

  const deleteMutation = useMutation({
    mutationFn: deleteTag,
    onSuccess: () => {
      queryClient.invalidateQueries(['tags']);
      setDeletingTag(null);
      toast({
        title: 'Success',
        description: 'Tag deleted successfully',
        type: 'success'
      });
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: error.message,
        type: 'error'
      });
    }
  });

  const handleCreateTag = (tagData) => {
    createMutation.mutate(tagData);
  };

  const handleUpdateTag = (tagData) => {
    updateMutation.mutate({ id: editingTag._id, ...tagData });
  };

  const handleDeleteTag = () => {
    deleteMutation.mutate(deletingTag._id);
  };

  if (error) {
    return (
      <div className="text-center py-8">
        <p className="text-red-600">Error loading tags: {error.message}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Tags</h1>
          <p className="text-gray-600">Manage your contact tags and categories</p>
        </div>
        <Button
          onClick={() => setIsAddModalOpen(true)}
          className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white shadow-lg hover:shadow-xl transition-all duration-200"
        >
          <PlusIcon className="h-5 w-5 mr-2" />
          Add Tag
        </Button>
      </div>

      {/* Tags Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="bg-white p-4 rounded-lg border border-gray-200 animate-pulse">
              <div className="flex items-center space-x-3">
                <div className="w-4 h-4 bg-gray-200 rounded"></div>
                <div className="flex-1">
                  <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                  <div className="h-3 bg-gray-200 rounded w-1/2 mt-2"></div>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : tags.length === 0 ? (
        <div className="text-center py-12">
          <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <PlusIcon className="h-8 w-8 text-gray-400" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">No tags yet</h3>
          <p className="text-gray-500 mb-4">Create your first tag to start organizing contacts</p>
          <Button
            onClick={() => setIsAddModalOpen(true)}
            className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white shadow-lg hover:shadow-xl transition-all duration-200"
          >
            <PlusIcon className="h-5 w-5 mr-2" />
            Create First Tag
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {tags.map((tag) => (
            <div key={tag._id} className="bg-white p-4 rounded-lg border border-gray-200 hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3 flex-1">
                  <div
                    className="w-4 h-4 rounded-full"
                    style={{ backgroundColor: tag.color }}
                  ></div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-medium text-gray-900 truncate">{tag.name}</h3>
                    <p className="text-sm text-gray-500">
                      {tag.usageCount} contact{tag.usageCount !== 1 ? 's' : ''}
                    </p>
                  </div>
                </div>
                <div className="flex items-center space-x-1">
                  <button
                    onClick={() => setEditingTag(tag)}
                    className="p-1 text-gray-400 hover:text-blue-600 transition-colors"
                    title="Edit tag"
                  >
                    <PencilIcon className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => setDeletingTag(tag)}
                    className="p-1 text-gray-400 hover:text-red-600 transition-colors"
                    title="Delete tag"
                    disabled={tag.usageCount > 0}
                  >
                    <TrashIcon className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Tag Modal */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Create New Tag"
      >
        <TagForm
          onSubmit={handleCreateTag}
          onCancel={() => setIsAddModalOpen(false)}
          isLoading={createMutation.isLoading}
        />
      </Modal>

      {/* Edit Tag Modal */}
      <Modal
        isOpen={!!editingTag}
        onClose={() => setEditingTag(null)}
        title="Edit Tag"
      >
        <TagForm
          tag={editingTag}
          onSubmit={handleUpdateTag}
          onCancel={() => setEditingTag(null)}
          isLoading={updateMutation.isLoading}
        />
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={!!deletingTag}
        onClose={() => setDeletingTag(null)}
        title="Delete Tag"
      >
        <div className="space-y-4">
          <p className="text-gray-600">
            Are you sure you want to delete the tag "{deletingTag?.name}"?
          </p>
          {deletingTag?.usageCount > 0 && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
              <p className="text-yellow-800 text-sm">
                This tag is being used by {deletingTag.usageCount} contact(s) and cannot be deleted.
              </p>
            </div>
          )}
          <div className="flex justify-end space-x-3">
            <Button
              variant="outline"
              onClick={() => setDeletingTag(null)}
            >
              Cancel
            </Button>
            <Button
              onClick={handleDeleteTag}
              disabled={deletingTag?.usageCount > 0 || deleteMutation.isLoading}
              className="bg-gradient-to-r from-red-500 to-pink-500 hover:from-red-600 hover:to-pink-600 text-white shadow-lg hover:shadow-xl transition-all duration-200"
            >
              {deleteMutation.isLoading ? 'Deleting...' : 'Delete Tag'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default TagsPage;
