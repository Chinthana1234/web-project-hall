import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import api, { API_URL } from '../lib/api';

export default function Login() {
  const { login, signup } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [msg, setMsg] = useState({ text: '', type: '' });

  // Extended registration fields
  const [regData, setRegData] = useState({
    email: '',
    username: '',
    name: '',
    password: '',
    contact_number: '',
    organization_name: '',
    role_id: '3', // 3: Student, 2: Recruiter, 1: Admin
  });

  const handlePasswordLogin = async (e) => {
    e.preventDefault();
    setMsg({ text: '', type: '' });
    try {
      await login(email, password);
    } catch (err) {
      setMsg({ text: err.response?.data?.error || 'Login failed. Please check credentials.', type: 'error' });
    }
  };

  const handleQuickDemoLogin = async (demoEmail, demoPassword) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setMsg({ text: '', type: '' });
    try {
      await login(demoEmail, demoPassword);
    } catch (err) {
      setMsg({ text: err.response?.data?.error || 'Demo login failed', type: 'error' });
    }
  };

  const handleSignup = async (e) => {
    e.preventDefault();
    setMsg({ text: '', type: '' });
    try {
      await signup(regData);
      setMsg({ text: 'Registration successful! You are logged in.', type: 'success' });
    } catch (err) {
      setMsg({ text: err.response?.data?.error || 'Registration failed', type: 'error' });
    }
  };

  const handleSendOTP = async () => {
    try {
      await api.post('/api/auth/otp/send', { email });
      setOtpSent(true);
      setMsg({ text: 'OTP sent! Check backend terminal logs.', type: 'success' });
    } catch (err) {
      setMsg({ text: err.response?.data?.error || 'Failed to send OTP', type: 'error' });
    }
  };

  const handleVerifyOTP = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/api/auth/otp/verify', { email, code });
      localStorage.setItem('access_token', data.access_token);
      localStorage.setItem('refresh_token', data.refresh_token);
      localStorage.setItem('id_token', data.id_token);
      window.location.reload();
    } catch (err) {
      setMsg({ text: err.response?.data?.error || 'OTP verification failed', type: 'error' });
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <Card className="w-full max-w-lg bg-card shadow-xl border-border">
        <CardHeader className="text-center pb-2">
          <CardTitle className="text-2xl font-bold tracking-tight text-foreground">
            Project Hall
          </CardTitle>
          <CardDescription className="text-xs">
            Faculty of Computing Showcase Portal — Secure OIDC & Access Control
          </CardDescription>
        </CardHeader>

        <CardContent>
          {/* Quick Demo Credentials Bar */}
          <div className="mb-4 p-3 bg-muted/50 rounded-lg border border-border text-xs space-y-2">
            <span className="font-semibold text-muted-foreground block">⚡ Quick Demo Login:</span>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="text-xs h-7 border-primary/30 text-primary hover:bg-primary/10"
                onClick={() => handleQuickDemoLogin('student@school.com', 'password123')}
              >
                Student Demo
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="text-xs h-7 border-amber-500/30 text-amber-500 hover:bg-amber-500/10"
                onClick={() => handleQuickDemoLogin('recruiter@school.com', 'password123')}
              >
                Recruiter Demo
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="text-xs h-7 border-rose-500/30 text-rose-500 hover:bg-rose-500/10"
                onClick={() => handleQuickDemoLogin('admin@school.com', 'password123')}
              >
                Admin Demo
              </Button>
            </div>
          </div>

          {msg.text && (
            <div
              className={`mb-4 p-3 text-xs rounded border ${
                msg.type === 'error'
                  ? 'bg-destructive/10 text-destructive border-destructive/20'
                  : 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'
              }`}
            >
              {msg.text}
            </div>
          )}

          <Tabs defaultValue="login" className="w-full">
            <TabsList className="grid w-full grid-cols-3 bg-muted">
              <TabsTrigger value="login">Sign In</TabsTrigger>
              <TabsTrigger value="otp">Magic OTP</TabsTrigger>
              <TabsTrigger value="register">Register</TabsTrigger>
            </TabsList>

            <TabsContent value="login">
              <form onSubmit={handlePasswordLogin} className="space-y-4 pt-4">
                <div className="space-y-2">
                  <Label>Email or Username</Label>
                  <Input
                    type="text"
                    required
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="student@school.com"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Password</Label>
                  <Input
                    type="password"
                    required
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="••••••••"
                  />
                </div>
                <Button type="submit" className="w-full font-semibold">
                  Sign In with Credentials
                </Button>
              </form>
            </TabsContent>

            <TabsContent value="otp">
              <form onSubmit={handleVerifyOTP} className="space-y-4 pt-4">
                <div className="space-y-2">
                  <Label>Email Address</Label>
                  <Input
                    type="email"
                    required
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="student@school.com"
                  />
                </div>
                {otpSent && (
                  <div className="space-y-2">
                    <Label>OTP Code</Label>
                    <Input
                      type="text"
                      required
                      value={code}
                      onChange={e => setCode(e.target.value)}
                      placeholder="6-digit verification code"
                    />
                  </div>
                )}
                {!otpSent ? (
                  <Button type="button" onClick={handleSendOTP} className="w-full">
                    Send Passwordless OTP
                  </Button>
                ) : (
                  <Button type="submit" className="w-full">
                    Verify & Sign In
                  </Button>
                )}
              </form>
            </TabsContent>

            <TabsContent value="register">
              <form onSubmit={handleSignup} className="space-y-3 pt-4 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs">Role</Label>
                    <select
                      value={regData.role_id}
                      onChange={e => setRegData({ ...regData, role_id: e.target.value })}
                      className="w-full h-9 rounded-md border border-input bg-background px-2 text-xs"
                    >
                      <option value="3">Student</option>
                      <option value="2">Recruiter</option>
                      <option value="1">Admin</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs">Username</Label>
                    <Input
                      type="text"
                      required
                      value={regData.username}
                      onChange={e => setRegData({ ...regData, username: e.target.value })}
                      placeholder="chinthana_s"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <Label className="text-xs">Full Name</Label>
                  <Input
                    type="text"
                    required
                    value={regData.name}
                    onChange={e => setRegData({ ...regData, name: e.target.value })}
                    placeholder="Chinthana Sandeepa"
                  />
                </div>

                <div className="space-y-1">
                  <Label className="text-xs">Email Address</Label>
                  <Input
                    type="email"
                    required
                    value={regData.email}
                    onChange={e => setRegData({ ...regData, email: e.target.value })}
                    placeholder="student@school.com"
                  />
                </div>

                <div className="space-y-1">
                  <Label className="text-xs">Password</Label>
                  <Input
                    type="password"
                    required
                    value={regData.password}
                    onChange={e => setRegData({ ...regData, password: e.target.value })}
                    placeholder="Minimum 6 characters"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs">Contact Number</Label>
                    <Input
                      type="text"
                      value={regData.contact_number}
                      onChange={e => setRegData({ ...regData, contact_number: e.target.value })}
                      placeholder="+94 77 123 4567"
                    />
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs">Organization / Faculty</Label>
                    <Input
                      type="text"
                      value={regData.organization_name}
                      onChange={e => setRegData({ ...regData, organization_name: e.target.value })}
                      placeholder="Faculty of Computing"
                    />
                  </div>
                </div>

                <Button type="submit" className="w-full mt-2 font-semibold">
                  Register Account
                </Button>
              </form>
            </TabsContent>
          </Tabs>
        </CardContent>

        <CardFooter className="flex flex-col space-y-2 border-t border-border pt-4">
          <Button
            variant="outline"
            className="w-full text-xs"
            onClick={() => (window.location.href = `${API_URL}/api/auth/google`)}
          >
            Continue with Cloud IdP (Google OIDC)
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}


