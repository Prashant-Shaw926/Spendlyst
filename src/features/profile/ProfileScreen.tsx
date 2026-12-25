import { useNavigation } from '@react-navigation/native';
import { StyleSheet, View } from 'react-native';
import { Button } from '../../components/ui/Button';
import type { IconName } from '../../components/ui/Icon';
import { Card, ListRow, Screen } from '../../components/ui/Layout';
import { Text } from '../../components/ui/Text';
import { showToast } from '../../components/ui/Toast';
import { useConfirm } from '../../hooks/useConfirm';
import { clearCredentials } from '../../services/auth';
import { exportTransactions } from '../../services/export';
import { useStore } from '../../store/useStore';
import { space } from '../../theme/tokens';
import { Avatar } from './Avatar';

export function ProfileScreen() {
  const navigation = useNavigation();
  const { profile, session, signOut, eraseEverything } = useStore();
  const [confirm, dialog] = useConfirm();
  const demo = session.mode === 'demo';

  const row = (icon: IconName, title: string, onPress: () => void, subtitle?: string) => (
    <ListRow icon={icon} title={title} subtitle={subtitle} onPress={onPress} />
  );

  const exportCsv = () => {
    const state = useStore.getState();
    if (state.transactions.length === 0) {
      showToast('There is nothing to export yet');
      return;
    }
    exportTransactions(state).catch(() => showToast('Could not open the share sheet'));
  };

  return (
    <Screen tab title="Profile">
      <View style={styles.head}>
        <Avatar profile={profile} />
        <Text variant="section">{profile.name}</Text>
        <Text variant="caption" tone="textSecondary">
          {profile.email}
          {demo ? ' · Demo mode' : ' · Local profile'}
        </Text>
        <Button label="Edit profile" variant="secondary" onPress={() => navigation.navigate('EditProfile')} />
      </View>
      <Card>
        {row('bank', 'Accounts', () => navigation.navigate('Accounts'))}
        {row('tag', 'Categories', () => navigation.navigate('Categories'))}
        {row('repeat', 'Recurring transactions', () => navigation.navigate('Recurring'))}
        {row('target', 'Savings goals', () => navigation.navigate('Goals'))}
      </Card>
      <Card>
        {row('settings', 'Settings', () => navigation.navigate('Settings'), 'Theme, currency, notifications')}
        {row('bell', 'Notifications', () => navigation.navigate('Notifications'))}
        {row('lock', 'Security and privacy', () => navigation.navigate('Privacy'))}
        {row('download', 'Export transactions', exportCsv, 'CSV through the share sheet')}
        {row('help', 'Help and about', () => navigation.navigate('About'))}
      </Card>
      <Button label={demo ? 'Leave demo' : 'Log out'} variant="secondary" icon="logout" onPress={signOut} />
      <Button
        label="Erase all data"
        variant="danger"
        icon="trash"
        onPress={() =>
          confirm({
            title: 'Erase everything?',
            message: 'Your profile, accounts, transactions, budgets and goals are permanently removed from this device.',
            confirmLabel: 'Erase',
            onConfirm: () => {
              clearCredentials().finally(eraseEverything);
            },
          })
        }
      />
      {dialog}
    </Screen>
  );
}

const styles = StyleSheet.create({ head: { alignItems: 'center', gap: space.sm } });
