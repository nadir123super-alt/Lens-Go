// V6 layout source: ui-baseline-before-art-nouveau-20261202:app/modal.tsx. Business statements remain baseline-exact.
import { MacaronStyleSheet as StyleSheet } from '@/components/macaron/MacaronPrimitives';
import { Link } from 'expo-router';


import { ThemedText } from '@/components/macaron/MacaronPrimitives';
import { ThemedView } from '@/components/macaron/MacaronPrimitives';

export default function ModalScreen() {
  return (
    <ThemedView style={styles.container}>
      <ThemedText type="title">This is a modal</ThemedText>
      <Link href="/" dismissTo style={styles.link}>
        <ThemedText type="link">Go to home screen</ThemedText>
      </Link>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  link: {
    marginTop: 15,
    paddingVertical: 15,
  },
});
