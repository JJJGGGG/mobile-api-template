import { imageHosts, imageHostsSchema, isAllowedImageUri } from './image-hosts';

const hosts = ['img.example.com'];

describe('imageHosts', () => {
  // An app that lists its hosts replaces this expectation with its own list.
  it('is empty in the template, so no image comes from the network', () => {
    expect(imageHosts).toEqual([]);
    expect(isAllowedImageUri('https://img.example.com/a.png')).toBe(false);
  });

  it.each(['https://img.example.com', 'img.example.com/path', 'img.example.com:443', '*.example.com', 'IMG.example.com', 'localhost', ''])(
    'rejects %p as a host',
    (entry) => {
      expect(imageHostsSchema.safeParse([entry]).success).toBe(false);
    },
  );
});

describe('isAllowedImageUri', () => {
  it.each([
    'https://img.example.com',
    'https://img.example.com/a.png',
    'https://img.example.com?id=1',
    'file:///photo.png',
    'content://media/1',
  ])('allows %p', (uri) => {
    expect(isAllowedImageUri(uri, hosts)).toBe(true);
  });

  it.each([
    'http://img.example.com/a.png',
    'https://other.example.com/a.png',
    'https://sub.img.example.com/a.png',
    'https://img.example.com.evil.com/a.png',
    'https://img.example.com@evil.com/a.png',
    'https://user@img.example.com/a.png',
    'https://img.example.com:8443/a.png',
    'https://img.example.com\\@evil.com/a.png',
    'https://img.example.com\t.evil.com/a.png',
    'https://evil.com/https://img.example.com',
    '//img.example.com/a.png',
    'data:image/png;base64,AAAA',
    '',
  ])('blocks %p', (uri) => {
    expect(isAllowedImageUri(uri, hosts)).toBe(false);
  });
});
