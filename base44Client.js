import { createClient } from '@base44/sdk';
// import { getAccessToken } from '@base44/sdk/utils/auth-utils';

// Create a client with authentication required
export const base44 = createClient({
  appId: "68c2e2f7acba955c94e06513", 
  requiresAuth: true // Ensure authentication is required for all operations
});
