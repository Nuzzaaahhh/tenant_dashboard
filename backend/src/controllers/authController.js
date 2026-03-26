const db = require('../config/db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
require('dotenv').config();

// POST /api/auth/login
// Uses the SAME tenants table as admin
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required.',
      });
    }

    // Join with rooms and pgs to get full tenant context
    const [rows] = await db.query(
      `SELECT t.*, r.room_no, r.id AS room_id, p.pg_name, p.id AS pg_id
       FROM tenants t
       LEFT JOIN rooms r ON r.id = t.room_id
       LEFT JOIN pgs p ON p.id = t.pg_id
       WHERE t.email = ?`,
      [email]
    );

    if (rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const tenant = rows[0];

    // Compare password (bcrypt)
    const isMatch = await bcrypt.compare(password, tenant.password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    // Sign JWT — same secret as teammates so token works everywhere
    const token = jwt.sign(
      {
        id: tenant.id,
        email: tenant.email,
        name: tenant.name,
        room_id: tenant.room_id,
        room_no: tenant.room_no,
        pg_id: tenant.pg_id,
        pg_name: tenant.pg_name,
      },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN }
    );

    return res.status(200).json({
      success: true,
      message: 'Login successful!',
      data: {
        token,
        tenant: {
          id: tenant.id,
          name: tenant.name,
          email: tenant.email,
          phone: tenant.phone,
          room_no: tenant.room_no,
          pg_name: tenant.pg_name,
          check_in_date: tenant.check_in_date,
        },
      },
    });
  } catch (err) {
    console.error('login error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

// GET /api/auth/me
const getMe = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT t.id, t.name, t.email, t.phone, t.emergency_contact,
              t.check_in_date, t.check_out_date,
              r.room_no, p.pg_name, p.address
       FROM tenants t
       LEFT JOIN rooms r ON r.id = t.room_id
       LEFT JOIN pgs p ON p.id = t.pg_id
       WHERE t.id = ?`,
      [req.tenant.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Tenant not found.' });
    }

    return res.status(200).json({ success: true, data: rows[0] });
  } catch (err) {
    console.error('getMe error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

module.exports = { login, getMe };
