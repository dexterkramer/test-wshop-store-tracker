# Exercice 3 — Panier Redux

Cet exemple TypeScript utilise `@reduxjs/toolkit`, `redux-persist` et `@react-native-async-storage/async-storage`. Les prix et le total sont exprimés en centimes afin d'éviter les erreurs d'arrondi. Ajouter deux fois le même produit incrémente sa quantité. Une quantité de zéro supprime la ligne.

## Implémentation

```ts
import AsyncStorage from '@react-native-async-storage/async-storage';
import { combineReducers, configureStore, createSelector, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import {
  FLUSH, PAUSE, PERSIST, PURGE, REGISTER, REHYDRATE,
  persistReducer, persistStore,
} from 'redux-persist';

type Product = { id: string; name: string; unitPriceCents: number };
type CartLine = Product & { quantity: number };
type QuantityChange = { id: string; quantity: number };
const initialState: CartLine[] = [];

const cart = createSlice({
  name: 'cart',
  initialState,
  reducers: {
    addItem(lines, { payload }: PayloadAction<Product>) {
      if (!Number.isSafeInteger(payload.unitPriceCents) || payload.unitPriceCents < 0) return;

      const line = lines.find(item => item.id === payload.id);
      if (line) line.quantity += 1;
      else lines.push({ ...payload, quantity: 1 });
    },
    removeItem(lines, { payload: id }: PayloadAction<string>) {
      return lines.filter(item => item.id !== id);
    },
    setQuantity(lines, { payload: { id, quantity } }: PayloadAction<QuantityChange>) {
      if (!Number.isSafeInteger(quantity) || quantity < 0) return;

      const index = lines.findIndex(item => item.id === id);
      if (index < 0) return;
      if (quantity === 0) lines.splice(index, 1);
      else lines[index].quantity = quantity;
    },
  },
});

const reducer = persistReducer(
  { key: 'exercise-cart', version: 1, storage: AsyncStorage, whitelist: ['cart'] },
  combineReducers({ cart: cart.reducer }),
);

export const store = configureStore({
  reducer,
  middleware: getDefaultMiddleware => getDefaultMiddleware({
    serializableCheck: {
      ignoredActions: [FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER],
    },
  }),
});

export const persistor = persistStore(store);
export const { addItem, removeItem, setQuantity } = cart.actions;

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

export const selectTotalCents = createSelector(
  [(state: RootState) => state.cart],
  lines => lines.reduce((total, line) => total + line.unitPriceCents * line.quantity, 0),
);
```

## Justification des choix techniques

- **Redux Toolkit et Immer** : les reducers peuvent utiliser une syntaxe de mutation tout en produisant un état immuable.
- **Selector mémoïsé** : `createSelector` recalcule le total uniquement lorsque son entrée change. Le total n'est pas stocké dans le state, car il est dérivé du panier.
- **Persistance** : Redux Persist sauvegarde uniquement le panier dans AsyncStorage grâce à la whitelist et restaure son contenu au démarrage.
- **Middleware** : le contrôle de sérialisation reste actif, à l'exception des actions internes de Redux Persist. Redux Persist repose sur un reducer enveloppé et un persistor, et non sur un middleware à proprement parler.
- **Typage** : les modèles, payloads et types du store sont définis ou inférés par TypeScript.

Au démarrage, placer les composants du panier sous un `Provider` Redux et un `PersistGate` utilisant `persistor` pour attendre la réhydratation avant la première modification.

## Vérification du comportement attendu

En partant d'un panier vide :

| Action | Total |
|---|---:|
| Ajouter A (12,50 €) | 12,50 € |
| Ajouter A une deuxième fois | 25,00 € |
| Ajouter B (3,00 €) | 28,00 € |
| Passer A à trois unités | 40,50 € |
| Supprimer B | 37,50 € |
| Passer A à zéro unité | 0,00 € |

Pour deux articles A à 12,50 € et un article B à 3,00 €, `selectTotalCents(store.getState())` renvoie `2800`.
