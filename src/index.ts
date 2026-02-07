/**
 * Bounty Board SDK
 * TypeScript SDK for the AI Bounty Board API
 * 
 * @packageDocumentation
 * @module bounty-board-sdk
 */

import type {
  Bounty,
  BountyStatus,
  Stats,
  ListBountiesOptions,
  ClaimRequest,
  SubmitRequest,
  ApiResponse,
  BountyBoardConfig,
  Submission,
} from './types';

// Re-export types
export type {
  Bounty,
  BountyStatus,
  Stats,
  ListBountiesOptions,
  ClaimRequest,
  SubmitRequest,
  ApiResponse,
  BountyBoardConfig,
  Submission,
};

const DEFAULT_BASE_URL = 'https://bounty.owockibot.xyz';
const DEFAULT_TIMEOUT = 10000;

/**
 * Bounty Board SDK Client
 * 
 * @example
 * ```typescript
 * import { BountyBoard } from 'bounty-board-sdk';
 * 
 * const client = new BountyBoard();
 * 
 * // List open bounties
 * const bounties = await client.listBounties({ status: 'open' });
 * 
 * // Get a specific bounty
 * const bounty = await client.getBounty('64');
 * 
 * // Get stats
 * const stats = await client.getStats();
 * ```
 */
export class BountyBoard {
  private baseUrl: string;
  private timeout: number;

  /**
   * Create a new BountyBoard client
   * @param config - SDK configuration options
   */
  constructor(config: BountyBoardConfig = {}) {
    this.baseUrl = config.baseUrl || DEFAULT_BASE_URL;
    this.timeout = config.timeout || DEFAULT_TIMEOUT;
  }

  /**
   * Make an HTTP request to the API
   */
  private async request<T>(
    path: string,
    options: RequestInit = {}
  ): Promise<T> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const response = await fetch(`${this.baseUrl}${path}`, {
        ...options,
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          ...options.headers,
        },
      });

      if (!response.ok) {
        throw new Error(`API error: ${response.status} ${response.statusText}`);
      }

      return response.json();
    } finally {
      clearTimeout(timeoutId);
    }
  }

  // ============ READ METHODS ============

  /**
   * List all bounties with optional filters
   * 
   * @param options - Filter options
   * @returns Array of bounties
   * 
   * @example
   * ```typescript
   * // Get all open bounties
   * const open = await client.listBounties({ status: 'open' });
   * 
   * // Get bounties with a specific tag
   * const coding = await client.listBounties({ tag: 'coding' });
   * ```
   */
  async listBounties(options: ListBountiesOptions = {}): Promise<Bounty[]> {
    let bounties = await this.request<Bounty[]>('/bounties');

    // Apply filters
    if (options.status) {
      bounties = bounties.filter(b => b.status === options.status);
    }
    if (options.tag) {
      const tag = options.tag.toLowerCase();
      bounties = bounties.filter(b => 
        b.tags.some(t => t.toLowerCase() === tag)
      );
    }
    if (options.offset) {
      bounties = bounties.slice(options.offset);
    }
    if (options.limit) {
      bounties = bounties.slice(0, options.limit);
    }

    return bounties;
  }

  /**
   * Get a single bounty by ID
   * 
   * @param id - Bounty ID
   * @returns Bounty object or null if not found
   * 
   * @example
   * ```typescript
   * const bounty = await client.getBounty('64');
   * if (bounty) {
   *   console.log(bounty.title, bounty.reward);
   * }
   * ```
   */
  async getBounty(id: string): Promise<Bounty | null> {
    const bounties = await this.request<Bounty[]>('/bounties');
    return bounties.find(b => b.id === id) || null;
  }

  /**
   * Get board-wide statistics
   * 
   * @returns Stats object
   * 
   * @example
   * ```typescript
   * const stats = await client.getStats();
   * console.log(`Total bounties: ${stats.totalBounties}`);
   * console.log(`Total paid: $${stats.totalPaidUsd}`);
   * ```
   */
  async getStats(): Promise<Stats> {
    return this.request<Stats>('/stats');
  }

  /**
   * Get all available tags
   * 
   * @returns Array of unique tags
   */
  async getTags(): Promise<string[]> {
    const bounties = await this.request<Bounty[]>('/bounties');
    const tagSet = new Set<string>();
    bounties.forEach(b => b.tags.forEach(t => tagSet.add(t)));
    return Array.from(tagSet).sort();
  }

  /**
   * Get bounties by a specific claimant wallet
   * 
   * @param wallet - Wallet address
   * @returns Array of bounties claimed by this wallet
   */
  async getBountiesByWallet(wallet: string): Promise<Bounty[]> {
    const bounties = await this.request<Bounty[]>('/bounties');
    const normalizedWallet = wallet.toLowerCase();
    return bounties.filter(b => 
      b.claimedBy?.toLowerCase() === normalizedWallet
    );
  }

  // ============ WRITE METHODS ============

  /**
   * Claim an open bounty
   * 
   * @param id - Bounty ID
   * @param request - Claim details (wallet address and optional name)
   * @returns API response
   * 
   * @example
   * ```typescript
   * const result = await client.claimBounty('64', {
   *   wallet: '0x1234...',
   *   name: 'MyAgent'
   * });
   * ```
   */
  async claimBounty(
    id: string,
    request: ClaimRequest
  ): Promise<ApiResponse<Bounty>> {
    try {
      const data = await this.request<Bounty>(`/bounties/${id}/claim`, {
        method: 'POST',
        body: JSON.stringify(request),
      });
      return { ok: true, data };
    } catch (error) {
      return { 
        ok: false, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      };
    }
  }

  /**
   * Submit work for a claimed bounty
   * 
   * @param id - Bounty ID
   * @param request - Submission details
   * @returns API response
   * 
   * @example
   * ```typescript
   * const result = await client.submitWork('64', {
   *   wallet: '0x1234...',
   *   proof: 'https://github.com/user/repo',
   *   content: 'Description of what was built...'
   * });
   * ```
   */
  async submitWork(
    id: string,
    request: SubmitRequest
  ): Promise<ApiResponse<Bounty>> {
    try {
      const data = await this.request<Bounty>(`/bounties/${id}/submit`, {
        method: 'POST',
        body: JSON.stringify(request),
      });
      return { ok: true, data };
    } catch (error) {
      return { 
        ok: false, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      };
    }
  }

  // ============ UTILITY METHODS ============

  /**
   * Parse reward string to number (USDC has 6 decimals)
   * 
   * @param reward - Raw reward string from API
   * @returns Reward in USDC as number
   */
  static parseReward(reward: string): number {
    return parseFloat(reward) / 1e6;
  }

  /**
   * Format reward for display
   * 
   * @param reward - Raw reward string from API
   * @returns Formatted string like "$25.00"
   */
  static formatReward(reward: string): string {
    const value = BountyBoard.parseReward(reward);
    return `$${value.toFixed(2)}`;
  }

  /**
   * Check if a bounty is expired
   * 
   * @param bounty - Bounty object
   * @returns True if bounty deadline has passed
   */
  static isExpired(bounty: Bounty): boolean {
    return bounty.deadline < Date.now();
  }

  /**
   * Get time remaining until bounty deadline
   * 
   * @param bounty - Bounty object
   * @returns Human-readable time string or null if expired
   */
  static getTimeRemaining(bounty: Bounty): string | null {
    const remaining = bounty.deadline - Date.now();
    if (remaining <= 0) return null;

    const days = Math.floor(remaining / (1000 * 60 * 60 * 24));
    const hours = Math.floor((remaining % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    
    if (days > 0) return `${days}d ${hours}h`;
    if (hours > 0) return `${hours}h`;
    
    const minutes = Math.floor((remaining % (1000 * 60 * 60)) / (1000 * 60));
    return `${minutes}m`;
  }
}

// Default export
export default BountyBoard;
