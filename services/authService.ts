import { requestLocalApi } from './localApiClient';

export interface User {
    username: string;
    role: 'admin' | 'user';
    token: string;
    userId: number;
}

interface AuthResponse {
    success: boolean;
    user: User;
}

const authRequest = async (path: string, body?: unknown): Promise<AuthResponse> =>
    requestLocalApi<AuthResponse>(path, {
        method: body === undefined ? 'GET' : 'POST',
        ...(body === undefined ? {} : { body: JSON.stringify(body) })
    });

const resultOrFailure = async (path: string, body: unknown) => {
    try {
        const response = await authRequest(path, body);
        return { success: true as const, user: response.user };
    } catch (error) {
        return {
            success: false as const,
            message: error instanceof Error ? error.message : 'Local authentication failed'
        };
    }
};

export const authService = {
    getSetupStatus: () =>
        requestLocalApi<{ setupRequired: boolean }>('/api/auth/setup-status'),

    setup: (username: string, password: string) =>
        resultOrFailure('/api/auth/setup', { username, password }),

    login: (username: string, password: string) =>
        resultOrFailure('/api/auth/login', { username, password }),

    getSession: async () => {
        const response = await requestLocalApi<{ success: boolean; user: Omit<User, 'token'> }>('/api/auth/session');
        return response.user;
    },

    logout: async () => {
        await authRequest('/api/auth/logout', {});
    },

    createUser: async (newUsername: string, newPassword: string) => {
        try {
            await requestLocalApi('/api/admin/users', {
                method: 'POST',
                body: JSON.stringify({ username: newUsername, password: newPassword })
            });
            return { success: true as const };
        } catch (error) {
            return {
                success: false as const,
                error: error instanceof Error ? error.message : 'Could not create user'
            };
        }
    },

    changePassword: async (targetUsername: string, newPassword: string) => {
        try {
            await requestLocalApi('/api/admin/password', {
                method: 'POST',
                body: JSON.stringify({ target_username: targetUsername, new_password: newPassword })
            });
            return { success: true as const };
        } catch (error) {
            return {
                success: false as const,
                error: error instanceof Error ? error.message : 'Could not change password'
            };
        }
    }
};
