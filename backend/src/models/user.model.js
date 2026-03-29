const { query } = require('../config/db');

const UserModel = {
  /**
   * Create a new user
   */
  async create({ name, email, passwordHash, role = 'user' }) {
    const result = await query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, email, role, is_active, created_at`,
      [name, email, passwordHash, role]
    );
    return result.rows[0];
  },

  /**
   * Find user by email (includes password_hash for auth)
   */
  async findByEmail(email) {
    const result = await query(
      `SELECT id, name, email, password_hash, role, is_active, created_at
       FROM users WHERE email = $1`,
      [email]
    );
    return result.rows[0] || null;
  },

  /**
   * Find user by ID (no password)
   */
  async findById(id) {
    const result = await query(
      `SELECT id, name, email, role, is_active, created_at, updated_at
       FROM users WHERE id = $1`,
      [id]
    );
    return result.rows[0] || null;
  },

  /**
   * Get all users (admin only)
   */
  async findAll({ page = 1, limit = 20 } = {}) {
    const offset = (page - 1) * limit;
    const result = await query(
      `SELECT id, name, email, role, is_active, created_at
       FROM users
       ORDER BY created_at DESC
       LIMIT $1 OFFSET $2`,
      [limit, offset]
    );
    const countResult = await query('SELECT COUNT(*) FROM users');
    return {
      users: result.rows,
      total: parseInt(countResult.rows[0].count),
    };
  },

  /**
   * Update user fields
   */
  async update(id, { name, email, role, isActive }) {
    const fields = [];
    const values = [];
    let idx = 1;

    if (name !== undefined)     { fields.push(`name = $${idx++}`);      values.push(name); }
    if (email !== undefined)    { fields.push(`email = $${idx++}`);     values.push(email); }
    if (role !== undefined)     { fields.push(`role = $${idx++}`);      values.push(role); }
    if (isActive !== undefined) { fields.push(`is_active = $${idx++}`); values.push(isActive); }

    if (fields.length === 0) return this.findById(id);

    values.push(id);
    const result = await query(
      `UPDATE users SET ${fields.join(', ')}
       WHERE id = $${idx}
       RETURNING id, name, email, role, is_active, created_at, updated_at`,
      values
    );
    return result.rows[0] || null;
  },

  /**
   * Delete user
   */
  async delete(id) {
    const result = await query(
      'DELETE FROM users WHERE id = $1 RETURNING id',
      [id]
    );
    return result.rows[0] || null;
  },
};

module.exports = UserModel;
