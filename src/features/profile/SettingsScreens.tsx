import { useState } from 'react';
import { Linking, Pressable, StyleSheet, Switch, View } from 'react-native';
import { launchImageLibrary } from 'react-native-image-picker';
import type { ScreenProps } from '../../app/routes';
import { Button } from '../../components/ui/Button';
import { Chips, Segmented, TextField } from '../../components/ui/Fields';
import { Card, Screen, SectionHeader } from '../../components/ui/Layout';
import { Text } from '../../components/ui/Text';
import { showToast } from '../../components/ui/Toast';
import type { CurrencyCode } from '../../domain/models';
import { CURRENCIES, formatMoney } from '../../domain/money';
import { emailError, requiredError } from '../../domain/validation';
import { useConfirm } from '../../hooks/useConfirm';
import { requestNotificationPermission } from '../../services/notifications';
import { useStore } from '../../store/useStore';
import { space } from '../../theme/tokens';
import { useTheme } from '../../theme/useTheme';
import { Avatar } from './Avatar';

const VERSION = require('../../../package.json').version;

function Toggle({ title, detail, value, onChange }: { title: string; detail: string; value: boolean; onChange: (value: boolean) => void }) {
  const { colors } = useTheme();
  return (
    <Pressable accessibilityRole="switch" accessibilityState={{ checked: value }} accessibilityLabel={title} onPress={() => onChange(!value)} style={styles.row}>
      <View style={styles.flex}>
        <Text variant="card">{title}</Text>
        <Text variant="caption" tone="textSecondary">
          {detail}
        </Text>
      </View>
      <Switch importantForAccessibility="no" value={value} onValueChange={onChange} trackColor={{ true: colors.primary, false: colors.border }} thumbColor="#FFFFFF" />
    </Pressable>
  );
}

export function SettingsScreen() {
  const { preferences, updatePreferences } = useStore();

  const toggleReminders = async (enabled: boolean) => {
    if (enabled && !(await requestNotificationPermission().catch(() => false))) {
      showToast('Allow notifications in system settings first');
      return;
    }
    updatePreferences({ billReminders: enabled });
  };

  return (
    <Screen back title="Settings">
      <SectionHeader title="Appearance" />
      <Segmented
        options={[
          { value: 'system', label: 'System' },
          { value: 'light', label: 'Light' },
          { value: 'dark', label: 'Dark' },
        ]}
        value={preferences.theme}
        onChange={theme => updatePreferences({ theme })}
      />
      <SectionHeader title="Currency" />
      <Chips
        options={Object.keys(CURRENCIES).map(code => ({ value: code as CurrencyCode, label: `${CURRENCIES[code as CurrencyCode].symbol.trim()} ${code}`.replace('AED AED', 'AED') }))}
        value={preferences.currency}
        onChange={currency => updatePreferences({ currency })}
      />
      <Text variant="caption" tone="textMuted">
        Changes how amounts are shown, e.g. {formatMoney(12500000, preferences.currency)}. Values are not converted.
      </Text>
      <SectionHeader title="Notifications" />
      <Card>
        <Toggle title="Bill reminders" detail="A notification at 9 am on the day an expense is due." value={preferences.billReminders} onChange={toggleReminders} />
        <Toggle title="Budget alerts" detail="Show budgets near or over their limit in Notifications." value={preferences.budgetAlerts} onChange={budgetAlerts => updatePreferences({ budgetAlerts })} />
      </Card>
      <Button label="Open system notification settings" variant="ghost" onPress={() => Linking.openSettings()} />
    </Screen>
  );
}

export function EditProfileScreen({ navigation }: ScreenProps<'EditProfile'>) {
  const { profile, session, updateProfile } = useStore();
  const [name, setName] = useState(profile.name);
  const [email, setEmail] = useState(profile.email);
  const [avatar, setAvatar] = useState(profile.avatar);
  const [submitted, setSubmitted] = useState(false);
  // A local profile's email is its login, so it is fixed.
  const locked = session.mode === 'local';
  const errors = { name: requiredError(name, 'your name'), email: emailError(email) };

  const pick = async () => {
    const result = await launchImageLibrary({ mediaType: 'photo', includeBase64: true, maxWidth: 320, maxHeight: 320, quality: 0.8 });
    const asset = result.assets?.[0];
    if (asset?.base64) {
      setAvatar(`data:${asset.type ?? 'image/jpeg'};base64,${asset.base64}`);
    } else if (result.errorCode) {
      showToast('Could not open your photos');
    }
  };

  const save = () => {
    setSubmitted(true);
    if (errors.name || errors.email) {
      return;
    }
    updateProfile({ name: name.trim(), email: email.trim(), avatar });
    showToast('Profile updated');
    navigation.goBack();
  };

  return (
    <Screen back title="Edit profile" footer={<Button label="Save profile" onPress={save} />}>
      <View style={styles.center}>
        <Avatar profile={{ name, email, avatar }} size={96} />
        <Button label="Choose photo" variant="secondary" onPress={pick} />
        {avatar ? <Button label="Remove photo" variant="ghost" onPress={() => setAvatar('')} /> : null}
      </View>
      <TextField label="Name" value={name} onChangeText={setName} maxLength={60} error={submitted ? errors.name : undefined} />
      <TextField
        label="Email"
        value={email}
        onChangeText={setEmail}
        editable={!locked}
        keyboardType="email-address"
        autoCapitalize="none"
        hint={locked ? 'Used to log in, so it cannot be changed.' : undefined}
        error={submitted ? errors.email : undefined}
      />
    </Screen>
  );
}

const PRIVACY: [string, string][] = [
  ['Where your data lives', 'Everything is stored on this device only. Nothing is uploaded or synced, and Spendlyst does not connect to any bank.'],
  ['Local profile', 'Your password is stored only as a salted hash in the Android Keystore or iOS Keychain. It locks the app screen but does not encrypt your financial records.'],
  ['Exports', 'A CSV you share leaves the app. Choose where you send it carefully.'],
  ['Notifications', 'Bill reminders are scheduled on the device and show the bill name on your lock screen if your settings allow it.'],
];

export function PrivacyScreen() {
  const hidden = useStore(s => s.preferences.hideBalances);
  const update = useStore(s => s.updatePreferences);
  return (
    <Screen back title="Security and privacy">
      <Card>
        <Toggle title="Hide amounts" detail="Mask balances and values across the app." value={hidden} onChange={hideBalances => update({ hideBalances })} />
      </Card>
      {PRIVACY.map(([title, body]) => (
        <Card key={title}>
          <Text variant="card">{title}</Text>
          <Text tone="textSecondary">{body}</Text>
        </Card>
      ))}
    </Screen>
  );
}

const HELP: [string, string][] = [
  ['How do transfers work?', 'Moving money between your own accounts, including paying a card bill, is a transfer. It never counts as income or spending.'],
  ['Why did my balance not change after adding to a goal?', 'Goals earmark money already in your accounts.'],
  ['Why is a recurring bill not in my transactions?', 'A schedule is only a reminder. Open Recurring and tap Record when you have paid it.'],
  ['What happens to deleted categories?', 'Their transactions move to Other.'],
];

export function AboutScreen() {
  const [confirm, dialog] = useConfirm();
  return (
    <Screen back title="Help and about">
      {HELP.map(([question, answer]) => (
        <Card key={question}>
          <Text variant="card">{question}</Text>
          <Text tone="textSecondary">{answer}</Text>
        </Card>
      ))}
      <Card>
        <Text variant="card">Spendlyst {VERSION}</Text>
        <Text tone="textSecondary">A local-first personal finance manager. Sample data is fictional, and merchant names are used only as examples.</Text>
        <Button label="Font licence" variant="ghost" onPress={() => confirm({ title: 'Inter', message: 'Inter is © The Inter Project Authors, used under the SIL Open Font License 1.1.' })} />
      </Card>
      {dialog}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  flex: { flex: 1 },
  center: { alignItems: 'center', gap: space.sm },
});
