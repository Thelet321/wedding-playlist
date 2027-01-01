"use client";

import { createContext, useContext } from "react";

// Default true so anything outside the admin area (never wrapped in a
// provider) keeps working as before — only the admin layout ever passes false.
const CanEditContext = createContext(true);

export function EditPermissionProvider({ canEdit, children }: { canEdit: boolean; children: React.ReactNode }) {
  return <CanEditContext.Provider value={canEdit}>{children}</CanEditContext.Provider>;
}

export function useCanEdit(): boolean {
  return useContext(CanEditContext);
}
