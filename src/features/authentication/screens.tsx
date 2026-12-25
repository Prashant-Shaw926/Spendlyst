import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import type { ScreenProps } from '../../app/routes';
import { Button } from '../../components/ui/Button';
import { Chips, TextField } from '../../components/ui/Fields';
import { Screen } from '../../components/ui/Layout';
import { Text } from '../../components/ui/Text';
import { emailError, hasErrors, passwordError, requiredError } from '../../domain/validation';
import { useConfirm } from '../../hooks/useConfirm';
import { clearCredentials, createCredentials, verifyCredentials } from '../../services/auth';
import { useStore } from '../../store/useStore';
import { space } from '../../theme/tokens';
import { Logo } from '../onboarding/screens';

const LOCAL_NOTE = 'This profile lives only on this phone. It locks the app screen; it is not an online account.';

/** Lets the pressed state paint before password hashing blocks the JS thread. */
const nextFrame = () => new Promise<void>(resolve => setTimeout(resolve, 50));

export function WelcomeScreen({ navigation }: ScreenProps<'Welcome'>) {
  const mode = useStore(s => s.session.mode);
  const start = useStore(s => s.start);
  const resume = useStore(s => s.resume);

  return (
    <Screen>
      <View style={styles.hero}>
        <Logo />
        <Text variant="display" center>
          Spendlyst
        </Text>
        <Text tone="textSecondary" center>
          Understand, track and improve your financial life.
        </Text>
      </View>
      {mode === 'local' ? (
        <Button label="Log in" onPress={() => navigation.navigate('Login')} />
      ) : mode === 'demo' ? (
        <>
          <Button label="Continue the demo" onPress={resume} />
          <Button label="Create a profile" variant="secondary" onPress={() => navigation.navigate('Register')} />
        </>
      ) : (
        <>
          <Button label="Create a profile" onPress={() => navigation.navigate('Register')} />
          <Button label="Explore with sample data" variant="secondary" onPress={() => start('demo', true, { name: 'Aarav Sharma', email: 'aarav@example.com', avatar: '' })} />
        </>
      )}
      <Text variant="caption" tone="textMuted" center>
        {LOCAL_NOTE}
      </Text>
    </Screen>
  );
}

export function LoginScreen({ navigation }: ScreenProps<'Login'>) {
  const resume = useStore(s => s.resume);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    const invalid = emailError(email) ?? requiredError(password, 'your password');
    if (invalid) {
      setError(invalid);
      return;
    }
    setBusy(true);
    await nextFrame();
    try {
      if (await verifyCredentials(email, password)) {
        resume();
        return;
      }
      setError('That email and password do not match the profile on this device.');
    } catch {
      setError('Could not read the saved profile. Please try again.');
    }
    setBusy(false);
  };

  return (
    <Screen back title="Log in">
      <TextField label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} />
      <TextField label="Password" value={password} onChangeText={setPassword} secure autoCapitalize="none" error={error} />
      <Button label="Log in" onPress={submit} loading={busy} />
      <Button label="Forgot password?" variant="ghost" onPress={() => navigation.navigate('ForgotPassword')} />
    </Screen>
  );
}

export function RegisterScreen() {
  const start = useStore(s => s.start);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [data, setData] = useState<'empty' | 'sample'>('empty');
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [busy, setBusy] = useState(false);
  const fromDemo = useStore(st => st.session.mode === 'demo');
  const [confirm, dialog] = useConfirm();

  const create = async () => {
    setBusy(true);
    await nextFrame();
    try {
      await createCredentials(email, password);
      start('local', data === 'sample', { name: name.trim(), email: email.trim(), avatar: '' });
    } catch {
      setErrors({ password: 'Could not save the profile on this device.' });
      setBusy(false);
    }
  };

  const submit = () => {
    const next = {
      name: requiredError(name, 'your name'),
      email: emailError(email),
      password: passwordError(password),
    };
    setErrors(next);
    if (hasErrors(Object.values(next).filter(Boolean))) {
      return;
    }
    if (!fromDemo) {
      create();
      return;
    }
    confirm({
      title: 'Replace demo data?',
      message: 'The demo records, including anything you added, will be removed.',
      confirmLabel: 'Replace',
      onConfirm: create,
    });
  };

  return (
    <Screen back title="Create a profile">
      <Text tone="textSecondary">{LOCAL_NOTE}</Text>
      <TextField label="Name" value={name} onChangeText={setName} error={errors.name} autoCapitalize="words" />
      <TextField label="Email" value={email} onChangeText={setEmail} error={errors.email} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} />
      <TextField label="Password" value={password} onChangeText={setPassword} error={errors.password} hint="At least 8 characters with a letter and a number." secure autoCapitalize="none" />
      <Text variant="label" tone="textSecondary">
        Start with
      </Text>
      <Chips options={[{ value: 'empty', label: 'A clean slate' }, { value: 'sample', label: 'Sample data' }]} value={data} onChange={setData} />
      <Button label="Create profile" onPress={submit} loading={busy} />
      {dialog}
    </Screen>
  );
}

export function ForgotPasswordScreen({ navigation }: ScreenProps<'ForgotPassword'>) {
  const erase = useStore(s => s.eraseEverything);
  const [confirm, dialog] = useConfirm();
  return (
    <Screen back title="Forgot password">
      <Text>There is no server, so no reset email can be sent and the password cannot be recovered.</Text>
      <Text tone="textSecondary">You can reset the app on this device and create a new profile. All accounts, transactions, budgets and goals will be permanently erased.</Text>
      <Button
        label="Erase data and reset"
        variant="danger"
        onPress={() =>
          confirm({
            title: 'Erase everything?',
            message: 'This cannot be undone.',
            confirmLabel: 'Erase',
            onConfirm: () => {
              clearCredentials().finally(() => {
                erase();
                navigation.reset({ index: 0, routes: [{ name: 'Welcome' }] });
              });
            },
          })
        }
      />
      {dialog}
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', gap: space.md, paddingVertical: space.xxxl * 2 },
});
