/**
 * ProviderSelector Component
 * UI component for selecting multiple providers
 */

import React from 'react';
import { AIProvider } from '../types';
import Card from '../../../components/Card';

interface ProviderSelectorProps {
  providers: AIProvider[];
  selectedProviderIds: string[];
  onSelectionChange: (providerId: string) => void;
  onSelectAll?: () => void;
  onDeselectAll?: () => void;
  disabled?: boolean;
}

export const ProviderSelector: React.FC<ProviderSelectorProps> = ({
  providers,
  selectedProviderIds,
  onSelectionChange,
  onSelectAll,
  onDeselectAll,
  disabled = false,
}) => {
  const enabledProviders = providers.filter((p) => p.isEnabled);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-white">Select Providers</h3>
        <div className="flex gap-2">
          {onSelectAll && (
            <button
              onClick={onSelectAll}
              className="px-3 py-1 text-sm bg-cosmic-purple/20 hover:bg-cosmic-purple/30 text-cosmic-purple rounded border border-cosmic-purple/50 transition-colors"
              disabled={disabled}
            >
              Select All
            </button>
          )}
          {onDeselectAll && (
            <button
              onClick={onDeselectAll}
              className="px-3 py-1 text-sm bg-cosmic-purple/20 hover:bg-cosmic-purple/30 text-cosmic-purple rounded border border-cosmic-purple/50 transition-colors"
              disabled={disabled}
            >
              Clear
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
        {enabledProviders.map((provider) => {
          const isSelected = selectedProviderIds.includes(provider.id);

          return (
            <label
              key={provider.id}
              className="flex items-center gap-3 p-3 rounded-lg border border-cosmic-purple/30 hover:border-cosmic-purple/60 cursor-pointer hover:bg-cosmic-purple/10 transition-all"
            >
              <input
                type="checkbox"
                checked={isSelected}
                onChange={() => onSelectionChange(provider.id)}
                disabled={disabled}
                className="w-4 h-4 cursor-pointer"
              />
              <div className="flex flex-col flex-1">
                <span className="text-white font-medium flex items-center gap-2">
                  {provider.icon} {provider.displayName}
                </span>
                <span className="text-xs text-cosmic-purple/60">
                  {provider.description}
                </span>
              </div>
              {provider.isPrimary && (
                <span className="text-xs bg-cosmic-purple/30 text-cosmic-purple px-2 py-1 rounded">
                  Primary
                </span>
              )}
            </label>
          );
        })}
      </div>

      {enabledProviders.length === 0 && (
        <div className="text-center py-8 text-cosmic-purple/60">
          No enabled providers available. Please enable providers in settings.
        </div>
      )}

      <div className="text-sm text-cosmic-purple/60">
        {selectedProviderIds.length} provider{selectedProviderIds.length !== 1 ? 's' : ''} selected
      </div>
    </div>
  );
};

export default ProviderSelector;
