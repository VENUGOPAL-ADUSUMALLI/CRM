import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import debounce from 'lodash/debounce';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '../components/ui/table';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import {
    fetchContacts,
    deleteContact,
    bulkDeleteContacts,
    importContacts
} from '../lib/contacts';
import { useToast } from '../hooks/useToast';

const ContactsPage = () => {
    const [page, setPage] = useState(1);
    const [search, setSearch] = useState('');
    const [selectedIds, setSelectedIds] = useState([]);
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

    // Delete mutation
    const deleteMutation = useMutation({
        mutationFn: deleteContact,
        onSuccess: () => {
            queryClient.invalidateQueries(['contacts']);
            toast({
                title: 'Success',
                description: 'Contact deleted successfully',
            });
        },
    });

    // Bulk delete mutation
    const bulkDeleteMutation = useMutation({
        mutationFn: bulkDeleteContacts,
        onSuccess: () => {
            queryClient.invalidateQueries(['contacts']);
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

    // Handle bulk delete
    const handleBulkDelete = () => {
        if (selectedIds.length === 0) return;
        
        if (window.confirm(`Delete ${selectedIds.length} selected contacts?`)) {
            bulkDeleteMutation.mutate(selectedIds);
        }
    };

    if (error) {
        return <div className="p-4 text-red-500">Error loading contacts</div>;
    }

    return (
        <div className="p-8">
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-2xl font-bold">Contacts</h1>
                <div className="flex gap-4">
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
                        >
                            Delete Selected ({selectedIds.length})
                        </Button>
                    )}
                </div>
            </div>

            <div className="border rounded-lg">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead className="w-12">
                                <input
                                    type="checkbox"
                                    onChange={(e) => {
                                        const ids = e.target.checked
                                            ? (data?.contacts || []).map((c) => c._id)
                                            : [];
                                        setSelectedIds(ids);
                                    }}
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
                        {isLoading ? (
                            <TableRow>
                                <TableCell colSpan={6} className="text-center py-8">
                                    Loading...
                                </TableCell>
                            </TableRow>
                        ) : data?.contacts.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={6} className="text-center py-8">
                                    No contacts found
                                </TableCell>
                            </TableRow>
                        ) : (
                            data?.contacts.map((contact) => (
                                <TableRow key={contact._id}>
                                    <TableCell>
                                        <input
                                            type="checkbox"
                                            checked={selectedIds.includes(contact._id)}
                                            onChange={(e) => {
                                                setSelectedIds(
                                                    e.target.checked
                                                        ? [...selectedIds, contact._id]
                                                        : selectedIds.filter(
                                                              (id) => id !== contact._id
                                                          )
                                                );
                                            }}
                                        />
                                    </TableCell>
                                    <TableCell>{contact.name}</TableCell>
                                    <TableCell>{contact.email}</TableCell>
                                    <TableCell>{contact.company}</TableCell>
                                    <TableCell>
                                        <div className="flex gap-1">
                                            {contact.tags.map((tag) => (
                                                <span
                                                    key={tag}
                                                    className="px-2 py-1 text-xs bg-gray-100 rounded"
                                                >
                                                    {tag}
                                                </span>
                                            ))}
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() =>
                                                deleteMutation.mutate(contact._id)
                                            }
                                        >
                                            Delete
                                        </Button>
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>

            {data?.pagination && (
                <div className="flex justify-between items-center mt-4">
                    <div>
                        Showing {((page - 1) * data.pagination.limit) + 1} to{' '}
                        {Math.min(page * data.pagination.limit, data.pagination.total)}{' '}
                        of {data.pagination.total} contacts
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
        </div>
    );
};

export default ContactsPage;
