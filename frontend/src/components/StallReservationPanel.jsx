import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../lib/api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export default function StallReservationPanel() {
  const { userProfile } = useAuth();
  const isOrganizer = userProfile?.role === 'exhibition_organizer' || userProfile?.role === 'admin';

  const [exhibitions, setExhibitions] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusMsg, setStatusMsg] = useState({ text: '', type: '' });
  const [filterStatus, setFilterStatus] = useState('ALL');

  // Today's date string YYYY-MM-DD for min date attribute
  const todayStr = new Date().toISOString().split('T')[0];

  // Form State
  const [formData, setFormData] = useState({
    exhibition_name: '',
    reservation_date: todayStr,
    stall_type: 'Standard',
    preferred_stall_size: 'Medium',
    number_of_stalls: 1,
    business_category: 'Food & Beverage',
    special_requirements: '',
  });

  const fetchExhibitions = async () => {
    try {
      const { data } = await api.get('/api/reservations/exhibitions');
      setExhibitions(data || []);
      if (data && data.length > 0 && !formData.exhibition_name) {
        setFormData(prev => ({ ...prev, exhibition_name: data[0].name }));
      }
    } catch (err) {
      console.error('Failed to load exhibitions:', err);
    }
  };

  const fetchReservations = async () => {
    setLoading(true);
    try {
      const endpoint = isOrganizer ? '/api/reservations' : '/api/reservations/my-reservations';
      const { data } = await api.get(endpoint);
      setReservations(data || []);
    } catch (err) {
      setStatusMsg({ text: err.response?.data?.error || 'Failed to fetch reservations', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchExhibitions();
    fetchReservations();
  }, [userProfile]);

  const handleSubmitRequest = async (e) => {
    e.preventDefault();
    setStatusMsg({ text: '', type: '' });

    try {
      const { data } = await api.post('/api/reservations', formData);
      setStatusMsg({ text: data.message || 'Reservation submitted successfully!', type: 'success' });
      // Reset form special requirements
      setFormData(prev => ({ ...prev, special_requirements: '' }));
      fetchReservations();
    } catch (err) {
      setStatusMsg({ text: err.response?.data?.error || 'Failed to submit stall reservation', type: 'error' });
    }
  };

  const handleUpdateStatus = async (id, newStatus) => {
    try {
      await api.put(`/api/reservations/${id}/status`, { status: newStatus });
      setStatusMsg({ text: `Reservation status updated to ${newStatus}`, type: 'success' });
      fetchReservations();
    } catch (err) {
      setStatusMsg({ text: err.response?.data?.error || 'Failed to update status', type: 'error' });
    }
  };

  const handleDeleteReservation = async (id) => {
    if (!window.confirm('Are you sure you want to cancel this reservation request?')) return;
    try {
      await api.delete(`/api/reservations/${id}`);
      setStatusMsg({ text: 'Reservation request cancelled successfully', type: 'success' });
      fetchReservations();
    } catch (err) {
      setStatusMsg({ text: err.response?.data?.error || 'Failed to cancel reservation', type: 'error' });
    }
  };

  const filteredReservations = reservations.filter(r => {
    if (filterStatus === 'ALL') return true;
    return r.status === filterStatus;
  });

  const getStatusBadgeClass = (status) => {
    switch (status) {
      case 'Approved':
        return 'bg-emerald-500/10 text-emerald-500 border-emerald-500/30';
      case 'Rejected':
        return 'bg-rose-500/10 text-rose-500 border-rose-500/30';
      case 'Cancelled':
        return 'bg-muted text-muted-foreground border-border';
      default:
        return 'bg-amber-500/10 text-amber-500 border-amber-500/30';
    }
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto p-4">
      {/* Header Notification Banner */}
      {statusMsg.text && (
        <div className={`p-4 rounded-lg border text-sm font-medium flex justify-between items-center ${statusMsg.type === 'error' ? 'bg-destructive/10 text-destructive border-destructive/20' : 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'}`}>
          <span>{statusMsg.text}</span>
          <button onClick={() => setStatusMsg({ text: '', type: '' })} className="font-bold text-xs uppercase opacity-70 hover:opacity-100">Dismiss</button>
        </div>
      )}

      {/* Role Notice */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center bg-card p-4 rounded-xl border border-border shadow-sm gap-4">
        <div>
          <h2 className="text-xl font-bold text-foreground">Exhibition Stall Reservation Management</h2>
          <p className="text-xs text-muted-foreground">
            {isOrganizer
              ? 'Exhibition Organizer Console — View and manage all vendor stall reservation requests.'
              : 'Stall Vendor Console — Submit stall reservation requests and manage your bookings.'}
          </p>
        </div>
        <div className="flex items-center space-x-2 bg-muted/60 px-3 py-1.5 rounded-lg border text-xs">
          <span className="text-muted-foreground">Active Role:</span>
          <span className="font-semibold text-primary capitalize">{userProfile?.role || 'Stall Vendor'}</span>
        </div>
      </div>

      {/* Vendor Submission Form (For Vendors) */}
      {!isOrganizer && (
        <Card className="border border-border bg-card shadow-md">
          <CardHeader>
            <CardTitle className="text-lg font-bold">Submit Stall Reservation Request</CardTitle>
            <CardDescription className="text-xs">
              Fill out your exhibition requirements below. Authenticated Vendor: <span className="font-semibold text-foreground">{userProfile?.username || userProfile?.email}</span>
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmitRequest} className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Exhibition Selection */}
              <div className="space-y-2">
                <Label>Exhibition / Event Name</Label>
                <select
                  value={formData.exhibition_name}
                  onChange={e => setFormData({ ...formData, exhibition_name: e.target.value })}
                  className="w-full h-10 rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  required
                >
                  {exhibitions.map(ex => (
                    <option key={ex.id} value={ex.name}>
                      {ex.name} ({ex.location})
                    </option>
                  ))}
                  {exhibitions.length === 0 && <option value="Tech & Innovation Expo 2026">Tech & Innovation Expo 2026</option>}
                </select>
              </div>

              {/* Reservation Date */}
              <div className="space-y-2">
                <Label>Reservation Date (On or after today)</Label>
                <Input
                  type="date"
                  min={todayStr}
                  value={formData.reservation_date}
                  onChange={e => setFormData({ ...formData, reservation_date: e.target.value })}
                  required
                />
              </div>

              {/* Stall Type */}
              <div className="space-y-2">
                <Label>Stall Type</Label>
                <select
                  value={formData.stall_type}
                  onChange={e => setFormData({ ...formData, stall_type: e.target.value })}
                  className="w-full h-10 rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="Standard">Standard Stall</option>
                  <option value="Premium">Premium Stall</option>
                  <option value="Corner Stall">Corner Stall</option>
                </select>
              </div>

              {/* Preferred Stall Size */}
              <div className="space-y-2">
                <Label>Preferred Stall Size</Label>
                <select
                  value={formData.preferred_stall_size}
                  onChange={e => setFormData({ ...formData, preferred_stall_size: e.target.value })}
                  className="w-full h-10 rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="Small">Small (3m x 3m)</option>
                  <option value="Medium">Medium (6m x 3m)</option>
                  <option value="Large">Large (9m x 6m)</option>
                </select>
              </div>

              {/* Number of Stalls Required */}
              <div className="space-y-2">
                <Label>Number of Stalls Required</Label>
                <Input
                  type="number"
                  min="1"
                  max="20"
                  value={formData.number_of_stalls}
                  onChange={e => setFormData({ ...formData, number_of_stalls: parseInt(e.target.value, 10) || 1 })}
                  required
                />
              </div>

              {/* Business Category */}
              <div className="space-y-2">
                <Label>Business Category</Label>
                <select
                  value={formData.business_category}
                  onChange={e => setFormData({ ...formData, business_category: e.target.value })}
                  className="w-full h-10 rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="Food & Beverage">Food & Beverage</option>
                  <option value="Clothing">Clothing & Apparel</option>
                  <option value="Electronics">Electronics & Hardware</option>
                  <option value="Handicrafts">Handicrafts & Arts</option>
                  <option value="Services">Services & Software</option>
                  <option value="Other">Other Category</option>
                </select>
              </div>

              {/* Special Requirements */}
              <div className="space-y-2 md:col-span-2">
                <Label>Special Requirements or Comments</Label>
                <textarea
                  rows="3"
                  value={formData.special_requirements}
                  onChange={e => setFormData({ ...formData, special_requirements: e.target.value })}
                  placeholder="E.g., High-voltage power socket, extra lighting, water connection..."
                  className="w-full rounded-md border border-input bg-background p-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                ></textarea>
              </div>

              <div className="md:col-span-2 flex justify-end">
                <Button type="submit" className="px-6 font-semibold">
                  Submit Reservation Request
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Reservation Requests Table */}
      <Card className="border border-border bg-card shadow-md">
        <CardHeader className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <CardTitle className="text-lg font-bold">
              {isOrganizer ? 'All Vendor Stall Reservation Requests' : 'My Stall Reservation Requests'}
            </CardTitle>
            <CardDescription className="text-xs">
              {isOrganizer
                ? 'Review and manage stall requests submitted by all registered vendors.'
                : 'Track status and details of your submitted stall reservations.'}
            </CardDescription>
          </div>

          {/* Status Filter */}
          <div className="flex items-center space-x-2">
            <span className="text-xs text-muted-foreground">Filter:</span>
            <select
              value={filterStatus}
              onChange={e => setFilterStatus(e.target.value)}
              className="h-8 rounded-md border border-input bg-background px-2 py-1 text-xs"
            >
              <option value="ALL">All Requests</option>
              <option value="Pending">Pending</option>
              <option value="Approved">Approved</option>
              <option value="Rejected">Rejected</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          </div>
        </CardHeader>

        <CardContent className="overflow-x-auto">
          {loading ? (
            <div className="py-8 text-center text-sm text-muted-foreground">Loading stall reservations...</div>
          ) : filteredReservations.length === 0 ? (
            <div className="py-8 text-center text-sm text-muted-foreground">No stall reservation requests found.</div>
          ) : (
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-border bg-muted/30 text-xs font-semibold text-muted-foreground uppercase">
                  <th className="p-3">ID</th>
                  <th className="p-3">Vendor / Username</th>
                  <th className="p-3">Exhibition Event</th>
                  <th className="p-3">Date</th>
                  <th className="p-3">Stall Info</th>
                  <th className="p-3">Category</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {filteredReservations.map(res => (
                  <tr key={res.id} className="hover:bg-muted/20 transition-colors">
                    <td className="p-3 font-mono text-xs font-semibold">#{res.id}</td>
                    <td className="p-3">
                      <div className="font-semibold text-foreground">{res.vendor_username}</div>
                      {res.vendor_organization && (
                        <div className="text-xs text-muted-foreground">{res.vendor_organization}</div>
                      )}
                    </td>
                    <td className="p-3 font-medium text-foreground">{res.exhibition_name}</td>
                    <td className="p-3 text-xs whitespace-nowrap">
                      {new Date(res.reservation_date).toLocaleDateString()}
                    </td>
                    <td className="p-3 text-xs">
                      <div><span className="font-semibold">{res.number_of_stalls}x</span> {res.stall_type}</div>
                      <div className="text-muted-foreground">Size: {res.preferred_stall_size}</div>
                    </td>
                    <td className="p-3 text-xs">{res.business_category}</td>
                    <td className="p-3">
                      <span className={`inline-block px-2 py-1 text-xs font-semibold rounded border ${getStatusBadgeClass(res.status)}`}>
                        {res.status}
                      </span>
                    </td>
                    <td className="p-3 text-right whitespace-nowrap space-x-2">
                      {isOrganizer ? (
                        <>
                          {res.status !== 'Approved' && (
                            <Button
                              size="sm"
                              variant="outline"
                              className="text-xs bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20 border-emerald-500/30"
                              onClick={() => handleUpdateStatus(res.id, 'Approved')}
                            >
                              Approve
                            </Button>
                          )}
                          {res.status !== 'Rejected' && (
                            <Button
                              size="sm"
                              variant="outline"
                              className="text-xs bg-rose-500/10 text-rose-500 hover:bg-rose-500/20 border-rose-500/30"
                              onClick={() => handleUpdateStatus(res.id, 'Rejected')}
                            >
                              Reject
                            </Button>
                          )}
                        </>
                      ) : (
                        <>
                          {res.status === 'Pending' && (
                            <Button
                              size="sm"
                              variant="destructive"
                              className="text-xs"
                              onClick={() => handleDeleteReservation(res.id)}
                            >
                              Cancel
                            </Button>
                          )}
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
