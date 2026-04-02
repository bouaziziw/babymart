// Read-only users configuration
// Users in this list will have view-only access to the admin dashboard
// They can see all pages and data but cannot perform any CRUD operations

export const READ_ONLY_USERS: string[] = [
  "demo@gmail.com",

  // Add more read-only user emails here
];

/**
 * Check if a user email is in the read-only list
 * @param email - User's email address
 * @returns true if user is read-only, false otherwise
 */
export const isReadOnlyUser = (email: string | undefined | null): boolean => {
  if (!email) return false;
  return READ_ONLY_USERS.includes(email.toLowerCase());
};

/**
 * Check if a user can perform CRUD operations
 * @param email - User's email address
 * @param role - User's role
 * @returns true if user can perform CRUD operations, false otherwise
 */
export const canPerformCRUD = (
  email: string | undefined | null,
  role: string | undefined | null,
): boolean => {
  // Only admins can perform CRUD operations
  if (role !== "admin") return false;

  // Check if admin is in read-only list
  return !isReadOnlyUser(email);
};

/**
 * Get read-only mode message based on action type
 * @param action - The action being attempted (create, update, delete, etc.)
 * @param entityName - The name of the entity being modified (optional)
 * @returns Appropriate read-only message
 */
export const getReadOnlyMessage = (
  action: string = "perform this action",
  entityName?: string,
): string => {
  const entity = entityName ? ` ${entityName}` : "";
  const actionMap: Record<string, string> = {
    create: `create${entity}`,
    add: `add${entity}`,
    update: `update${entity}`,
    edit: `edit${entity}`,
    delete: `delete${entity}`,
    remove: `remove${entity}`,
  };

  const formattedAction = actionMap[action.toLowerCase()] || action;
  return `Read-Only Mode: You cannot ${formattedAction}. Your account has view-only access to the admin dashboard.`;
};
