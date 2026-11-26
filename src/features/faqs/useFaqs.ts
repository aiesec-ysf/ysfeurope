import { queryOptions, useQuery } from '@tanstack/react-query';
import { fetchRows } from '@/lib/query';
import { assertSupabaseConfigured, supabase } from '@/lib/supabase';
import type { Faq, FaqCategory } from '@/lib/types';

export const faqsQuery = queryOptions({
  queryKey: ['public', 'faqs'],
  queryFn: () => {
    assertSupabaseConfigured();
    return fetchRows<Faq>(
      supabase
        .from('faqs')
        .select('id, category, question, answer')
        .eq('is_published', true)
        .order('sort_order'),
    );
  },
});

export function useFaqs(category: FaqCategory) {
  return useQuery({
    ...faqsQuery,
    select: (rows) => rows.filter((row) => row.category === category),
  });
}
