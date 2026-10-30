// Shared across AdminLayout and Sidebar remounts during client-side routing.
let hovered = false

export function getAdminSidebarHovered(): boolean {
  return hovered
}

export function setAdminSidebarHovered(value: boolean): void {
  hovered = value
}
