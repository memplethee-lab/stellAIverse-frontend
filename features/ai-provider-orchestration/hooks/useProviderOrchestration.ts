/**
 * useProviderOrchestration Hook
 * Main hook for orchestrating multi-provider AI requests
 */

import { useCallback, useEffect, useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import {
  providerOrchestrationService,
  ProviderOrchestrationService,
} from '../services/ProviderOrchestrationService';
import { useProviderOrchestrationStore } from '../lib/store';
import {
  OrchestrationResult,
  AIProvider,
  ProviderSettings,
  HealthCheckResult,
  ProviderAnalytics,
} from '../types';

interface UseProviderOrchestrationOptions {
  enableAutoInit?: boolean;
  enableAnalytics?: boolean;
  cacheTime?: number;
}

export function useProviderOrchestration(
  options: UseProviderOrchestrationOptions = {},
) {
  const {
    enableAutoInit = true,
    enableAnalytics = true,
    cacheTime = 5 * 60 * 1000, // 5 minutes
  } = options;

  // Zustand store
  const store = useProviderOrchestrationStore();
  const [isInitialized, setIsInitialized] = useState(false);

  // Initialize service on mount
  useEffect(() => {
    if (enableAutoInit && !isInitialized) {
      initializeService();
    }
  }, [enableAutoInit, isInitialized]);

  const initializeService = useCallback(async () => {
    try {
      // Load settings from localStorage or use defaults
      const savedSettings = localStorage.getItem(
        'provider-orchestration-settings',
      );
      const settings: ProviderSettings = savedSettings
        ? JSON.parse(savedSettings)
        : {
            providers: getDefaultProviders(),
            defaultProviders: getDefaultProviders().map((p) => p.id),
            fallbackConfig: {
              enabled: true,
              strategy: 'sequential',
              maxAttempts: 3,
              timeoutMs: 10000,
              providers: getDefaultProviders().map((p) => p.id),
            },
            consensusThreshold: 70,
            enableAnalytics: enableAnalytics,
            enableFallback: true,
            lastUpdated: new Date().toISOString(),
          };

      await providerOrchestrationService.initialize(settings);
      store.setSettings(settings);
      store.setProviders(providerOrchestrationService.getProviders());
      setIsInitialized(true);
    } catch (error) {
      store.setError(
        error instanceof Error
          ? error.message
          : 'Failed to initialize service',
      );
    }
  }, [enableAnalytics, store]);

  // Execute orchestrated request
  const { mutate: execute, isPending: isExecuting } = useMutation({
    mutationFn: async (params: {
      prompt: string;
      providerIds?: string[];
      systemPrompt?: string;
    }) => {
      store.setLoading(true);
      store.setError(null);
      try {
        const result = await providerOrchestrationService.executeOrchestrated(
          params.prompt,
          params.providerIds || store.settings?.defaultProviders,
          params.systemPrompt,
        );

        // Update analytics
        if (enableAnalytics) {
          updateAnalyticsFromResult(result);
        }

        store.setCurrentResult(result);
        return result;
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : 'Unknown error';
        store.setError(errorMessage);
        throw error;
      } finally {
        store.setLoading(false);
      }
    },
  });

  // Execute parallel requests
  const { mutate: executeParallel, isPending: isParallelExecuting } =
    useMutation({
      mutationFn: async (params: {
        prompt: string;
        providerIds: string[];
        timeout?: number;
      }) => {
        store.setLoading(true);
        store.setError(null);
        try {
          const responses =
            await providerOrchestrationService.executeParallel(
              params.prompt,
              params.providerIds,
              params.timeout || 30000,
            );
          return responses;
        } catch (error) {
          const errorMessage =
            error instanceof Error ? error.message : 'Unknown error';
          store.setError(errorMessage);
          throw error;
        } finally {
          store.setLoading(false);
        }
      },
    });

  // Health checks
  const { mutate: performHealthChecks, isPending: isHealthChecking } =
    useMutation({
      mutationFn: async () => {
        const results = await providerOrchestrationService.performHealthChecks();
        store.updateHealthChecks(results);
        return results;
      },
    });

  // Provider management
  const addProvider = useCallback(
    (provider: AIProvider) => {
      providerOrchestrationService.addProvider(provider);
      store.addProvider(provider);
      saveSettingsToLocalStorage();
    },
    [store],
  );

  const removeProvider = useCallback(
    (providerId: string) => {
      providerOrchestrationService.removeProvider(providerId);
      store.removeProvider(providerId);
      saveSettingsToLocalStorage();
    },
    [store],
  );

  const toggleProvider = useCallback(
    (providerId: string, enabled: boolean) => {
      providerOrchestrationService.toggleProvider(providerId, enabled);
      store.toggleProvider(providerId, enabled);
      saveSettingsToLocalStorage();
    },
    [store],
  );

  const setPrimaryProvider = useCallback(
    (providerId: string) => {
      store.setPrimaryProvider(providerId);
      saveSettingsToLocalStorage();
    },
    [store],
  );

  // Selection management
  const setSelectedProviders = useCallback(
    (providerIds: string[]) => {
      store.setSelectedProviders(providerIds);
    },
    [store],
  );

  const toggleProviderSelection = useCallback(
    (providerId: string) => {
      store.toggleProviderSelection(providerId);
    },
    [store],
  );

  // Settings management
  const updateFallbackConfig = useCallback(
    (config: any) => {
      store.updateFallbackConfig(config);
      saveSettingsToLocalStorage();
    },
    [store],
  );

  const setConsensusThreshold = useCallback(
    (threshold: number) => {
      store.setConsensusThreshold(threshold);
      saveSettingsToLocalStorage();
    },
    [store],
  );

  const toggleFallback = useCallback(
    (enabled: boolean) => {
      store.toggleFallback(enabled);
      saveSettingsToLocalStorage();
    },
    [store],
  );

  // Helper functions
  const saveSettingsToLocalStorage = useCallback(() => {
    const settings = store.settings;
    if (settings) {
      localStorage.setItem(
        'provider-orchestration-settings',
        JSON.stringify(settings),
      );
    }
  }, [store.settings]);

  const updateAnalyticsFromResult = (result: OrchestrationResult) => {
    result.providerResponses.forEach((response) => {
      const providerId = response.providerId;
      const currentAnalytics = store.getAnalytics(providerId);

      const updatedAnalytics: ProviderAnalytics = {
        providerId,
        totalRequests: (currentAnalytics?.totalRequests || 0) + 1,
        successfulRequests:
          (currentAnalytics?.successfulRequests || 0) +
          (response.status === 'success' ? 1 : 0),
        failedRequests:
          (currentAnalytics?.failedRequests || 0) +
          (response.status === 'error' ? 1 : 0),
        averageLatency: result.totalLatency,
        averageTokens: response.tokensUsed?.total || 0,
        errorRate: 0, // Calculate based on total
        lastError: response.error,
        lastUpdated: new Date().toISOString(),
      };

      if (currentAnalytics) {
        updatedAnalytics.errorRate =
          (updatedAnalytics.failedRequests /
            updatedAnalytics.totalRequests) *
          100;
        updatedAnalytics.averageLatency =
          (currentAnalytics.averageLatency *
            currentAnalytics.totalRequests +
            result.totalLatency) /
          updatedAnalytics.totalRequests;
      }

      store.updateAnalytics(providerId, updatedAnalytics);
    });
  };

  return {
    // State
    providers: store.providers,
    settings: store.settings,
    selectedProviders: store.selectedProviders,
    currentResult: store.currentResult,
    isLoading: store.isLoading || isExecuting || isParallelExecuting,
    error: store.error,
    healthCheckResults: store.healthCheckResults,
    isInitialized,

    // Execution
    execute,
    executeParallel,
    performHealthChecks,
    isExecuting,
    isParallelExecuting,
    isHealthChecking,

    // Provider management
    addProvider,
    removeProvider,
    toggleProvider,
    setPrimaryProvider,

    // Selection
    setSelectedProviders,
    toggleProviderSelection,

    // Settings
    updateFallbackConfig,
    setConsensusThreshold,
    toggleFallback,

    // Utility
    getCachedResult: (requestId: string) =>
      providerOrchestrationService.getCachedResult(requestId),
    clearCache: () => providerOrchestrationService.clearCache(),
  };
}

/**
 * Get default providers for initialization
 */
function getDefaultProviders(): AIProvider[] {
  return [
    {
      id: 'openai',
      name: 'OpenAI',
      type: 'openai',
      displayName: 'OpenAI GPT-4',
      description: 'State-of-the-art language model',
      status: 'initializing',
      isEnabled: true,
      isPrimary: true,
      fallbackOrder: 1,
      icon: '🤖',
    },
    {
      id: 'grok',
      name: 'Grok',
      type: 'grok',
      displayName: 'Grok AI',
      description: 'Alternative AI provider',
      status: 'initializing',
      isEnabled: true,
      isPrimary: false,
      fallbackOrder: 2,
      icon: '⚡',
    },
    {
      id: 'llama',
      name: 'Llama',
      type: 'llama',
      displayName: 'Meta Llama',
      description: 'Open-source language model',
      status: 'initializing',
      isEnabled: true,
      isPrimary: false,
      fallbackOrder: 3,
      icon: '🦙',
    },
    {
      id: 'anthropic',
      name: 'Claude',
      type: 'anthropic',
      displayName: 'Anthropic Claude',
      description: 'Advanced AI assistant',
      status: 'initializing',
      isEnabled: false,
      isPrimary: false,
      fallbackOrder: 4,
      icon: '🧠',
    },
  ];
}
