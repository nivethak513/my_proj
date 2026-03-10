'use client';

import { useAuth } from '@/contexts/AuthContext';

export type Role = 'admin' | 'doctor' | 'nurse' | 'receptionist' | 'lab_technician' | string;

export function useRole() {
  const { user } = useAuth();
  const role = (user?.role ?? '').toLowerCase();

  const hasRole = (r: Role | Role[]): boolean => {
    const roles = Array.isArray(r) ? r : [r];
    return roles.some((x) => role === (typeof x === 'string' ? x.toLowerCase() : ''));
  };

  const isAdmin = hasRole('admin');
  const isDoctor = hasRole('doctor');
  const isNurse = hasRole('nurse');
  const isReceptionist = hasRole('receptionist');
  const isLabTechnician = hasRole('lab_technician');

  const canAccessAdmin = isAdmin;
  const canAccessEncounters = isDoctor || isNurse;
  const canEditPatientDemographics = isAdmin;
  const canUploadLabReports = isLabTechnician;
  const canReviewLabReports = isDoctor || isNurse;

  return {
    role,
    hasRole,
    isAdmin,
    isDoctor,
    isNurse,
    isReceptionist,
    isLabTechnician,
    canAccessAdmin,
    canAccessEncounters,
    canEditPatientDemographics,
    canUploadLabReports,
    canReviewLabReports,
  };
}
