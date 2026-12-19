import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}


export function getInitials(name: string) {
  if (!name) return '';

  // Split the name by spaces
  const nameParts = name.trim().split(' ');

  // Get first initial from first part
  const firstInitial = nameParts[0] ? nameParts[0][0].toUpperCase() : '';

  // Get last initial from last part (if different from first part)
  const lastInitial = nameParts.length > 1
    ? nameParts[nameParts.length - 1][0].toUpperCase()
    : '';

  // Return combined initials
  return firstInitial + (lastInitial && firstInitial !== lastInitial ? lastInitial : '');
};