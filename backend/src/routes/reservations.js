import { Router } from 'express';
import { db } from '../db.js';
import { authenticateToken, requireReservationOwnershipOrOrganizer, sanitizeInput } from '../middleware.js';

const router = Router();

// Predefined list of Business Categories and Stall Types for validation
const VALID_BUSINESS_CATEGORIES = ['Food & Beverage', 'Clothing', 'Electronics', 'Handicrafts', 'Services', 'Other'];
const VALID_STALL_TYPES = ['Standard', 'Premium', 'Corner Stall'];
const VALID_STALL_SIZES = ['Small', 'Medium', 'Large'];

/**
 * GET /api/reservations/exhibitions
 * Returns list of predefined exhibitions available for booking
 */
router.get('/exhibitions', async (_req, res) => {
  try {
    const exhibitions = await db('exhibitions').orderBy('start_date', 'asc');
    res.json(exhibitions);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch exhibitions list' });
  }
});

/**
 * POST /api/reservations
 * Allows Stall Vendors to submit a stall reservation request
 */
router.post('/', authenticateToken, sanitizeInput, async (req, res) => {
  const userId = parseInt(req.user.sub, 10);
  const vendorUsername = req.user.username || req.user.email?.split('@')[0] || `user_${userId}`;

  const {
    exhibition_name,
    reservation_date,
    stall_type,
    preferred_stall_size,
    number_of_stalls,
    business_category,
    special_requirements,
  } = req.body;

  // Validation
  if (!exhibition_name || !exhibition_name.trim()) {
    return res.status(400).json({ error: 'Exhibition/Event Name is required' });
  }

  if (!reservation_date) {
    return res.status(400).json({ error: 'Reservation Date is required' });
  }

  // Validate date is on or after current date (YYYY-MM-DD)
  const reqDate = new Date(reservation_date);
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  if (isNaN(reqDate.getTime()) || reqDate < today) {
    return res.status(400).json({ error: 'Reservation Date must be on or after the current date' });
  }

  if (!stall_type || !VALID_STALL_TYPES.includes(stall_type)) {
    return res.status(400).json({ error: `Invalid Stall Type. Must be one of: ${VALID_STALL_TYPES.join(', ')}` });
  }

  if (!preferred_stall_size || !VALID_STALL_SIZES.includes(preferred_stall_size)) {
    return res.status(400).json({ error: `Invalid Stall Size. Must be one of: ${VALID_STALL_SIZES.join(', ')}` });
  }

  const numStalls = parseInt(number_of_stalls, 10);
  if (isNaN(numStalls) || numStalls < 1 || numStalls > 20) {
    return res.status(400).json({ error: 'Number of stalls required must be between 1 and 20' });
  }

  if (!business_category || !VALID_BUSINESS_CATEGORIES.includes(business_category)) {
    return res.status(400).json({ error: `Invalid Business Category. Must be one of: ${VALID_BUSINESS_CATEGORIES.join(', ')}` });
  }

  try {
    const [reservation] = await db('stall_reservations')
      .insert({
        vendor_id: userId,
        vendor_username: vendorUsername,
        exhibition_name: exhibition_name.trim(),
        reservation_date: reservation_date,
        stall_type: stall_type,
        preferred_stall_size: preferred_stall_size,
        number_of_stalls: numStalls,
        business_category: business_category,
        special_requirements: special_requirements?.trim() || null,
        status: 'Pending',
      })
      .returning('*');

    res.status(201).json({
      message: 'Stall reservation request submitted successfully',
      reservation,
    });
  } catch (err) {
    console.error('Error creating stall reservation:', err);
    res.status(500).json({ error: 'Failed to submit stall reservation request' });
  }
});

/**
 * GET /api/reservations/my-reservations
 * View all stall reservation requests made by the authenticated Stall Vendor
 */
router.get('/my-reservations', authenticateToken, async (req, res) => {
  const userId = parseInt(req.user.sub, 10);

  try {
    const reservations = await db('stall_reservations')
      .where({ vendor_id: userId })
      .orderBy('created_at', 'desc');

    res.json(reservations);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch vendor stall reservations' });
  }
});

/**
 * GET /api/reservations
 * Allow the Exhibition Organizer to view all stall reservation requests submitted by Stall Vendors
 */
router.get('/', authenticateToken, async (req, res) => {
  const userRole = req.user.role;

  try {
    let query = db('stall_reservations as sr')
      .leftJoin('users as u', 'sr.vendor_id', 'u.id')
      .select(
        'sr.*',
        'u.email as vendor_email',
        'u.name as vendor_full_name',
        'u.contact_number as vendor_contact',
        'u.organization_name as vendor_organization'
      );

    // Fine-grained Access Control: If user is Stall Vendor, only show their own reservations
    if (userRole === 'stall_vendor') {
      query = query.where('sr.vendor_id', parseInt(req.user.sub, 10));
    }

    const reservations = await query.orderBy('sr.created_at', 'desc');
    res.json(reservations);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch all stall reservations' });
  }
});

/**
 * PUT /api/reservations/:id/status
 * Allow Exhibition Organizer to manage (Approve / Reject) stall reservation requests
 */
router.put('/:id/status', authenticateToken, requireReservationOwnershipOrOrganizer, async (req, res) => {
  const userRole = req.user.role;

  if (userRole !== 'exhibition_organizer' && userRole !== 'admin') {
    return res.status(403).json({ error: 'Forbidden: Only Exhibition Organizers can change reservation status' });
  }

  const { status } = req.body;
  const ALLOWED_STATUSES = ['Pending', 'Approved', 'Rejected', 'Cancelled'];

  if (!status || !ALLOWED_STATUSES.includes(status)) {
    return res.status(400).json({ error: `Invalid status. Must be one of: ${ALLOWED_STATUSES.join(', ')}` });
  }

  try {
    const [updated] = await db('stall_reservations')
      .where({ id: req.reservation.id })
      .update({
        status,
        updated_at: db.fn.now(),
      })
      .returning('*');

    res.json({ message: `Reservation request status updated to ${status}`, reservation: updated });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update reservation status' });
  }
});

/**
 * DELETE /api/reservations/:id
 * Delete / Cancel reservation request
 */
router.delete('/:id', authenticateToken, requireReservationOwnershipOrOrganizer, async (req, res) => {
  try {
    await db('stall_reservations').where({ id: req.reservation.id }).del();
    res.json({ message: 'Reservation request cancelled and deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to cancel reservation request' });
  }
});

export default router;
