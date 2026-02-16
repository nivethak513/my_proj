/**
 * Per-module API functions — replaces all supabase.from() calls.
 */
import { api } from "./client";

const V1 = "/api/v1";

// ── Patients ────────────────────────────────
export const patientsApi = {
    list: () => api.get<any[]>(`${V1}/patients`),
    get: (id: string) => api.get<any>(`${V1}/patients/${id}`),
    create: (data: any) => api.post<any>(`${V1}/patients`, data),
    update: (id: string, data: any) => api.put<any>(`${V1}/patients/${id}`, data),
    delete: (id: string) => api.delete(`${V1}/patients/${id}`),
};

// ── Visits ──────────────────────────────────
export const visitsApi = {
    list: () => api.get<any[]>(`${V1}/visits`),
    get: (id: string) => api.get<any>(`${V1}/visits/${id}`),
    byPatient: (patientId: string) => api.get<any[]>(`${V1}/visits/by-patient/${patientId}`),
    create: (data: any) => api.post<any>(`${V1}/visits`, data),
    update: (id: string, data: any) => api.put<any>(`${V1}/visits/${id}`, data),
    delete: (id: string) => api.delete(`${V1}/visits/${id}`),
};

// ── Clinical ────────────────────────────────
export const clinicalApi = {
    notes: {
        list: () => api.get<any[]>(`${V1}/clinical/notes`),
        byVisit: (visitId: string) => api.get<any[]>(`${V1}/clinical/notes/by-visit/${visitId}`),
        byMrn: (mrn: string) => api.get<any[]>(`${V1}/clinical/notes/by-mrn/${mrn}`),
        create: (data: any) => api.post<any>(`${V1}/clinical/notes`, data),
        update: (id: string, data: any) => api.put<any>(`${V1}/clinical/notes/${id}`, data),
    },
    vitals: {
        list: () => api.get<any[]>(`${V1}/clinical/vitals`),
        byVisit: (visitId: string) => api.get<any[]>(`${V1}/clinical/vitals/by-visit/${visitId}`),
        byMrn: (mrn: string) => api.get<any[]>(`${V1}/clinical/vitals/by-mrn/${mrn}`),
        create: (data: any) => api.post<any>(`${V1}/clinical/vitals`, data),
    },
    allergies: {
        list: () => api.get<any[]>(`${V1}/clinical/allergies`),
        byPatient: (patientId: string) => api.get<any[]>(`${V1}/clinical/allergies/by-patient/${patientId}`),
        create: (data: any) => api.post<any>(`${V1}/clinical/allergies`, data),
        update: (id: string, data: any) => api.put<any>(`${V1}/clinical/allergies/${id}`, data),
    },
};

// ── Medications ─────────────────────────────
export const medicationsApi = {
    orders: {
        list: () => api.get<any[]>(`${V1}/medications/orders`),
        byPatient: (patientId: string) => api.get<any[]>(`${V1}/medications/orders/by-patient/${patientId}`),
        create: (data: any) => api.post<any>(`${V1}/medications/orders`, data),
        update: (id: string, data: any) => api.put<any>(`${V1}/medications/orders/${id}`, data),
    },
    administrations: {
        list: () => api.get<any[]>(`${V1}/medications/administrations`),
        create: (data: any) => api.post<any>(`${V1}/medications/administrations`, data),
    },
    medicationList: {
        list: () => api.get<any[]>(`${V1}/medications/list`),
        create: (data: any) => api.post<any>(`${V1}/medications/list`, data),
        delete: (id: string) => api.delete(`${V1}/medications/list/${id}`),
    },
};

// ── Laboratory ──────────────────────────────
export const laboratoryApi = {
    orders: {
        list: () => api.get<any[]>(`${V1}/laboratory/orders`),
        byPatient: (patientId: string) => api.get<any[]>(`${V1}/laboratory/orders/by-patient/${patientId}`),
        create: (data: any) => api.post<any>(`${V1}/laboratory/orders`, data),
        update: (id: string, data: any) => api.put<any>(`${V1}/laboratory/orders/${id}`, data),
    },
    results: {
        list: () => api.get<any[]>(`${V1}/laboratory/results`),
        byOrder: (orderId: string) => api.get<any[]>(`${V1}/laboratory/results/by-order/${orderId}`),
        create: (data: any) => api.post<any>(`${V1}/laboratory/results`, data),
    },
    samples: {
        list: () => api.get<any[]>(`${V1}/laboratory/samples`),
        create: (data: any) => api.post<any>(`${V1}/laboratory/samples`, data),
    },
    testNames: {
        list: () => api.get<any[]>(`${V1}/laboratory/test-names`),
        create: (data: any) => api.post<any>(`${V1}/laboratory/test-names`, data),
        delete: (id: string) => api.delete(`${V1}/laboratory/test-names/${id}`),
    },
};

// ── Radiology ───────────────────────────────
export const radiologyApi = {
    orders: {
        list: () => api.get<any[]>(`${V1}/radiology/orders`),
        byPatient: (patientId: string) => api.get<any[]>(`${V1}/radiology/orders/by-patient/${patientId}`),
        create: (data: any) => api.post<any>(`${V1}/radiology/orders`, data),
        update: (id: string, data: any) => api.put<any>(`${V1}/radiology/orders/${id}`, data),
    },
    reports: {
        list: () => api.get<any[]>(`${V1}/radiology/reports`),
        byOrder: (orderId: string) => api.get<any[]>(`${V1}/radiology/reports/by-order/${orderId}`),
        create: (data: any) => api.post<any>(`${V1}/radiology/reports`, data),
    },
    procedures: {
        list: () => api.get<any[]>(`${V1}/radiology/procedures`),
        create: (data: any) => api.post<any>(`${V1}/radiology/procedures`, data),
        delete: (id: string) => api.delete(`${V1}/radiology/procedures/${id}`),
    },
};

// ── Billing ─────────────────────────────────
export const billingApi = {
    invoices: {
        list: () => api.get<any[]>(`${V1}/billing/invoices`),
        create: (data: any) => api.post<any>(`${V1}/billing/invoices`, data),
        update: (id: string, data: any) => api.put<any>(`${V1}/billing/invoices/${id}`, data),
    },
    payments: {
        list: () => api.get<any[]>(`${V1}/billing/payments`),
        create: (data: any) => api.post<any>(`${V1}/billing/payments`, data),
    },
    claims: {
        list: () => api.get<any[]>(`${V1}/billing/claims`),
        create: (data: any) => api.post<any>(`${V1}/billing/claims`, data),
    },
};

// ── Queue ───────────────────────────────────
export const queueApi = {
    list: () => api.get<any[]>(`${V1}/queue`),
    create: (data: any) => api.post<any>(`${V1}/queue`, data),
    update: (id: string, data: any) => api.put<any>(`${V1}/queue/${id}`, data),
};

// ── Appointments ────────────────────────────
export const appointmentsApi = {
    list: () => api.get<any[]>(`${V1}/appointments`),
    create: (data: any) => api.post<any>(`${V1}/appointments`, data),
    update: (id: string, data: any) => api.put<any>(`${V1}/appointments/${id}`, data),
};

// ── Infrastructure ──────────────────────────
export const infrastructureApi = {
    hospitals: {
        list: () => api.get<any[]>(`${V1}/infrastructure/hospitals`),
        create: (data: any) => api.post<any>(`${V1}/infrastructure/hospitals`, data),
    },
    departments: {
        list: () => api.get<any[]>(`${V1}/infrastructure/departments`),
        create: (data: any) => api.post<any>(`${V1}/infrastructure/departments`, data),
    },
    wards: {
        list: () => api.get<any[]>(`${V1}/infrastructure/wards`),
        create: (data: any) => api.post<any>(`${V1}/infrastructure/wards`, data),
    },
    beds: {
        list: () => api.get<any[]>(`${V1}/infrastructure/beds`),
        create: (data: any) => api.post<any>(`${V1}/infrastructure/beds`, data),
    },
};

// ── Users ───────────────────────────────────
export const usersApi = {
    list: () => api.get<any[]>(`${V1}/users`),
    get: (id: string) => api.get<any>(`${V1}/users/${id}`),
    create: (data: any) => api.post<any>(`${V1}/users`, data),
    update: (id: string, data: any) => api.put<any>(`${V1}/users/${id}`, data),
    delete: (id: string) => api.delete(`${V1}/users/${id}`),
    roles: (userId: string) => api.get<any[]>(`${V1}/users/${userId}/roles`),
};

// ── RBAC ────────────────────────────────────
export const rbacApi = {
    list: () => api.get<any[]>(`${V1}/rbac/permissions`),
    create: (data: any) => api.post<any>(`${V1}/rbac/permissions`, data),
    update: (id: string, data: any) => api.put<any>(`${V1}/rbac/permissions/${id}`, data),
};

// ── Profile ─────────────────────────────────
export const profileApi = {
    get: () => api.get<any>(`${V1}/profile`),
    update: (data: any) => api.put<any>(`${V1}/profile`, data),
    uploadAvatar: (file: File) => api.upload<any>(`${V1}/profile/avatar`, file),
};

// ── Printers & Labels ───────────────────────
export const printersApi = {
    list: () => api.get<any[]>(`${V1}/printers`),
    create: (data: any) => api.post<any>(`${V1}/printers`, data),
    labels: {
        list: () => api.get<any[]>(`${V1}/printers/labels`),
        create: (data: any) => api.post<any>(`${V1}/printers/labels`, data),
        update: (id: string, data: any) => api.put<any>(`${V1}/printers/labels/${id}`, data),
        delete: (id: string) => api.delete(`${V1}/printers/labels/${id}`),
    },
    jobs: {
        list: () => api.get<any[]>(`${V1}/printers/jobs`),
        create: (data: any) => api.post<any>(`${V1}/printers/jobs`, data),
    },
};

// ── Settings ────────────────────────────────
export const settingsApi = {
    list: (category?: string) =>
        api.get<any[]>(`${V1}/settings${category ? `?category=${category}` : ""}`),
    upsert: (data: any) => api.post<any>(`${V1}/settings`, data),
};

// ── Audit ───────────────────────────────────
export const auditApi = {
    list: (action?: string) =>
        api.get<any[]>(`${V1}/audit${action ? `?action=${action}` : ""}`),
    create: (data: any) => api.post<any>(`${V1}/audit`, data),
};

// ── Dashboard ───────────────────────────────
export const dashboardApi = {
    stats: () => api.get<any>(`${V1}/dashboard/stats`),
    activity: () => api.get<any[]>(`${V1}/dashboard/activity`),
};
