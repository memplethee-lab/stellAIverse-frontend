/**
 * Provider Orchestration Store (Zustand)
 * Central state management for multi-provider AI orchestration
 */

import { create } from 'zustand';
import {
  AIProvider,
  OrchestrationResult,
  ProviderSettings,
  ProviderAnalytics,
  HealthCheckResult,
  ProviderStatus,
  FallbackConfig,
} from '../types';

interface ProviderOrchestrationStore {
  // State
  providers: AIProvider[];
  settings: ProviderSettings | null;
  selectedProviders: string[];
  currentResult: OrchestrationResult | null;
  isLoading: boolean;
  error: string | null;
  analytics: Map<string, ProviderAnalytics>;
  healthCheckResults: HealthCheckResult[];

  // Actions
  setProviders: (providers: AIProvider[]) => void;
  setSettings: (settings: ProviderSettings) => void;
  addProvider: (provider: AIProvider) => void;
  removeProvider: (providerId: string) => void;
  updateProvider: (provider: AIProvider) => void;
  toggleProvider: (providerId: string, enabled: boolean) => void;
  setPrimaryProvider: (providerId: string) => void;

  // Selection
  setSelectedProviders: (providerIds: string[]) => void;
  toggleProviderSelection: (providerId: string) => void;

  // Execution
  setLoading: (loading: boolean) => void;
  setCurrentResult: (result: OrchestrationResult | null) => void;
  setError: (error: string | null) => void;

  // Settings
  updateFallbackConfig: (config: Partial<FallbackConfig>) => void;
  setConsensusThreshold: (threshold: number) => void;
  toggleFallback: (enabled: boolean) => void;

  // Analytics
  updateAnalytics: (providerId: string, analytics: ProviderAnalytics) => void;
  getAnalytics: (providerId: string) => ProviderAnalytics | null;
  updateHealthChecks: (results: HealthCheckResult[]) => void;

  // Utility
  reset: () => void;
}

const initialSettings: ProviderSettings = {
  providers: [],
  defaultProviders: [],
  fallbackConfig: {
    enabled: true,
    strategy: 'sequential',
    maxAttempts: 3,
    timeoutMs: 10000,
    providers: [],
  },
  consensusThreshold: 70,
  enableAnalytics: true,
  enableFallback: true,
  lastUpdated: new Date().toISOString(),
};

export const useProviderOrchestrationStore =
  create<ProviderOrchestrationStore>((set, get) => ({
    // Initial state
    providers: [],
    settings: initialSettings,
    selectedProviders: [],
    currentResult: null,
    isLoading: false,
    error: null,
    analytics: new Map(),
    healthCheckResults: [],

    // Provider management
    setProviders: (providers) => set({ providers }),
    
    setSettings: (settings) => set({ settings }),
    
    addProvider: (provider) =>
      set((state) => ({
        providers: [...state.providers, provider],
      })),
    
    removeProvider: (providerId) =>
      set((state) => ({
        providers: state.providers.filter((p) => p.id !== providerId),
      })),
    
    updateProvider: (provider) =>
      set((state) => ({
        providers: state.providers.map((p) =>
          p.id === provider.id ? provider : p,
        ),
      })),
    
    toggleProvider: (providerId, enabled) =>
      set((state) => ({
        providers: state.providers.map((p) =>
          p.id === providerId ? { ...p, isEnabled: enabled } : p,
        ),
      })),
    
    setPrimaryProvider: (providerId) =>
      set((state) => ({
        providers: state.providers.map((p) => ({
          ...p,
          isPrimary: p.id === providerId,
        })),
      })),

    // Provider selection
    setSelectedProviders: (providerIds) => set({ selectedProviders: providerIds }),
    
    toggleProviderSelection: (providerId) =>
      set((state) => {
        const selected = state.selectedProviders.includes(providerId)
          ? state.selectedProviders.filter((id) => id !== providerId)
          : [...state.selectedProviders, providerId];
        return { selectedProviders: selected };
      }),

    // Execution state
    setLoading: (loading) => set({ isLoading: loading }),
    
    setCurrentResult: (result) => set({ currentResult: result }),
    
    setError: (error) => set({ error }),

    // Settings management
    updateFallbackConfig: (config) =>
      set((state) => ({
        settings: state.settings
          ? {
              ...state.settings,
              fallbackConfig: {
                ...state.settings.fallbackConfig,
                ...config,
              },
            }
          : null,
      })),
    
    setConsensusThreshold: (threshold) =>
      set((state) => ({
        settings: state.settings
          ? { ...state.settings, consensusThreshold: threshold }
          : null,
      })),
    
    toggleFallback: (enabled) =>
      set((state) => ({
        settings: state.settings
          ? { ...state.settings, enableFallback: enabled }
          : null,
      })),

    // Analytics
    updateAnalytics: (providerId, analytics) =>
      set((state) => {
        const newAnalytics = new Map(state.analytics);
        newAnalytics.set(providerId, analytics);
        return { analytics: newAnalytics };
      }),
    
    getAnalytics: (providerId) => get().analytics.get(providerId) || null,
    
    updateHealthChecks: (results) => set({ healthCheckResults: results }),

    // Utility
    reset: () =>
      set({
        providers: [],
        settings: initialSettings,
        selectedProviders: [],
        currentResult: null,
        isLoading: false,
        error: null,
        analytics: new Map(),
        healthCheckResults: [],
      }),
  }));
