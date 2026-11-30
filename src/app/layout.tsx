import type { Metadata } from 'next';
import Script from 'next/script';
import { Inter, JetBrains_Mono, Noto_Sans_Bengali } from 'next/font/google';
import './globals.css';
import { I18nProvider } from '@/lib/i18n/context';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const notoSansBengali = Noto_Sans_Bengali({
  subsets: ['bengali', 'latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-noto-bengali',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-mono-code',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL('https://madanpur-rahmania.edu.bd'),
  title: 'Madanpur Rahmania High School - মদনপুর রহমানিয়া উচ্চ বিদ্যালয় (EIIN: 112380)',
  description: 'Official digital platform for Madanpur Rahmania High School (মদনপুর রহমানিয়া উচ্চ বিদ্যালয়), EIIN 112380, Bandar, Narayanganj. Established 1937. Classes 6–10 secondary academic programs under Dhaka Education Board.',
  openGraph: {
    title: 'Madanpur Rahmania High School - মদনপুর রহমানিয়া উচ্চ বিদ্যালয় (EIIN: 112380)',
    description: 'Official institutional platform for Madanpur Rahmania High School, Bandar, Narayanganj. Established 1937. Secondary curricula, admissions, notices, and facilities.',
    type: 'website',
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
      <body className="antialiased selection:bg-emerald-600 selection:text-white" suppressHydrationWarning>
        <Script id="fetch-guard" strategy="beforeInteractive">
          {`(function(){try{var f=window.fetch;Object.defineProperty(window,'fetch',{get:function(){return f;},set:function(v){f=v;},configurable:true,enumerable:true});}catch(e){}})();`}
        </Script>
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
              url: 'https://madanpur-rahmania.edu.bd',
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
