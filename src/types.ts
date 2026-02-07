/**
 * Bounty Board SDK Types
 * @packageDocumentation
 */

/** Bounty status values */
export type BountyStatus = 
  | 'open' 
  | 'claimed' 
  | 'submitted' 
  | 'completed' 
  | 'payment_failed'
  | 'expired';

/** Submission to a bounty */
export interface Submission {
  id: string;
  proof: string;
  content: string;
  submittedAt: number;
}

/** Full bounty object from API */
export interface Bounty {
  id: string;
  uuid: string;
  title: string;
  description: string;
  reward: string;
  rewardFormatted: string;
  status: BountyStatus;
  tags: string[];
  requirements: string[];
  creator: string;
  claimedBy: string | null;
  claimerName?: string;
  deadline: number;
  createdAt: number;
  updatedAt: number;
  submissions: Submission[];
}

/** Board-wide statistics */
export interface Stats {
  totalBounties: number;
  openBounties: number;
  claimedBounties: number;
  completedBounties: number;
  totalRewardsUsd: number;
  totalPaidUsd: number;
  uniqueContributors: number;
  avgCompletionTimeHours: number;
}

/** Options for listing bounties */
export interface ListBountiesOptions {
  status?: BountyStatus;
  tag?: string;
  limit?: number;
  offset?: number;
}

/** Claim bounty request */
export interface ClaimRequest {
  wallet: string;
  name?: string;
}

/** Submit work request */
export interface SubmitRequest {
  wallet: string;
  proof: string;
  content: string;
}

/** API response wrapper */
export interface ApiResponse<T> {
  ok: boolean;
  data?: T;
  error?: string;
}

/** SDK configuration */
export interface BountyBoardConfig {
  /** Base URL for the API (default: https://bounty.owockibot.xyz) */
  baseUrl?: string;
  /** Request timeout in ms (default: 10000) */
  timeout?: number;
}
