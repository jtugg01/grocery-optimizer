import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, fonts } from '../theme';
import FadeIn from './FadeIn';

export default function Screen({ title, subtitle, action, onBack, children }) {
  return (
    <View style={styles.shell}>
      <FadeIn style={styles.inner}>
        {(title || action || onBack) && (
          <View style={styles.header}>
            <View style={styles.headerCopy}>
              {onBack ? (
                <Text onPress={onBack} style={styles.back}>Back</Text>
              ) : null}
              {title ? <Text style={styles.title}>{title}</Text> : null}
              {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
            </View>
            {action}
          </View>
        )}
        <View style={styles.body}>{children}</View>
      </FadeIn>
    </View>
  );
}

const styles = StyleSheet.create({
  shell: {
    flex: 1,
    backgroundColor: colors.background
  },
  inner: {
    flex: 1,
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 16
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 18,
    gap: 12
  },
  headerCopy: {
    flex: 1
  },
  back: {
    color: colors.accent,
    fontWeight: '700',
    marginBottom: 8
  },
  title: {
    color: colors.ink,
    fontSize: 32,
    lineHeight: 36,
    fontFamily: fonts.display
  },
  subtitle: {
    color: colors.muted,
    fontSize: 14,
    marginTop: 6,
    lineHeight: 20
  },
  body: {
    flex: 1,
    minHeight: 0
  }
});
