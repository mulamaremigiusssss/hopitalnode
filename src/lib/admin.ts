// Single source of truth for the admin account.
// The admin can view the full county dashboard but cannot submit assessments.
export const ADMIN_EMAIL = "vkgts292@gmail.com";

export function isAdminEmail(email?: string | null): boolean {
  return !!email && email.trim().toLowerCase() === ADMIN_EMAIL.toLowerCase();
}

export const HOSPITALS: string[] = [
  "Northview Specialist Medical Centre",
  "Capital City General Hospital",
  "Westlands Premier Medical Centre",
  "Greenfields Medical Centre",
  "Sunshine Children's Medical Centre",
  "Eastgate Faith Hospital",
  "South Basin County Hospital",
  "Umoja Community General Hospital",
  "Langata Hills Medical Centre",
  "Midtown Healthcare Centre",
  "Riverside West Medical Centre",
  "Parklane Medical Centre",
  "Eastern Family Health Centre",
  "Industrial Area Care Hospital",
  "Umoja Wellness Clinic",
  "Kayole Community Health Hub",
  "Eastleigh Crescent Medical Centre",
  "Southview Medical Clinic",
  "Airport Road Community Clinic",
  "Central Urban Care Clinic",
];
