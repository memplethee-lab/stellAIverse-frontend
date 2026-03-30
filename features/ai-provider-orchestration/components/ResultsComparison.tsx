/**
 * ResultsComparison Component
 * Displays and compares results from multiple providers
 */

import React, { useState } from 'react';
import {
  OrchestrationResult,
  ProviderResponse,
  ConsensusResult,
} from '../types';
import Card from '../../../components/Card';

interface ResultsComparisonProps {
  result: OrchestrationResult | null;
  isLoading?: boolean;
}

export const ResultsComparison: React.FC<ResultsComparisonProps> = ({
  result,
  isLoading = false,
}) => {
  const [expandedProvider, setExpandedProvider] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'cards' | 'consensus' | 'comparison'>(
    'cards',
  );

  if (isLoading) {
    return (
      <Card className="animate-pulse">
        <div className="space-y-4">
          <div className="h-8 bg-cosmic-purple/10 rounded w-1/2"></div>
          <div className="space-y-2">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-24 bg-cosmic-purple/10 rounded"></div>
            ))}
          </div>
        </div>
      </Card>
    );
  }

  if (!result) {
    return (
      <Card>
        <div className="text-center py-8 text-cosmic-purple/60">
          No results yet. Execute a request to see results from providers.
        </div>
      </Card>
    );
  }

  const successfulResponses = result.providerResponses.filter(
    (r) => r.status === 'success',
  );
  const failedResponses = result.providerResponses.filter(
    (r) => r.status === 'error',
  );

  return (
    <div className="space-y-4">
      {/* Header with metadata */}
      <Card className="p-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div>
            <div className="text-xs text-cosmic-purple/60 uppercase tracking-wide">
              Total Latency
            </div>
            <div className="text-xl font-bold text-cosmic-purple">
              {result.totalLatency}ms
            </div>
          </div>
          <div>
            <div className="text-xs text-cosmic-purple/60 uppercase tracking-wide">
              Providers Used
            </div>
            <div className="text-xl font-bold text-cosmic-purple">
              {successfulResponses.length}/{result.selectedProviders.length}
            </div>
          </div>
          <div>
            <div className="text-xs text-cosmic-purple/60 uppercase tracking-wide">
              Status
            </div>
            <div
              className={`text-xl font-bold ${
                result.success ? 'text-green-400' : 'text-red-400'
              }`}
            >
              {result.success ? 'Success' : 'Failed'}
            </div>
          </div>
          <div>
            <div className="text-xs text-cosmic-purple/60 uppercase tracking-wide">
              Mode
            </div>
            <div className="text-xl font-bold text-cosmic-purple">
              {result.fallbackUsed ? 'Fallback' : 'Primary'}
            </div>
          </div>
        </div>
      </Card>

      {/* View mode selector */}
      <div className="flex gap-2">
        {['cards', 'consensus', 'comparison'].map((mode) => (
          <button
            key={mode}
            onClick={() => setViewMode(mode as any)}
            className={`px-4 py-2 rounded capitalize font-medium transition-colors ${
              viewMode === mode
                ? 'bg-cosmic-purple text-black'
                : 'bg-cosmic-purple/20 text-cosmic-purple hover:bg-cosmic-purple/30'
            }`}
          >
            {mode}
          </button>
        ))}
      </div>

      {/* Consensus view */}
      {viewMode === 'consensus' && result.consensusResult && (
        <Card>
          <ConsensusDisplay consensus={result.consensusResult} />
        </Card>
      )}

      {/* Cards view - individual provider results */}
      {viewMode === 'cards' && (
        <div className="space-y-3">
          {successfulResponses.map((response) => (
            <Card
              key={response.providerId}
              className={`cursor-pointer transition-all ${
                expandedProvider === response.providerId
                  ? 'ring-2 ring-cosmic-purple'
                  : 'hover:ring-1 hover:ring-cosmic-purple/50'
              }`}
              onClick={() =>
                setExpandedProvider(
                  expandedProvider === response.providerId
                    ? null
                    : response.providerId,
                )
              }
            >
              <ProviderResponseCard
                response={response}
                isExpanded={expandedProvider === response.providerId}
              />
            </Card>
          ))}

          {failedResponses.length > 0 && (
            <div>
              <h4 className="text-sm font-semibold text-red-400 mb-2">
                Failed Providers ({failedResponses.length})
              </h4>
              {failedResponses.map((response) => (
                <Card key={response.providerId} className="bg-red-900/10 border-red-500/30">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="font-semibold text-red-400">
                        {response.providerName}
                      </div>
                      <div className="text-sm text-red-300/70">
                        {response.error}
                      </div>
                    </div>
                    <div className="text-xs text-red-400/60">
                      {response.latency}ms
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Comparison view - side-by-side */}
      {viewMode === 'comparison' && (
        <div className="space-y-4">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-cosmic-purple/30">
                  <th className="text-left py-2 px-3 text-cosmic-purple">Provider</th>
                  <th className="text-left py-2 px-3 text-cosmic-purple">Status</th>
                  <th className="text-right py-2 px-3 text-cosmic-purple">Latency</th>
                  <th className="text-right py-2 px-3 text-cosmic-purple">Tokens</th>
                  <th className="text-right py-2 px-3 text-cosmic-purple">Confidence</th>
                </tr>
              </thead>
              <tbody>
                {result.providerResponses.map((response) => (
                  <tr key={response.providerId} className="border-b border-cosmic-purple/10 hover:bg-cosmic-purple/5">
                    <td className="py-3 px-3 text-white font-medium">
                      {response.providerName}
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`text-xs font-medium px-2 py-1 rounded ${
                          response.status === 'success'
                            ? 'bg-green-900/30 text-green-400'
                            : 'bg-red-900/30 text-red-400'
                        }`}
                      >
                        {response.status}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right text-cosmic-purple">
                      {response.latency}ms
                    </td>
                    <td className="py-3 px-3 text-right text-cosmic-purple">
                      {response.tokensUsed?.total || '-'}
                    </td>
                    <td className="py-3 px-3 text-right text-cosmic-purple">
                      {response.confidence
                        ? `${(response.confidence * 100).toFixed(0)}%`
                        : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Fallback indicator */}
      {result.fallbackUsed && (
        <Card className="bg-amber-900/10 border-amber-500/30">
          <div className="flex items-start gap-3">
            <div className="text-amber-400 text-xl">⚠️</div>
            <div>
              <h4 className="font-semibold text-amber-400">Fallback Used</h4>
              <p className="text-sm text-amber-300/70">
                Fallback chain: {result.fallbackChain.join(' → ')}
              </p>
            </div>
          </div>
        </Card>
      )}

      {/* Error display */}
      {result.error && (
        <Card className="bg-red-900/10 border-red-500/30">
          <div className="text-red-400 font-semibold">Error</div>
          <div className="text-sm text-red-300/70">{result.error}</div>
        </Card>
      )}
    </div>
  );
};

/**
 * Provider Response Card Component
 */
interface ProviderResponseCardProps {
  response: ProviderResponse;
  isExpanded: boolean;
}

const ProviderResponseCard: React.FC<ProviderResponseCardProps> = ({
  response,
  isExpanded,
}) => {
  return (
    <div className="space-y-3">
      <div className="flex items-start justify-between">
        <div>
          <div className="font-semibold text-white text-lg">
            {response.providerName}
          </div>
          {response.model && (
            <div className="text-sm text-cosmic-purple/60">Model: {response.model}</div>
          )}
        </div>
        <div className={`text-xs font-medium px-2 py-1 rounded ${
          response.status === 'success'
            ? 'bg-green-900/30 text-green-400'
            : 'bg-red-900/30 text-red-400'
        }`}>
          {response.status}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 text-sm">
        <div>
          <div className="text-cosmic-purple/60 text-xs">Latency</div>
          <div className="text-white font-mono">{response.latency}ms</div>
        </div>
        <div>
          <div className="text-cosmic-purple/60 text-xs">Tokens</div>
          <div className="text-white font-mono">
            {response.tokensUsed?.total || '-'}
          </div>
        </div>
        <div>
          <div className="text-cosmic-purple/60 text-xs">Confidence</div>
          <div className="text-white font-mono">
            {response.confidence
              ? `${(response.confidence * 100).toFixed(0)}%`
              : '-'}
          </div>
        </div>
      </div>

      {isExpanded && (
        <div className="pt-3 border-t border-cosmic-purple/30 space-y-2">
          <div className="bg-cosmic-purple/10 rounded p-3 max-h-64 overflow-y-auto">
            <p className="text-white text-sm leading-relaxed">
              {response.content || response.error || 'No content'}
            </p>
          </div>
          {response.isFallback && (
            <div className="text-xs text-amber-400">
              * This response was from fallback
            </div>
          )}
        </div>
      )}
    </div>
  );
};

/**
 * Consensus Display Component
 */
interface ConsensusDisplayProps {
  consensus: ConsensusResult;
}

const ConsensusDisplay: React.FC<ConsensusDisplayProps> = ({ consensus }) => {
  const consensusPercentage = consensus.agreementLevel.toFixed(1);
  const confidencePercentage = (consensus.overallConfidence * 100).toFixed(1);

  return (
    <div className="space-y-4">
      <h3 className="text-xl font-semibold text-white">Consensus Analysis</h3>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <div className="text-sm text-cosmic-purple/60 uppercase">Agreement Level</div>
          <div className="flex items-end gap-2">
            <div className="text-3xl font-bold text-cosmic-purple">
              {consensusPercentage}%
            </div>
          </div>
          <div className="mt-2 w-full bg-cosmic-purple/20 rounded-full h-2 overflow-hidden">
            <div
              className="bg-cosmic-purple h-full transition-all"
              style={{ width: `${consensus.agreementLevel}%` }}
            ></div>
          </div>
        </div>

        <div>
          <div className="text-sm text-cosmic-purple/60 uppercase">Confidence</div>
          <div className="text-3xl font-bold text-cosmic-purple">
            {confidencePercentage}%
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <h4 className="font-semibold text-green-400">
          Agreeing Providers ({consensus.agreingProviders.length})
        </h4>
        <div className="flex flex-wrap gap-2">
          {consensus.agreingProviders.map((providerId) => (
            <span
              key={providerId}
              className="text-sm bg-green-900/30 text-green-400 px-3 py-1 rounded"
            >
              {providerId}
            </span>
          ))}
        </div>
      </div>

      {consensus.conflictingResponses.length > 0 && (
        <div className="space-y-2">
          <h4 className="font-semibold text-amber-400">
            Conflicting Responses ({consensus.conflictingResponses.length})
          </h4>
          <div className="flex flex-wrap gap-2">
            {consensus.conflictingResponses.map((response) => (
              <span
                key={response.providerId}
                className="text-sm bg-amber-900/30 text-amber-400 px-3 py-1 rounded"
              >
                {response.providerName}
              </span>
            ))}
          </div>
        </div>
      )}

      {consensus.consensusContent && (
        <div className="pt-2 border-t border-cosmic-purple/30">
          <h4 className="font-semibold text-white mb-2">Consensus Response</h4>
          <div className="bg-cosmic-purple/10 rounded p-3 max-h-64 overflow-y-auto">
            <p className="text-white text-sm leading-relaxed">
              {consensus.consensusContent}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default ResultsComparison;
