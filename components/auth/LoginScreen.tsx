import React, { useEffect, useState } from 'react';
import { ShieldCheck, Lock, User, ArrowRight, AlertOctagon } from 'lucide-react';
import { authService, User as AuthUser } from '../../services/authService';

interface Props {
    onLogin: (status: boolean, user?: AuthUser) => void;
}

const LoginScreen: React.FC<Props> = ({ onLogin }) => {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [setupRequired, setSetupRequired] = useState<boolean | null>(null);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        let active = true;
        authService.getSetupStatus()
            .then(({ setupRequired: required }) => {
                if (active) setSetupRequired(required);
            })
            .catch((cause: unknown) => {
                if (active) setError(cause instanceof Error ? cause.message : 'Local server is unavailable');
            });
        return () => { active = false; };
    }, []);

    const handleSubmit = async (event: React.FormEvent) => {
        event.preventDefault();
        if (setupRequired === null) return;
        setError('');
        if (setupRequired && password !== confirmPassword) {
            setError('Passwords do not match');
            return;
        }

        setLoading(true);
        const result = setupRequired
            ? await authService.setup(username, password)
            : await authService.login(username, password);

        if (result.success && result.user) {
            sessionStorage.setItem('auth_token', result.user.token);
            sessionStorage.setItem('user_role', result.user.role);
            sessionStorage.setItem('user_id', result.user.userId.toString());
            onLogin(true, result.user);
        } else {
            setError(result.message || (setupRequired ? 'Initial setup failed' : 'Login failed'));
        }
        setLoading(false);
    };

    const formDisabled = loading || setupRequired === null;

    return (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-[#0b0e14] bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-blue-900/20 via-gray-900 to-black font-sans">
            <div className="w-full max-w-md p-8 m-4">
                <div className="bg-gray-900/60 backdrop-blur-xl border border-gray-700/50 rounded-2xl shadow-2xl p-8 relative overflow-hidden">
                    <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 via-purple-500 to-blue-500"></div>
                    <div className="absolute -top-10 -right-10 w-32 h-32 bg-blue-500/10 rounded-full blur-3xl"></div>
                    <div className="absolute -bottom-10 -left-10 w-32 h-32 bg-purple-500/10 rounded-full blur-3xl"></div>

                    <div className="flex flex-col items-center mb-8">
                        <div className="p-3 bg-gray-800/50 rounded-xl border border-gray-700 mb-4 shadow-inner">
                            <ShieldCheck size={40} className="text-blue-500" />
                        </div>
                        <h2 className="text-2xl font-black text-white tracking-tight">
                            {setupRequired ? 'Create Local Admin' : 'Security Access'}
                        </h2>
                        <p className="text-sm text-gray-500 mt-2">
                            {setupRequired ? 'First run: create the administrator account' : 'CryptoSignal Pro Terminal'}
                        </p>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-5 relative z-10">
                        <div className="space-y-1">
                            <label className="text-xs font-bold text-gray-400 ml-1">Username</label>
                            <div className="relative">
                                <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"><User size={18} /></div>
                                <input
                                    type="text"
                                    value={username}
                                    onChange={(event) => setUsername(event.target.value)}
                                    className="w-full bg-gray-800/50 border border-gray-700 text-white text-sm rounded-xl py-3 pl-10 pr-4 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all placeholder:text-gray-600"
                                    placeholder="Enter username"
                                    dir="ltr"
                                    autoComplete="username"
                                    minLength={3}
                                    maxLength={32}
                                    required
                                />
                            </div>
                        </div>

                        <div className="space-y-1">
                            <label className="text-xs font-bold text-gray-400 ml-1">Password</label>
                            <div className="relative">
                                <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"><Lock size={18} /></div>
                                <input
                                    type="password"
                                    value={password}
                                    onChange={(event) => setPassword(event.target.value)}
                                    className="w-full bg-gray-800/50 border border-gray-700 text-white text-sm rounded-xl py-3 pl-10 pr-4 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all placeholder:text-gray-600"
                                    placeholder="At least 8 characters"
                                    dir="ltr"
                                    autoComplete={setupRequired ? 'new-password' : 'current-password'}
                                    minLength={setupRequired ? 8 : undefined}
                                    required
                                />
                            </div>
                        </div>

                        {setupRequired && (
                            <div className="space-y-1">
                                <label className="text-xs font-bold text-gray-400 ml-1">Confirm password</label>
                                <input
                                    type="password"
                                    value={confirmPassword}
                                    onChange={(event) => setConfirmPassword(event.target.value)}
                                    className="w-full bg-gray-800/50 border border-gray-700 text-white text-sm rounded-xl py-3 px-4 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
                                    autoComplete="new-password"
                                    minLength={8}
                                    required
                                />
                            </div>
                        )}

                        {error && (
                            <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-3 flex items-center gap-2 text-xs text-red-400">
                                <AlertOctagon size={14} />
                                {error}
                            </div>
                        )}

                        <button
                            type="submit"
                            disabled={formDisabled}
                            className="w-full bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-500 hover:to-blue-600 text-white font-bold py-3 rounded-xl shadow-lg shadow-blue-900/20 transition-all flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed group mt-2"
                        >
                            {loading || setupRequired === null ? (
                                <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                            ) : (
                                <>
                                    {setupRequired ? 'Create Admin Account' : 'Login to Terminal'}
                                    <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
                                </>
                            )}
                        </button>
                    </form>

                    <div className="mt-6 text-center">
                        <p className="text-[10px] text-gray-600 font-mono">
                            Local authentication · SQLite storage
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default LoginScreen;
