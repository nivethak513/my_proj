/**
 * API Layer — Central re-export.
 * Import from here: import { patientsApi, authApi } from "@/api";
 */
export { api, getAccessToken, clearTokens, setTokens } from "./client";
export { authApi } from "./auth";
export type { TokenResponse, UserInfo } from "./auth";
export {
    patientsApi,
    visitsApi,
    clinicalApi,
    medicationsApi,
    laboratoryApi,
    radiologyApi,
    billingApi,
    queueApi,
    appointmentsApi,
    infrastructureApi,
    usersApi,
    rbacApi,
    profileApi,
    printersApi,
    settingsApi,
    auditApi,
    dashboardApi,
} from "./modules";
