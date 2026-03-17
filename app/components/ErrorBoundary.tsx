/**
 * ErrorBoundary Component
 * Catches JS errors in child components and shows a friendly recovery UI
 * instead of a blank crash screen. Critical for production quality.
 */

import { LinearGradient } from 'expo-linear-gradient';
import React, { Component, ErrorInfo } from 'react';
import {
  Dimensions,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import logger from '../utils/logger';

const { width } = Dimensions.get('window');

interface Props {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export default class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    logger.error('ErrorBoundary caught:', error.message);
    logger.error('Component stack:', errorInfo.componentStack);
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <View style={styles.container}>
          <LinearGradient
            colors={['#1A1F3A', '#2D1B3D', '#1A1F3A']}
            style={StyleSheet.absoluteFill}
          />

          {/* Decorative circles */}
          <View style={[styles.decoCircle1, { backgroundColor: 'rgba(255, 107, 107, 0.15)' }]} />
          <View style={[styles.decoCircle2, { backgroundColor: 'rgba(78, 84, 200, 0.10)' }]} />

          <View style={styles.content}>
            <Text style={styles.emoji}>🦭</Text>
            <Text style={styles.title}>Ops! Algo deu errado</Text>
            <Text style={styles.subtitle}>
              Nao se preocupe, sua foca esta bem!{'\n'}
              Vamos tentar de novo?
            </Text>

            <TouchableOpacity onPress={this.handleRetry} activeOpacity={0.9}>
              <LinearGradient
                colors={['#6C5CE7', '#A29BFE']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.retryButton}
              >
                <Text style={styles.retryText}>Tentar Novamente</Text>
              </LinearGradient>
            </TouchableOpacity>

            {__DEV__ && this.state.error && (
              <View style={styles.debugCard}>
                <Text style={styles.debugTitle}>Debug Info:</Text>
                <Text style={styles.debugText} numberOfLines={5}>
                  {this.state.error.message}
                </Text>
              </View>
            )}
          </View>
        </View>
      );
    }

    return this.props.children;
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  decoCircle1: {
    position: 'absolute',
    width: 250,
    height: 250,
    borderRadius: 125,
    top: -80,
    right: -80,
  },
  decoCircle2: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 90,
    bottom: 100,
    left: -60,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  emoji: {
    fontSize: 80,
    marginBottom: 24,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 12,
  },
  subtitle: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.7)',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 32,
  },
  retryButton: {
    paddingHorizontal: 40,
    paddingVertical: 18,
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: 'rgba(108, 92, 231, 0.4)',
    shadowColor: '#6C5CE7',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 8,
  },
  retryText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
  },
  debugCard: {
    marginTop: 32,
    padding: 16,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 107, 107, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(255, 107, 107, 0.3)',
    maxWidth: width - 80,
  },
  debugTitle: {
    color: '#FFB3B3',
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 8,
  },
  debugText: {
    color: 'rgba(255, 255, 255, 0.6)',
    fontSize: 12,
    lineHeight: 18,
    fontFamily: 'SpaceMono',
  },
});
