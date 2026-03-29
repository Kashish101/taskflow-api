const TaskModel = require('../models/task.model');
const { successResponse, errorResponse, paginatedResponse } = require('../utils/response');
const logger = require('../utils/logger');

/**
 * @route  GET /api/v1/tasks
 * @access Private (user sees own tasks; admin sees all)
 */
const getTasks = async (req, res, next) => {
  try {
    const { status, priority, page = 1, limit = 20, sort, order } = req.query;
    const isAdmin = req.user.role === 'admin';

    const { tasks, total } = await TaskModel.findAll({
      userId: isAdmin ? undefined : req.user.id,
      status,
      priority,
      page: parseInt(page),
      limit: parseInt(limit),
      sort,
      order,
    });

    const totalPages = Math.ceil(total / parseInt(limit));

    return paginatedResponse(res, tasks, {
      page: parseInt(page),
      limit: parseInt(limit),
      total,
      totalPages,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @route  GET /api/v1/tasks/:id
 * @access Private
 */
const getTask = async (req, res, next) => {
  try {
    const task = await TaskModel.findById(req.params.id);

    if (!task) return errorResponse(res, 'Task not found.', 404);

    // Users can only read their own tasks
    if (req.user.role !== 'admin' && task.user_id !== req.user.id) {
      return errorResponse(res, 'Access denied.', 403);
    }

    return successResponse(res, { task });
  } catch (err) {
    next(err);
  }
};

/**
 * @route  POST /api/v1/tasks
 * @access Private
 */
const createTask = async (req, res, next) => {
  try {
    const { title, description, status, priority, due_date } = req.body;

    const task = await TaskModel.create({
      title,
      description,
      status,
      priority,
      dueDate: due_date,
      userId: req.user.id,
    });

    logger.info(`Task created: ${task.id} by user ${req.user.id}`);
    return successResponse(res, { task }, 'Task created successfully', 201);
  } catch (err) {
    next(err);
  }
};

/**
 * @route  PUT /api/v1/tasks/:id
 * @access Private
 */
const updateTask = async (req, res, next) => {
  try {
    const existing = await TaskModel.findById(req.params.id);
    if (!existing) return errorResponse(res, 'Task not found.', 404);

    // Only owner or admin can update
    if (req.user.role !== 'admin' && existing.user_id !== req.user.id) {
      return errorResponse(res, 'Access denied.', 403);
    }

    const { title, description, status, priority, due_date } = req.body;
    const task = await TaskModel.update(req.params.id, {
      title,
      description,
      status,
      priority,
      dueDate: due_date,
    });

    return successResponse(res, { task }, 'Task updated successfully');
  } catch (err) {
    next(err);
  }
};

/**
 * @route  DELETE /api/v1/tasks/:id
 * @access Private
 */
const deleteTask = async (req, res, next) => {
  try {
    const existing = await TaskModel.findById(req.params.id);
    if (!existing) return errorResponse(res, 'Task not found.', 404);

    if (req.user.role !== 'admin' && existing.user_id !== req.user.id) {
      return errorResponse(res, 'Access denied.', 403);
    }

    await TaskModel.delete(req.params.id);
    logger.info(`Task deleted: ${req.params.id} by user ${req.user.id}`);
    return successResponse(res, {}, 'Task deleted successfully');
  } catch (err) {
    next(err);
  }
};

/**
 * @route  GET /api/v1/tasks/stats
 * @access Private
 */
const getTaskStats = async (req, res, next) => {
  try {
    const isAdmin = req.user.role === 'admin';
    const stats = await TaskModel.getStats(isAdmin ? null : req.user.id);
    return successResponse(res, { stats });
  } catch (err) {
    next(err);
  }
};

module.exports = { getTasks, getTask, createTask, updateTask, deleteTask, getTaskStats };
