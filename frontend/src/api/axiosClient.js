const API_BASE_URL =
    process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const getToken = () => localStorage.getItem('wbpsc_token');

const apiRequest = async (endpoint, options = {}) => {
    const token = getToken();
    const headers = {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.headers || {}),
    };

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...options,
        headers,
    });

    // Handle PDF binary download
    if (options.responseType === 'blob') {
        if (!response.ok) {
            throw new Error('Failed to download PDF');
        }
        return response.blob();
    }

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        const error = new Error(data.message || 'Something went wrong');
        error.status = response.status;
        throw error;
    }

    return data;
};

export const api = {
    get: (endpoint) => apiRequest(endpoint, { method: 'GET' }),
    post: (endpoint, body) =>
        apiRequest(endpoint, {
            method: 'POST',
            body: JSON.stringify(body),
        }),
    downloadPdf: async (endpoint, filename) => {
        const blob = await apiRequest(endpoint, {
            method: 'GET',
            responseType: 'blob',
        });
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', filename);
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(url);
    },
};