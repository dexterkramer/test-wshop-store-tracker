import { useEffect, useState } from 'react';
import { TextInput } from 'react-native';
import { debounce, of, Subject, timer } from 'rxjs';
import tokens from './tokens.json';

interface SearchInputProps {
  label: string;
  onSearch: (term: string) => void;
  delayMs?: number;
}

export function SearchInput({ label, onSearch, delayMs = 300 }: SearchInputProps) {
  const [text, setText] = useState('');
  const [changes] = useState(() => new Subject<{ term: string; immediate: boolean }>());
  useEffect(() => {
    const subscription = changes.pipe(
      debounce(({ immediate }) => immediate ? of(0) : timer(delayMs)),
    ).subscribe(({ term }) => onSearch(term));
    return () => subscription.unsubscribe();
  }, [changes, delayMs, onSearch]);

  function updateSearch(value: string, immediate = false) {
    setText(value);
    const term = value.trim();
    changes.next({ term, immediate: immediate || term === '' });
  }
  return (
    <TextInput
      accessibilityLabel={label}
      placeholder={label}
      placeholderTextColor={tokens.colors.muted}
      value={text}
      onChangeText={value => updateSearch(value)}
      onSubmitEditing={({ nativeEvent }) => updateSearch(nativeEvent.text, true)}
      returnKeyType="search"
      className="mb-3 rounded-xl border border-line bg-surface px-4 py-3 text-body text-ink focus:border-action"
    />
  );
}
