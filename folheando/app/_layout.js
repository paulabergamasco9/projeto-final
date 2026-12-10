import { Stack, useRouter, useSegments } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { supabase } from '../lib/supabase';

export default function RootLayout() {
  const router = useRouter();
  const segments = useSegments();
  const [verificado, setVerificado] = useState(false);
  const [logado, setLogado] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setLogado(!!session);
      setVerificado(true);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setLogado(!!session);
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!verificado) return;

    const estaNoLogin = segments[0] === 'login';

    if (!logado && !estaNoLogin) {
      router.replace('/login');
    } else if (logado && estaNoLogin) {
      router.replace('/(tabs)');
    }
  }, [logado, verificado, segments]);

  return (
    <View style={styles.fundoExterno}>
      <View style={styles.molduraMobile}>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="login" />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="livro/[id]" />
        </Stack>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fundoExterno: {
    flex: 1,
    backgroundColor: Platform.OS === 'web' ? '#E5E5E5' : '#FAF9F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  molduraMobile: {
    flex: 1,
    width: '100%',
    height: '100%',
    maxWidth: Platform.OS === 'web' ? 420 : '100%',
    backgroundColor: '#FAF9F6',
    overflow: 'hidden',
  },
});
