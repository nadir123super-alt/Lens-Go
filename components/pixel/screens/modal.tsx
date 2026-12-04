// V7 baseline: ed25e75052bab7b129644239611fe1e434e24b18:app/modal.tsx. Generated only by pixel-baseline.cjs.
import { PixelStyleSheet as StyleSheet } from '@/components/pixel/CottagePrimitives';
import { Link } from 'expo-router';


import { ThemedText } from '@/components/pixel/CottagePrimitives';
import { ThemedView } from '@/components/pixel/CottagePrimitives';

export default function ModalScreen() {
  return (
    <ThemedView style={styles.container}>
      <ThemedText type="title">把生活，收进单词本</ThemedText>
      <Link href="/" dismissTo style={styles.link}>
        <ThemedText type="link">返回小屋</ThemedText>
      </Link>
    </ThemedView>
  );
}

const styles = StyleSheet.forPage('app/modal.tsx').create({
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
