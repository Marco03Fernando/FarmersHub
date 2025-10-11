import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

const StudentSettings: React.FC = () => {
  const { user, token } = useAuth();
  const { toast } = useToast();

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    const parts = (user.fullName || user.name || '').split(' ');
    setFirstName(parts.shift() || '');
    setLastName(parts.join(' ') || '');
    setEmail(user.email || '');
  }, [user]);

  const handleSave = async () => {
    if (!firstName || !email) {
      toast({ title: 'Validation', description: 'Name and email are required', variant: 'destructive' });
      return;
    }

    // Validate password fields if any password field is filled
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
      
      console.log('Making PUT request to /api/student/profile');
      console.log('Token available:', !!token);
      
      const requestBody = {
        first_name: firstName,
        last_name: lastName,
        email: email,
        ...(currentPassword && newPassword && {
          currentPassword,
          newPassword
        })
      };
      
      console.log('Request body:', requestBody);

      const response = await fetch('http://localhost:8070/api/student/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(requestBody)
      });
      
      console.log('Response status:', response.status);
      console.log('Response ok:', response.ok);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.log('Error response:', errorData);
        throw new Error(errorData.message || 'Failed to update profile');
      }

      const data = await response.json();
      console.log('Success response:', data);

      // Update localStorage user object with the updated data from server
      const stored = localStorage.getItem('user');
      let storedUser = stored ? JSON.parse(stored) : {};
      const updatedUser = {
        ...storedUser,
        fullName: `${data.student.first_name} ${data.student.last_name}`.trim(),
        name: `${data.student.first_name} ${data.student.last_name}`.trim(),
        email: data.student.email
      };
      localStorage.setItem('user', JSON.stringify(updatedUser));

      toast({ title: 'Success', description: 'Profile updated successfully!' });
      
      // Clear password fields after successful update
      if (currentPassword) {
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      }
      
      setTimeout(() => window.location.reload(), 600);
    } catch (err) {
      console.error('Failed to save student settings', err);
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
            <CardTitle>Student Details</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <Label>First name</Label>
                <Input value={firstName} onChange={(e) => setFirstName(e.target.value)} />
              </div>
              <div>
                <Label>Last name</Label>
                <Input value={lastName} onChange={(e) => setLastName(e.target.value)} />
              </div>
              <div>
                <Label>Email</Label>
                <Input value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>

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

export default StudentSettings;
