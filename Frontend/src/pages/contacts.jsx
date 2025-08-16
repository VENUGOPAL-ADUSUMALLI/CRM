import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import debounce from 'lodash/debounce';
import { Squares2X2Icon, Bars3Icon } from '@heroicons/react/24/outline';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '../components/ui/table';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import Modal from '../components/ui/modal';
import ContactForm from '../components/ContactForm';
import {
    fetchContacts,
    createContact,
    updateContact,
    deleteContact,
    bulkDeleteContacts,
    importContacts
} from '../lib/contacts';
import { useToast } from '../hooks/useToast';

const ContactsPage = () => {
    const [page, setPage] = useState(1);
    const [search, setSearch] = useState('');
    const [selectedIds, setSelectedIds] = useState([]);
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [editingContact, setEditingContact] = useState(null);
    const [viewMode, setViewMode] = useState('list'); // 'list' or 'grid'
    const queryClient = useQueryClient();
    const { toast } = useToast();

    // Debounced search
    const debouncedSearch = useMemo(
        () => debounce((value) => setSearch(value), 500),
        []
    );

    // Fetch contacts
    const { data, isLoading, error } = useQuery({
        queryKey: ['contacts', page, search],
        queryFn: () => fetchContacts({ page, search }),
        keepPreviousData: true
    });

    // Mutations
    const createMutation = useMutation({
        mutationFn: createContact,
        onSuccess: () => {
            queryClient.invalidateQueries(['contacts']);
            queryClient.invalidateQueries(['recent-contacts']);
            queryClient.invalidateQueries(['dashboard-stats']);
            queryClient.invalidateQueries(['recent-activities']);
            setIsAddModalOpen(false);
            toast({
                title: 'Success',
                description: 'Contact created successfully',
                type: 'success'
            });
        },
        onError: (error) => {
            toast({
                title: 'Error',
                description: error.response?.data?.message || 'Failed to create contact',
                type: 'error'
            });
        }
    });

    const updateMutation = useMutation({
        mutationFn: updateContact,
        onSuccess: () => {
            queryClient.invalidateQueries(['contacts']);
            queryClient.invalidateQueries(['recent-contacts']);
            queryClient.invalidateQueries(['dashboard-stats']);
            queryClient.invalidateQueries(['recent-activities']);
            setIsEditModalOpen(false);
            setEditingContact(null);
            toast({
                title: 'Success',
                description: 'Contact updated successfully',
                type: 'success'
            });
        },
        onError: (error) => {
            toast({
                title: 'Error',
                description: error.response?.data?.message || 'Failed to update contact',
                type: 'error'
            });
        }
    });

    const deleteMutation = useMutation({
        mutationFn: deleteContact,
        onSuccess: () => {
            queryClient.invalidateQueries(['contacts']);
            queryClient.invalidateQueries(['recent-contacts']);
            queryClient.invalidateQueries(['dashboard-stats']);
            queryClient.invalidateQueries(['recent-activities']);
            toast({
                title: 'Success',
                description: 'Contact deleted successfully',
                type: 'success'
            });
        },
        onError: (error) => {
            toast({
                title: 'Error',
                description: error.response?.data?.message || 'Failed to delete contact',
                type: 'error'
            });
        }
    });

    // Bulk delete mutation
    const bulkDeleteMutation = useMutation({
        mutationFn: bulkDeleteContacts,
        onSuccess: () => {
            queryClient.invalidateQueries(['contacts']);
            queryClient.invalidateQueries(['recent-contacts']);
            queryClient.invalidateQueries(['dashboard-stats']);
            queryClient.invalidateQueries(['recent-activities']);
            setSelectedIds([]);
            toast({
                title: 'Success',
                description: 'Contacts deleted successfully',
            });
        },
    });

    // Import mutation
    const importMutation = useMutation({
        mutationFn: importContacts,
        onSuccess: (data) => {
            queryClient.invalidateQueries(['contacts']);
            queryClient.invalidateQueries(['recent-contacts']);
            queryClient.invalidateQueries(['dashboard-stats']);
            queryClient.invalidateQueries(['recent-activities']);
            toast({
                title: 'Import Complete',
                description: `Successfully imported ${data.success} contacts`,
            });
        },
    });

    // Handle file upload
    const handleFileUpload = (event) => {
        const file = event.target.files[0];
        if (file) {
            importMutation.mutate(file);
        }
    };

    // Handle add contact
    const handleAddContact = (contactData) => {
        createMutation.mutate(contactData);
    };

    // Handle edit contact
    const handleEditContact = (contact) => {
        console.log('Opening edit modal for contact:', contact);
        setEditingContact(contact);
        setIsEditModalOpen(true);
    };

    // Handle update contact
    const handleUpdateContact = (updatedContact) => {
        console.log('Updating contact:', updatedContact);
        updateMutation.mutate(updatedContact);
    };

    // Handle close edit modal
    const handleCloseEditModal = () => {
        setIsEditModalOpen(false);
        setEditingContact(null);
    };

    // Handle bulk delete
    const handleBulkDelete = () => {
        if (selectedIds.length === 0) return;
        
        if (window.confirm(`Delete ${selectedIds.length} selected contacts?`)) {
            bulkDeleteMutation.mutate(selectedIds);
        }
    };

    // Handle select all
    const handleSelectAll = (checked) => {
        if (checked) {
            setSelectedIds(data?.contacts?.map(contact => contact._id) || []);
        } else {
            setSelectedIds([]);
        }
    };

    // Handle select contact
    const handleSelectContact = (contactId, checked) => {
        if (checked) {
            setSelectedIds(prev => [...prev, contactId]);
        } else {
            setSelectedIds(prev => prev.filter(id => id !== contactId));
        }
    };

    if (error) {
        return <div className="p-4 text-red-500">Error loading contacts</div>;
    }

    return (
        <div className="p-8">
            {/* Header */}
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-2xl font-bold">Contacts</h1>
                <div className="flex gap-4">
                    <Button
                        variant="default"
                        onClick={() => setIsAddModalOpen(true)}
                        className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white shadow-lg hover:shadow-xl transition-all duration-200"
                    >
                        Add Contact
                    </Button>
                    <Input
                        type="text"
                        placeholder="Search contacts..."
                        onChange={(e) => debouncedSearch(e.target.value)}
                        className="w-64"
                    />
                    <Input
                        type="file"
                        accept=".csv"
                        onChange={handleFileUpload}
                        className="hidden"
                        id="csv-upload"
                    />
                    <Button
                        variant="outline"
                        onClick={() => document.getElementById('csv-upload').click()}
                    >
                        Import CSV
                    </Button>
                    {selectedIds.length > 0 && (
                        <Button
                            variant="destructive"
                            onClick={handleBulkDelete}
                            className="bg-gradient-to-r from-red-500 to-pink-500 hover:from-red-600 hover:to-pink-600 text-white shadow-lg hover:shadow-xl transition-all duration-200"
                        >
                            Delete Selected ({selectedIds.length})
                        </Button>
                    )}
                </div>
            </div>

            {/* View Toggle */}
            <div className="flex justify-between items-center mb-4">
                <div className="flex items-center gap-2">
                    <span className="text-sm text-gray-600">View:</span>
                    <div className="flex border border-gray-300 rounded-lg">
                        <button
                            onClick={() => setViewMode('list')}
                            className={`px-3 py-1 text-sm font-medium rounded-l-lg transition-colors ${
                                viewMode === 'list'
                                    ? 'bg-blue-600 text-white'
                                    : 'bg-white text-gray-600 hover:bg-gray-50'
                            }`}
                        >
                            <Bars3Icon className="h-4 w-4" />
                        </button>
                        <button
                            onClick={() => setViewMode('grid')}
                            className={`px-3 py-1 text-sm font-medium rounded-r-lg transition-colors ${
                                viewMode === 'grid'
                                    ? 'bg-blue-600 text-white'
                                    : 'bg-white text-gray-600 hover:bg-gray-50'
                            }`}
                        >
                            <Squares2X2Icon className="h-4 w-4" />
                        </button>
                    </div>
                </div>
                {data?.pagination && (
                    <div className="text-sm text-gray-600">
                        Showing {((page - 1) * data.pagination.limit) + 1} to{' '}
                        {Math.min(page * data.pagination.limit, data.pagination.total)}{' '}
                        of {data.pagination.total} contacts
                    </div>
                )}
            </div>

            {/* Content */}
            {isLoading ? (
                <div className="flex items-center justify-center py-8">
                    <div className="text-gray-500">Loading contacts...</div>
                </div>
            ) : data?.contacts.length === 0 ? (
                <div className="text-center py-12">
                    <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                        <Bars3Icon className="h-8 w-8 text-gray-400" />
                    </div>
                    <h3 className="text-lg font-medium text-gray-900 mb-2">No contacts found</h3>
                    <p className="text-gray-500 mb-4">Get started by adding your first contact</p>
                    <Button
                        onClick={() => setIsAddModalOpen(true)}
                        className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white shadow-lg hover:shadow-xl transition-all duration-200"
                    >
                        Add Contact
                    </Button>
                </div>
            ) : viewMode === 'list' ? (
                // List View
                <div className="border rounded-lg">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="w-12">
                                    <input
                                        type="checkbox"
                                        onChange={(e) => handleSelectAll(e.target.checked)}
                                        checked={
                                            selectedIds.length > 0 &&
                                            selectedIds.length === (data?.contacts || []).length
                                        }
                                    />
                                </TableHead>
                                <TableHead>Name</TableHead>
                                <TableHead>Email</TableHead>
                                <TableHead>Company</TableHead>
                                <TableHead>Tags</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {data?.contacts.map((contact) => (
                                <TableRow key={contact._id}>
                                    <TableCell>
                                        <input
                                            type="checkbox"
                                            checked={selectedIds.includes(contact._id)}
                                            onChange={(e) => handleSelectContact(contact._id, e.target.checked)}
                                        />
                                    </TableCell>
                                    <TableCell>{contact.name}</TableCell>
                                    <TableCell>{contact.email}</TableCell>
                                    <TableCell>{contact.company}</TableCell>
                                    <TableCell>
                                        <div className="flex gap-1 flex-wrap">
                                            {contact.tags && contact.tags.length > 0 ? (
                                                contact.tags.map((tag) => (
                                                    <span
                                                        key={tag._id || tag}
                                                        className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium"
                                                        style={{ 
                                                            backgroundColor: `${tag.color || '#6B7280'}20`,
                                                            color: tag.color || '#6B7280',
                                                            border: `1px solid ${tag.color || '#6B7280'}40`
                                                        }}
                                                    >
                                                        <div
                                                            className="w-2 h-2 rounded-full mr-1"
                                                            style={{ backgroundColor: tag.color || '#6B7280' }}
                                                        ></div>
                                                        {tag.name || tag}
                                                    </span>
                                                ))
                                            ) : (
                                                <span className="text-gray-400 text-xs">No tags</span>
                                            )}
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <div className="flex gap-2 justify-end">
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => handleEditContact(contact)}
                                            >
                                                Edit
                                            </Button>
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => deleteMutation.mutate(contact._id)}
                                            >
                                                Delete
                                            </Button>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>
            ) : (
                // Grid View
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {data?.contacts.map((contact) => (
                        <Card key={contact._id} className="hover:shadow-lg transition-shadow">
                            <CardHeader className="pb-3">
                                <div className="flex items-start justify-between">
                                    <div className="flex items-center space-x-3">
                                        <div className="h-10 w-10 rounded-full bg-blue-500 flex items-center justify-center text-white font-semibold">
                                            {contact.name ? contact.name.charAt(0).toUpperCase() : '?'}
                                        </div>
                                        <div>
                                            <CardTitle className="text-lg">{contact.name}</CardTitle>
                                            <p className="text-sm text-gray-500">{contact.email}</p>
                                        </div>
                                    </div>
                                    <input
                                        type="checkbox"
                                        checked={selectedIds.includes(contact._id)}
                                        onChange={(e) => handleSelectContact(contact._id, e.target.checked)}
                                        className="mt-1"
                                    />
                                </div>
                            </CardHeader>
                            <CardContent className="pt-0">
                                <div className="space-y-3">
                                    {contact.company && (
                                        <div>
                                            <p className="text-sm font-medium text-gray-700">Company</p>
                                            <p className="text-sm text-gray-600">{contact.company}</p>
                                        </div>
                                    )}
                                    {contact.phone && (
                                        <div>
                                            <p className="text-sm font-medium text-gray-700">Phone</p>
                                            <p className="text-sm text-gray-600">{contact.phone}</p>
                                        </div>
                                    )}
                                    {contact.tags && contact.tags.length > 0 && (
                                        <div>
                                            <p className="text-sm font-medium text-gray-700 mb-2">Tags</p>
                                            <div className="flex gap-1 flex-wrap">
                                                {contact.tags.map((tag) => (
                                                    <span
                                                        key={tag._id || tag}
                                                        className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium"
                                                        style={{ 
                                                            backgroundColor: `${tag.color || '#6B7280'}20`,
                                                            color: tag.color || '#6B7280',
                                                            border: `1px solid ${tag.color || '#6B7280'}40`
                                                        }}
                                                    >
                                                        <div
                                                            className="w-2 h-2 rounded-full mr-1"
                                                            style={{ backgroundColor: tag.color || '#6B7280' }}
                                                        ></div>
                                                        {tag.name || tag}
                                                    </span>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                    <div className="flex gap-2 pt-2">
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            className="flex-1"
                                            onClick={() => handleEditContact(contact)}
                                        >
                                            Edit
                                        </Button>
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            className="flex-1"
                                            onClick={() => deleteMutation.mutate(contact._id)}
                                        >
                                            Delete
                                        </Button>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            )}

            {/* Pagination */}
            {data?.pagination && data.pagination.pages > 1 && (
                <div className="flex justify-between items-center mt-6">
                    <div className="text-sm text-gray-600">
                        Page {page} of {data.pagination.pages}
                    </div>
                    <div className="flex gap-2">
                        <Button
                            variant="outline"
                            disabled={page === 1}
                            onClick={() => setPage(page - 1)}
                        >
                            Previous
                        </Button>
                        <Button
                            variant="outline"
                            disabled={page === data.pagination.pages}
                            onClick={() => setPage(page + 1)}
                        >
                            Next
                        </Button>
                    </div>
                </div>
            )}

            {/* Add Contact Modal */}
            <Modal
                isOpen={isAddModalOpen}
                onClose={() => setIsAddModalOpen(false)}
                title="Add New Contact"
            >
                <ContactForm
                    onSubmit={handleAddContact}
                    onCancel={() => setIsAddModalOpen(false)}
                    isLoading={createMutation.isLoading}
                />
            </Modal>

            {/* Edit Contact Modal */}
            <Modal
                isOpen={isEditModalOpen}
                onClose={handleCloseEditModal}
                title={editingContact ? `Edit Contact: ${editingContact.name}` : 'Edit Contact'}
            >
                <ContactForm
                    contact={editingContact}
                    onSubmit={handleUpdateContact}
                    onCancel={handleCloseEditModal}
                    isLoading={updateMutation.isLoading}
                />
            </Modal>
        </div>
    );
};

export default ContactsPage;
