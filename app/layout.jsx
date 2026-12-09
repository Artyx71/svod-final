export const metadata = {
  title: 'СВОД — проектирование и строительство частных домов',
  description: 'СВОД — проектирование, строительство и отделка частных домов. Посмотрите 3D-проекты и загляните в их интерьеры.',
  icons: { icon: { url: '/site-assets/svod.svg', type: 'image/svg+xml' } },
};

export const viewport = { themeColor: '#111317' };

// Set visual variants before the styles are applied to avoid a flash on first paint.
const setupAppearance = `{
  const params = new URLSearchParams(location.search);
  const header = params.get('header') ?? 'accent';
  const font = params.get('font');
  if (['plan', 'signature', 'accent'].includes(header)) document.documentElement.dataset.landingHeader = header;
  if (font === 'golos' || font === 'onest') document.documentElement.dataset.siteFont = font;
}`;

const stylesheets = [
  '/style.css?v=46',
  '/construction.css?v=7',
  '/showcase.css?v=12',
  '/site.css?v=12',
  '/vendor/lenis/lenis.css',
  '/motion-layout.css?v=16',
];

export default function RootLayout({ children }) {
  return (
    <html lang="ru" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: setupAppearance }} />
        {stylesheets.map(href => <link key={href} rel="stylesheet" href={href} />)}
      </head>
      <body>{children}</body>
    </html>
  );
}
