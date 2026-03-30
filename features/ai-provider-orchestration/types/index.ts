/**
 * AI Provider Orchestration Types
 * Defines interfaces and types for multi-provider AI compute orchestration
 */

/**
 * Supported AI provider types
 */
export type AIProviderType = 'openai' | 'grok' | 'llama' | 'anthropic' | 'custom';

/**
 * Provider status enumeration
 */
export enum ProviderStatus {
  Active = 'active',
  Inactive = 'inactive',
  Error = 'error',
  Initializing = 'initializing',
}

/**
 * Core Provider Configuration
 */
export interface AIProvider {
  id: string;
  name: string;
  type: AIProviderType;
  displayName: string;
  description: string;
  icon?: string;
  status: ProviderStatus;
  apiKey?: string;
  endpoint?: string;
  isEnabled: boolean;
  isPrimary: boolean;
  fallbackOrder: number;
  config?: Record<string, unknown>;
  lastHealthCheck?: string;
  healthCheckInterval?: number; // in milliseconds
}

/**
 * Provider response configuration and metadata
 */
export interface ProviderRequest {
  providerId: string;
  prompt: string;
  model?: string;
  temperature?: number;
  maxTokens?: number;
  systemPrompt?: string;
  metadata?: Record<string, unknown>;
}

/**
 * Single provider response
 */
export interface ProviderResponse {
  providerId: string;
  providerName: string;
  content: string;
  model?: string;
  tokensUsed?: {
    prompt: number;
    completion: number;
    total: number;
  };
  latency: number; // milliseconds
  timestamp: string;
  confidence?: number;
  error?: string;
  isFallback?: boolean;
  status: 'success' | 'error' | 'timeout';
}

/**
 * Consensus result from multiple providers
 */
export interface ConsensusResult {
  agreementLevel: number; // 0-100 percentage
  agreingProviders: string[];
  conflictingResponses: ProviderResponse[];
  consensusContent?: string;
  overallConfidence: number;
  timestamp: string;
}

/**
 * Fallback configuration and execution
 */
export interface FallbackConfig {
  enabled: boolean;
  strategy: 'sequential' | 'parallel';
  maxAttempts: number;
  timeoutMs: number;
  providers: string[]; // ordered list of provider IDs
}

/**
 * Orchestration result combining all provider responses
 */
export interface OrchestrationResult {
  requestId: string;
  prompt: string;
  providerResponses: ProviderResponse[];
  primaryResponse?: ProviderResponse;
  consensusResult?: ConsensusResult;
  fallbackUsed: boolean;
  fallbackChain: string[]; // sequence of providers tried
  selectedProviders: string[];
  totalLatency: number;
  timestamp: string;
  success: boolean;
  error?: string;
}

/**
 * Provider comparison result
 */
export interface ProviderComparison {
  requestId: string;
  providers: AIProvider[];
  responses: ProviderResponse[];
  metrics: {
    averageLatency: number;
    averageTokens: number;
    successRate: number;
    costEstimate?: Record<string, number>;
  };
  recommendations: string[];
}

/**
 * Provider settings persisted in storage
 */
export interface ProviderSettings {
  providers: AIProvider[];
  defaultProviders: string[]; // IDs
  fallbackConfig: FallbackConfig;
  consensusThreshold: number; // 0-100
  enableAnalytics: boolean;
  enableFallback: boolean;
  lastUpdated: string;
}

/**
 * Parallel request batch for fetching from multiple providers
 */
export interface BatchRequest {
  requestId: string;
  prompt: string;
  providers: AIProvider[];
  timeout: number;
  systemPrompt?: string;
  metadata?: Record<string, unknown>;
}

/**
 * Batch response combining all provider results
 */
export interface BatchResponse {
  requestId: string;
  responses: ProviderResponse[];
  batchLatency: number;
  timestamp: string;
}

/**
 * Analytics data for provider performance
 */
export interface ProviderAnalytics {
  providerId: string;
  totalRequests: number;
  successfulRequests: number;
  failedRequests: number;
  averageLatency: number;
  averageTokens: number;
  errorRate: number;
  lastError?: string;
  lastUpdated: string;
}

/**
 * Health check result
 */
export interface HealthCheckResult {
  providerId: string;
  isHealthy: boolean;
  latency: number;
  timestamp: string;
  error?: string;
}
