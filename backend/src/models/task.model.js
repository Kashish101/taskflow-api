const { query } = require('../config/db');

const TaskModel = {
  /**
   * Create a new task
   */
  async create({ title, description, status = 'todo', priority = 'medium', dueDate, userId }) {
    const result = await query(
      `INSERT INTO tasks (title, description, status, priority, due_date, user_id)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [title, description, status, priority, dueDate || null, userId]
    );
    return result.rows[0];
  },

  /**
   * Find tasks with filters and pagination
   * @param {Object} options
   * @param {string} [options.userId]   - filter by user (null = all tasks for admin)
   * @param {string} [options.status]
   * @param {string} [options.priority]
   * @param {number} [options.page]
   * @param {number} [options.limit]
   * @param {string} [options.sort]
   * @param {string} [options.order]
   */
  async findAll({ userId, status, priority, page = 1, limit = 20, sort = 'created_at', order = 'desc' } = {}) {
    const conditions = [];
    const values = [];
    let idx = 1;

    if (userId)   { conditions.push(`t.user_id = $${idx++}`);  values.push(userId); }
    if (status)   { conditions.push(`t.status = $${idx++}`);   values.push(status); }
    if (priority) { conditions.push(`t.priority = $${idx++}`); values.push(priority); }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const allowedSort = ['created_at', 'due_date', 'priority', 'title'];
    const sortField = allowedSort.includes(sort) ? sort : 'created_at';
    const sortOrder = order === 'asc' ? 'ASC' : 'DESC';
    const offset = (page - 1) * limit;

    const dataQuery = `
      SELECT t.*, u.name as user_name, u.email as user_email
      FROM tasks t
      JOIN users u ON t.user_id = u.id
      ${where}
      ORDER BY t.${sortField} ${sortOrder}
      LIMIT $${idx++} OFFSET $${idx++}
    `;

    const countQuery = `
      SELECT COUNT(*) FROM tasks t ${where}
    `;

    values.push(limit, offset);
    const [dataResult, countResult] = await Promise.all([
      query(dataQuery, values),
      query(countQuery, values.slice(0, -2)), // exclude limit/offset
    ]);

    return {
      tasks: dataResult.rows,
      total: parseInt(countResult.rows[0].count),
    };
  },

  /**
   * Find single task by ID
   */
  async findById(id) {
    const result = await query(
      `SELECT t.*, u.name as user_name, u.email as user_email
       FROM tasks t
       JOIN users u ON t.user_id = u.id
       WHERE t.id = $1`,
      [id]
    );
    return result.rows[0] || null;
  },

  /**
   * Update a task
   */
  async update(id, { title, description, status, priority, dueDate }) {
    const fields = [];
    const values = [];
    let idx = 1;

    if (title !== undefined)       { fields.push(`title = $${idx++}`);       values.push(title); }
    if (description !== undefined) { fields.push(`description = $${idx++}`); values.push(description); }
    if (status !== undefined)      { fields.push(`status = $${idx++}`);      values.push(status); }
    if (priority !== undefined)    { fields.push(`priority = $${idx++}`);    values.push(priority); }
    if (dueDate !== undefined)     { fields.push(`due_date = $${idx++}`);    values.push(dueDate); }

    if (fields.length === 0) return this.findById(id);

    values.push(id);
    const result = await query(
      `UPDATE tasks SET ${fields.join(', ')}
       WHERE id = $${idx}
       RETURNING *`,
      values
    );
    return result.rows[0] || null;
  },

  /**
   * Delete a task
   */
  async delete(id) {
    const result = await query(
      'DELETE FROM tasks WHERE id = $1 RETURNING id',
      [id]
    );
    return result.rows[0] || null;
  },

  /**
   * Task statistics per user (admin dashboard)
   */
  async getStats(userId = null) {
    const condition = userId ? `WHERE user_id = $1` : '';
    const values = userId ? [userId] : [];
    const result = await query(
      `SELECT
         COUNT(*) FILTER (WHERE status = 'todo')        AS todo,
         COUNT(*) FILTER (WHERE status = 'in_progress') AS in_progress,
         COUNT(*) FILTER (WHERE status = 'done')        AS done,
         COUNT(*)                                       AS total
       FROM tasks ${condition}`,
      values
    );
    return result.rows[0];
  },
};

module.exports = TaskModel;
