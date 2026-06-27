// frontend/src/components/Login.tsx
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import apiClient from '../api/axios';
import Logo from './Logo';
import { useAuth } from '../context/AuthContext';
import { jwtDecode } from 'jwt-decode';

const Login: React.FC = () => {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();
    const { login } = useAuth();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            const params = new URLSearchParams();
            params.append('username', username);
            params.append('password', password);

            const response = await apiClient.post('/auth/login', params);

            const token = response.data.access_token;
            login(token);

            const decodedToken: any = jwtDecode(token);
            const role = decodedToken.role;

            if (role === 'validator' || role === 'admin') {
                navigate('/validator');
            } else {
                // For 'user' role or any other role, redirect to landing page
                alert('You do not have permission to access the validator dashboard. Redirecting to home.');
                navigate('/');
            }

        } catch (err: any) {
            setError(err.response?.data?.detail || 'Invalid username or password');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100 flex items-center justify-center px-6">
            <div className="w-full max-w-md">
                <div className="flex justify-center mb-8">
                    <Logo size="md" wordmarkLight={false} />
                </div>
                <div className="bg-white rounded-2xl shadow-xl p-8">
                    <h2 className="text-2xl font-bold text-gray-900 mb-6">Welcome Back</h2>
                    {error && (
                        <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-600 text-sm">
                            {error}
                        </div>
                    )}
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1.5">
                                Username
                            </label>
                            <input
                                type="text"
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                className="w-full bg-white border border-gray-200 rounded-xl px-4 py-3 text-gray-900
                                           focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100
                                           transition-all"
                                required
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1.5">
                                Password
                            </label>
                            <input
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="w-full bg-white border border-gray-200 rounded-xl px-4 py-3 text-gray-900
                                           focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100
                                           transition-all"
                                required
                            />
                        </div>
                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500
                                       hover:from-blue-500 hover:to-blue-400 text-white font-semibold
                                       transition-all shadow-md shadow-blue-200 hover:shadow-lg hover:shadow-blue-300
                                       disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {loading ? 'Signing in...' : 'Sign In'}
                        </button>
                    </form>
                    {/* Removed "Don't have an account? Sign Up" link */}
                </div>
            </div>
        </div>
    );
};

export default Login;