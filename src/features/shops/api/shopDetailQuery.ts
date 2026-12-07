import type { Language } from '../../../i18n/language';
import { queryOptions } from '@tanstack/react-query';
import { getShopById } from './shops';

export function shopDetailQuery(id: string, language: Language) {
  return queryOptions({
    queryKey: ['shops', 'detail', id, language],
    queryFn: ({ signal }) => getShopById(id, signal, language),
    retry: false,
  });
}
