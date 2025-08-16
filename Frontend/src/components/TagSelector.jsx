import { useState, useEffect, useRef } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { ChevronDownIcon, XMarkIcon, PlusIcon } from '@heroicons/react/24/outline';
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

const TagSelector = ({ selectedTags = [], onChange, placeholder = "Select tags..." }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [newTagName, setNewTagName] = useState('');
  const [newTagColor, setNewTagColor] = useState('#6B7280');
  const dropdownRef = useRef(null);
  const { toast } = useToast();

  // Fetch tags
  const { data: allTags = [], refetch } = useQuery({
    queryKey: ['tags'],
    queryFn: fetchTags
  });

  // Create tag mutation
  const createTagMutation = useMutation({
    mutationFn: createTag,
    onSuccess: (newTag) => {
      refetch();
      onChange([...selectedTags, newTag._id]);
      setNewTagName('');
      setNewTagColor('#6B7280');
      setIsCreating(false);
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

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
        setIsCreating(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Filter tags based on search term
  const filteredTags = allTags.filter(tag => 
    tag.name.toLowerCase().includes(searchTerm.toLowerCase()) &&
    !selectedTags.includes(tag._id)
  );

  const handleTagSelect = (tagId) => {
    onChange([...selectedTags, tagId]);
    setSearchTerm('');
  };

  const handleTagRemove = (tagId) => {
    onChange(selectedTags.filter(id => id !== tagId));
  };

  const handleCreateTag = () => {
    if (!newTagName.trim()) return;
    createTagMutation.mutate({
      name: newTagName.trim(),
      color: newTagColor
    });
  };

  const selectedTagObjects = allTags.filter(tag => selectedTags.includes(tag._id));

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Selected Tags Display */}
      <div className="min-h-[40px] p-2 border border-gray-300 rounded-md bg-white focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-blue-500">
        <div className="flex flex-wrap gap-2">
          {selectedTagObjects.map((tag) => (
            <span
              key={tag._id}
              className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium"
              style={{ 
                backgroundColor: `${tag.color}20`,
                color: tag.color,
                border: `1px solid ${tag.color}40`
              }}
            >
              <div
                className="w-2 h-2 rounded-full mr-1"
                style={{ backgroundColor: tag.color }}
              ></div>
              {tag.name}
              <button
                type="button"
                onClick={() => handleTagRemove(tag._id)}
                className="ml-1 hover:bg-black hover:bg-opacity-10 rounded-full p-0.5"
              >
                <XMarkIcon className="h-3 w-3" />
              </button>
            </span>
          ))}
          
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onFocus={() => setIsOpen(true)}
            placeholder={selectedTagObjects.length === 0 ? placeholder : "Add more tags..."}
            className="flex-1 min-w-0 outline-none text-sm"
          />
        </div>
      </div>

      {/* Dropdown Arrow */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
      >
        <ChevronDownIcon className={`h-4 w-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-60 overflow-auto">
          {/* Create New Tag Section */}
          {searchTerm && !filteredTags.some(tag => tag.name.toLowerCase() === searchTerm.toLowerCase()) && (
            <div className="p-2 border-b border-gray-200">
              <div className="flex items-center space-x-2">
                <div className="flex items-center space-x-2 flex-1">
                  <input
                    type="color"
                    value={newTagColor}
                    onChange={(e) => setNewTagColor(e.target.value)}
                    className="w-6 h-6 rounded border border-gray-300 cursor-pointer"
                  />
                  <input
                    type="text"
                    value={newTagName}
                    onChange={(e) => setNewTagName(e.target.value)}
                    placeholder={`Create "${searchTerm}"`}
                    className="flex-1 px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                    onKeyPress={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleCreateTag();
                      }
                    }}
                  />
                </div>
                <button
                  type="button"
                  onClick={handleCreateTag}
                  disabled={!newTagName.trim() || createTagMutation.isLoading}
                  className="p-1 text-blue-600 hover:bg-blue-50 rounded disabled:opacity-50"
                >
                  <PlusIcon className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {/* Existing Tags */}
          {filteredTags.length > 0 && (
            <div className="py-1">
              {filteredTags.map((tag) => (
                <button
                  key={tag._id}
                  type="button"
                  onClick={() => handleTagSelect(tag._id)}
                  className="w-full px-3 py-2 text-left hover:bg-gray-50 flex items-center space-x-2"
                >
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: tag.color }}
                  ></div>
                  <span className="text-sm">{tag.name}</span>
                  <span className="text-xs text-gray-500 ml-auto">
                    {tag.usageCount} contact{tag.usageCount !== 1 ? 's' : ''}
                  </span>
                </button>
              ))}
            </div>
          )}

          {/* No Results */}
          {searchTerm && filteredTags.length === 0 && !isCreating && (
            <div className="px-3 py-2 text-sm text-gray-500">
              No tags found. Type to create a new one.
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default TagSelector;
