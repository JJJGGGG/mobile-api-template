import { z } from 'zod';

// The only hosts that Image may load from, such as 'images.example.com'. Adapt per app. Empty: no
// image is loaded from the network. A host is compared whole, so a subdomain is listed by itself.
const HOSTS: string[] = [];

/** Bare lowercase host names: no scheme, port, path or wildcard. */
export const imageHostsSchema = z.array(z.string().regex(z.regexes.domain).lowercase());

export const imageHosts = imageHostsSchema.parse(HOSTS);

const onDevice = /^(file|content):\/\//;
// Read from the string, not with URL getters, which React Native hasn't always implemented. What
// stands between the slashes and the path must be a listed host, so a port, credentials or a
// backslash never match.
const httpsAuthority = /^https:\/\/([^/?#\\]*)(?=[/?#]|$)/;

/** Whether Image may load this address. */
export function isAllowedImageUri(uri: string, hosts: readonly string[] = imageHosts): boolean {
  if (onDevice.test(uri)) return true;
  const authority = httpsAuthority.exec(uri)?.[1];
  return authority !== undefined && hosts.includes(authority);
}
