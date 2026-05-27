/**
 * MaaCare Login Page
 * ASHA worker authentication with phone + password.
 * Demo credentials: +919876543210 / demo1234
 */
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Heart, Phone, Lock, Eye, EyeOff, AlertCircle, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/db/supabase';

export default function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!phone.trim() || !password.trim()) {
      setError('Please enter your phone number and password.');
      return;
    }

    setLoading(true);
    try {
      const { data, error: fnError } = await supabase.functions.invoke('maacare-auth', {
        body: { phone: phone.trim(), password },
      });

      if (fnError) {
        const msg = await fnError?.context?.text?.();
        const parsed = msg ? JSON.parse(msg) : null;
        setError(parsed?.error || 'Invalid phone number or password.');
        return;
      }

      if (data?.token && data?.worker) {
        login(data.worker, data.token);
        navigate('/dashboard');
      } else {
        setError('Login failed. Please try again.');
      }
    } catch {
      setError('Connection error. Please check your network and try again.');
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = () => {
    setPhone('+919876543210');
    setPassword('demo1234');
    setError('');
  };

  return (
    <div className="min-h-screen bg-gradient-background flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary mb-4 shadow-hover">
            <Heart size={28} className="text-primary-foreground" fill="white" />
          </div>
          <h1 className="text-3xl font-bold text-foreground">MaaCare</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Maternal Healthcare & PPD Detection Platform
          </p>
        </div>

        <Card className="border border-border shadow-card">
          <CardHeader className="pb-4">
            <h2 className="text-xl font-semibold text-foreground text-center">ASHA Worker Login</h2>
            <p className="text-sm text-muted-foreground text-center">
              Sign in to access your patient dashboard
            </p>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Phone field */}
              <div className="space-y-1.5">
                <Label htmlFor="phone" className="text-sm font-normal">
                  Phone Number
                </Label>
                <div className="relative">
                  <Phone size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="phone"
                    type="tel"
                    placeholder="+91 98765 43210"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="pl-9"
                    autoComplete="tel"
                  />
                </div>
              </div>

              {/* Password field */}
              <div className="space-y-1.5">
                <Label htmlFor="password" className="text-sm font-normal">
                  Password
                </Label>
                <div className="relative">
                  <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-9 pr-9"
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              {/* Error message */}
              {error && (
                <div className="flex items-start gap-2 p-3 rounded-lg bg-destructive/10 border border-destructive/20">
                  <AlertCircle size={15} className="text-destructive shrink-0 mt-0.5" />
                  <p className="text-sm text-destructive">{error}</p>
                </div>
              )}

              {/* Submit button */}
              <Button
                type="submit"
                className="w-full"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <Loader2 size={16} className="mr-2 animate-spin" />
                    Signing in…
                  </>
                ) : (
                  'Sign In'
                )}
              </Button>
            </form>

            {/* Demo credentials */}
            <div className="mt-5 p-4 rounded-lg bg-secondary border border-border">
              <p className="text-xs font-semibold text-secondary-foreground mb-2">
                🔑 Demo Credentials (Hackathon)
              </p>
              <div className="space-y-1 text-xs text-muted-foreground font-mono">
                <p>Phone: <span className="text-foreground">+919876543210</span></p>
                <p>Password: <span className="text-foreground">demo1234</span></p>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="mt-3 w-full h-8 text-xs"
                onClick={fillDemo}
                type="button"
              >
                Fill Demo Credentials
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Footer */}
        <p className="text-center text-xs text-muted-foreground mt-6">
          Empowering rural mothers with AI-powered healthcare support
        </p>
      </div>
    </div>
  );
}
