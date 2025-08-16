import axios from 'axios';

const API_URL = 'http://localhost:5000/api';

const getAuthHeaders = () => ({
    headers: {
        'Authorization': `Bearer ${localStorage.getItem('token')}`
    }
});

export const fetchContacts = async ({ page = 1, limit = 10, search = '', tags = [] }) => {
    const params = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString()
    });

    if (search) params.append('search', search);
    if (tags.length) params.append('tags', tags.join(','));

    const response = await axios.get(`${API_URL}/contacts?${params}`, getAuthHeaders());
    return response.data;
};

export const getContact = async (id) => {
    const response = await axios.get(`${API_URL}/contacts/${id}`, getAuthHeaders());
    return response.data;
};

export const createContact = async (contactData) => {
    const response = await axios.post(`${API_URL}/contacts`, contactData, getAuthHeaders());
    return response.data;
};

export const updateContact = async ({ id, ...contactData }) => {
    const response = await axios.put(`${API_URL}/contacts/${id}`, contactData, getAuthHeaders());
    return response.data;
};

export const deleteContact = async (id) => {
    const response = await axios.delete(`${API_URL}/contacts/${id}`, getAuthHeaders());
    return response.data;
};

export const bulkDeleteContacts = async (ids) => {
    const response = await axios.post(`${API_URL}/contacts/bulk-delete`, { ids }, getAuthHeaders());
    return response.data;
};

export const importContacts = async (file) => {
    const formData = new FormData();
    formData.append('file', file);

    const response = await axios.post(
        `${API_URL}/contacts/bulk-import`,
        formData,
        {
            ...getAuthHeaders(),
            headers: {
                ...getAuthHeaders().headers,
                'Content-Type': 'multipart/form-data'
            }
        }
    );
    return response.data;
};
