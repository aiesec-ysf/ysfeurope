import { useLocation, useNavigate, useSearchParams } from 'react-router';

/** Marks history entries pushed by opening a profile, so closing it can simply go back. */
interface OpenedHereState {
  openedHere?: boolean;
}

/**
 * A profile shown in a modal and kept in the URL as `?<param>=<slug>` (for example
 * `/speakers?speaker=amara-okafor`): other pages can link to it and the back button closes it.
 */
export function useProfileParam(param: string) {
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();

  const open = (slug: string) =>
    setSearchParams(
      { [param]: slug },
      { preventScrollReset: true, state: { openedHere: true } satisfies OpenedHereState },
    );

  const close = () => {
    if (!searchParams.has(param)) return;
    if ((location.state as OpenedHereState | null)?.openedHere) {
      navigate(-1);
    } else {
      // Arrived through a link to the profile: stay on the page.
      setSearchParams({}, { replace: true, preventScrollReset: true });
    }
  };

  return { slug: searchParams.get(param), open, close };
}
