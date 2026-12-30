import type { Metadata } from 'next';
import localFont from 'next/font/local';
import './globals.css';
import { I18nProvider } from '@/lib/i18n/context';

const inter = localFont({
  src: './fonts/inter-latin.woff2',
  variable: '--font-inter',
  weight: '100 900',
  display: 'swap',
});

const notoSansBengali = localFont({
  src: './fonts/noto-sans-bengali.woff2',
  variable: '--font-noto-bengali',
  weight: '100 900',
  display: 'swap',
});

const jetbrainsMono = localFont({
  src: './fonts/jetbrains-mono-latin.woff2',
  variable: '--font-mono-code',
  weight: '100 800',
  display: 'swap',
});

const SITE_URL = (process.env.NEXT_PUBLIC_APP_URL || 'https://mrhsedubd.vercel.app').replace(
  /\/+$/,
  ''
);

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  alternates: {
    canonical: '/',
  },
  title: 'Madanpur Rahmania High School - মদনপুর রহমানিয়া উচ্চ বিদ্যালয় (EIIN: 112380)',
  description: 'Official digital platform for Madanpur Rahmania High School (মদনপুর রহমানিয়া উচ্চ বিদ্যালয়), EIIN 112380, Bandar, Narayanganj. Established 1937. Classes 6–10 secondary academic programs under Dhaka Education Board.',
  openGraph: {
    title: 'Madanpur Rahmania High School - মদনপুর রহমানিয়া উচ্চ বিদ্যালয় (EIIN: 112380)',
    description: 'Official institutional platform for Madanpur Rahmania High School, Bandar, Narayanganj. Established 1937. Secondary curricula, admissions, notices, and facilities.',
    type: 'website',
    url: SITE_URL,
    locale: 'bn_BD',
    siteName: 'Madanpur Rahmania High School',
    images: [
      {
        url: 'https://e.top4top.io/p_39650apt91.png',
        width: 600,
        height: 600,
        alt: 'Madanpur Rahmania High School Crest',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Madanpur Rahmania High School (EIIN: 112380)',
    description: 'Official institutional platform for Madanpur Rahmania High School, Bandar, Narayanganj. Established 1937.',
    images: ['https://e.top4top.io/p_39650apt91.png'],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="bn"
      className={`scroll-smooth ${inter.variable} ${notoSansBengali.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script
          id="fetch-guard"
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var w=window;var d=Object.getOwnPropertyDescriptor(w,'fetch');if(d&&d.configurable===false)return;var p=!d&&w.Window&&w.Window.prototype?Object.getOwnPropertyDescriptor(w.Window.prototype,'fetch'):null;var a=d||p;if(a&&a.get&&!a.set){var og=a.get,ov,ho=false;Object.defineProperty(w,'fetch',{configurable:true,enumerable:true,get:function(){return ho?ov:og.call(w);},set:function(v){ov=v;ho=true;}});}else if(!d||'value'in d){var f=w.fetch;Object.defineProperty(w,'fetch',{configurable:true,enumerable:true,get:function(){return f;},set:function(v){f=v;}});}}catch(e){}})();`,
          }}
        />
      </head>
      <body className="antialiased selection:bg-emerald-600 selection:text-white" suppressHydrationWarning>
        {/* Structured Data (Schema.org JSON-LD) for EducationalOrganization */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'EducationalOrganization',
              name: 'Madanpur Rahmania High School',
              alternateName: 'মদনপুর রহমানিয়া উচ্চ বিদ্যালয়',
              identifier: 'EIIN-112380',
              foundingDate: '1937',
              address: {
                '@type': 'PostalAddress',
                streetAddress: 'Madanpur Bus Stand Adjacent, Dhaka-Chittagong Highway',
                addressLocality: 'Bandar',
                addressRegion: 'Narayanganj',
                postalCode: '1411',
                addressCountry: 'BD',
              },
              geo: {
                '@type': 'GeoCoordinates',
                latitude: '23.6874',
                longitude: '90.5471',
              },
              url: SITE_URL,
              logo: 'https://e.top4top.io/p_39650apt91.png',
              description:
                'Official institutional portal of Madanpur Rahmania High School (EIIN 112380), Est. 1937 in Bandar, Narayanganj. Secondary education under Board of Intermediate and Secondary Education, Dhaka.',
            }),
          }}
        />
        <I18nProvider>
          {children}
        </I18nProvider>
      </body>
    </html>
  );
}
