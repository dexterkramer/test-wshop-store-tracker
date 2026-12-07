import { memo, useMemo, useState } from 'react';
import { FlatList, Image, StyleSheet, Text, TextInput, View, type ListRenderItem } from 'react-native';

// Diagnostic du composant initial :
// 1. Chaque rendu reparcourt les 10 000 produits, même quand le filtre est vide.
// 2. filter crée un nouveau tableau et invalide la comparaison des props de FlatList.
// 3. renderItem change d'identité à chaque rendu du parent.
// 4. Les lignes sans mémoïsation reconstruisent leur contenu pour des produits identiques.
// 5. Les styles constants sont réalloués à chaque rendu de ligne.
// 6. onEndReached exécute un log sans charger de données.
// 7. Aucun champ ne permet de changer le filtre.
type Product = { id: string; name: string; price: number; imageUrl: string };
const height = 100;
const styles = StyleSheet.create({
  row: { height, flexDirection: 'row', alignItems: 'center', padding: 10, gap: 10 },
  image: { width: 80, height: 80 },
  details: { flex: 1 },
  name: { fontSize: 16, fontWeight: 'bold' },
});

const ProductRow = memo(function ProductRow({ product }: { product: Product }) {
  return (
    <View style={styles.row}>
      <Image source={{ uri: product.imageUrl }} style={styles.image} />
      <View style={styles.details}>
        <Text style={styles.name} numberOfLines={1}>{product.name}</Text>
        <Text>{product.price} €</Text>
      </View>
    </View>
  );
});
const renderItem: ListRenderItem<Product> = ({ item }) => <ProductRow product={item} />;
const keyExtractor = (product: Product) => product.id;
const getItemLayout = (_: unknown, index: number) => ({ length: height, offset: height * index, index });

export function ProductList({ products }: { products: readonly Product[] }) {
  const [filter, setFilter] = useState('');
  const data = useMemo(() => filter ? products.filter(p => p.name.includes(filter)) : products, [products, filter]);
  return (
    <>
      <TextInput accessibilityLabel="Rechercher un produit" placeholder="Rechercher un produit" value={filter} onChangeText={setFilter} />
      <FlatList data={data} renderItem={renderItem} keyExtractor={keyExtractor} getItemLayout={getItemLayout} />
    </>
  );
}
