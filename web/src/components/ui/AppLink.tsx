import { Link, NavLink, type LinkProps, type NavLinkProps } from 'react-router'
import { useSettingsSearch } from '../../state/useSettings'

/** A Link that keeps the global controls (model, service level, lead time) in the URL. */
export function AppLink({ to, ...rest }: Omit<LinkProps, 'to'> & { to: string }) {
  const search = useSettingsSearch()
  return <Link to={{ pathname: to, search }} {...rest} />
}

export function AppNavLink({ to, ...rest }: Omit<NavLinkProps, 'to'> & { to: string }) {
  const search = useSettingsSearch()
  return <NavLink to={{ pathname: to, search }} {...rest} />
}
