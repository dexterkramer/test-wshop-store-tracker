import { WaitingForConnection } from '../../ui/WaitingForConnection';
import { SearchInput } from '../../ui/SearchInput';
import { errorMessageKey } from '../../api/client';
import { useLanguage, useMessages } from '../../i18n';
import { type InfiniteData, useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import { ShopRow } from './ShopRow';
import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Button, FlatList, Text, View } from 'react-native';
import { ListPage } from '../../ui/ListPage';
import { listShops, type Shop, type ShopPage } from './api/shops';

const renderShop = ({ item }: { item: Shop }) => <ShopRow shop={item} />;
const shopKey = (shop: Shop) => shop.id;

export default function ShopListScreen() {
  const client = useQueryClient();
  const language = useLanguage();
  const messages = useMessages();
  const [search, setSearch] = useState('');
  const query = useInfiniteQuery({
    queryKey: ['shops', 'list', language, search],
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) => listShops({ language, search, page: pageParam, signal }),
    getNextPageParam: page => page.nextPage,
  });
  const shops = useMemo(() => query.data?.pages.flatMap(page => page.items) ?? [], [query.data]);

  const applySearch = useCallback((term: string) => {
    if (term === '' && search !== '') {
      const key = ['shops', 'list', language, ''];
      // Show the cached first page immediately, then refresh it on reactivation.
      client.setQueryData<InfiniteData<ShopPage>>(key, cached => cached && ({
        pages: cached.pages.slice(0, 1),
        pageParams: cached.pageParams.slice(0, 1),
      }));
      void client.invalidateQueries({ queryKey: key, exact: true, refetchType: 'none' });
    }
    setSearch(term);
  }, [client, language, search]);

  function loadMore() {
    if (query.hasNextPage && query.fetchStatus === 'idle' && !query.isFetchNextPageError) {
      void query.fetchNextPage({ cancelRefetch: false });
    }
  }

  return (
    <ListPage edges={['left', 'right', 'bottom']} title={messages.shops}>
      <SearchInput label={messages.search} onSearch={applySearch} />
      <FlatList
        key={search}
        data={shops}
        keyExtractor={shopKey}
        renderItem={renderShop}
        keyboardShouldPersistTaps="handled"
        onEndReached={loadMore}
        onEndReachedThreshold={0.4}
        ListEmptyComponent={query.isPaused ? undefined : query.isPending
          ? <ActivityIndicator accessibilityLabel={messages.loadingShops} />
          : query.isError ? undefined : <Text className="py-gutter text-muted">{messages.emptySearch}</Text>}
        ListFooterComponent={query.isPaused ? <WaitingForConnection /> : query.isError ? (
          <View className="py-gutter">
            <Text accessibilityRole="alert">{messages[errorMessageKey(query.error)]}</Text>
            <Button title={messages.retry} onPress={() => query.isFetchNextPageError ? void query.fetchNextPage({ cancelRefetch: false }) : void query.refetch()} />
          </View>
        ) : query.isFetchingNextPage ? <ActivityIndicator accessibilityLabel={messages.loadingMore} /> : undefined}
      />
    </ListPage>
  );
}
