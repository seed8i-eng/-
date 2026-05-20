/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface User {
  id: number;
  username: string;
  user_code: string;
  balance: number;
  iqd_balance: number;
  completedTasks: number;
  vipLevel: number;
  membership_level: number;
  membership_expiry?: string;
  last_membership_claim?: string;
  role: 'user' | 'admin';
  createdAt: string;
}

export interface AppSettings {
  usdtWalletAddress: string;
}

export interface TaskResponse {
  success: boolean;
  newBalance: number;
  completedTasks: number;
  message?: string;
}
