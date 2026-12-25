import { Component, useEffect, useState, type ReactNode } from 'react';
import { Appearance, StatusBar, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Button } from '../components/ui/Button';
import { Text } from '../components/ui/Text';
import { ToastHost } from '../components/ui/Toast';
import { SplashView } from '../features/onboarding/screens';
import { listenForForegroundMessages, syncBillReminders } from '../services/notifications';
import { useStore } from '../store/useStore';
import { space } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';
import { Navigation } from './Navigation';

const SPLASH_MS = 900;

class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <View style={styles.error}>
        <Text variant="section" center>
          Something went wrong
        </Text>
        <Text tone="textSecondary" center>
          Your data is still saved on this device.
        </Text>
        <Button label="Try again" onPress={() => this.setState({ failed: false })} />
      </View>
    ) : (
      this.props.children
    );
  }
}

function Root() {
  const { colors, dark } = useTheme();
  const theme = useStore(s => s.preferences.theme);
  const recurring = useStore(s => s.recurring);
  const reminders = useStore(s => s.preferences.billReminders && s.session.active);
  const [splashDone, setSplashDone] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setSplashDone(true), SPLASH_MS);
    return () => clearTimeout(timer);
  }, []);

  // Makes native dialogs such as the date picker follow the chosen theme.
  useEffect(() => {
    Appearance.setColorScheme(theme === 'system' ? 'unspecified' : theme);
  }, [theme]);

  useEffect(() => {
    // Reminders are a convenience; a scheduling failure must not break the app.
    syncBillReminders(recurring, reminders).catch(() => {});
  }, [recurring, reminders]);

  useEffect(() => listenForForegroundMessages(), []);

  return (
    <View style={[styles.fill, { backgroundColor: colors.background }]}>
      <StatusBar barStyle={dark || !splashDone ? 'light-content' : 'dark-content'} backgroundColor="transparent" translucent />
      {splashDone ? (
        <>
          <Navigation />
          <ToastHost />
        </>
      ) : (
        <SplashView />
      )}
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <ErrorBoundary>
        <Root />
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  error: { flex: 1, justifyContent: 'center', padding: space.xxl, gap: space.md },
});
