const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const UserModel = require('../models/user.model');
const { query } = require('../config/db');
const { generateAccessToken, generateRefreshToken, verifyRefreshToken } = require('../utils/jwt');
const { successResponse, errorResponse } = require('../utils/response');
const logger = require('../utils/logger');

/**
 * @route  POST /api/v1/auth/register
 * @access Public
 */
const register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    // Check for existing email
    const existing = await UserModel.findByEmail(email);
    if (existing) {
      return errorResponse(res, 'Email already registered.', 409);
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await UserModel.create({ name, email, passwordHash });

    const accessToken = generateAccessToken({ id: user.id, role: user.role });

    logger.info(`New user registered: ${email}`);
    return successResponse(
      res,
      { user, accessToken },
      'Registration successful',
      201
    );
  } catch (err) {
    next(err);
  }
};

/**
 * @route  POST /api/v1/auth/login
 * @access Public
 */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await UserModel.findByEmail(email);
    if (!user) {
      return errorResponse(res, 'Invalid email or password.', 401);
    }

    if (!user.is_active) {
      return errorResponse(res, 'Account has been deactivated.', 403);
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return errorResponse(res, 'Invalid email or password.', 401);
    }

    const accessToken = generateAccessToken({ id: user.id, role: user.role });
    const refreshToken = generateRefreshToken({ id: user.id });

    // Store refresh token in DB
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 30);

    await query(
      `INSERT INTO refresh_tokens (user_id, token, expires_at) VALUES ($1, $2, $3)`,
      [user.id, refreshToken, expiresAt]
    );

    // Remove password_hash from response
    const { password_hash, ...safeUser } = user;

    logger.info(`User logged in: ${email}`);
    return successResponse(res, { user: safeUser, accessToken, refreshToken }, 'Login successful');
  } catch (err) {
    next(err);
  }
};

/**
 * @route  GET /api/v1/auth/me
 * @access Private
 */
const getMe = async (req, res, next) => {
  try {
    const user = await UserModel.findById(req.user.id);
    if (!user) return errorResponse(res, 'User not found.', 404);
    return successResponse(res, { user });
  } catch (err) {
    next(err);
  }
};

/**
 * @route  POST /api/v1/auth/refresh
 * @access Public
 */
const refreshToken = async (req, res, next) => {
  try {
    const { refreshToken: token } = req.body;
    if (!token) return errorResponse(res, 'Refresh token required.', 400);

    let decoded;
    try {
      decoded = verifyRefreshToken(token);
    } catch {
      return errorResponse(res, 'Invalid or expired refresh token.', 401);
    }

    // Verify token exists in DB
    const result = await query(
      `SELECT * FROM refresh_tokens WHERE token = $1 AND user_id = $2 AND expires_at > NOW()`,
      [token, decoded.id]
    );

    if (result.rows.length === 0) {
      return errorResponse(res, 'Invalid refresh token.', 401);
    }

    const user = await UserModel.findById(decoded.id);
    if (!user || !user.is_active) {
      return errorResponse(res, 'User not found or deactivated.', 401);
    }

    const newAccessToken = generateAccessToken({ id: user.id, role: user.role });

    return successResponse(res, { accessToken: newAccessToken }, 'Token refreshed');
  } catch (err) {
    next(err);
  }
};

/**
 * @route  POST /api/v1/auth/logout
 * @access Private
 */
const logout = async (req, res, next) => {
  try {
    const { refreshToken: token } = req.body;
    if (token) {
      await query('DELETE FROM refresh_tokens WHERE token = $1', [token]);
    }
    return successResponse(res, {}, 'Logged out successfully');
  } catch (err) {
    next(err);
  }
};

module.exports = { register, login, getMe, refreshToken, logout };
