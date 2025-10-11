import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

const EmployeeSettings: React.FC = () => {
  const { user, token } = useAuth();
  const { toast } = useToast();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  // Only keep name and email for this simplified settings page
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    // populate from user or localStorage fallback
    setName(user.fullName || user.name || '');
    setEmail(user.email || '');
    // No additional profile fields needed for this page
  }, [user]);

  const handleSave = async () => {
    if (!name || !email) {
      toast({ title: 'Validation', description: 'Name and email are required', variant: 'destructive' });
      return;
    }

    if (currentPassword || newPassword || confirmPassword) {
      if (!currentPassword) {
        toast({ title: 'Validation', description: 'Current password is required to change password', variant: 'destructive' });
        return;
      }
      if (!newPassword) {
        toast({ title: 'Validation', description: 'New password is required', variant: 'destructive' });
        return;
      }
      if (newPassword !== confirmPassword) {
        toast({ title: 'Validation', description: 'New passwords do not match', variant: 'destructive' });
        return;
      }
      if (newPassword.length < 6) {
        toast({ title: 'Validation', description: 'New password must be at least 6 characters', variant: 'destructive' });
        return;
      }
    }

    if (!token) {
      toast({ title: 'Error', description: 'Authentication required', variant: 'destructive' });
      return;
    }

    try {
      setSaving(true);

      const body: any = {
        name,
        email
      };

      if (currentPassword && newPassword) {
        body.currentPassword = currentPassword;
        body.newPassword = newPassword;
      }

      // Backend expects PUT /api/employees/:id
  const id = (user as any).id || (user as any)._id || user?.id || user?.email;
      const url = `http://localhost:8070/api/employees/${id}`;
      const res = await fetch(url, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(body)
      });

      const text = await res.text();
      let data: any = {};
      try { data = text ? JSON.parse(text) : {}; } catch (e) { data = { message: text }; }

      if (!res.ok) {
        throw new Error(data.message || 'Failed to update profile');
      }

      // persist to localStorage and show success
      // persist minimal profile data locally
      try {
        const storageKey = `profile_${user.id || user.email}`;
        const stored = JSON.parse(localStorage.getItem(storageKey) || '{}');
        const updated = { ...stored, name, email };
        localStorage.setItem(storageKey, JSON.stringify(updated));
      } catch (e) { /* ignore */ }

      // update user object in localStorage 'user' if server returned updated employee
      try {
        const storedUser = JSON.parse(localStorage.getItem('user') || '{}');
        const updatedUser = { ...storedUser, fullName: name, name, email };
        localStorage.setItem('user', JSON.stringify(updatedUser));
      } catch (e) { /* ignore */ }

      toast({ title: 'Success', description: 'Profile updated successfully' });
      // clear passwords
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');

      setTimeout(() => window.location.reload(), 600);
    } catch (err: any) {
      console.error('Failed to save employee settings', err);
      toast({ title: 'Error', description: err.message || 'Could not save settings', variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-3xl mx-auto">
        <h1 className="text-2xl font-bold mb-4">Settings</h1>
        <Card>
          <CardHeader>
            <CardTitle>Employee Details</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <Label>Full name</Label>
                <Input value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div>
                <Label>Email</Label>
                <Input value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
              {/* Only name and email are shown per requirement */}

              <div className="border-t pt-4 mt-6">
                <h3 className="text-lg font-semibold mb-4">Change Password</h3>
                <div className="space-y-4">
                  <div>
                    <Label>Current Password</Label>
                    <Input 
                      type="password" 
                      value={currentPassword} 
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="Enter current password"
                    />
                  </div>
                  <div>
                    <Label>New Password</Label>
                    <Input 
                      type="password" 
                      value={newPassword} 
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Enter new password (min 6 characters)"
                    />
                  </div>
                  <div>
                    <Label>Confirm New Password</Label>
                    <Input 
                      type="password" 
                      value={confirmPassword} 
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Confirm new password"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-4">
                <Button onClick={handleSave} disabled={saving}>{saving ? 'Saving...' : 'Save Changes'}</Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default EmployeeSettings;
