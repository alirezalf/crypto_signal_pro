interface ApiErrorResponse {
    error?: string;
    message?: string;
}

export const requestLocalApi = async <T>(
    path: string,
    options: RequestInit = {}
): Promise<T> => {
    const headers = new Headers(options.headers);
    if (options.body && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
    }
    const token = sessionStorage.getItem('auth_token');
    if (token) headers.set('Authorization', `Bearer ${token}`);

    const response = await fetch(path, { ...options, headers });
    let body: T & ApiErrorResponse;
    try {
        body = await response.json() as T & ApiErrorResponse;
    } catch {
        if (!response.ok) {
            throw new Error(`Local server request failed (${response.status})`);
        }
        throw new Error(`Local server returned an invalid response (${response.status})`);
    }
    if (!response.ok) {
        throw new Error(body.error || body.message || `Local server request failed (${response.status})`);
    }
    return body;
};
