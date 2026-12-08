import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';

/** The organising team (id → name), to say who changed what. */
export function useTeam() {
  return useQuery({
    queryKey: ['admin', 'team'],
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('admin_team');
      if (error) throw error;
      return new Map(data.map((member) => [member.id, member]));
    },
  });
}
