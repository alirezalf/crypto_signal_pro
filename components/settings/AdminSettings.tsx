import React, { useState } from 'react';
import { UserPlus, KeyRound, Shield, CheckCircle2, AlertTriangle } from 'lucide-react';
import { authService } from '../../services/authService';

const AdminSettings: React.FC = () => {
    const [activeTab, setActiveTab] = useState<'CREATE' | 'CHANGE_PASS'>('CREATE');
    const [targetUser, setTargetUser] = useState('');
    const [newPass, setNewPass] = useState('');
    const [message, setMessage] = useState<{type: 'success'|'error', text: string} | null>(null);
    const [loading, setLoading] = useState(false);

    const handleCreateUser = async () => {
        if (!targetUser || !newPass) {
            setMessage({type: 'error', text: 'لطفا نام کاربری و رمز عبور را وارد کنید'});
            return;
        }
        setLoading(true);
        const res = await authService.createUser(targetUser, newPass);
        if (res.success) {
            setMessage({type: 'success', text: 'کاربر جدید با موفقیت ایجاد شد'});
            setTargetUser('');
            setNewPass('');
        } else {
            setMessage({type: 'error', text: res.error || 'خطا در ایجاد کاربر'});
        }
        setLoading(false);
    };

    const handleChangePassword = async () => {
        if (!targetUser || !newPass) {
            setMessage({type: 'error', text: 'لطفا نام کاربری و رمز عبور جدید را وارد کنید'});
            return;
        }
        setLoading(true);
        const res = await authService.changePassword(targetUser, newPass);
        if (res.success) {
            setMessage({type: 'success', text: 'رمز عبور با موفقیت تغییر کرد'});
            setTargetUser('');
            setNewPass('');
        } else {
            setMessage({type: 'error', text: res.error || 'خطا در تغییر رمز'});
        }
        setLoading(false);
    };

    return (
        <div className="space-y-6 animate-fade-in">
            <div className="bg-red-900/20 p-4 rounded-lg border border-red-500/30">
                <div className="flex items-center gap-2 mb-2 text-red-400 font-bold">
                    <Shield size={18}/> پنل مدیریت کاربران
                </div>
                <p className="text-xs text-gray-400">
                    در این بخش می‌توانید کاربران جدید تعریف کنید یا رمز عبور کاربران فعلی را تغییر دهید.
                </p>
            </div>

            <div className="flex bg-gray-800 rounded-lg p-1">
                <button 
                    onClick={() => {setActiveTab('CREATE'); setMessage(null);}}
                    className={`flex-1 py-2 text-xs font-bold rounded flex items-center justify-center gap-2 ${activeTab === 'CREATE' ? 'bg-gray-700 text-white shadow' : 'text-gray-500 hover:text-gray-300'}`}
                >
                    <UserPlus size={14}/> ایجاد کاربر جدید
                </button>
                <button 
                    onClick={() => {setActiveTab('CHANGE_PASS'); setMessage(null);}}
                    className={`flex-1 py-2 text-xs font-bold rounded flex items-center justify-center gap-2 ${activeTab === 'CHANGE_PASS' ? 'bg-gray-700 text-white shadow' : 'text-gray-500 hover:text-gray-300'}`}
                >
                    <KeyRound size={14}/> تغییر رمز عبور
                </button>
            </div>

            <div className="space-y-4">
                <div>
                    <label className="block text-xs text-gray-400 mb-1">نام کاربری</label>
                    <input 
                        type="text" 
                        value={targetUser}
                        onChange={(e) => setTargetUser(e.target.value)}
                        className="w-full bg-gray-900 border border-gray-700 rounded p-2 text-white text-sm outline-none focus:border-blue-500"
                        placeholder={activeTab === 'CREATE' ? "نام کاربری جدید..." : "نام کاربری مورد نظر..."}
                    />
                </div>
                <div>
                    <label className="block text-xs text-gray-400 mb-1">
                        {activeTab === 'CREATE' ? 'رمز عبور' : 'رمز عبور جدید'}
                    </label>
                    <input 
                        type="password" 
                        value={newPass}
                        onChange={(e) => setNewPass(e.target.value)}
                        className="w-full bg-gray-900 border border-gray-700 rounded p-2 text-white text-sm outline-none focus:border-blue-500"
                        placeholder="••••••••"
                        autoComplete="new-password"
                        minLength={8}
                        maxLength={256}
                    />
                </div>

                {message && (
                    <div className={`p-3 rounded text-xs flex items-center gap-2 ${message.type === 'success' ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400'}`}>
                        {message.type === 'success' ? <CheckCircle2 size={14}/> : <AlertTriangle size={14}/>}
                        {message.text}
                    </div>
                )}

                <button 
                    onClick={activeTab === 'CREATE' ? handleCreateUser : handleChangePassword}
                    disabled={loading}
                    className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-2 rounded transition-colors disabled:opacity-50"
                >
                    {loading ? 'در حال پردازش...' : (activeTab === 'CREATE' ? 'ایجاد کاربر' : 'تغییر رمز')}
                </button>
            </div>
        </div>
    );
};

export default AdminSettings;
