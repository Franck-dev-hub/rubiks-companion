import { ExternalProvider } from './core/auth/external-provider';

// Written by the google option: replaces the empty file of the auth option.
export const OPTION_EXTERNAL_PROVIDERS: readonly ExternalProvider[] = [
  { name: 'google', label: 'Google', logo: '/external/google.svg' },
];
