import { useState } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type TextStyle,
} from 'react-native';

import { Brand, Spacing } from '@/constants/theme';

type Props = TextInputProps & { label: string; hint?: string; error?: string };

export function TextField({ label, hint, error, secureTextEntry, multiline, ...input }: Props) {
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(true);

  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.box, focused && styles.boxFocused, !!error && styles.boxError]}>
        <TextInput
          accessibilityLabel={label}
          placeholderTextColor={Brand.muted}
          {...input}
          multiline={multiline}
          secureTextEntry={secureTextEntry && hidden}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={[styles.input, webNoOutline, multiline && styles.multiline]}
        />
        {secureTextEntry && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={hidden ? 'Show password' : 'Hide password'}
            onPress={() => setHidden(!hidden)}
            style={styles.toggle}>
            <Text style={styles.toggleText}>{hidden ? 'Show' : 'Hide'}</Text>
          </Pressable>
        )}
      </View>
      {error ? (
        <Text accessibilityLiveRegion="polite" style={styles.error}>
          {error}
        </Text>
      ) : (
        hint && <Text style={styles.hint}>{hint}</Text>
      )}
    </View>
  );
}

// Web only: hide the browser's own focus ring, because our border already shows focus.
// React Native's types don't include 'none', but the browser needs it.
const webNoOutline = Platform.select({ web: { outlineStyle: 'none' } as unknown as TextStyle });

const styles = StyleSheet.create({
  field: { gap: 6 },
  label: { fontSize: 15, fontWeight: '600', color: Brand.ink },
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: Brand.line,
    borderRadius: 14,
    backgroundColor: Brand.white,
  },
  boxFocused: { borderColor: Brand.deep },
  boxError: { borderColor: Brand.error },
  input: {
    flex: 1,
    minWidth: 0,
    minHeight: 50,
    paddingHorizontal: Spacing.three,
    fontSize: 16,
    color: Brand.ink,
  },
  multiline: { minHeight: 96, paddingVertical: 12, textAlignVertical: 'top' },
  toggle: { minHeight: 48, justifyContent: 'center', paddingHorizontal: Spacing.three },
  toggleText: { fontSize: 14, fontWeight: '700', color: Brand.deep },
  hint: { fontSize: 13, lineHeight: 18, color: Brand.muted },
  error: { fontSize: 13, lineHeight: 18, color: Brand.error },
});
