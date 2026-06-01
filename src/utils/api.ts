/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// Simple fetch API wrappers with automatic token handling
export async function apiRequest(method: 'GET' | 'POST' | 'PUT' | 'DELETE', endpoint: string, body?: any) {
  const token = localStorage.getItem('manpower_admin_token');
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  };
  
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const config: RequestInit = {
    method,
    headers,
  };

  if (body) {
    config.body = JSON.stringify(body);
  }

  const response = await fetch(endpoint, config);

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || `Server responded with status ${response.status}`);
  }

  return response.json();
}
