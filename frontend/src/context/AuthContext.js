import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api } from '../api/axiosClient';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    const loadUser = useCallback(async () => {
        const token = localStorage.getItem('wbpsc_token');
        if (!token) {
            setLoading(false);
            return;
        }

        try {
            const data = await api.get('/auth/me');
            setUser(data.user);
        } catch (error) {
            localStorage.removeItem('wbpsc_token');
            setUser(null);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadUser();
    }, [loadUser]);

    const signup = async ({ name, email, password }) => {
        const data = await api.post('/auth/signup', { name, email, password });
        localStorage.setItem('wbpsc_token', data.token);
        setUser(data.user);
        // Return full payload so SignupPage can display the one-time recoveryKey modal/box
        return data;
    };

    const login = async ({ email, password }) => {
        const data = await api.post('/auth/login', { email, password });
        localStorage.setItem('wbpsc_token', data.token);
        setUser(data.user);
        return data;
    };

    const forgotPassword = async ({ email, recoveryKey, newPassword }) => {
        const data = await api.post('/auth/forgot-password', {
            email,
            recoveryKey,
            newPassword,
        });
        localStorage.setItem('wbpsc_token', data.token);
        setUser(data.user);
        // Return full payload so ForgotPasswordPage can display the rotated newRecoveryKey
        return data;
    };

    const logout = () => {
        localStorage.removeItem('wbpsc_token');
        setUser(null);
    };

    return (
        <AuthContext.Provider
            value={{
                user,
                loading,
                signup,
                login,
                forgotPassword,
                logout,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);