import React from 'react';
import { useAuth } from '../context/AuthContext';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

export default function UserProfileModal({ isOpen, onClose }) {
  const { userProfile } = useAuth();

  if (!isOpen || !userProfile) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <Card className="w-full max-w-lg bg-card shadow-2xl border-border">
        <CardHeader className="border-b border-border pb-4">
          <div className="flex justify-between items-center">
            <div>
              <CardTitle className="text-xl font-bold text-foreground">Authenticated User Profile</CardTitle>
              <CardDescription className="text-xs text-muted-foreground">
                Security Identity Provider (IdP) Token Claims
              </CardDescription>
            </div>
            <button
              onClick={onClose}
              className="text-muted-foreground hover:text-foreground text-xl font-semibold px-2 py-1 rounded"
            >
              ✕
            </button>
          </div>
        </CardHeader>
        <CardContent className="pt-6 space-y-4 text-sm">
          <div className="flex items-center space-x-4 p-3 bg-muted/40 rounded-lg border border-border/50">
            <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold text-lg">
              {(userProfile.name || userProfile.email || 'U').charAt(0).toUpperCase()}
            </div>
            <div>
              <p className="font-semibold text-foreground text-base">{userProfile.name || 'User'}</p>
              <p className="text-xs text-muted-foreground">{userProfile.email}</p>
              <span className="inline-block mt-1 px-2 py-0.5 text-xs font-semibold rounded bg-primary/10 text-primary border border-primary/20 capitalize">
                Role: {userProfile.role || 'Stall Vendor'}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-3 bg-card border rounded-lg space-y-1">
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Username</span>
              <p className="font-mono text-sm font-medium text-foreground">{userProfile.username || userProfile.email?.split('@')[0]}</p>
            </div>

            <div className="p-3 bg-card border rounded-lg space-y-1">
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Email Address</span>
              <p className="text-sm font-medium text-foreground">{userProfile.email}</p>
            </div>

            <div className="p-3 bg-card border rounded-lg space-y-1">
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Contact Number</span>
              <p className="text-sm font-medium text-foreground">{userProfile.contact_number || 'Not provided'}</p>
            </div>

            <div className="p-3 bg-card border rounded-lg space-y-1">
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Organization / Business</span>
              <p className="text-sm font-medium text-foreground">{userProfile.organization_name || 'Individual Vendor'}</p>
            </div>
          </div>

          <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-lg text-amber-500 text-xs">
            🔒 Access privileges are granted based on your OIDC JWT token signature and role verification.
          </div>

          <div className="pt-2 flex justify-end">
            <Button onClick={onClose} variant="default" size="sm">
              Close Profile
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
