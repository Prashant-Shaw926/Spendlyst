import { createBottomTabNavigator, type BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { DarkTheme, DefaultTheme, NavigationContainer, useNavigation } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, type IconName } from '../components/ui/Icon';
import { Text } from '../components/ui/Text';
import { AccountDetailScreen, AccountFormScreen, AccountsScreen } from '../features/accounts/screens';
import { AnalyticsScreen } from '../features/analytics/AnalyticsScreen';
import { CategoryDetailScreen } from '../features/analytics/CategoryDetailScreen';
import { ForgotPasswordScreen, LoginScreen, RegisterScreen, WelcomeScreen } from '../features/authentication/screens';
import { BudgetDetailScreen, BudgetFormScreen, BudgetsScreen } from '../features/budgets/screens';
import { CategoriesScreen, CategoryFormScreen } from '../features/categories/screens';
import { HomeScreen } from '../features/dashboard/HomeScreen';
import { NotificationsScreen } from '../features/notifications/NotificationsScreen';
import { OnboardingScreen } from '../features/onboarding/screens';
import { AboutScreen, EditProfileScreen, PrivacyScreen, SettingsScreen } from '../features/profile/SettingsScreens';
import { ProfileScreen } from '../features/profile/ProfileScreen';
import { RecurringFormScreen, RecurringScreen } from '../features/recurring/screens';
import { GoalDetailScreen, GoalFormScreen, GoalsScreen } from '../features/savings/screens';
import { TransactionDetailScreen } from '../features/transactions/TransactionDetailScreen';
import { TransactionFormScreen } from '../features/transactions/TransactionFormScreen';
import { TransactionsScreen } from '../features/transactions/TransactionsScreen';
import { useStore } from '../store/useStore';
import { radius, space } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';
import type { RootRoutes, TabRoutes } from './routes';

const Stack = createNativeStackNavigator<RootRoutes>();
const Tab = createBottomTabNavigator<TabRoutes>();

const TAB_ICONS: Record<keyof TabRoutes, IconName> = {
  Home: 'home',
  Transactions: 'list',
  Budgets: 'pie',
  Analytics: 'chart',
  Profile: 'user',
};

function TabBar({ state, navigation }: BottomTabBarProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const root = useNavigation();
  const current = state.routes[state.index].name;

  return (
    <View>
      {current !== 'Profile' ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Add transaction"
          onPress={() => root.navigate('TransactionForm')}
          style={({ pressed }) => [styles.fab, { backgroundColor: colors.primary }, pressed && styles.pressed]}
        >
          <Icon name="plus" color={colors.onPrimary} size={26} />
        </Pressable>
      ) : null}
      <View style={[styles.bar, { backgroundColor: colors.card, borderColor: colors.border, paddingBottom: insets.bottom + space.xs }]}>
        {state.routes.map((route, index) => {
          const name = route.name as keyof TabRoutes;
          const active = index === state.index;
          const color = active ? colors.primary : colors.textMuted;
          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              onPress={() => navigation.navigate(name)}
              style={styles.item}
            >
              <Icon name={TAB_ICONS[name]} color={color} />
              <Text variant="caption" numberOfLines={1} maxFontSizeMultiplier={1.1} style={{ color, fontSize: 11 }}>
                {name}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const renderTabBar = (props: BottomTabBarProps) => <TabBar {...props} />;

function Tabs() {
  return (
    <Tab.Navigator screenOptions={{ headerShown: false }} tabBar={renderTabBar}>
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Transactions" component={TransactionsScreen} />
      <Tab.Screen name="Budgets" component={BudgetsScreen} />
      <Tab.Screen name="Analytics" component={AnalyticsScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

export function Navigation() {
  const { colors, dark } = useTheme();
  const onboarded = useStore(s => s.onboarded);
  const signedIn = useStore(s => s.session.active);
  const base = dark ? DarkTheme : DefaultTheme;

  return (
    <NavigationContainer
      theme={{ ...base, colors: { ...base.colors, background: colors.background, card: colors.card, text: colors.text, border: colors.border, primary: colors.primary } }}
    >
      <Stack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
        {!onboarded ? (
          <Stack.Screen name="Onboarding" component={OnboardingScreen} />
        ) : !signedIn ? (
          <Stack.Group>
            <Stack.Screen name="Welcome" component={WelcomeScreen} />
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="Register" component={RegisterScreen} />
            <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
          </Stack.Group>
        ) : (
          <Stack.Group>
            <Stack.Screen name="Tabs" component={Tabs} />
            <Stack.Screen name="TransactionForm" component={TransactionFormScreen} options={{ animation: 'slide_from_bottom' }} />
            <Stack.Screen name="TransactionDetail" component={TransactionDetailScreen} />
            <Stack.Screen name="BudgetForm" component={BudgetFormScreen} />
            <Stack.Screen name="BudgetDetail" component={BudgetDetailScreen} />
            <Stack.Screen name="CategoryDetail" component={CategoryDetailScreen} />
            <Stack.Screen name="Accounts" component={AccountsScreen} />
            <Stack.Screen name="AccountDetail" component={AccountDetailScreen} />
            <Stack.Screen name="AccountForm" component={AccountFormScreen} />
            <Stack.Screen name="Goals" component={GoalsScreen} />
            <Stack.Screen name="GoalDetail" component={GoalDetailScreen} />
            <Stack.Screen name="GoalForm" component={GoalFormScreen} />
            <Stack.Screen name="Recurring" component={RecurringScreen} />
            <Stack.Screen name="RecurringForm" component={RecurringFormScreen} />
            <Stack.Screen name="Categories" component={CategoriesScreen} />
            <Stack.Screen name="CategoryForm" component={CategoryFormScreen} />
            <Stack.Screen name="Notifications" component={NotificationsScreen} />
            <Stack.Screen name="Settings" component={SettingsScreen} />
            <Stack.Screen name="EditProfile" component={EditProfileScreen} />
            <Stack.Screen name="Privacy" component={PrivacyScreen} />
            <Stack.Screen name="About" component={AboutScreen} />
          </Stack.Group>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', borderTopWidth: 1, paddingTop: space.sm },
  item: { flex: 1, alignItems: 'center', gap: space.xxs, minHeight: 44 },
  fab: {
    position: 'absolute',
    right: space.xl,
    top: -72,
    width: 56,
    height: 56,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
  },
  pressed: { transform: [{ scale: 0.95 }] },
});
