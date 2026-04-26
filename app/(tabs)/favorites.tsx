import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors } from '../../src/components/ui/colors';
import { useFavoritesStore } from '../../src/store/favoritesStore';

export default function FavoritesScreen() {
  const { favorites, removeFavorite } = useFavoritesStore();

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.title}>Ulubione</Text>
      {favorites.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>Brak ulubionych planów.</Text>
          <Text style={styles.emptyHint}>
            Dodaj plan prowadzącego lub sali z wyszukiwarki.
          </Text>
        </View>
      ) : (
        favorites.map((f) => (
          <View key={f.id} style={styles.item}>
            <Text style={styles.itemLabel}>{f.label}</Text>
            <Pressable onPress={() => removeFavorite(f.id)}>
              <Text style={styles.removeText}>Usuń</Text>
            </Pressable>
          </View>
        ))
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  title: { fontSize: 24, fontWeight: '800', color: Colors.primary, padding: 20, paddingBottom: 12 },
  empty: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32 },
  emptyText: { fontSize: 16, color: Colors.textSecondary, textAlign: 'center' },
  emptyHint: { fontSize: 13, color: Colors.textMuted, marginTop: 8, textAlign: 'center' },
  item: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: Colors.surface, marginHorizontal: 20, marginBottom: 8,
    borderRadius: 10, paddingHorizontal: 16, paddingVertical: 14,
    borderWidth: 1, borderColor: Colors.border,
  },
  itemLabel: { fontSize: 15, fontWeight: '500', color: Colors.textPrimary },
  removeText: { fontSize: 14, color: Colors.error, fontWeight: '600' },
});
