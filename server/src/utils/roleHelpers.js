/**
 * Role-based authorization utilities for backend
 */

/**
 * Check if user is an admin
 * @param {Object} user - User object from request
 * @returns {boolean} - True if user is admin
 */
export const isAdmin = (user) => {
  return user && user.role === 'admin';
};

/**
 * Check if user is a trainer
 * @param {Object} user - User object from request
 * @returns {boolean} - True if user is trainer
 */
export const isTrainer = (user) => {
  return user && user.role === 'trainer';
};

/**
 * Check if user is a company
 * @param {Object} user - User object from request
 * @returns {boolean} - True if user is company
 */
export const isCompany = (user) => {
  return user && user.role === 'company';
};

/**
 * Check if user is a student
 * @param {Object} user - User object from request
 * @returns {boolean} - True if user is student
 */
export const isStudent = (user) => {
  return user && user.role === 'student';
};

/**
 * Check if admin or has specific role
 * Admin has access to everything
 * @param {Object} user - User object from request
 * @param {string} role - Role to check
 * @returns {boolean} - True if admin or has the role
 */
export const hasRole = (user, role) => {
  if (!user) return false;
  if (isAdmin(user)) return true;
  return user.role === role;
};

/**
 * Check if admin or has any of the specified roles
 * Admin has access to everything
 * @param {Object} user - User object from request
 * @param {Array<string>} roles - Array of roles to check
 * @returns {boolean} - True if admin or has one of the roles
 */
export const hasAnyRole = (user, roles) => {
  if (!user) return false;
  if (isAdmin(user)) return true;
  return roles.includes(user.role);
};
