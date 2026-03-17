import { Asset } from 'expo-asset';
import { Image } from 'expo-image';
import * as SplashScreen from 'expo-splash-screen';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import colors from '../assets/colors/colors';

// Instruct SplashScreen not to hide yet, we want to do this manually
SplashScreen.preventAutoHideAsync().catch(() => {
  /* reloading the app might trigger some race conditions, ignore them */
});

interface AnimatedAppLoaderProps {
  children: React.ReactNode;
  image: { uri: string };
}

export default function AnimatedAppLoader({ children, image }: AnimatedAppLoaderProps) {
  const [isSplashReady, setSplashReady] = useState(false);

  useEffect(() => {
    async function prepare() {
      if (image?.uri) {
        await Asset.fromURI(image.uri).downloadAsync();
      }
      setSplashReady(true);
    }
    prepare();
  }, [image]);

  if (!isSplashReady) {
    return null;
  }

  return <AnimatedSplashScreen image={image}>{children}</AnimatedSplashScreen>;
}

interface AnimatedSplashScreenProps {
  children: React.ReactNode;
  image: { uri: string };
}

function AnimatedSplashScreen({ children, image }: AnimatedSplashScreenProps) {
  const animation = useMemo(() => new Animated.Value(1), []);
  const [isAppReady, setAppReady] = useState(false);
  const [isSplashAnimationComplete, setAnimationComplete] = useState(false);

  useEffect(() => {
    if (isAppReady) {
      // Adiciona um delay de 4.2 segundos antes de iniciar o fade
      const timeout = setTimeout(() => {
        Animated.timing(animation, {
          toValue: 0,
          duration: 1000,
          useNativeDriver: true,
        }).start(() => setAnimationComplete(true));
      }, 4200); // 4200ms = 4.2 segundos
      return () => clearTimeout(timeout);
    }
  }, [isAppReady]);

  const onImageLoaded = useCallback(async () => {
    try {
      await SplashScreen.hideAsync();
      // Load stuff
      await Promise.all([]);
    } catch (e) {
      // handle errors
    } finally {
      setAppReady(true);
    }
  }, []);

  return (
    <View style={{ flex: 1 }}>
      {isAppReady && children}
      {!isSplashAnimationComplete && (
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            {
              backgroundColor: colors.background2,
              opacity: animation,
            },
          ]}
        >
          <Image
            source={image}
            style={{
              width: '100%',
              height: '100%',
            }}
            contentFit="contain"
            onLoadEnd={onImageLoaded}
          />
        </Animated.View>
      )}
    </View>
  );
}
