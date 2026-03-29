const UserModel = require('../models/user.model');
const { successResponse, errorResponse, paginatedResponse } = require('../utils/response');

/**
 * @route  GET /api/v1/admin/users
 * @access Admin only
 */
const getAllUsers = async (req, res, next) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const { users, total } = await UserModel.findAll({ page: parseInt(page), limit: parseInt(limit) });
    return paginatedResponse(res, users, {
      page: parseInt(page),
      limit: parseInt(limit),
      total,
      totalPages: Math.ceil(total / parseInt(limit)),
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @route  GET /api/v1/admin/users/:id
 * @access Admin only
 */
const getUserById = async (req, res, next) => {
  try {
    const user = await UserModel.findById(req.params.id);
    if (!user) return errorResponse(res, 'User not found.', 404);
    return successResponse(res, { user });
  } catch (err) {
    next(err);
  }
};

/**
 * @route  PATCH /api/v1/admin/users/:id
 * @access Admin only
 */
const updateUser = async (req, res, next) => {
  try {
    const { name, email, role, is_active } = req.body;

    // Prevent self-demotion
    if (req.params.id === req.user.id && role && role !== 'admin') {
      return errorResponse(res, 'Admins cannot demote themselves.', 400);
    }

    const user = await UserModel.update(req.params.id, { name, email, role, isActive: is_active });
    if (!user) return errorResponse(res, 'User not found.', 404);
    return successResponse(res, { user }, 'User updated successfully');
  } catch (err) {
    next(err);
  }
};

/**
 * @route  DELETE /api/v1/admin/users/:id
 * @access Admin only
 */
const deleteUser = async (req, res, next) => {
  try {
    if (req.params.id === req.user.id) {
      return errorResponse(res, 'Admins cannot delete themselves.', 400);
    }

    const user = await UserModel.delete(req.params.id);
    if (!user) return errorResponse(res, 'User not found.', 404);
    return successResponse(res, {}, 'User deleted successfully');
  } catch (err) {
    next(err);
  }
};

module.exports = { getAllUsers, getUserById, updateUser, deleteUser };
