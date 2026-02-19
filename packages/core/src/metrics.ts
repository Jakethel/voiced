// Metrics Module - Local usage tracking and statistics

import { UsageMetric, DailyStats } from './types';
import { Storage } from './storage';

export class Metrics {
  private storage: Storage;
  private privacyMode: boolean = false;

  constructor(storage: Storage) {
    this.storage = storage;
  }

  /**
   * Set privacy mode (when enabled, no metrics are stored)
   */
  setPrivacyMode(enabled: boolean): void {
    this.privacyMode = enabled;
  }

  /**
   * Record a dictation session
   */
  record(
    appName: string,
    windowTitle: string,
    text: string,
    duration: number
  ): UsageMetric | null {
    if (this.privacyMode) {
      return null;
    }

    const words = this.countWords(text);
    const characters = text.length;

    const metric: UsageMetric = {
      id: this.generateId(),
      timestamp: Date.now(),
      appName,
      windowTitle,
      wordCount: words,
      characterCount: characters,
      duration
    };

    this.storage.addUsageMetric(metric);
    return metric;
  }

  /**
   * Get total word count (all time)
   */
  getTotalWords(): number {
    const metrics = this.storage.getUsageMetrics();
    return metrics.reduce((sum, m) => sum + m.wordCount, 0);
  }

  /**
   * Get total session count
   */
  getTotalSessions(): number {
    const metrics = this.storage.getUsageMetrics();
    return metrics.length;
  }

  /**
   * Get total duration (in milliseconds)
   */
  getTotalDuration(): number {
    const metrics = this.storage.getUsageMetrics();
    return metrics.reduce((sum, m) => sum + m.duration, 0);
  }

  /**
   * Get top apps by word count
   */
  getTopApps(limit: number = 10): Array<{ appName: string; wordCount: number; sessionCount: number }> {
    const metrics = this.storage.getUsageMetrics();
    const appStats = new Map<string, { wordCount: number; sessionCount: number }>();

    for (const metric of metrics) {
      const existing = appStats.get(metric.appName) || { wordCount: 0, sessionCount: 0 };
      appStats.set(metric.appName, {
        wordCount: existing.wordCount + metric.wordCount,
        sessionCount: existing.sessionCount + 1
      });
    }

    return Array.from(appStats.entries())
      .map(([appName, stats]) => ({ appName, ...stats }))
      .sort((a, b) => b.wordCount - a.wordCount)
      .slice(0, limit);
  }

  /**
   * Get daily statistics for the last N days
   */
  getDailyStats(days: number = 30): DailyStats[] {
    const metrics = this.storage.getUsageMetrics();
    const now = Date.now();
    const cutoff = now - days * 24 * 60 * 60 * 1000;

    const dailyMap = new Map<string, {
      totalWords: number;
      totalSessions: number;
      appCounts: Map<string, number>;
    }>();

    for (const metric of metrics) {
      if (metric.timestamp < cutoff) continue;

      const date = this.formatDate(metric.timestamp);
      const existing = dailyMap.get(date) || {
        totalWords: 0,
        totalSessions: 0,
        appCounts: new Map()
      };

      existing.totalWords += metric.wordCount;
      existing.totalSessions += 1;

      const appCount = existing.appCounts.get(metric.appName) || 0;
      existing.appCounts.set(metric.appName, appCount + metric.wordCount);

      dailyMap.set(date, existing);
    }

    const stats: DailyStats[] = [];

    // Generate all dates in range (including days with no data)
    for (let i = 0; i < days; i++) {
      const date = this.formatDate(now - i * 24 * 60 * 60 * 1000);
      const dayData = dailyMap.get(date);

      if (dayData) {
        const topApps = Array.from(dayData.appCounts.entries())
          .map(([appName, wordCount]) => ({ appName, wordCount }))
          .sort((a, b) => b.wordCount - a.wordCount)
          .slice(0, 5);

        stats.push({
          date,
          totalWords: dayData.totalWords,
          totalSessions: dayData.totalSessions,
          topApps
        });
      } else {
        stats.push({
          date,
          totalWords: 0,
          totalSessions: 0,
          topApps: []
        });
      }
    }

    return stats.reverse();
  }

  /**
   * Get metrics for a specific date range
   */
  getMetricsInRange(startDate: Date, endDate: Date): UsageMetric[] {
    const metrics = this.storage.getUsageMetrics();
    const startTs = startDate.getTime();
    const endTs = endDate.getTime();

    return metrics.filter(m => m.timestamp >= startTs && m.timestamp <= endTs);
  }

  /**
   * Get average words per session
   */
  getAverageWordsPerSession(): number {
    const totalWords = this.getTotalWords();
    const totalSessions = this.getTotalSessions();
    return totalSessions > 0 ? Math.round(totalWords / totalSessions) : 0;
  }

  /**
   * Get average session duration (in seconds)
   */
  getAverageSessionDuration(): number {
    const totalDuration = this.getTotalDuration();
    const totalSessions = this.getTotalSessions();
    return totalSessions > 0 ? Math.round(totalDuration / totalSessions / 1000) : 0;
  }

  /**
   * Get streak (consecutive days with dictation)
   */
  getCurrentStreak(): number {
    const dailyStats = this.getDailyStats(365);
    let streak = 0;

    // Start from yesterday (today might not be complete)
    for (let i = dailyStats.length - 2; i >= 0; i--) {
      if (dailyStats[i].totalSessions > 0) {
        streak++;
      } else {
        break;
      }
    }

    // Check if today has activity too
    const today = dailyStats[dailyStats.length - 1];
    if (today && today.totalSessions > 0) {
      streak++;
    }

    return streak;
  }

  /**
   * Get summary statistics
   */
  getSummary(): {
    totalWords: number;
    totalSessions: number;
    totalDuration: number;
    averageWordsPerSession: number;
    averageSessionDuration: number;
    currentStreak: number;
    topApps: Array<{ appName: string; wordCount: number; sessionCount: number }>;
  } {
    return {
      totalWords: this.getTotalWords(),
      totalSessions: this.getTotalSessions(),
      totalDuration: this.getTotalDuration(),
      averageWordsPerSession: this.getAverageWordsPerSession(),
      averageSessionDuration: this.getAverageSessionDuration(),
      currentStreak: this.getCurrentStreak(),
      topApps: this.getTopApps(5)
    };
  }

  /**
   * Clear all metrics (for privacy or reset)
   */
  clearAll(): void {
    this.storage.clearUsageMetrics();
  }

  /**
   * Clear metrics older than N days
   */
  clearOlderThan(days: number): number {
    const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
    return this.storage.clearUsageMetricsOlderThan(cutoff);
  }

  /**
   * Export metrics to JSON
   */
  export(): UsageMetric[] {
    return this.storage.getUsageMetrics();
  }

  /**
   * Count words in text
   */
  private countWords(text: string): number {
    return text.trim().split(/\s+/).filter(word => word.length > 0).length;
  }

  /**
   * Format date to YYYY-MM-DD
   */
  private formatDate(timestamp: number): string {
    const date = new Date(timestamp);
    return date.toISOString().split('T')[0];
  }

  /**
   * Generate unique ID
   */
  private generateId(): string {
    return `metric_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}

// Format duration for display
export function formatDuration(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (days > 0) {
    return `${days}d ${hours % 24}h`;
  }
  if (hours > 0) {
    return `${hours}h ${minutes % 60}m`;
  }
  if (minutes > 0) {
    return `${minutes}m ${seconds % 60}s`;
  }
  return `${seconds}s`;
}

// Format number with thousands separator
export function formatNumber(n: number): string {
  return n.toLocaleString();
}
