import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { describeError } from '../lib/errors';
import { toast } from '../ui/toast';

/** The event settings the dashboard and actions need. */
export function useAdminSettings() {
  return useQuery({
    queryKey: ['admin', 'settings', 'core'],
    staleTime: 30_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('event_settings')
        .select('registration_open, capacity, waitlist_enabled, timezone, event_name, starts_at')
        .eq('id', 1)
        .single();
      if (error) throw error;
      return data;
    },
  });
}

/** Opens or closes registration (admins). The public site follows within a second or two. */
export function useRegistrationToggle() {
  const queryClient = useQueryClient();
  const settings = useAdminSettings();
  const mutation = useMutation({
    mutationFn: async (open: boolean) => {
      const { error } = await supabase
        .from('event_settings')
        .update({ registration_open: open })
        .eq('id', 1);
      if (error) throw error;
      return open;
    },
    onMutate: (open) => {
      queryClient.setQueryData(['admin', 'settings', 'core'], (old: typeof settings.data) =>
        old ? { ...old, registration_open: open } : old,
      );
    },
    onSuccess: (open) => {
      toast.success(open ? 'Registration is open' : 'Registration is closed', {
        description: open
          ? 'The form is back on the site.'
          : 'The site now shows the closed message instead of the form.',
      });
    },
    onError: (error) => {
      toast.error('Registration could not be changed', { description: describeError(error) });
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['admin', 'settings'] }),
  });

  return {
    state: settings.data,
    isLoading: settings.isPending,
    pending: mutation.isPending,
    set: (open: boolean) => mutation.mutate(open),
  };
}
