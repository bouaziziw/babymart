import { useCallback } from "react";
import useAuthStore from "@/store/useAuthStore";
import { useToast } from "@/hooks/use-toast";
import { getReadOnlyMessage } from "@/lib/readOnlyConfig";

/**
 * Custom hook to handle read-only mode for admin users
 * Provides utilities to check if CRUD operations are allowed and show appropriate messages
 */
export const useReadOnlyMode = () => {
  const { toast } = useToast();
  const canPerformCRUD = useAuthStore((state) => state.canPerformCRUD);
  const isReadOnly = useAuthStore((state) => state.isReadOnly);

  /**
   * Show read-only mode toast notification
   * @param action - The action being attempted (create, update, delete, etc.)
   * @param entityName - The name of the entity being modified (optional)
   */
  const showReadOnlyToast = useCallback(
    (action: string = "perform this action", entityName?: string) => {
      toast({
        variant: "destructive",
        title: "Read-Only Mode",
        description: getReadOnlyMessage(action, entityName),
        duration: 4000,
      });
    },
    [toast],
  );

  /**
   * Check if CRUD operation is allowed and show toast if not
   * Use this before any create, update, or delete operation
   * @param action - The action being attempted (create, update, delete, etc.)
   * @param entityName - The name of the entity being modified (optional)
   * @returns true if operation is allowed, false if read-only mode blocks it
   */
  const checkCRUDPermission = useCallback(
    (action: string = "perform this action", entityName?: string): boolean => {
      if (!canPerformCRUD()) {
        showReadOnlyToast(action, entityName);
        return false;
      }
      return true;
    },
    [canPerformCRUD, showReadOnlyToast],
  );

  /**
   * Wrapper function to execute a CRUD operation only if allowed
   * Automatically shows read-only toast if operation is blocked
   * @param operation - The async operation to execute
   * @param action - The action being attempted (create, update, delete, etc.)
   * @param entityName - The name of the entity being modified (optional)
   * @returns Promise that resolves with operation result or rejects if read-only
   */
  const executeCRUDOperation = useCallback(
    async <T>(
      operation: () => Promise<T>,
      action: string = "perform this action",
      entityName?: string,
    ): Promise<T | null> => {
      if (!checkCRUDPermission(action, entityName)) {
        return null;
      }
      return await operation();
    },
    [checkCRUDPermission],
  );

  return {
    isReadOnly: isReadOnly(),
    canPerformCRUD: canPerformCRUD(),
    checkCRUDPermission,
    executeCRUDOperation,
    showReadOnlyToast,
  };
};
