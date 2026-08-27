import jwt from 'jsonwebtoken';
import keys from './keys.js';
import { db } from './db.js';

export const authenticateToken = (req, res, next) => {
  let token = req.cookies?.access_token;
  if (!token) {
    const authHeader = req.headers['authorization'];
    token = authHeader && authHeader.split(' ')[1];
  }

  if (!token) return res.status(401).json({ error: 'Access token required' });

  jwt.verify(token, keys.publicKey, { algorithms: ['RS256'] }, (err, user) => {
    if (err) {
      if (err.name === 'TokenExpiredError') {
        return res.status(401).json({ error: 'Access token expired', code: 'TOKEN_EXPIRED' });
      }
      return res.status(403).json({ error: 'Invalid access token' });
    }

    req.user = user;
    next();
  });
};

export const requirePermission = (permissionName) => {
  return async (req, res, next) => {
    if (!req.user || !req.user.sub) {
      return res.status(401).json({ error: 'Unauthorized: User not authenticated' });
    }

    try {
      const dbCheck = await db('users as u')
        .join('role_permissions as rp', 'u.role_id', 'rp.role_id')
        .join('permissions as p', 'rp.permission_id', 'p.id')
        .where('u.id', parseInt(req.user.sub, 10))
        .andWhere('p.name', permissionName)
        .first(db.raw('1 as exists'));

      if (!dbCheck) {
        return res.status(403).json({ error: `Forbidden: Missing required permission '${permissionName}'` });
      }

      next();
    } catch (error) {
      res.status(500).json({ error: 'Internal server error checking permissions' });
    }
  };
};

export const requireRole = (roleName) => {
  return async (req, res, next) => {
    if (!req.user || !req.user.sub) {
      return res.status(401).json({ error: 'Unauthorized: User not authenticated' });
    }

    try {
      const role = await db('users as u')
        .join('roles as r', 'u.role_id', 'r.id')
        .where('u.id', parseInt(req.user.sub, 10))
        .select('r.name')
        .first();

      if (!role || role.name !== roleName) {
        return res.status(403).json({ error: `Forbidden: Requires role '${roleName}'` });
      }

      next();
    } catch (error) {
      res.status(500).json({ error: 'Internal server error checking role' });
    }
  };
};

export const requireReservationOwnershipOrOrganizer = async (req, res, next) => {
  const reservationId = parseInt(req.params.id, 10);
  const userId = parseInt(req.user?.sub, 10);
  const userRole = req.user?.role;

  if (isNaN(reservationId)) {
    return res.status(400).json({ error: 'Invalid reservation ID' });
  }

  try {
    const reservation = await db('stall_reservations').where({ id: reservationId }).first();

    if (!reservation) {
      return res.status(404).json({ error: 'Stall reservation request not found' });
    }

    if (userRole === 'exhibition_organizer' || userRole === 'admin') {
      req.reservation = reservation;
      return next();
    }

    if (reservation.vendor_id !== userId) {
      return res.status(403).json({ error: 'Forbidden: Access control violation (You can only access your own reservations)' });
    }

    req.reservation = reservation;
    next();
  } catch (err) {
    res.status(500).json({ error: 'Failed to verify reservation authorization' });
  }
};

export const sanitizeInput = (req, _res, next) => {
  if (req.body && typeof req.body === 'object') {
    for (const key of Object.keys(req.body)) {
      if (typeof req.body[key] === 'string') {
        req.body[key] = req.body[key]
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;')
          .replace(/'/g, '&#x27;')
          .replace(/\//g, '&#x2F;');
      }
    }
  }
  next();
};

