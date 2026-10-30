// Shared across StaffLayout remounts during React Router navigation.
let staffSidebarHovered = false

export function getStaffSidebarHovered(): boolean {
  return staffSidebarHovered
}

export function setStaffSidebarHovered(hovered: boolean): void {
  staffSidebarHovered = hovered
}
