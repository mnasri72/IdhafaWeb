/**
 * Role-based helper functions for centralized permission checking
 */

/**
 * Check if user is an admin
 * @param {Object} user - User object from auth context
 * @returns {boolean} - True if user is admin
 */
export const isAdmin = (user) => {
  return user && user.role === 'admin';
};

/**
 * Check if user is a moderator
 * @param {Object} user - User object from auth context
 * @returns {boolean} - True if user is moderator
 */
export const isModerator = (user) => {
  return user && user.role === 'moderator';
};

/**
 * Check if user is admin or moderator
 * @param {Object} user - User object from auth context
 * @returns {boolean} - True if user is admin or moderator
 */
export const isAdminOrModerator = (user) => {
  return isAdmin(user) || isModerator(user);
};

/**
 * Check if user is a trainer
 * @param {Object} user - User object from auth context
 * @returns {boolean} - True if user is trainer
 */
export const isTrainer = (user) => {
  return user && user.role === 'trainer';
};

/**
 * Check if user is a company
 * @param {Object} user - User object from auth context
 * @returns {boolean} - True if user is company
 */
export const isCompany = (user) => {
  return user && user.role === 'company';
};

/**
 * Check if user is a student
 * @param {Object} user - User object from auth context
 * @returns {boolean} - True if user is student
 */
export const isStudent = (user) => {
  return user && user.role === 'student';
};

/**
 * Check if user is an organization (Organisme de Formation)
 * @param {Object} user - User object from auth context
 * @returns {boolean} - True if user is organisme
 */
export const isOrganisme = (user) => {
  return user && user.role === 'organisme';
};

/**
 * Check if user has access to a resource
 * Admin has access to everything, otherwise check specific role
 * @param {Object} user - User object from auth context
 * @param {string} role - Role to check
 * @returns {boolean} - True if user has access
 */
export const hasAccess = (user, role) => {
  if (!user) return false;
  if (isAdmin(user)) return true;
  return user.role === role;
};

/**
 * Get the appropriate profile path for the user
 * @param {Object} user - User object from auth context
 * @returns {string} - Profile path
 */
export const getProfilePath = (user) => {
  if (!user) return '/profile';
  if (isAdminOrModerator(user)) return '/admin';
  if (isTrainer(user)) return '/profile/trainer';
  if (isCompany(user)) return '/profile/company';
  if (isOrganisme(user)) return '/profile/organisme';
  return '/profile';
};

/**
 * Check if admin should see restricted content
 * Admin sees everything, non-admin sees only their role-appropriate content
 * @param {Object} user - User object from auth context
 * @returns {boolean} - True if user is admin or regular user
 */
export const canViewAllResources = (user) => {
  return user && (isAdmin(user) || user.role !== 'guest');
};
