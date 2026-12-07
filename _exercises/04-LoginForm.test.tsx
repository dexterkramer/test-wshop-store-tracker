import { expect, jest, test } from '@jest/globals';
import { act, fireEvent, render, screen, userEvent } from '@testing-library/react-native';
import { useState } from 'react';
import { ActivityIndicator, Button, Text, TextInput, View } from 'react-native';

jest.setTimeout(30000);

// Composant fourni dans l'énoncé, inclus pour exécuter ce fichier seul.
type Submit = (email: string, password: string) => Promise<void>;
function LoginForm({ onSubmit }: { onSubmit: Submit }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit() {
    if (!email || !password) {
      setError('Champs obligatoires');
      return;
    }
    setLoading(true);
    try { await onSubmit(email, password); }
    catch { setError('Identifiants incorrects'); }
    finally { setLoading(false); }
  }

  return (
    <View>
      <TextInput testID="email-input" value={email} onChangeText={setEmail} />
      <TextInput testID="password-input" value={password} onChangeText={setPassword} secureTextEntry />
      {error ? <Text testID="error-msg">{error}</Text> : null}
      {loading ? <ActivityIndicator testID="loader" /> : null}
      <Button testID="submit-btn" title="Connexion" onPress={handleSubmit} />
    </View>
  );
}

async function submit(email: string, password: string) {
  await fireEvent.changeText(screen.getByTestId('email-input'), email);
  await fireEvent.changeText(screen.getByTestId('password-input'), password);
  await userEvent.setup().press(screen.getByRole('button', { name: 'Connexion' }));
}

const email = 'client@example.org';
const password = 'mot-de-passe-de-test';

test.each([['', ''], [email, ''], ['', password]])('refuse les champs incomplets (cas %#)', async (mail, pass) => {
  const onSubmit = jest.fn<Submit>();
  await render(<LoginForm onSubmit={onSubmit} />);
  await submit(mail, pass);
  expect(screen.getByText('Champs obligatoires')).toBeTruthy();
  expect(onSubmit).not.toHaveBeenCalled();
  expect(screen.queryByTestId('loader')).toBeNull();
});

test('transmet les identifiants une fois et termine sans erreur', async () => {
  const onSubmit = jest.fn<Submit>().mockResolvedValue(undefined);
  await render(<LoginForm onSubmit={onSubmit} />);
  await submit(email, password);
  expect(onSubmit).toHaveBeenCalledTimes(1);
  expect(onSubmit).toHaveBeenCalledWith(email, password);
  expect(screen.queryByTestId('error-msg')).toBeNull();
  expect(screen.queryByTestId('loader')).toBeNull();
});

test('affiche le refus de l’API et masque le chargement', async () => {
  await render(<LoginForm onSubmit={jest.fn<Submit>().mockRejectedValue(new Error('401'))} />);
  await submit(email, password);
  expect(await screen.findByText('Identifiants incorrects')).toBeTruthy();
  expect(screen.queryByTestId('loader')).toBeNull();
});

test('affiche le chargement pendant toute la requête', async () => {
  let finish!: () => void;
  const pending = new Promise<void>(resolve => { finish = resolve; });
  await render(<LoginForm onSubmit={() => pending} />);
  expect(screen.queryByTestId('loader')).toBeNull();
  await submit(email, password);
  expect(screen.getByTestId('loader')).toBeTruthy();
  await act(async () => { finish(); await pending; });
  expect(screen.queryByTestId('loader')).toBeNull();
});
