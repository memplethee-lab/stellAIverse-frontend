/**
 * AI Provider Orchestration Service
 * Manages multiple AI providers, orchestrates requests, and handles fallback/consensus
 */

import {
  AIProvider,
  AIProviderType,
  OrchestrationResult,
  ProviderResponse,
  ConsensusResult,
  FallbackConfig,
  ProviderSettings,
  BatchResponse,
  HealthCheckResult,
  ProviderStatus,
  ProviderRequest,
  BatchRequest,
} from '../types';

/**
 * Main orchestration service for managing multiple AI providers
 */
export class ProviderOrchestrationService {
  private providers: Map<string, AIProvider> = new Map();
  private settings: ProviderSettings | null = null;
  private cache: Map<string, OrchestrationResult> = new Map();
  private requestId = 0;

  /**
   * Initialize the service with providers and settings
   */
  async initialize(settings: ProviderSettings): Promise<void> {
    this.settings = settings;
    settings.providers.forEach((provider) => {
      this.providers.set(provider.id, provider);
    });
    
    // Perform health checks for all enabled providers
    await this.performHealthChecks();
  }

  /**
   * Add or update a provider
   */
  addProvider(provider: AIProvider): void {
    this.providers.set(provider.id, provider);
    if (this.settings) {
      this.settings.providers = Array.from(this.providers.values());
    }
  }

  /**
   * Remove a provider
   */
  removeProvider(providerId: string): void {
    this.providers.delete(providerId);
    if (this.settings) {
      this.settings.providers = Array.from(this.providers.values());
    }
  }

  /**
   * Enable/disable a provider
   */
  toggleProvider(providerId: string, enabled: boolean): void {
    const provider = this.providers.get(providerId);
    if (provider) {
      provider.isEnabled = enabled;
    }
  }

  /**
   * Get all providers
   */
  getProviders(): AIProvider[] {
    return Array.from(this.providers.values());
  }

  /**
   * Get enabled providers only
   */
  getEnabledProviders(): AIProvider[] {
    return Array.from(this.providers.values()).filter((p) => p.isEnabled);
  }

  /**
   * Get primary provider
   */
  getPrimaryProvider(): AIProvider | null {
    const providers = Array.from(this.providers.values());
    const primary = providers.find((p) => p.isPrimary && p.isEnabled);
    return primary || providers[0] || null;
  }

  /**
   * Execute request against a single provider
   */
  private async executeProviderRequest(
    provider: AIProvider,
    request: ProviderRequest,
  ): Promise<ProviderResponse> {
    const startTime = Date.now();

    try {
      // Call provider API
      const response = await this.callProviderAPI(provider, request);
      const latency = Date.now() - startTime;

      return {
        providerId: provider.id,
        providerName: provider.displayName,
        content: response.content,
        model: response.model || provider.name,
        tokensUsed: response.tokensUsed,
        latency,
        timestamp: new Date().toISOString(),
        confidence: response.confidence || 0.9,
        status: 'success',
      };
    } catch (error) {
      const latency = Date.now() - startTime;
      return {
        providerId: provider.id,
        providerName: provider.displayName,
        content: '',
        latency,
        timestamp: new Date().toISOString(),
        status: 'error',
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Execute parallel requests to multiple providers
   */
  async executeParallel(
    prompt: string,
    providerIds: string[],
    timeout: number = 30000,
  ): Promise<ProviderResponse[]> {
    const providers = providerIds
      .map((id) => this.providers.get(id))
      .filter((p) => p !== undefined && p.isEnabled) as AIProvider[];

    const requests = providers.map((provider) =>
      this.executeProviderRequest(provider, {
        providerId: provider.id,
        prompt,
      }),
    );

    const results = await Promise.allSettled(requests);
    return results
      .filter((r) => r.status === 'fulfilled')
      .map((r) => (r as PromiseFulfilledResult<ProviderResponse>).value);
  }

  /**
   * Execute sequential requests with fallback
   */
  async executeSequential(
    prompt: string,
    providerIds: string[],
    maxAttempts: number = 3,
    timeoutMs: number = 10000,
  ): Promise<{ response: ProviderResponse; fallbackChain: string[] }> {
    const fallbackChain: string[] = [];
    let lastError: Error | null = null;

    for (let i = 0; i < Math.min(maxAttempts, providerIds.length); i++) {
      const providerId = providerIds[i];
      const provider = this.providers.get(providerId);

      if (!provider || !provider.isEnabled) {
        continue;
      }

      fallbackChain.push(providerId);

      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

        const response = await this.executeProviderRequest(provider, {
          providerId: provider.id,
          prompt,
        });

        clearTimeout(timeoutId);

        if (response.status === 'success') {
          response.isFallback = i > 0;
          return { response, fallbackChain };
        }

        lastError = new Error(response.error || 'Unknown error');
      } catch (error) {
        lastError = error instanceof Error ? error : new Error('Unknown error');
      }
    }

    throw new Error(
      `Fallback chain exhausted: ${lastError?.message || 'No providers available'}`,
    );
  }

  /**
   * Calculate consensus from multiple responses
   */
  private calculateConsensus(responses: ProviderResponse[]): ConsensusResult {
    const successfulResponses = responses.filter((r) => r.status === 'success');

    if (successfulResponses.length === 0) {
      return {
        agreementLevel: 0,
        agreingProviders: [],
        conflictingResponses: responses,
        overallConfidence: 0,
        timestamp: new Date().toISOString(),
      };
    }

    // Group responses by similarity (simple string matching for now)
    const contentGroups = new Map<string, ProviderResponse[]>();
    successfulResponses.forEach((response) => {
      const normalized = response.content.toLowerCase().trim();
      const key =
        contentGroups
          .get(normalized)?.at(0)?.content || response.content;
      if (!contentGroups.has(key)) {
        contentGroups.set(key, []);
      }
      contentGroups.get(key)!.push(response);
    });

    // Find the largest agreement group
    let largestGroup: ProviderResponse[] = [];
    let largestGroupContent = '';
    contentGroups.forEach((group, content) => {
      if (group.length > largestGroup.length) {
        largestGroup = group;
        largestGroupContent = content;
      }
    });

    const agreementLevel =
      (largestGroup.length / successfulResponses.length) * 100;
    const overallConfidence =
      largestGroup.reduce((sum, r) => sum + (r.confidence || 0), 0) /
      largestGroup.length;

    return {
      agreementLevel,
      agreingProviders: largestGroup.map((r) => r.providerId),
      conflictingResponses: responses.filter(
        (r) => !largestGroup.includes(r),
      ),
      consensusContent: largestGroupContent,
      overallConfidence,
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * Execute orchestrated request with multiple providers, fallback, and consensus
   */
  async executeOrchestrated(
    prompt: string,
    selectedProviderIds?: string[],
    systemPrompt?: string,
  ): Promise<OrchestrationResult> {
    const requestId = `req-${++this.requestId}-${Date.now()}`;
    const startTime = Date.now();

    if (!this.settings) {
      throw new Error('Service not initialized');
    }

    // Determine which providers to use
    const providerIds = selectedProviderIds?.length
      ? selectedProviderIds
      : this.settings.defaultProviders;
    const providers = providerIds
      .map((id) => this.providers.get(id))
      .filter((p) => p !== undefined && p.isEnabled) as AIProvider[];

    if (providers.length === 0) {
      throw new Error('No enabled providers available');
    }

    let providerResponses: ProviderResponse[] = [];
    let primaryResponse: ProviderResponse | undefined;
    let fallbackUsed = false;
    let fallbackChain: string[] = [];

    try {
      // Try parallel execution first
      const parallelProviderIds = providers.map((p) => p.id);
      providerResponses = await this.executeParallel(
        prompt,
        parallelProviderIds,
        10000,
      );

      if (providerResponses.length > 0) {
        primaryResponse = providerResponses[0];
      }

      // If no responses, try fallback
      if (providerResponses.length === 0 && this.settings.enableFallback) {
        fallbackUsed = true;
        try {
          const { response, fallbackChain: chain } = await this.executeSequential(
            prompt,
            parallelProviderIds,
            this.settings.fallbackConfig.maxAttempts,
            this.settings.fallbackConfig.timeoutMs,
          );
          fallbackChain = chain;
          providerResponses = [response];
          primaryResponse = response;
        } catch (error) {
          // Fallback also failed, will be handled below
        }
      }
    } catch (error) {
      // Error handled below
    }

    // Calculate consensus if we have multiple responses
    let consensusResult: ConsensusResult | undefined;
    if (providerResponses.length > 1) {
      consensusResult = this.calculateConsensus(providerResponses);
    }

    const totalLatency = Date.now() - startTime;
    const success = providerResponses.length > 0;

    const result: OrchestrationResult = {
      requestId,
      prompt,
      providerResponses,
      primaryResponse,
      consensusResult,
      fallbackUsed,
      fallbackChain,
      selectedProviders:
        selectedProviderIds || this.settings.defaultProviders,
      totalLatency,
      timestamp: new Date().toISOString(),
      success,
      error: success ? undefined : 'All providers failed or timed out',
    };

    // Cache result
    this.cache.set(requestId, result);

    return result;
  }

  /**
   * Get cached orchestration result
   */
  getCachedResult(requestId: string): OrchestrationResult | null {
    return this.cache.get(requestId) || null;
  }

  /**
   * Perform health checks on all providers
   */
  async performHealthChecks(): Promise<HealthCheckResult[]> {
    const results: HealthCheckResult[] = [];

    for (const provider of this.providers.values()) {
      const startTime = Date.now();
      let isHealthy = false;
      let error: string | undefined;

      try {
        // Simple health check - try a minimal API call
        await this.callProviderAPI(provider, {
          providerId: provider.id,
          prompt: 'ping',
        });
        isHealthy = true;
      } catch (err) {
        isHealthy = false;
        error = err instanceof Error ? err.message : 'Unknown error';
      }

      const latency = Date.now() - startTime;
      provider.status = isHealthy ? ProviderStatus.Active : ProviderStatus.Error;
      provider.lastHealthCheck = new Date().toISOString();

      results.push({
        providerId: provider.id,
        isHealthy,
        latency,
        timestamp: new Date().toISOString(),
        error,
      });
    }

    return results;
  }

  /**
   * Mock API call to provider (implement with actual API calls)
   * This should be replaced with actual provider implementations
   */
  private async callProviderAPI(
    provider: AIProvider,
    request: ProviderRequest,
  ): Promise<{ content: string; model?: string; tokensUsed?: { prompt: number; completion: number; total: number }; confidence?: number }> {
    // This is a mock implementation
    // In production, you would make actual API calls to each provider
    // For example: OpenAI API, Grok API, Llama API, etc.

    return {
      content: `Response from ${provider.displayName}: [Mock response for: "${request.prompt}"]`,
      model: provider.name,
      tokensUsed: {
        prompt: 10,
        completion: 20,
        total: 30,
      },
      confidence: 0.95,
    };
  }

  /**
   * Clear cache
   */
  clearCache(): void {
    this.cache.clear();
  }

  /**
   * Export settings for persistence
   */
  exportSettings(): ProviderSettings | null {
    return this.settings;
  }

  /**
   * Update settings
   */
  updateSettings(settings: Partial<ProviderSettings>): void {
    if (this.settings) {
      this.settings = { ...this.settings, ...settings };
    }
  }
}

// Export singleton instance
export const providerOrchestrationService =
  new ProviderOrchestrationService();
